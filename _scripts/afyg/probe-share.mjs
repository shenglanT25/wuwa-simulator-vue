// 探查椰果工坊（GitHub Issues 版）里到底有没有「人工审核过的轴」
const API = 'https://api.github.com';

async function j(url) {
  const r = await fetch(url, {
    headers: { accept: 'application/vnd.github+json', 'user-agent': 'afyg-probe' },
    signal: AbortSignal.timeout(30000)
  });
  if (!r.ok) throw new Error(`${url} → HTTP ${r.status}`);
  return r.json();
}

const repo = process.argv[2] || 'CoconutToolBox/wuwa-afyg-share-github';
try {
  const info = await j(`${API}/repos/${repo}`);
  console.log(`repo ${repo}: open_issues=${info.open_issues_count} default=${info.default_branch}`);
} catch (e) {
  console.log('repo info FAILED:', e.message);
  process.exit(0);
}

const issues = await j(`${API}/repos/${repo}/issues?state=all&per_page=10&sort=created&direction=desc`);
console.log(`取到 ${issues.length} 条 issue`);
for (const it of issues) {
  const labels = (it.labels || []).map((l) => (typeof l === 'string' ? l : l.name)).join(',');
  console.log(`  #${it.number} [${it.state}] ${String(it.title).slice(0, 60)}  labels=${labels}  comments=${it.comments}`);
}
if (issues[0]) {
  const body = issues[0].body || '';
  console.log('\n--- 第一条 issue 正文前 1200 字 ---');
  console.log(body.slice(0, 1200));
  console.log('\n--- 附件/链接 ---');
  console.log((body.match(/https?:\/\/\S+/g) || []).slice(0, 10).join('\n'));
}
