import fs from 'node:fs';

const html = fs.readFileSync('C:/001STAR/鸣朝伤害模拟器2/_tmp/wutherin/1508.html', 'utf8');
const un = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
const keys = new Map();
for (const m of un.matchAll(/"([A-Za-z][A-Za-z0-9_]{2,40})"\s*:/g)) {
  keys.set(m[1], (keys.get(m[1]) || 0) + 1);
}
const interesting = [...keys.entries()].filter(([k]) =>
  /energy|concerto|ratio|efficien|con$|^con/i.test(k)
);
console.log('interesting keys:');
for (const [k, n] of interesting.sort((a, b) => b[1] - a[1])) console.log(k, n);

console.log('\nall keys sample:');
console.log([...keys.keys()].slice(0, 120).join(', '));
