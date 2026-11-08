const ids = ['320000240', '320000040', '320000280', '330000070', '320000070'];
for (const id of ids) {
  try {
    const r = await fetch(`https://wuther.in/zh/monster/${id}/`, { signal: AbortSignal.timeout(30000) });
    if (!r.ok) { console.log(id, 'HTTP', r.status); continue; }
    const html = await r.text();
    const pairs = [];
    const re = /<p class="[^"]*">([^<]{1,40})<\/p>\s*<p class="[^"]*">([^<]{1,40})<\/p>/g;
    let m;
    while ((m = re.exec(html))) pairs.push([m[1].trim(), m[2].trim()]);
    const want = pairs.filter(p => /韧性|失衡|能量上限|质量|生命|攻击|防御/.test(p[1]));
    console.log('\n##', id, 'title', (html.match(/<title>([^<]+)<\/title>/) || [])[1]);
    console.log(want.map(p => p[1] + '=' + p[0]).join(' | '));
  } catch (e) { console.log(id, 'ERR', e.message); }
}
