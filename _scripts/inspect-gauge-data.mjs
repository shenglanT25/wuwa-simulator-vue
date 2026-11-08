import fs from 'node:fs';

async function inspect(url, label) {
  const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
  const html = await r.text();
  const un = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  const keys = new Map();
  for (const m of un.matchAll(/"([A-Za-z][A-Za-z0-9_]{2,40})"\s*:/g)) keys.set(m[1], (keys.get(m[1]) || 0) + 1);
  const interesting = [...keys.entries()].filter(([k]) => /weak|disson|tough|hard|stagger|break|max|cost|threat|level/i.test(k));
  console.log('\n##', label, 'len', html.length);
  for (const [k, n] of interesting.sort((a, b) => b[1] - a[1])) console.log(k, n);
  for (const term of ['Weakness', 'Dissonance', 'Toughness', 'Hardness', 'Stagger', 'WeaknessMax', 'ToughnessMax']) {
    const i = un.indexOf('"' + term + '"');
    if (i >= 0) console.log('\n###', term, un.slice(i, i + 250));
  }
}

await inspect('https://wuther.in/zh/monster/320000280/', 'monster 320000280');
await inspect('https://wuther.in/zh/character/1508/', 'character 1508');
