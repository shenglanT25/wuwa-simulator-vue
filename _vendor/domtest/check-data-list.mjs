// ============================================================================
// _vendor\domtest\check-data-list.mjs —— 数据清单「三处对齐」机器校验（v438）
//
// 防的是这一类漂移：`data\` 加了新文件 / html 改了 `<script src>` / 引擎的
// `DATA_FILES` 改键，而 `data\_manifest.js` 那本账没跟着改。本目录的六个 DOM 脚本
// 以前各自硬写一份「8 个数据文件」的清单，清单过期 = **静默少加载一张表**（页面不
// 报错，数字照算，只是少了那张表的影响），比直接崩更难查。
//   实测样本：manifest 的 files[] 曾漏登记 `角色-官方面板.js`（v416 起它就已在引擎
//   `DATA_FILES` 里），照「清单读 manifest」去修 domtest 就会永远漏一个文件。
//
// 跑法：node _vendor\domtest\check-data-list.mjs      （退出码 0 = 通过）
// 规则与 KNOWN_GAPS 白名单都在 lib\domtest.mjs 的 auditDataLists() 里（单一实现）。
// ============================================================================

import { auditDataLists, ROOT, DATA_DIR, MANIFEST_PATH, HTML_PATH, KNOWN_GAPS } from './lib/domtest.mjs';

console.log('=== 数据清单对账（磁盘 data\\*.js ↔ _manifest.js ↔ html <script src> ↔ 引擎 DATA_FILES）===');
console.log('项目根:', ROOT);
console.log('html  :', HTML_PATH);
console.log('data  :', DATA_DIR);
console.log('账本  :', MANIFEST_PATH, '\n');

const r = auditDataLists();
console.log(`计数：磁盘 .js ${r.stats.disk} 个 ｜ manifest.files ${r.stats.manifest} 条 ｜ html <script src> ${r.stats.script} 个 ｜ 引擎 DATA_FILES ${r.stats.dataFiles} 键\n`);

for (const it of r.items) {
  console.log(it.level === 'HARD' ? `❌ [${it.code}] ${it.msg}` : `⚠  [${it.code}] ${it.msg}`);
}
if (!r.items.length) console.log('（无任何差异）');

console.log(`\n硬错误 ${r.hard} 条 ｜ 警告 ${r.warn} 条（已知例外白名单 ${KNOWN_GAPS.length} 条）`);
console.log(r.hard ? 'RESULT: FAIL —— 数据清单漂移，先对齐再跑 DOM 回归' : 'RESULT: PASS');
process.exit(r.hard ? 1 : 0);
