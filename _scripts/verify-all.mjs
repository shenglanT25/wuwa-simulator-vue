#!/usr/bin/env node
// ============================================================================
// verify-all.mjs —— 一键验收闸（v490 · 26 号 §4.93 / D316~D318）
//
//   背景（省 token 纪律 v489 · AGENTS「省 token 纪律」）：每批收尾要手动跑 15+ 次工具，
//   每次输出都灌进会话上下文 ⇒ 一批活 400+ 次模型调用。本脚本把**确定性闸**收成一条命令，
//   终端只吐一页摘要（+ 失败上下文），明细全量落盘 `_work\verify\<tag>\*.log`。
//
//   ⚠ 边界（它**不能**替代的东西，写在最前面免得被当成「验收全了」）：
//     ① **反向自证 / 探针**（要改坏文件的交互式验证）—— 本脚本只跑现成命令，一个字都不改；
//     ② **沙箱档 test-engine**（要独立受限令牌子会话）—— 本脚本固定输出 [SKIP] 并声明「跳过≠通过」；
//     ③ **人工判读**（落区/主语/层数语义这类闸吃不到的）—— 本脚本只报闸的结论，不新造判据。
//
//   跑法：
//     node _scripts\verify-all.mjs [--tag v490] [--only baseline-run,test-engine] [--quiet]
//                                  [--json] [--metrics] [--final] [--vs-archive <存档>] [--intent-diff <登记.json>]
//                                  [--timeout 600]
//     --tag          明细目录名（默认 <YYYYMMDD-HHmmss>）
//     --only         只跑指定闸（逗号分隔，调试用；名字见下方 GATES）
//     --quiet        终端只输出最后一行汇总
//     --json         另存 `_work\verify\<tag>\summary.json`（机器可读，给未来机械判定留口子）
//     --metrics      另存 `_work\verify\<tag>\metrics.json`（M1~M5；缺失写 null）
//     --final        正式验收模式；不得与 --only 同用（同时给则 exit 2）
//     --vs-archive   指定存档；不传则自动找 `_backup\**\fp-archive-*.json` 里 mtime 最新的那个
//     --intent-diff  （可选）把有意的差异登记文件转给 `migrate-fingerprint --intent-diff`；
//                     **这是被测工具自己的归因机制**，本脚本不新造白名单，登记内容与被测工具逐字同一份
//     --timeout      每道闸的单闸超时（秒，默认 600），超时标 [TIMEOUT] 并判 FAIL
//
//   判定规则**写死**（改规则 = 改判据，必须走 26 号台账 + 反向自证，不许为了让结果变绿放宽）：
//     1 fingerprint        exit 0 且 stdout「差异 0 行」
//     2 vs-archive         「差异行 N（登记 R / 未登记 U）」+「硬失败 H」⇒
//                          N==0 ⇒ PASS；N>0 但 **U==0 且 H==0** ⇒ PASS（标注「已归因 N 行」）；否则 FAIL
//                          ★ 「凭什么知道已归因」= 这行是**被测工具自己**打印的归因结论：
//                            `登记 R` 只能来自 `--intent-diff` 登记文件里逐条命中的行，`未登记 U`
//                            = N − R，`硬失败 H` 含 ROW_DIFF/CUM_DIFF/结构差与「登记未命中」。
//                            所以 U==0 && H==0 ⇔ 工具自己的 `archiveResult.ok === true` ⇔ 它的退出码 0。
//                            **解析不出这行 ⇒ 不判 PASS**（降级 [WARN]，需人工确认），绝不瞎猜。
//     3 baseline-run       「汇总：P/T 通过」P==T、exit 0；且「闸0」存在且 ✓；且「闸2」19/19
//     4 test-engine        stdout「全部通过 (N 项)」+ exit 0（**完全访问档**的命令；沙箱档另起子会话）
//     5 schema-check       H=0（W 只记录不判红）
//     6 audit-duplicates   ⑥=0 且 ⑦=0
//     7 audit-role-branches --strict  exit 0
//     8 phase-fields       exit 0 且「踩点 0 条」
//     9 domtest            9/9 支且 exit 0（`_vendor\domtest\run-all.mjs`）
//     ＋ test-engine@sandbox  固定 [SKIP] 行（不进 9 项统计；跳过≠通过）
//
//   本脚本**不修改任何项目文件**：只跑现成命令，只往 `_work\verify\<tag>\` 写日志与 summary.json。
// ============================================================================

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ---------------------------------------------------------------- 路径与参数
// 按脚本位置自推导项目根（AGENTS 规矩：不许写死盘符）
const HERE = path.dirname(fileURLToPath(import.meta.url));
const WS = path.resolve(HERE, "..");

function argOf(name, def) {
  const i = process.argv.indexOf(name);
  if (i < 0) return def;
  const v = process.argv[i + 1];
  return v && !v.startsWith("--") ? v : def;
}
const hasFlag = (name) => process.argv.includes(name);

const QUIET = hasFlag("--quiet");
const AS_JSON = hasFlag("--json");
const METRICS = hasFlag("--metrics");
const FINAL = hasFlag("--final");
const ONLY = argOf("--only", null);
if (FINAL && ONLY) {
  console.error("--final 不能与 --only 同用；正式验收必须跑完整九闸。");
  process.exit(finalOnlyExitCode(FINAL, ONLY));
}
const VS_ARCHIVE_ARG = argOf("--vs-archive", null);
const INTENT_FILE = argOf("--intent-diff", null);
const TIMEOUT_SEC = Number(argOf("--timeout", "600")) || 600;
const TIMEOUT_MS = TIMEOUT_SEC * 1000;

function stamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}
function human(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
const TAG = String(argOf("--tag", stamp()));
const OUTDIR = path.join(WS, "_work", "verify", TAG);
const relOf = (abs) => path.relative(WS, abs).split(path.sep).join("\\");
const absOf = (p) => (path.isAbsolute(p) ? p : path.join(WS, p));

// ---------------------------------------------------------------- 存档自动定位
// 规则（写死）：`_backup\**\fp-archive-*.json` 里 mtime 最新的那个。
//   为什么按 mtime 而不是按 tag/git：存档文件名带的是**上一次** HEAD 的短 sha（`fp-archive-814d081`），
//   而 `_backup\<批名>\pre\` 的语义是「本批改动**之前**拍的快照」⇒ 「最新」= 最近一次改动前的状态，
//   这正是 `--vs-archive` 想比的基线。⚠ 若忘记在改动前拍存档，本闸会把「本批的真实数字差」判红 ——
//   那不是误报（D317），补法是拿 `--intent-diff` 登记归因或重拍存档，**不是**放宽本闸。
function newestArchive() {
  const root = path.join(WS, "_backup");
  const hits = [];
  const walk = (dir) => {
    let ents = [];
    try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/^fp-archive-.*\.json$/i.test(e.name)) {
        try { hits.push({ p, m: fs.statSync(p).mtimeMs }); } catch { /* 读不到就跳过 */ }
      }
    }
  };
  walk(root);
  hits.sort((a, b) => b.m - a.m);
  return hits.length ? hits[0].p : null;
}

const ARCHIVE = VS_ARCHIVE_ARG ? absOf(VS_ARCHIVE_ARG) : newestArchive();
const ARCHIVE_SRC = VS_ARCHIVE_ARG ? "--vs-archive 指定" : "自动取 _backup 里 mtime 最新";

