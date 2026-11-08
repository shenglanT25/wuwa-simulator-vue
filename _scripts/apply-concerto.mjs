import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/ 的上一级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + path.sep;
const FILE = WS + 'data/角色-技能.js';
const PLAN = JSON.parse(fs.readFileSync(WS + '_tmp/concerto-merge-plan.json', 'utf8'));
const apply = process.argv.includes('--apply');

function loadDB() {
  const g = { window: {} }; g.window = g; vm.createContext(g);
  vm.runInContext(fs.readFileSync(FILE, 'utf8'), g, { filename: 'db.js' });
  return g.DATA_SKILLS_DB;
}

const db = loadDB();
const placeholdersOnly = process.argv.includes('--placeholders-only');
let changed = 0;
const changedChars = new Set();
for (const p of PLAN.plan) {
  const isPlaceholder = PLAN.charFlags[p.char] != null;
  if (placeholdersOnly && !isPlaceholder) continue;
  if (!placeholdersOnly && isPlaceholder) continue; // leave placeholder chars until explicitly requested
  if (p.action !== 'add' && p.action !== 'replace') continue;
  if (p.new == null) continue;
  const arr = db[p.char];
  const ws = arr && arr.find(x => x.code === p.code);
  if (!ws) continue;
  ws.energy = Object.assign({}, ws.energy || {}, { concerto: p.new, concertoPerHit: p.perHit });
  changed++;
  changedChars.add(p.char);
}

console.log('mode', apply ? 'APPLY' : 'DRY-RUN', '| changes', changed, '| chars', changedChars.size);
if (!apply) {
  console.log('sample:', JSON.stringify(PLAN.plan.find(p => p.action === 'add' && PLAN.charFlags[p.char] == null)));
  process.exit(0);
}

const ts = new Date().toISOString().replace(/[:.]/g, '-');
const backup = WS + '_backup/data历史/角色-技能.js.bak-v197-concerto-add-' + ts;
fs.mkdirSync(path.dirname(backup), { recursive: true });
fs.copyFileSync(FILE, backup);
console.log('backup:', backup);

const text = fs.readFileSync(FILE, 'utf8');
const lines = text.split(/\r?\n/);
if (!lines[1] || !lines[1].startsWith('window.DATA_SKILLS_DB = ')) {
  console.error('unexpected file structure; aborting');
  process.exit(1);
}
lines[1] = 'window.DATA_SKILLS_DB = ' + JSON.stringify(db) + ';';
fs.writeFileSync(FILE, lines.join('\n'), 'utf8');

// verify reload
const db2 = loadDB();
let n = 0, c = 0;
for (const k in db2) for (const s of db2[k]) { n++; if (s.energy && s.energy.concerto != null) c++; }
console.log('reloaded skills', n, 'with concerto', c);
