import fs from 'node:fs';
const file = fs.readdirSync('.').find(f => f.endsWith('.html'));
const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
for (let i = 3600; i < 4750; i++) {
  const l = lines[i];
  if (/^\s{4}function\s+[A-Za-z_$]/.test(l) || /^\s{4}\/\/ ={10,}/.test(l)) console.log(`${i + 1}\t${l.trim().slice(0,120)}`);
}
