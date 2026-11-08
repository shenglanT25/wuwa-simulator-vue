const API = 'https://api.github.com';
const j = async (u) => {
  const r = await fetch(u, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'probe' }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`${u} → ${r.status}`);
  return r.json();
};

// 1) 那条 project issue 的正文与附件
const issue = await j(`${API}/repos/CoconutToolBox/wuwa-afyg-share-github/issues/3`);
console.log(`#3 ${issue.title}`);
console.log('body 前 800 字:', (issue.body || '').slice(0, 800));
const comments = await j(`${API}/repos/CoconutToolBox/wuwa-afyg-share-github/issues/3/comments`);
for (const c of comments) console.log('  comment:', (c.body || '').slice(0, 400));

// 2) Supabase 版分享站仓库：找 API 端点 / 表结构
const share = await j(`${API}/repos/d4rkOfficial/wuwa-afyg-share`);
console.log(`\nshare repo: ${share.description} stars=${share.stargazers_count}`);
const tree = await j(`${API}/repos/d4rkOfficial/wuwa-afyg-share/git/trees/${share.default_branch}?recursive=1`);
const paths = tree.tree.map((t) => t.path);
console.log('文件数', paths.length);
console.log(paths.filter((p) => /(supabase|api|sql|migration|schema)/i.test(p)).slice(0, 40).join('\n'));
