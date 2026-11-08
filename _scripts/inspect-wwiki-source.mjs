import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;

const html = fs.readFileSync(WS + '_tmp/wutheringwiki/1205.html', 'utf8');
console.log('length', html.length);
console.log('Concerto count', (html.match(/Concerto/gi) || []).length);
console.log('协奏 count', (html.split('协奏').length - 1));

const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
console.log('scripts', scripts.length);
for (const s of scripts) {
  const attrs = s[1];
  const body = s[2].trim();
  if (body.length > 0) {
    console.log('\n--- inline script len', body.length, 'attrs', attrs.slice(0, 120), '---');
    console.log(body.slice(0, 500));
  } else {
    console.log('src', (attrs.match(/src="([^"]+)"/) || [])[1]);
  }
}

for (const term of ['api/', 'fetch(', '.json', 'damage-attribs']) {
  let i = html.indexOf(term);
  console.log('\n###', term, 'at', i);
  if (i >= 0) console.log(html.slice(Math.max(0, i - 300), i + 500).replace(/\s+/g, ' '));
}
