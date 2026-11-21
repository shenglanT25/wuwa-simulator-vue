// _scripts/pack.mjs —— 交付打包：主程序 HTML + 它引用的全部本地文件（v423 新增）
// ============================================================
// 为什么有这个脚本（用户 2026-11-19 要求，见 机制交流\96-打包惯例与脚本.md）：
//   用户原话「每次改完后，把 html 和 html 需要用到的一些文件，额外一起打包为一个压缩包，
//   和 html 放同一个目录即可。」
//   → 本脚本把「哪些文件是依赖」这件事**从 HTML 里读出来**，不手写清单：
//     以后往 HTML 里加一个 `<script src="data/新表.js">`，打包自动跟上，不会漏。
//
// 扫描口径（只扫这三个标签属性，别的一概不认）：
//   <script src="...">   <link href="...">   （大小写不敏感；单双引号/无引号都认）
//   · 相对路径 → 依赖（按项目根解析；还原 %xx 转义；"data/a.js" 与 "data\a.js" 等价）
//   · http/https/协议相对 `//` → **远程依赖，不入包**，逐条打印出来
//     （v434 起 ECharts 已本地化到 data/vendor/echarts.min.js，作为本地依赖自动入包，当前远程依赖为 0；
//       页面仍保留 `typeof echarts === "undefined"` 降级，且 script 带 onload 在加载完成后补一次 recalc 画图）
//   · data: / empty → 跳过
//   · 引用了但磁盘上不存在 → **报错并以退出码 1 结束**（不许静默跳过）
//
// 打包结构：HTML 在 zip 根，data\xxx.js 在 data\ 子目录 —— 保持相对路径，解压即可双击运行
// 命名：鸣潮伤害计算器-v<版本>-<YYYYMMDD>.zip，放在 HTML 同一目录（项目根）
//   版本号来源：AGENTS.md 里最大的 vNNN 与 _memory\MEMORY.md 里最大的 vNNN，取较大者；都读不到就用日期
//
// 用法：node _scripts\pack.mjs
//   一条命令产出 zip，不需要参数。退出码：0 = 成功；1 = 有「引用了但不存在」的文件；2 = 其他致命错误
//
// 刻意不引入任何依赖：zip 用 node:zlib 的 deflateRaw 自己写（中央目录 + UTF-8 标志位 bit 11），
// 不然中文文件名在部分解压工具里会乱码。
// ============================================================
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..") + path.sep;
const HTML_NAME = "鸣潮伤害模拟器.html";
const HTML = WS + HTML_NAME;
const SHOW_LIST = process.argv.includes("--list");

// 明显不该进包的目录（就算被 HTML 引用了也排除，并打印原因）
const EXCLUDE_DIRS = {
  _backup: "历史版本快照（约 253 MB），派生冗余",
  _tmp: "临时文件（约 59 MB）",
  _work: "视频逐帧解析产物 / 虚拟环境（约 399 MB）",
  _vendor: "第三方离线镜像（可重新获取，约 946 MB）",
  _shots: "截图",
  _docs: "写给人看的文档，不是运行依赖",
  _export: "派生产物（手机版单文件由另外的会话生成）",
  ".git": "版本库内部目录",
  ".jxai": "助手系统目录",
  node_modules: "依赖安装目录",
};

// ---------------------------------------------------------------- 1. 扫描依赖
function scanRefs(html) {
  const refs = [];
  const push = (raw, kind, line) => {
    let v = String(raw || "").trim();
    if (!v) return;
    refs.push({ raw: v, kind, line });
  };
  const reScript = /<script\b[^>]*?\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  const reLink = /<link\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  const each = (re) => {
    let m;
    while ((m = re.exec(html))) {
      const val = m[1] ?? m[2] ?? m[3];
      const line = html.slice(0, m.index).split("\n").length;
      push(val, re === reScript ? "script" : "link", line);
    }
  };
  each(reScript);
  each(reLink);
  return refs;
}

