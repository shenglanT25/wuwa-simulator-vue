import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;

const j = JSON.parse(fs.readFileSync(WS + '_scripts/_appfeng-cache/1505.json', 'utf8'));
for (const sk of j.skill) {
  const rows = (sk.skillInfo || []).filter(x => /回复协奏能量/.test(x.name));
  console.log(sk.id, sk.type, sk.name, '| concerto rows:', rows.length ? rows.map(r => r.array[9]).join(',') : 'none');
}
