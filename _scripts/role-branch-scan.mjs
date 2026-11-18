// ============================================================================
//  role-branch-scan.mjs —— 「引擎/UI 里按角色名的机制分支」扫描内核（v419 · 迁移批 4-5）
// ----------------------------------------------------------------------------
//  为什么要有这个文件：27 号「引擎硬编码盘点」原来只数 `chrCN(...) === "角色"` 这一个字面量形式。
//  90 号 §2 已经指出它看不见「槽位门后面的内联」（`xinKey && xinMode === "电磁"` 这种），
//  于是「机制分支 2/2」这个数字长期停在 2 —— 既不涨也不降，说明不了任何事。
//  本模块给出**替代量化**：一组能复现、能进 CI 的口径（被 `audit-role-branches.mjs`（CLI）
//  与 `test-engine.mjs` 的 C385 共用，保证「报告里说的」和「测试守着的」是同一次计数）。
//
//  六个口径
//    B1 按角色名的机制分支   chrCN(<任意>) === "…" / !== "…"
//    B2 额外命中族           _cnE === "…"（v398 起单列，旧正则抓不到）
//    B3 角色查找族           .find(function… chrCN(<任意>) === "…" )（跨系统桥，v401 起单列）
//    B4 轴角色硬编码         axisChrs.has("…")
//    N1 数据键只读视图       _mech.get("<字面量>")（不是分支：读的是 DATA_STATES 的键）
//    N2 槽位派生常量         xinKey / xinName / xinChain / suoKey / suoName / suoChain
//                            （v416 起 owner 在 `DATA_BRIDGES.slots`，引擎按能力名取槽位 → 不是分支）
//  ★ v420 迁移批 4-6 收尾：N1 **6 → 0**（6 处视图改读 `DATA_MECH_VIEW.views`）、N2 **29 → 0**
//    （10 处链数门槛改读 `DATA_DUET.gates`，派生常量随之消失）。两行的历史值见本文件末尾的「基线」注释段。
//
//  ★ 口径（能复现，不靠"看着像"）：
//    ① 只扫**内联 `<script>` 块** —— 引擎与 UI 的执行代码都在里面；HTML/CSS 正文里一句 don't
//       就足以把「剥注释」的写法带进未闭合字符串（本文件 v1/v2 实测踩过，故整体换掉）。
//    ② 注释判定按**行**：行首（trim 后）以 `//` 或 `/*` 开头的行、以及 `/* … */` 块内的行 = 注释；
//       其余 = 执行代码。**代码行行尾的注释会被保守算作代码**（宁可多算，不少算）。
//    ③ raw 计数 = 不判注释的全部命中；raw − code = 「只在注释里出现」的条目 —— 报告里逐条列出，
//       换口径不会让差异悄悄消失。
// ============================================================================

// 取出所有内联 <script> 块（带在原文里的起始偏移，用来把命中位置换回行号）
export function extractScripts(html) {
  const chunks = [];
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    const attrs = m[1] || "";
    if (/\bsrc\s*=/.test(attrs)) continue;      // 外部脚本 / 数据文件不在内联块里
    const text = m[2] || "";
    if (!text.trim()) continue;
    chunks.push({ text, base: m.index + m[0].indexOf(">") + 1 });
  }
  return chunks;
}

// 逐行判定注释（跨行块注释用状态机，只在行首/行尾嗅探，不解析 JS 语法）
export function commentLines(text) {
  const lines = text.split("\n");
  const flags = new Array(lines.length).fill(false);
  let inBlock = false;
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (inBlock) {
      flags[i] = true;
      if (t.indexOf("*/") >= 0) inBlock = false;
      continue;
    }
    if (t.startsWith("//")) { flags[i] = true; continue; }
    if (t.startsWith("/*")) {
      flags[i] = true;
      if (t.indexOf("*/") < 0) inBlock = true;
      continue;
    }
  }
  return flags;
}