function classify(raw) {
  const v = raw.replace(/&amp;/g, "&");
  if (/^https?:\/\//i.test(v) || /^\/\//.test(v)) return { type: "remote", url: v };
  if (/^(data|mailto|javascript|blob):/i.test(v) || v === "#") return { type: "skip" };
  if (/^file:\/\//i.test(v)) return { type: "missing", why: "file:// 绝对路径无法跨机使用", url: v };
  return { type: "local", rel: v };
}

function decodeRel(rel) {
  let s = rel;
  try { s = decodeURIComponent(s); } catch { /* 保持原样 */ }
  s = s.replace(/[?#].*$/, "");      // 去掉 ?v= / #hash
  s = s.replace(/[\\/]+/g, path.sep); // 正反斜杠统一
  if (path.isAbsolute(s)) return { abs: s, outside: true };
  return { abs: path.resolve(WS, s), outside: false };
}

// ---------------------------------------------------------------- 2. 版本号 / 日期
function readVersion() {
  const cands = [];
  for (const f of ["AGENTS.md", path.join("_memory", "MEMORY.md")]) {
    try {
      const t = fs.readFileSync(WS + f, "utf8");
      for (const m of t.matchAll(/\bv(\d{3,})\b/g)) cands.push(parseInt(m[1], 10));
    } catch { /* 文件不在就跳过 */ }
  }
  if (!cands.length) return null;
  return String(Math.max(...cands));
}

function stamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
}

// ---------------------------------------------------------------- 3. 最小 zip 写入器
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function dosTime(d) {
  const time = ((d.getHours() & 0x1f) << 11) | ((d.getMinutes() & 0x3f) << 5) | ((d.getSeconds() / 2) & 0x1f);
  const date = (((d.getFullYear() - 1980) & 0x7f) << 9) | (((d.getMonth() + 1) & 0x0f) << 5) | (d.getDate() & 0x1f);
  return { time: time & 0xffff, date: date & 0xffff };
}

// entries: [{name:"鸣潮伤害模拟器.html", abs:"...", data:Buffer, mtime:Date}]
function buildZip(entries) {
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const e of entries) {
    const nameBuf = Buffer.from(e.name, "utf8");
    const crc = crc32(e.data);
    const deflated = zlib.deflateRawSync(e.data, { level: 9 });
    const useDeflate = deflated.length < e.data.length;
    const body = useDeflate ? deflated : e.data;
    const method = useDeflate ? 8 : 0;
    const { time, date } = dosTime(e.mtime || new Date());

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);       // version needed
    local.writeUInt16LE(0x0800, 6);   // flag: bit11 = 文件名 UTF-8
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(e.data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);       // extra len
    chunks.push(local, nameBuf, body);

    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);          // version made by
    cd.writeUInt16LE(20, 6);          // version needed
    cd.writeUInt16LE(0x0800, 8);
    cd.writeUInt16LE(method, 10);
    cd.writeUInt16LE(time, 12);
    cd.writeUInt16LE(date, 14);
    cd.writeUInt32LE(crc, 16);
    cd.writeUInt32LE(body.length, 20);
    cd.writeUInt32LE(e.data.length, 24);
    cd.writeUInt16LE(nameBuf.length, 28);
    cd.writeUInt16LE(0, 30);          // extra
    cd.writeUInt16LE(0, 32);          // comment
    cd.writeUInt16LE(0, 34);          // disk start
    cd.writeUInt16LE(0, 36);          // internal attr
    cd.writeUInt32LE(0, 38);          // external attr
    cd.writeUInt32LE(offset, 42);     // local header offset
    central.push(cd, nameBuf);

    offset += local.length + nameBuf.length + body.length;
  }
  const cdBuf = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...chunks, cdBuf, eocd]);
}

// ---------------------------------------------------------------- 4. 主流程
const t0 = Date.now();
if (!fs.existsSync(HTML)) fatal(`主程序不存在：${HTML}`);

const htmlText = fs.readFileSync(HTML, "utf8");
const refs = scanRefs(htmlText);

const locals = [];      // {name, abs, kind, line}
const remotes = [];
const missing = [];
const excluded = [];
const seen = new Set();

