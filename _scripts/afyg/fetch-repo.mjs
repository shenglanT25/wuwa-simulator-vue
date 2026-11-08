// 用 Node 的 fetch 下载仓库 zip（本机 pwsh/curl 的 schannel 坏了，只有 node 能出网）
import { createWriteStream } from 'node:fs';
import { mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const URL_ZIP = process.argv[2] || 'https://codeload.github.com/d4rkOfficial/wuwa-afyg-tool/zip/refs/heads/main';
const OUT = process.argv[3] || join(process.env.TEMP, 'afyg-repo.zip');

await mkdir(join(OUT, '..'), { recursive: true }).catch(() => {});
await rm(OUT, { force: true });

const res = await fetch(URL_ZIP, { signal: AbortSignal.timeout(180000) });
if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
await pipeline(Readable.fromWeb(res.body), createWriteStream(OUT));
console.log('saved', OUT, res.headers.get('content-length') ?? '?', 'bytes');
