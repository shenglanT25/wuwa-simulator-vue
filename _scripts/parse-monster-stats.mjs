const r = await fetch('https://wuther.in/zh/monster/320000280/', { signal: AbortSignal.timeout(30000) });
const html = await r.text();
const pairs = [];
const re = /<p class="[^"]*">([^<]{1,40})<\/p>\s*<p class="[^"]*">([^<]{1,40})<\/p>/g;
let m;
while ((m = re.exec(html))) pairs.push([m[1].trim(), m[2].trim()]);
console.log('pairs', pairs.length);
const idx = pairs.findIndex(p => p[1].includes('韧性变化'));
console.log('idx', idx);
for (let i = Math.max(0, idx - 8); i < Math.min(pairs.length, idx + 12); i++) {
  console.log(i, JSON.stringify(pairs[i]));
}
