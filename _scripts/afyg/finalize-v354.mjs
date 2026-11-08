// 收尾：备份 + 记忆 + 重生成报告
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/afyg 往上两级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

fs.copyFileSync(`${WS}/鸣潮伤害模拟器.html`, `${WS}/_backup/v354-modalcss-kalcaro.html`);
fs.copyFileSync(`${WS}/鸣潮伤害模拟器.html`, `${WS}/_backup/LATEST.html`);
console.log('备份 v354 完成');

fs.appendFileSync(`${WS}/_memory/MEMORY.md`, `
### 一.da 2026-11-08 · v354 弹窗 CSS 老 bug + 卡卡罗两条数据修正

**★ 重要：所有弹窗「点了没反应」的真凶（v336 起就存在，不是这轮引入的）**
底部那个 \`<style>\` 块**丢了选择器**：\`<style>\` 下一行直接是 \`position: fixed;\`，原本应是 \`.modal-mask {\`。
后果：\`.modal-mask\` 没有 \`position:fixed\` / \`display:none\`，所有弹窗按普通块**一直堆在页面底部**，
点 ⚙/🔍/✎ 只是加了个 \`open\` 类，肉眼看不出变化 → 表现为「点不开」。
修复：补回 \`.modal-mask {\`。验证：jsdom 里 \`getComputedStyle\` 关闭时 display:none、打开 flex、position:fixed；
且原先的 "Could not parse CSS stylesheet" 报错消失。
**教训：改 CSS 后用 \`_scripts/afyg/scan-style-blocks.mjs\` 扫一遍，找「<style> 后第一行不是选择器」的块。**

**卡卡罗两条（依据 nanoka 官方技能文本）**
1. \`变01\`「幻影蚀刻」596.43% 是**共鸣解放伤害**，\`type\` 由 变奏 → **共鸣解放**（原来的 5 条 diff 里唯一一条真错）。
2. \`延1\`「掠影奇袭」文本「195.98% + 391.96% 攻击」= 一次释放两段都生效，
   \`mult\` 391.96 → **587.94**，\`hits\` [391.96] → **[195.98, 391.96]**（用户口径：算一个技能，显示两段）。
   注：nanoka 表里只列了 195.98，所以 diff 工具会把这条算「我们多一段」——这是**已知且正确**的差异。
备份：\`_backup/v354-modalcss-kalcaro.html\`、\`_backup/角色-技能.js.bak-v353-kalcaro\`。151 项全绿，基线未变。
`, 'utf8');
console.log('MEMORY 已追加');
