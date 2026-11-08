// 抓 nanoka 上游（经他们本地 dev server 的 API）全部角色数据，落到 _scripts/afyg/nanoka/
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/afyg 往上两级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const BASE = process.env.AFYG_BASE || 'http://127.0.0.1:5178';
const OUT = WS + '/_scripts/afyg/nanoka';
await mkdir(OUT, { recursive: true });

const listRes = await fetch(`${BASE}/api/v1/list/character`, { signal: AbortSignal.timeout(30000) });
if (!listRes.ok) throw new Error(`list ${listRes.status}`);
const list = await listRes.json();
console.log('角色数:', list.length);

let ok = 0;
const fail = [];
for (const c of list) {
  const name = c.name;
  try {
    const r = await fetch(`${BASE}/api/v3/info/character/${encodeURIComponent(name)}`, {
      signal: AbortSignal.timeout(30000)
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const d = await r.json();
    await writeFile(join(OUT, `${name}.json`), JSON.stringify(d), 'utf8');
    ok++;
  } catch (e) {
    fail.push(`${name}: ${e.message}`);
  }
}
console.log('成功', ok, '失败', fail.length);
if (fail.length) console.log(fail.join('\n'));
