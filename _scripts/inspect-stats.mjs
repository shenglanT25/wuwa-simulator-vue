import fs from 'node:fs';

for (const id of [1505, 1205, 1304, 1508]) {
  const file = `C:/001STAR/鸣朝伤害模拟器2/_tmp/wutherin/${id}.html`;
  if (!fs.existsSync(file)) { console.log(id, 'no file'); continue; }
  const html = fs.readFileSync(file, 'utf8');
  const un = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  for (const key of ['EnergyEfficiency', 'EnergyMax', 'ElementEfficiency']) {
    const i = un.indexOf('"' + key + '"');
    if (i < 0) { console.log(id, key, 'not found'); continue; }
    console.log('\n', id, key, un.slice(i, i + 220));
  }
}
