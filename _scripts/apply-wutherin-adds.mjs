import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const WS = 'C:/001STAR/鸣朝伤害模拟器2/';
const FILE = WS + 'data/角色-技能.js';
const data = JSON.parse(fs.readFileSync(WS + '_tmp/wutherin-concerto.json', 'utf8'));
const apply = process.argv.includes('--apply');

function loadDB() {
  const g = { window: {} }; g.window = g; vm.createContext(g);
  vm.runInContext(fs.readFileSync(FILE, 'utf8'), g, { filename: 'db.js' });
  return g.DATA_SKILLS_DB;
}
const db = loadDB();
let changed = 0;
for (const [char, rec] of Object.entries(data.chars)) {
  for (const [code, s] of Object.entries(rec.skills)) {
    if (s.action !== 'add') continue;
    const ws = (db[char] || []).find(x => x.code === code);
    if (!ws) continue;
    ws.energy = Object.assign({}, ws.energy || {}, { concerto: s.new });
    changed++;
    console.log('add', char, code, s.name, s.new);
  }
}
console.log('mode', apply ? 'APPLY' : 'DRY-RUN', 'changes', changed);
if (!apply) process.exit(0);

const ts = new Date().toISOString().replace(/[:.]/g, '-');
const backup = WS + '_backup/data历史/角色-技能.js.bak-v201-wutherin-add-' + ts;
fs.mkdirSync(path.dirname(backup), { recursive: true });
fs.copyFileSync(FILE, backup);
const lines = fs.readFileSync(FILE, 'utf8').split(/\r?\n/);
if (!lines[1] || !lines[1].startsWith('window.DATA_SKILLS_DB = ')) { console.error('bad structure'); process.exit(1); }
lines[1] = 'window.DATA_SKILLS_DB = ' + JSON.stringify(db) + ';';
fs.writeFileSync(FILE, lines.join('\n'), 'utf8');
const db2 = loadDB();
let n = 0, c = 0;
for (const k in db2) for (const s of db2[k]) { n++; if (s.energy && s.energy.concerto != null) c++; }
console.log('reloaded', n, 'with concerto', c, 'backup', backup);
