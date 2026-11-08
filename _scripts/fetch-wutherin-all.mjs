import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;
const dir = WS + '_tmp/wutherin';
fs.mkdirSync(dir, { recursive: true });
const list = JSON.parse(fs.readFileSync(WS + '_scripts/_appfeng-cache/_list.json', 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function one(c) {
  const f = `${dir}/${c.id}.html`;
  if (fs.existsSync(f) && fs.statSync(f).size > 10000) return { id: c.id, name: c.name, status: 'cached' };
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch(`https://wuther.in/zh/character/${c.id}/`, { signal: AbortSignal.timeout(30000) });
      if (!r.ok) { if (k === 2) return { id: c.id, name: c.name, status: 'HTTP ' + r.status }; await sleep(700); continue; }
      const t = await r.text();
      if (t.length < 5000) { if (k === 2) return { id: c.id, name: c.name, status: 'short ' + t.length }; await sleep(700); continue; }
      fs.writeFileSync(f, t, 'utf8');
      return { id: c.id, name: c.name, status: 'ok', len: t.length };
    } catch (e) { if (k === 2) return { id: c.id, name: c.name, status: 'ERR ' + e.message }; await sleep(700); }
  }
}

const out = [];
for (let i = 0; i < list.length; i += 2) {
  const batch = list.slice(i, i + 2);
  const res = await Promise.all(batch.map(one));
  out.push(...res);
  console.log(res.map(x => `${x.id} ${x.name} ${x.status}${x.len ? ' ' + x.len : ''}`).join('\n'));
  await sleep(200);
}
fs.writeFileSync(dir + '/_fetch.json', JSON.stringify(out, null, 1), 'utf8');
const by = {};
for (const x of out) { const k = x.status.split(' ')[0]; by[k] = (by[k] || 0) + 1; }
console.log('summary', by);