// ---------------------------------------------------------------- 闸定义
// 每道闸：name / args / log 名 / 判定函数 / 失败锚点正则（打失败上下文用）
// judge({code, out, timedOut}) ⇒ {status: "PASS"|"FAIL"|"SKIP"|"WARN", detail, why?}
const num = (s) => Number(s);
const GATES = [
  {
    name: "fingerprint", log: "fingerprint.log", failRe: /✗|❌|不等价|差异 [1-9]/,
    args: ["_scripts/migrate-fingerprint.mjs"],
    judge({ code, out }) {
      const m = /合计：命中 (\d+) 行[^\n]*差异 (\d+) 行/.exec(out);
      if (!m) return { status: "FAIL", detail: `exit ${code}`, why: "输出里没有「合计：命中 N 行…差异 M 行」—— 工具没跑完/输出被截断" };
      const rows = num(m[1]), diff = num(m[2]);
      const detail = `${rows} 行 / 差异 ${diff} / exit ${code}`;
      if (code !== 0) return { status: "FAIL", detail, why: `退出码 ${code} 非 0` };
      if (diff !== 0) return { status: "FAIL", detail, why: `差异 ${diff} 行非 0（legacy on/off 不等价）` };
      return { status: "PASS", detail };
    },
  },
  {
    name: "vs-archive", log: "vs-archive.log", failRe: /✗ \[|不等价/,
    args: ARCHIVE ? ["_scripts/migrate-fingerprint.mjs", "--vs-archive", ARCHIVE, ...(INTENT_FILE ? ["--intent-diff", absOf(INTENT_FILE)] : [])] : null,
    judge({ code, out }) {
      // 三件必须能解析出来：差异行 N / 登记 R / 未登记 U / 硬失败 H
      const m = /结果：[^\n]*差异行 (\d+)（登记 (\d+) \/ 未登记 (\d+)）[^\n]*硬失败 (\d+)/.exec(out);
      if (!m) {
        return {
          status: "WARN", detail: `exit ${code}｜结果行解析不出`,
          why: "读不到「结果：… 差异行 N（登记 R / 未登记 U）… 硬失败 H」——**无法可靠判定是否已归因**，按规矩降级确认，不判 PASS（存档可能是异构 schema/工具中途崩）",
        };
      }
      const diff = num(m[1]), reg = num(m[2]), unreg = num(m[3]), hard = num(m[4]);
      let detail = `差异 ${diff} 行（登记 ${reg} / 未登记 ${unreg}）/ 硬失败 ${hard} / exit ${code}`;
      let why = "";
      // 结果行必须自洽：未登记 = 差异 − 登记（工具自己就是这么算的，见 archive.mjs summarize）
      if (diff - reg !== unreg) {
        return { status: "WARN", detail: `差异 ${diff}（登记 ${reg} / 未登记 ${unreg}）/ 硬失败 ${hard} / exit ${code}`, why: "结果行自相矛盾（N ≠ R+U）—— 需人工确认" };
      }
      if (diff === 0) {
        detail = `差异 0 / exit ${code}`;
        if (hard > 0) return { status: "FAIL", detail, why: `差异 0 但有 ${hard} 条硬失败（结构/读档问题）` };
        if (code !== 0) return { status: "FAIL", detail, why: `差异 0 但退出码 ${code} 非 0（工具状态矛盾，需看日志）` };
        return { status: "PASS", detail };
      }
      detail = `差异 ${diff} 行（登记 ${reg} / 未登记 ${unreg}）/ 硬失败 ${hard} / exit ${code}`;
      if (unreg === 0 && hard === 0) return { status: "PASS", detail: `差异 ${diff} 行 / 已归因 ${reg} 行 / 硬失败 0 / exit ${code}` };
      why = `未登记差异 ${unreg} 行`;
      if (hard > 0) why += ` / 硬失败 ${hard} 条`;
      return { status: "FAIL", detail, why };
    },
  },
  {
    name: "baseline-run", log: "baseline-run.log", failRe: /✗|漂移|不同步|有漂移/,
    args: ["_scripts/baseline-run.mjs"],
    judge({ code, out }) {
      const m = /汇总：(\d+)\/(\d+) 通过/.exec(out);
      // 闸0：必须**存在**且是 ✓ 那一支（✗ 会明确写「装载完整性】✗」）
      const g0ok = /【闸0 · 装载完整性】✓/.test(out);
      const g0bad = /【闸0 · 装载完整性】✗/.test(out);
      // 闸2：取「【闸2 · 反向自证】（N 类」的 N，再数后面 [i/N] 行里 ✓ 的条数
      const g2head = /【闸2 · 反向自证】（(\d+) 类/.exec(out);
      let g2ok = 0, g2total = g2head ? num(g2head[1]) : 0;
      if (g2head) {
        const seg = out.slice(out.indexOf("【闸2 · 反向自证】"), (out.indexOf("【闸1b") > 0 ? out.indexOf("【闸1b") : undefined));
        for (const line of seg.split("\n")) if (/^\s*✓ \[(\d+)\/(\d+)\]/.test(line)) g2ok++;
        g2total = num(g2head[1]);
      }
      const pass = m ? num(m[1]) : -1, total = m ? num(m[2]) : -1;
      const detail = `${m ? `${pass}/${total}` : "汇总行缺失"} / exit ${code}｜闸0 ${g0bad ? "✗" : g0ok ? "✓" : "缺"}｜闸2 ${g2ok}/${g2total}`;
      if (!m) return { status: "FAIL", detail, why: "输出里没有「汇总：P/T 通过」" };
      if (pass !== total) return { status: "FAIL", detail, why: `${total - pass} 张卡漂移（P≠T）` };
      if (code !== 0) return { status: "FAIL", detail, why: `退出码 ${code} 非 0` };
      if (!g0ok || g0bad) return { status: "FAIL", detail, why: "闸0（装载完整性）没通过或缺行 —— 卡网可能缩水，通过数不可信" };
      if (g2ok !== 19 || g2total !== 19) return { status: "FAIL", detail, why: `闸2 反向自证 ${g2ok}/${g2total}（要求 19/19 = v592 并行批把 compSoloParts/compSoloBuffIds 也纳入自证；若再扩类数，请同步改这里并补反向自证）` };
      return { status: "PASS", detail };
    },
  },
  {
    name: "test-engine", log: "test-engine.log", failRe: /^\s*FAIL |^失败 \d+ 项/,
    args: ["_scripts/test-engine.mjs"],
    judge({ code, out }) {
      // 工具用的是半角括号：`全部通过 (533 项)`；全角也一并认
      const m = /全部通过 *[（(] *(\d+) *项[)）]/.exec(out);
      const detail = `${m ? num(m[1]) : "?"} 项 / exit ${code}`;
      if (!m) return { status: "FAIL", detail, why: "输出里没有「全部通过 (N 项)」末行" };
      if (code !== 0) return { status: "FAIL", detail, why: `退出码 ${code} 非 0` };
      return { status: "PASS", detail };
    },
  },
  {
    name: "schema-check", log: "schema-check.log", failRe: /\[H\/|硬错误/,
    args: ["_scripts/schema-check.mjs"],
    judge({ code, out }) {
      const groups = [];
      for (const line of out.split("\n")) {
        const m = /^\s*(S\d)：H (\d+) ｜ W (\d+)/.exec(line);
        if (m) groups.push({ g: m[1], h: num(m[2]), w: num(m[3]) });
      }
      if (!groups.length) return { status: "FAIL", detail: `exit ${code}`, why: "输出里没有「S0：H x ｜ W y」分组行" };
      const H = groups.reduce((a, x) => a + x.h, 0);
      const W = groups.reduce((a, x) => a + x.w, 0);
      const wDetail = groups.filter((x) => x.w > 0).map((x) => `${x.g} ${x.w}`).join(" / ") || "0";
      const detail = `H=${H}｜W ${W}（${wDetail}）/ exit ${code}`;
      if (H !== 0) return { status: "FAIL", detail, why: `${H} 条硬错误` };
      if (code !== 0) return { status: "FAIL", detail, why: `H=0 但退出码 ${code} 非 0（--strict 才会因 W 红，本脚本没加 --strict）` };
      return { status: "PASS", detail };
    },
  },
  {
    name: "audit-duplicates", log: "audit-duplicates.log", failRe: /^\s{2}(?!（无）)\S/,
    // ⑥/⑦ 段只列条目、不带 ✗ ⇒ 上下文直接从这两段里挑（别把 ③ 的套装清单当成失败项）
    ctx(text) {
      const out = [];
      for (const mark of ["=== ⑥ zone 未被引擎处理", "=== ⑦ onlySkills/skills 引用不存在的技能 code"]) {
        const at = text.indexOf(mark);
        if (at < 0) continue;
        const body = [];
        for (const line of text.slice(at + mark.length).split("\n").slice(1)) {
          if (/^=== /.test(line) || /^=====/.test(line)) break;   // 下一段 / verify-all 自己的分段标记
          if (line.trim()) body.push(line.trim());
        }
        out.push(`  ▶ ${mark.replace(/^=== /, "").trim()}${body.length === 1 && /（无）/.test(body[0]) ? "：（无）" : `：${body.length} 条`}`);
        if (!(body.length === 1 && /（无）/.test(body[0]))) for (const l of body.slice(0, 6)) out.push(`  │ ${l.slice(0, 300)}`);
      }
      return out;
    },
    args: ["_scripts/audit-duplicates.mjs"],
    judge({ code, out }) {
      // ⑥/⑦ 段没有 exit code 判据，只能数条目：段内除「（无）」以外的非空行 = 命中数
      const count = (mark) => {
        const start = out.indexOf(mark);
        if (start < 0) return null;
        const rest = out.slice(start + mark.length).split("\n").slice(1);
        const body = [];
        for (const line of rest) {
          if (/^=== /.test(line)) break;
          if (!line.trim()) continue;
          body.push(line);
        }
        if (body.length === 1 && /（无）/.test(body[0])) return 0;
        return body.length;
      };
      const n6 = count("=== ⑥ zone 未被引擎处理");
      const n7 = count("=== ⑦ onlySkills/skills 引用不存在的技能 code");
      const detail = `⑥=${n6 === null ? "?" : n6} ｜ ⑦=${n7 === null ? "?" : n7} / exit ${code}`;
      if (n6 === null || n7 === null) return { status: "FAIL", detail, why: "输出里缺 ⑥/⑦ 段" };
      if (n6 !== 0 || n7 !== 0) return { status: "FAIL", detail, why: `⑥=${n6} ⑦=${n7}（要求都为 0）` };
      if (code !== 0) return { status: "FAIL", detail, why: `退出码 ${code} 非 0` };
      return { status: "PASS", detail };
    },
  },
  {
    name: "audit-role-branches", log: "audit-role-branches.log", failRe: /✗|仍有/,
    args: ["_scripts/audit-role-branches.mjs", "--strict"],
    judge({ code, out }) {
      const m = /合计：真分支 (\d+) 处/.exec(out);
      const detail = `真分支 ${m ? num(m[1]) : "?"} 处 / exit ${code}`;
      if (code !== 0) return { status: "FAIL", detail, why: `退出码 ${code} 非 0（--strict：B1~B4 与 N1 都必须为 0）` };
      if (!m) return { status: "FAIL", detail, why: "输出里没有「合计：真分支 N 处」" };
      return { status: "PASS", detail };
    },
  },
  {
    name: "phase-fields", log: "phase-fields.log", failRe: /✗|踩点 [1-9]|RESULT: FAIL/,
    args: ["_scripts/phase-fields.mjs"],
    judge({ code, out }) {
      const m = /RESULT: (PASS|FAIL) —— 踩点 (\d+) 条/.exec(out);
      const detail = `踩点 ${m ? num(m[2]) : "?"} 条 / ${m ? m[1] : "?"} / exit ${code}`;
      if (!m) return { status: "FAIL", detail, why: "输出里没有「RESULT: PASS/FAIL —— 踩点 N 条」" };
      if (code !== 0) return { status: "FAIL", detail, why: `退出码 ${code} 非 0` };
      if (m[1] !== "PASS" || num(m[2]) !== 0) return { status: "FAIL", detail, why: `踩点 ${num(m[2])} 条（要求 0）` };
      return { status: "PASS", detail };
    },
  },
  {
    name: "domtest", log: "domtest.log", failRe: /❌|RESULT: FAIL|失败详情/,
    args: ["_vendor/domtest/run-all.mjs"],
    judge({ code, out }) {
      const m = /跑了 (\d+) ／ (\d+) 支，失败 (\d+) 支/.exec(out);
      const ran = m ? num(m[1]) : -1, total = m ? num(m[2]) : -1, bad = m ? num(m[3]) : -1;
      const detail = `${ran}/${total} 支 / 失败 ${bad} / exit ${code}`;
      if (!m) return { status: "FAIL", detail, why: "输出里没有「跑了 N ／ M 支，失败 K 支」" };
      if (code !== 0) return { status: "FAIL", detail, why: `退出码 ${code} 非 0（失败 ${bad} 支：见日志「失败详情」）` };
      if (total !== 9 || ran !== 9 || bad !== 0) return { status: "FAIL", detail, why: `要求 9/9 支全过（实际跑 ${ran}/${total}、失败 ${bad}）` };
      return { status: "PASS", detail };
    },
  },
];

// ---------------------------------------------------------------- 判定逻辑自证（--selftest）
//   ★ 为什么要有它（113 号 §7「跑绿≠看见」）：闸跑绿只证明「现在这棵树过了」，不证明**判定逻辑本身**
//     能不能判红。「已归因 ⇒ PASS」那条分支在真树上常常**不可达**（内容级登记只覆盖「账本差」，
//     真实数字差结构上不可登记 ⇒ 永远走 FAIL），所以用合成输出直接把每条分支两头都钉住。
//   合成串逐字抄自被测工具的真实打印格式（见各 gate 的 judge 注释与正则）。
//   ★ v495（J-65）：串里的数字**跟着真实量纲走**（当前 60 角色 / 234 段轴 / 4023 行；
//     扩指纹覆盖前是 32 / 125 / 2935）—— 它们是**格式样本**，不参与判定（正则只取值、不比对常量），
//     但写旧数会让后来人误以为「今天还是 32 角色」，所以随真实值同步。
const SELFTEST = [
  ["fingerprint", 0, "合计：命中 4023 行（阈值 |Δ| < 1e-9）｜差异 0 行\n结论：逐位等价 ✅", "PASS"],
  ["fingerprint", 1, "合计：命中 4023 行（阈值 |Δ| < 1e-9）｜差异 3 行\n结论：不等价 ❌", "FAIL"],
  ["fingerprint", 0, "（没有合计行）", "FAIL"],
  ["vs-archive", 0, "  结果：60 角色 / 234 段轴 / 4023 行逐行比对 ｜ 差异行 0（登记 0 / 未登记 0） ｜ 硬失败 0", "PASS"],
  ["vs-archive", 0, "  结果：60 角色 / 234 段轴 / 4023 行逐行比对 ｜ 差异行 8（登记 8 / 未登记 0） ｜ 硬失败 0", "PASS"],
  // ★ 关键一条：退出码非 0 但「全部已归因」 ⇒ 仍判 PASS（判据是**内容**，不是照抄退出码）
  ["vs-archive", 1, "  结果：60 角色 / 234 段轴 / 4023 行逐行比对 ｜ 差异行 8（登记 8 / 未登记 0） ｜ 硬失败 0", "PASS"],
  ["vs-archive", 1, "  结果：60 角色 / 234 段轴 / 4023 行逐行比对 ｜ 差异行 8（登记 0 / 未登记 8） ｜ 硬失败 12", "FAIL"],
  ["vs-archive", 1, "  结果：60 角色 / 234 段轴 / 4023 行逐行比对 ｜ 差异行 8（登记 8 / 未登记 0） ｜ 硬失败 2", "FAIL"],
  ["vs-archive", 1, "读不到/解析不了存档 X（没有结果行）", "WARN"],
  ["baseline-run", 0, "【闸0 · 装载完整性】✓ 60 角色卡 / 319 轴卡\n【闸2 · 反向自证】（19 类，v443…）\n"
    + Array.from({ length: 19 }, (_, i) => `  ✓ [${i + 1}/19] 类${i + 1}`).join("\n")
    + "\n【闸1b · 基线账本三方交叉】✓ 三处逐字相等\n汇总：1140/1140 通过 ｜ 权威(verified) 漂移 0 条\n结论：✓ 全绿（退出码 0）", "PASS"],
  ["baseline-run", 1, "【闸0 · 装载完整性】✓ ok\n【闸2 · 反向自证】（19 类）\n  ✓ [1/19] a\n【闸1b · x\n汇总：1139/1140 通过", "FAIL"],
  ["baseline-run", 0, "【闸0 · 装载完整性】✗ 2 处装载问题\n【闸2 · 反向自证】（19 类）\n  ✓ [1/19] a\n【闸1b · x\n汇总：1140/1140 通过", "FAIL"],
  ["baseline-run", 0, "【闸0 · 装载完整性】✓ ok\n【闸2 · 反向自证】（19 类）\n  ✓ [1/19] a\n  ✗ [18/19] b\n【闸1b · x\n汇总：1140/1140 通过", "FAIL"],
  ["test-engine", 0, "…\n全部通过 (533 项)", "PASS"],
  ["test-engine", 0, "…\n全部通过（533 项）", "PASS"],
  ["test-engine", 1, "\n失败 2 项 / 共 533", "FAIL"],
  ["schema-check", 0, "  S0：H 0 ｜ W 0\n  S3：H 0 ｜ W 73\n  S4：H 0 ｜ W 1\n结论：结构契约通过", "PASS"],
  ["schema-check", 1, "  S0：H 0 ｜ W 0\n  S2：H 2 ｜ W 0\n  S3：H 0 ｜ W 73\n结论：存在 2 条硬错误", "FAIL"],
  ["audit-duplicates", 0, "=== ⑥ zone 未被引擎处理（静默不生效）\n  （无）\n\n=== ⑦ onlySkills/skills 引用不存在的技能 code\n  （无）", "PASS"],
  ["audit-duplicates", 0, "=== ⑥ zone 未被引擎处理（静默不生效）\n  foo: zone=badZ\n\n=== ⑦ onlySkills/skills 引用不存在的技能 code\n  （无）", "FAIL"],
  ["audit-role-branches", 0, "  合计：真分支 0 处（B1~B4）｜不是分支但登记在案：N1 0 处 / N2 0 处\n结论：✓ 清零（B1~B4 = 0）", "PASS"],
  ["audit-role-branches", 1, "  合计：真分支 2 处（B1~B4）\n结论：✗ 仍有 2 处需要处理", "FAIL"],
  ["phase-fields", 0, "RESULT: PASS —— 踩点 0 条（登记例外表 0 条；…）", "PASS"],
  ["phase-fields", 1, "RESULT: FAIL —— 踩点 3 条 / 未登记档位 0 个（…）", "FAIL"],
  ["domtest", 0, "=== 汇总 ===\n跑了 9 ／ 9 支，失败 0 支\nRESULT: PASS", "PASS"],
  ["domtest", 1, "=== 汇总 ===\n跑了 9 ／ 9 支，失败 1 支：check-paths\nRESULT: FAIL", "FAIL"],
];
function runSelftest() {
  let bad = 0;
  console.log("═══ verify-all · 判定逻辑自证（--selftest）════");
  console.log("每条用例 = 合成输出 → 期望状态；判红与判绿两个方向都钉（跑绿≠看见）\n");
  for (const [name, code, out, want] of SELFTEST) {
    const g = GATES.find((x) => x.name === name);
    const v = g.judge({ code, out, timedOut: false });
    const ok = v.status === want;
    if (!ok) bad++;
    console.log(`${ok ? "✓" : "✗"} ${name.padEnd(20)} exit ${String(code).padEnd(3)} 期望 ${want.padEnd(4)} 实得 ${String(v.status).padEnd(4)} ｜ ${String(v.detail || "").slice(0, 90)}`);
  }
  const runnerChecks = [
    ["final+only", finalOnlyExitCode(true, "fingerprint") === 2],
    ["final-full", finalOnlyExitCode(true, null) === 0],
    ["skip-not-pass", (() => { const s = summarizeResults([{ name: "x", status: "SKIP", detail: "spawn EPERM", code: "EPERM" }]); return s.tally.PASS === 0 && s.tally.SKIP === 1 && s.skipLedger[0].countsAsPass === false; })()],
    ["metrics-missing-null", (() => { const m = buildMetrics([{ name: "fingerprint", status: "PASS" }]); return m.M1 === null && m.M2 === null && m.M3 === null && m.M4 === null && m.M5 === null; })()],
  ];
  for (const [name, ok] of runnerChecks) {
    if (!ok) bad++;
    console.log(`${ok ? "✓" : "✗"} ${name.padEnd(20)} runner 期望 PASS 实得 ${ok ? "PASS" : "FAIL"}`);
  }
  const total = SELFTEST.length + runnerChecks.length;
  console.log(`\nRESULT: ${bad ? "FAIL" : "PASS"} —— ${bad} 条判定与期望不符（共 ${total} 条）`);
  process.exit(bad ? 1 : 0);
}
if (hasFlag("--selftest")) runSelftest();

// ---------------------------------------------------------------- 跑一道闸
function runGate(g) {
  const t0 = Date.now();
  if (!g.args) {
    // vs-archive 且没有存档：不跑，标 SKIP（跳过≠通过，摘要里单列）
    return { name: g.name, status: "SKIP", detail: "无存档", why: `没找到 fp-archive-*.json（${ARCHIVE_SRC}）；跑一次 node _scripts\\migrate-fingerprint.mjs --archive-out _backup\\<批名>\\pre\\fp-archive-<版本>.json 就有`, ms: 0, code: null, logRel: null, logAbs: null };
  }
  const r = spawnSync(process.execPath, g.args, {
    cwd: WS,
    timeout: TIMEOUT_MS,
    maxBuffer: 256 * 1024 * 1024,
    encoding: "buffer",
  });
  const ms = Date.now() - t0;
  const out = (r.stdout ? r.stdout.toString("utf8") : "");
  const err = (r.stderr ? r.stderr.toString("utf8") : "");
  const timedOut = !!(r.error && r.error.code === "ETIMEDOUT");
  const code = timedOut ? "TIMEOUT" : r.status === null ? `spawn失败(${r.error ? r.error.code : "?"})` : r.status;

  // 明细全量落盘（stdout 与 stderr 分开标，一行不丢）
  const logAbs = path.join(OUTDIR, g.log);
  fs.mkdirSync(OUTDIR, { recursive: true });
  fs.writeFileSync(logAbs, `===== verify-all · ${g.name} · ${human()} =====\n`
    + `命令：node ${g.args.map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(" ")}\n`
    + `退出码：${code}　用时：${(ms / 1000).toFixed(1)}s\n`
    + `===== STDOUT (${out.length} B) =====\n${out}`
    + `===== STDERR (${err.length} B) =====\n${err}`, "utf8");

  const base = { name: g.name, ms, code, logAbs, logRel: relOf(logAbs), out };
  if (timedOut) {
    return { ...base, status: "TIMEOUT", detail: `超时 ${TIMEOUT_SEC}s`, why: `单闸超时 ${TIMEOUT_SEC}s（--timeout 可调）；这条**不算通过**` };
  }
  const isErr = r.error && r.error.code !== "ETIMEDOUT";
  if (isErr && r.status === null) {
    if (r.error.code === "EPERM") {
      return { ...base, status: "SKIP", detail: "spawn EPERM", why: `子进程被环境拒绝（${r.error.message}）—— 跳过≠通过，须在允许的权限档补验` };
    }
    return { ...base, status: "FAIL", detail: `spawn 失败 ${r.error.code}`, why: `子进程起不来（${r.error.message}）—— 受限令牌沙箱会 EPERM，属环境不属代码；**跳过≠通过**，要判它必须换标准执行环境` };
  }
  const v = g.judge({ code: r.status, out: out + err, timedOut });
  return { ...base, ...v };
}

// ---------------------------------------------------------------- 失败上下文（前后各 3 行）
const CTX = 3;
const MAX_BLOCKS = 3;
function failContext(res, gate) {
  if (!res.logAbs || !fs.existsSync(res.logAbs)) return [];
  const text = fs.readFileSync(res.logAbs, "utf8");
  // 有些闸的失败信息不在「带 ✗ 的行」里（如 audit-duplicates 的 ⑥/⑦ 段只是列条目）⇒ 由闸自己给 ctx()
  if (typeof gate.ctx === "function") return gate.ctx(text);
  // 只看 STDOUT/STDERR 正文，跳过自己写的那行头（免得「退出码：1」被锚点命中）
  const bodyAt = text.indexOf("===== STDOUT");
  const lines = (bodyAt > 0 ? text.slice(bodyAt) : text).split("\n");
  const hits = [];
  for (let i = 0; i < lines.length && hits.length < MAX_BLOCKS; i++) {
    if (!gate.failRe.test(lines[i])) continue;
    // 锚点不要挤在一起（同一段只取第一个）
    if (hits.length && i - hits[hits.length - 1] <= CTX * 2) continue;
    hits.push(i);
  }
  const out = [];
  for (const i of hits) {
    const from = Math.max(0, i - CTX), to = Math.min(lines.length - 1, i + CTX);
    for (let j = from; j <= to; j++) {
      const s = lines[j].replace(/\s+$/, "");
      if (!s.trim()) continue;
      // 已知通过的断言行（test-engine 每项一行、常上千字）不进上下文，只留锚点与真·上下文
      if (j !== i && /^\s*PASS /.test(s)) continue;
      // 自己写的分段标记不算正文
      if (/^===== (STDOUT|STDERR) /.test(s)) continue;
      // 锚点行（真正被判红的行）用 ▶ 标出来，上下文用 ┌/│ —— 免得长行截断后看不出哪一行是元凶
      const mark = j === i ? "▶" : j === from ? "┌" : "│";
      out.push(`  ${mark} ${s.slice(0, 400)}`);
    }
  }
  return out;
}

// ---------------------------------------------------------------- 摘要与指标（可单测）
export function finalOnlyExitCode(final, only) {
  return final && only ? 2 : 0;
}

export function summarizeResults(results) {
  const tally = { PASS: 0, FAIL: 0, SKIP: 0, WARN: 0, TIMEOUT: 0 };
  for (const result of results) tally[result.status] = (tally[result.status] || 0) + 1;
  const failedTotal = tally.FAIL + tally.TIMEOUT;
  const skipLedger = results
    .filter((result) => result.status === "SKIP" || result.code === "EPERM" || /EPERM/.test(result.detail || ""))
    .map((result) => ({
      name: result.name,
      status: result.status,
      code: result.code ?? null,
      reason: result.why || result.detail || "环境能力缺失",
      remediation: "在允许的权限档补验；未补验前不得计为通过",
      countsAsPass: false,
    }));
  return { tally, failedTotal, skipLedger };
}

function parseDrift(result) {
  if (!result || result.status !== "PASS") return null;
  const out = result.out || "";
  const verified = /权威\(verified\) 漂移 (\d+) 条/.exec(out);
  const pending = /未核\(pending\) 漂移 (\d+) 条/.exec(out);
  const exempt = /不适用\(exempt\) (\d+) 条/.exec(out);
  if (!verified || !pending || !exempt) return null;
  return {
    verified: num(verified[1]),
    pending: num(pending[1]),
    exempt: num(exempt[1]),
    total: num(verified[1]) + num(pending[1]),
  };
}

export function buildMetrics(results, { baselineReport = null, activeDocsSavings = null } = {}) {
  const { tally, failedTotal, skipLedger } = summarizeResults(results);
  const fullNine = results.length === 9 && new Set(results.map((result) => result.name)).size === 9;
  const baseline = results.find((result) => result.name === "baseline-run");
  const testEngine = results.find((result) => result.name === "test-engine");
  const testEngineMatch = testEngine ? /全部通过 *[（(] *(\d+) *项[)）]/.exec(testEngine.out || "") : null;
  return {
    schema: "ww-verify-metrics/1",
    M1: fullNine ? {
      passed: tally.PASS,
      total: 9,
      failed: failedTotal,
      skipped: tally.SKIP,
      warnings: tally.WARN,
      passRate: tally.PASS / 9,
    } : null,
    M2: parseDrift(baseline),
    M3: Array.isArray(baselineReport?.selftest) ? baselineReport.selftest.length : null,
    M4: testEngineMatch ? num(testEngineMatch[1]) : null,
    M5: activeDocsSavings,
    skipLedger,
    notes: [
      "缺失或未运行的指标写 null，不按历史值补齐。",
      "M1 仅在完整九闸运行时给出；--only 调试结果不冒充九闸通过率。",
      "M3 只是现有 baseline 报告 selftest 登记数，不证明本批每次改动已完成 ≥2 发反向自证。",
      "SKIP/EPERM 永不计 PASS。",
    ],
  };
}

export function readBaselineReport(root) {
  try {
    const report = JSON.parse(fs.readFileSync(path.join(root, "_scripts", "baseline", "report", "latest.json"), "utf8"));
    return Array.isArray(report.selftest) ? report : null;
  } catch {
    return null;
  }
}

function gitObjectBytes(root, spec) {
  const result = spawnSync("git", ["show", spec], {
    cwd: root,
    encoding: "buffer",
    windowsHide: true,
    maxBuffer: 8 * 1024 * 1024,
  });
  if (result.error) {
    return { bytes: null, error: result.error.code === "ENOBUFS" ? "ENOBUFS：对象超过 8 MiB 读取上限" : `${result.error.code || "ERROR"}：${result.error.message}` };
  }
  if (result.status !== 0) return { bytes: null, error: `git show exit ${result.status}` };
  return { bytes: result.stdout ? result.stdout.length : 0, error: null };
}

export function readActiveDocsSavings(root) {
  try {
    const config = JSON.parse(fs.readFileSync(path.join(root, "_scripts", "agent-text-lint.config.json"), "utf8"));
    if (!Array.isArray(config.activeDocs) || typeof config.sourceBaseSha !== "string" || !config.sourceBaseSha) return null;
    const documents = [];
    let sourceComplete = true;
    let headComplete = true;
    let currentComplete = true;
    for (const rel of config.activeDocs) {
      const currentFile = path.join(root, rel);
      const currentBytes = fs.existsSync(currentFile) ? fs.statSync(currentFile).size : null;
      const source = gitObjectBytes(root, `${config.sourceBaseSha}:${rel}`);
      const head = gitObjectBytes(root, `HEAD:${rel}`);
      const previousBytes = source.bytes;
      const headBytes = head.bytes;
      if (currentBytes == null || previousBytes == null) sourceComplete = false;
      if (currentBytes == null || headBytes == null) headComplete = false;
      if (currentBytes == null) currentComplete = false;
      documents.push({
        file: rel,
        previousBytes,
        headBytes,
        currentBytes,
        previousError: source.error,
        headError: head.error,
        savedBytes: currentBytes == null || previousBytes == null ? null : previousBytes - currentBytes,
        batchSavedBytes: currentBytes == null || headBytes == null ? null : headBytes - currentBytes,
      });
    }
    const sum = (key) => documents.reduce((total, item) => total + item[key], 0);
    const previousActiveDocsBytes = sourceComplete ? sum("previousBytes") : null;
    const activeDocsBytes = currentComplete ? sum("currentBytes") : null;
    const headActiveDocsBytes = headComplete ? sum("headBytes") : null;
    return {
      baseline: config.sourceBaseSha,
      previousActiveDocsBytes,
      activeDocsBytes,
      savedBytes: previousActiveDocsBytes == null || activeDocsBytes == null ? null : previousActiveDocsBytes - activeDocsBytes,
      batchBaseline: "HEAD",
      batchPreviousActiveDocsBytes: headActiveDocsBytes,
      batchSavedBytes: headActiveDocsBytes == null || activeDocsBytes == null ? null : headActiveDocsBytes - activeDocsBytes,
      documents,
    };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- 主流程
function main() {
const t0 = Date.now();
const only = ONLY ? String(ONLY).split(",").map((s) => s.trim()).filter(Boolean) : null;
const ALIAS = {
  fp: "fingerprint", vs: "vs-archive", baseline: "baseline-run", te: "test-engine",
  schema: "schema-check", dup: "audit-duplicates", rb: "audit-role-branches", phase: "phase-fields", dom: "domtest",
};
const selected = GATES.filter((g) => !only || only.includes(g.name) || only.includes(Object.keys(ALIAS).find((k) => ALIAS[k] === g.name)));

if (!QUIET) {
  console.log(`═══ verify-all · ${TAG} · ${human()} ═══`);
  console.log(`项目根：${WS}`);
  console.log(`存档：${ARCHIVE ? relOf(ARCHIVE) : "（无）"}${ARCHIVE ? `　（${ARCHIVE_SRC}）` : ""}`
    + (INTENT_FILE ? `　｜ 归因登记：${relOf(absOf(INTENT_FILE))}` : "")
    + (only ? `　｜ --only ${selected.length} 道` : ""));
  console.log("");
}

const results = [];
for (const g of selected) {
  const res = runGate(g);
  results.push({ ...res, gate: g });
  if (QUIET) continue;
  // 一行结论：[PASS] name  detail
  const pad = g.name.padEnd(21);
  const head = `[${res.status}] ${pad}${res.detail || ""}`;
  if (res.status === "PASS") console.log(head);
  else if (res.status === "SKIP") console.log(`${head}   （跳过≠通过）`);
  else {
    console.log(`${head}${res.why ? `   → ${res.why}` : ""}`);
    if (res.logRel) console.log(`        日志：${res.logRel}`);
    for (const l of failContext(res, g)) console.log(l);
  }
  // test-engine 之后固定打一条沙箱档 SKIP（不进 9 项统计）
  if (g.name === "test-engine" && (!only || only.includes("test-engine"))) {
    console.log(`[SKIP] ${"test-engine@sandbox".padEnd(21)}需独立受限令牌子会话（跳过≠通过）`);
  }
}

// ---------------------------------------------------------------- 汇总
const ms = Date.now() - t0;
const { tally, failedTotal, skipLedger: gateSkipLedger } = summarizeResults(results);
const fixedSkips = [{ name: "test-engine@sandbox", reason: "需独立受限令牌子会话（跳过≠通过）" }];
const skipLedger = [
  ...gateSkipLedger,
  ...fixedSkips.map((item) => ({ ...item, status: "SKIP", code: null, remediation: "由独立受限令牌子会话补验", countsAsPass: false })),
];
const bad = results.filter((r) => r.status === "FAIL" || r.status === "TIMEOUT" || r.status === "WARN");
const summaryLine = `${results.length} 项：${tally.PASS} 通过 / ${failedTotal} 失败 / ${tally.SKIP} 跳过`
  + (tally.WARN ? ` / ${tally.WARN} 需人工确认` : "")
  + `｜skipLedger ${skipLedger.length}`
  + `｜耗时 ${(ms / 1000).toFixed(1)}s`
  + (only ? `｜（--only 只跑 ${results.length} 道）` : "");

const metrics = METRICS ? buildMetrics(results, {
  baselineReport: results.find((result) => result.name === "baseline-run")?.status === "PASS" ? readBaselineReport(WS) : null,
  activeDocsSavings: readActiveDocsSavings(WS),
}) : null;

if (AS_JSON || METRICS) {
  fs.mkdirSync(OUTDIR, { recursive: true });
  if (AS_JSON) {
    const doc = {
      schema: "ww-verify-all/2",
      tag: TAG, at: new Date().toISOString(), ms,
      project: WS,
      archive: ARCHIVE ? relOf(ARCHIVE) : null,
      archiveFrom: ARCHIVE_SRC,
      intentDiff: INTENT_FILE ? relOf(absOf(INTENT_FILE)) : null,
      totals: { items: results.length, ...tally, failedTotal, elapsedMs: ms },
      items: results.map((r) => ({
        name: r.name, status: r.status, detail: r.detail || "", why: r.why || "",
        exitCode: r.code, ms: r.ms, log: r.logRel,
      })),
      fixedSkips,
      skipLedger,
      metricsFile: METRICS ? relOf(path.join(OUTDIR, "metrics.json")) : null,
    };
    fs.writeFileSync(path.join(OUTDIR, "summary.json"), JSON.stringify(doc, null, 1) + "\n", "utf8");
  }
  if (METRICS) fs.writeFileSync(path.join(OUTDIR, "metrics.json"), JSON.stringify(metrics, null, 1) + "\n", "utf8");
}

if (!QUIET) console.log("\n─────────────────────────────");
else if (bad.length) {
  // --quiet 也要能看见失败项（不然「只输出最后一行」会把红藏掉）
  for (const r of bad) console.log(`[${r.status}] ${r.name.padEnd(21)}${r.detail || ""}${r.why ? `   → ${r.why}` : ""}`);
}
console.log(summaryLine);
if (!QUIET) console.log(`明细：${relOf(OUTDIR)}\\*.log${AS_JSON ? "（含 summary.json）" : ""}${METRICS ? "（含 metrics.json）" : ""}`);

process.exit(failedTotal > 0 || tally.WARN > 0 || tally.SKIP > 0 ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) main();