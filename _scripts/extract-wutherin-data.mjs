import fs from 'node:fs';

function extractObject(s, start) {
  // start points at '{'
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < s.length; i++) {
    const ch = s[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') { inStr = true; continue; }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return s.slice(start, i + 1);
    }
  }
  return null;
}

const file = process.argv[2];
const html = fs.readFileSync(file, 'utf8');
const un = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
let pos = 0, n = 0;
while ((pos = un.indexOf('"Damage":', pos)) >= 0) {
  const brace = un.indexOf('{', pos);
  const objText = extractObject(un, brace);
  if (!objText) { console.log('no object at', pos); break; }
  let obj;
  try { obj = JSON.parse(objText); } catch (e) { console.log('parse fail', e.message, objText.slice(0, 200)); break; }
  const keys = Object.keys(obj);
  console.log(`\n=== Damage object ${n} (${keys.length} entries) ===`);
  for (const k of keys.slice(0, 6)) {
    const v = obj[k];
    const lv10 = Array.isArray(v.RateLv) ? v.RateLv[9] : null;
    console.log(k, '| Type=', v.Type, '| Element=', v.Element, '| Lv10=', lv10, '| Energy=', v.Energy, '| SmashType=', v.SmashType, '| ToughLv=', v.ToughLv);
  }
  n++;
  pos = brace + objText.length;
}
console.log('\nobjects:', n);