const RE = {
  b1: /chrCN\([^)]*\)\s*[!=]==\s*"([^"]*)"/g,
  b2: /_cnE\s*===\s*"([^"]*)"/g,
  b3: /\.find\(\s*function[^;]*?chrCN\([^)]*\)\s*===\s*"([^"]*)"/g,
  b4: /axisChrs\.has\("([^"]*)"/g,
  n1: /_mech\.get\("([^"]+)"\)/g,
  n2: /\b(?:xinKey|xinName|xinChain|suoKey|suoName|suoChain)\b/g,
};

const LABEL = {
  b1: "按角色名机制分支", b2: "额外命中族", b3: "角色查找族", b4: "轴角色硬编码",
  n1: "数据键只读视图", n2: "槽位派生常量",
};

export function scanRoleBranches(html) {
  const chunks = extractScripts(html);
  const acc = {};
  for (const key of Object.keys(RE)) acc[key] = { code: [], raw: [] };

  // 行号换算：script 块 base + 块内行号 → 原文行号
  const chunkLines = [];
  for (const ch of chunks) chunkLines.push({ base: ch.base, starts: (() => {
    const s = [ch.base];
    for (let i = 0; i < ch.text.length; i++) if (ch.text.charCodeAt(i) === 10) s.push(ch.base + i + 1);
    return s;
  })() });

  for (const ch of chunks) {
    const flags = commentLines(ch.text);
    const lines = ch.text.split("\n");
    const starts = [];
    let off = 0;
    for (let i = 0; i < lines.length; i++) { starts.push(off); off += lines[i].length + 1; }
    for (const [key, re] of Object.entries(RE)) {
      for (const line of lines) { void line; }
      let m;
      re.lastIndex = 0;
      while ((m = re.exec(ch.text))) {
        // 命中位置 → 块内行号（行起点二分）
        let lo = 0, hi = starts.length - 1, ln = 0;
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          if (starts[mid] <= m.index) { ln = mid; lo = mid + 1; } else hi = mid - 1;
        }
        const rec = { name: m[1] === undefined ? "" : m[1], at: ch.base + m.index, ln: ln };
        acc[key].raw.push(rec);
        if (!flags[ln]) acc[key].code.push(rec);
      }
    }
  }

  const out = {};
  for (const key of Object.keys(RE)) {
    out[key] = {
      code: acc[key].code,
      raw: acc[key].raw,
      names: [...new Set(acc[key].code.map(x => x.name).filter(Boolean))],
    };
  }
  const lines = html.split("\n");
  const lineOf = (at) => html.slice(0, at).split("\n").length;
  const commentOnly = [];
  for (const key of ["b1", "b2", "b3", "b4", "n1"]) {
    const codeSet = new Set(out[key].code.map(x => x.at));
    for (const h of out[key].raw) {
      if (codeSet.has(h.at)) continue;
      const ln = lineOf(h.at);
      commentOnly.push({ key, name: h.name, line: ln, text: (lines[ln - 1] || "").trim().slice(0, 130) });
    }
  }
  out.commentOnly = commentOnly;
  out.branchTotal = out.b1.code.length + out.b2.code.length + out.b3.code.length + out.b4.code.length;
  out.scripts = chunks.length;
  out.lineOf = lineOf;
  out.chunkLines = chunkLines;
  return out;
}

export function formatScan(s) {
  const row = (key) => {
    const o = s[key];
    const notes = key === "n1" ? "  不是分支（读 DATA_STATES 的键）"
      : key === "n2" ? "  不是分支（owner 在 DATA_BRIDGES.slots）" : "";
    return `  [${key.toUpperCase()}]  ${LABEL[key].padEnd(18, " ")} ${String(o.code.length).padStart(3)} 处（原始文本 ${String(o.raw.length).padStart(3)}）`
      + (o.names.length ? `  名字：${o.names.join("、")}` : "") + notes;
  };
  return ["b1", "b2", "b3", "b4", "n1", "n2"].map(row).join("\n");
}
