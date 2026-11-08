import fs from 'node:fs';

const html = fs.readFileSync('C:/001STAR/鸣朝伤害模拟器2/_tmp/wutherin/1508.html', 'utf8');
const text = html
  .replace(/<script[\s\S]*?<\/script>/g, ' ')
  .replace(/<style[\s\S]*?<\/style>/g, ' ')
  .replace(/<\/(p|div|span|h\d|li|tr|td|th)>/g, '\n')
  .replace(/<br\s*\/?>/g, '\n')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&');
const lines = text.split('\n').map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
console.log('lines', lines.length);
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('回复协奏能量')) {
    console.log('\n### occurrence at line', i);
    console.log(lines.slice(Math.max(0, i - 12), i + 8).map((l, j) => (i - 12 + j) + ': ' + l).join('\n'));
  }
}