for (const r of refs) {
  const c = classify(r.raw);
  if (c.type === "remote") { remotes.push({ ...r, url: c.url }); continue; }
  if (c.type === "skip") continue;
  if (c.type === "missing") { missing.push({ ...r, abs: c.url, why: c.why }); continue; }

  const { abs, outside } = decodeRel(c.rel);
  const relName = path.relative(WS, abs);
  if (outside || relName.startsWith("..")) {
    missing.push({ ...r, abs, why: "解析到了项目目录之外" });
    continue;
  }
  if (seen.has(abs)) continue;
  seen.add(abs);

  const top = relName.split(path.sep)[0];
  if (EXCLUDE_DIRS[top]) {
    excluded.push({ ...r, relName, why: EXCLUDE_DIRS[top] });
    continue;
  }
  if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
    missing.push({ ...r, abs, why: "磁盘上不存在（或不是文件）" });
    continue;
  }
  locals.push({ name: relName, abs, kind: r.kind, line: r.line });
}

// HTML 自己永远在包根
const entries = [{ name: HTML_NAME, abs: HTML }];
for (const f of locals) entries.push({ name: f.name, abs: f.abs });

const ver = readVersion();
const day = stamp();
const zipName = ver ? `鸣潮伤害计算器-v${ver}-${day}.zip` : `鸣潮伤害计算器-${day}.zip`;
const zipPath = WS + zipName;

const fmt = (n) => n.toLocaleString("en-US");
const kb = (n) => (n / 1024).toFixed(1) + " KB";

// ---------------------------------------------------------------- 5. 先报告扫描结果
console.log("=== 依赖扫描 ===");
console.log(`主程序    : ${HTML}`);
console.log(`版本/日期 : ${ver ? "v" + ver : "（未读到版本号 → 命名只用日期）"} / ${day}`);
console.log(`扫描到引用: script ${refs.filter((r) => r.kind === "script").length} 条 / link ${refs.filter((r) => r.kind === "link").length} 条`);
console.log(`本地依赖  : ${locals.length} 个`);

if (remotes.length) {
  console.log(`\n[远程依赖 · 不入包] ${remotes.length} 条（页面已对 ECharts 缺失做降级，离线只是不画图）：`);
  for (const r of remotes) console.log(`  - 第 ${r.line} 行  ${r.url}`);
}
if (excluded.length) {
  console.log(`\n[按规则排除] ${excluded.length} 条：`);
  for (const e of excluded) console.log(`  - ${e.relName}（第 ${e.line} 行引用）→ ${e.why}`);
}

// ★ 有缺件就**不写 zip**：宁可没有包，也不能让用户拿到一个少文件的包
if (missing.length) {
  console.error(`\n[!! 引用了但磁盘上不存在] ${missing.length} 条：`);
  for (const m of missing) console.error(`  - 第 ${m.line} 行 <${m.kind}> ${m.raw} → ${m.abs}：${m.why}`);
  console.error(`\n✗ 失败：有 ${missing.length} 个被引用的文件打不进包，已中止（本次没有写出 zip）。`);
  process.exit(1);
}

// ---------------------------------------------------------------- 6. 写 zip
const packed = entries.map((e) => {
  const data = fs.readFileSync(e.abs);
  return { name: e.name, abs: e.abs, data, mtime: fs.statSync(e.abs).mtime, bytes: data.length };
});
const zipBuf = buildZip(packed);
fs.writeFileSync(zipPath, zipBuf);

console.log("\n=== 打包完成 ===");
console.log(`zip       : ${zipPath}`);
console.log(`大小      : ${kb(zipBuf.length)}（${fmt(zipBuf.length)} 字节，压缩前 ${kb(packed.reduce((a, p) => a + p.bytes, 0))}）`);
console.log(`文件数    : ${fmt(packed.length)} 个（1 个 HTML + ${locals.length} 个依赖）`);
console.log("\n打进包的文件（保持相对路径）：");
for (const p of packed) console.log(`  ${kb(p.bytes).padStart(10)}  ${p.name}`);
console.log(`\n耗时 ${Date.now() - t0} ms`);
console.log(`✓ 成功：解压 ${zipName} 后双击「${HTML_NAME}」即可运行（data\\ 目录必须与它同级）。`);

function fatal(msg) {
  console.error("✗ " + msg);
  process.exit(2);
}
