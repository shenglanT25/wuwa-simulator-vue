// 扫描所有 <style> 块：找出「第一行不是选择器」的损坏块
import fs from 'node:fs';

const p = 'C:/001STAR/鸣朝伤害模拟器2/鸣潮伤害模拟器.html';
const s = fs.readFileSync(p, 'utf8');
const lines = s.split('\n');

let bad = 0;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].trim() !== '<style>') continue;
  // 找第一条非空行
  let j = i + 1;
  while (j < lines.length && lines[j].trim() === '') j++;
  const first = (lines[j] || '').trim();
  // 选择器形态：不含 ';' 且不以冒号开头；声明形态：形如 `prop: value;`
  const looksDeclaration = /^[-a-z]+\s*:\s*.+;$/.test(first);
  if (looksDeclaration) {
    bad++;
    console.log(`✗ 第 ${i + 1} 行 <style> 后直接是声明（缺选择器）: ${first}`);
    console.log(`    上两行: ${JSON.stringify(lines[i - 2] || '')} / ${JSON.stringify(lines[i - 1] || '')}`);
  }
}
console.log(`\n共 ${bad} 处损坏`);
