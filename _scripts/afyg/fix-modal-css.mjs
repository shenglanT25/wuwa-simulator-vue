// 修复：底部那个 <style> 块丢了 `.modal-mask {` 选择器，
// 导致所有弹窗没有 position:fixed / display:none，被当成普通块堆在页面里（表现为「点开了但看不见」）。
import fs from 'node:fs';

const p = 'C:/001STAR/鸣朝伤害模拟器2/鸣潮伤害模拟器.html';
let s = fs.readFileSync(p, 'utf8');

const bad = '  <style>\n      position: fixed;\n      inset: 0;';
const good = '  <style>\n    /* ★ 2026-11-08 修复：这里原本少了 `.modal-mask {` 选择器（v336 起就坏了），\n'
  + '       导致 .modal-mask 没有 position:fixed / display:none，弹窗被当成普通块堆在页面底部，\n'
  + '       表现就是「点了没反应」。 */\n'
  + '    .modal-mask {\n      position: fixed;\n      inset: 0;';

if (!s.includes(bad)) {
  console.log('MISS 未找到目标片段');
  process.exit(1);
}
s = s.replace(bad, good);
fs.writeFileSync(p, s, 'utf8');
console.log('已补回 .modal-mask 选择器');
