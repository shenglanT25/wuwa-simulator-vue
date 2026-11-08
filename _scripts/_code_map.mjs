import fs from 'node:fs';
const file = fs.readdirSync('.').find(f => f.endsWith('.html'));
const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
const out = [];
out.push(`TOTAL ${lines.length}`);
const defs = {
  'skillDef': /function skillDef\s*\(/,
  'echoBonus': /function echoBonus\s*\(/,
  'weaponResoBuffs': /function weaponResoBuffs\s*\(/,
  'Engine.Buff.isActive': /Engine\.Buff\.isActive\s*=\s*function/,
  'Engine.Damage.hit': /Engine\.Damage\.hit\s*=\s*function/,
  'TL.preloadBuffs': /TL\.preloadBuffs\s*=\s*function/,
  'TL.triggerBuffs': /TL\.triggerBuffs\s*=\s*function/,
  'TL.dotStep': /TL\.dotStep\s*=\s*function/,
  'TL.harmStep': /TL\.harmStep\s*=\s*function/,
  'TL.applyEffects': /TL\.applyEffects\s*=\s*function/,
  'TL.record': /TL\.record\s*=\s*function/,
  'runSimulation': /function runSimulation\s*\(/,
  'currentAxis': /function currentAxis\s*\(/,
  'recalc': /function recalc\s*\(/,
  'hitOfAxisRow': /function hitOfAxisRow\s*\(/,
  'renderAxisTable': /function renderAxisTable\s*\(/,
  'renderCum': /function renderCum\s*\(/,
  'renderBuffStrip': /function renderBuffStrip\s*\(/,
  'renderHarmPanel': /function renderHarmPanel\s*\(/,
  'openRowDiag': /function openRowDiag\s*\(/,
  'closeRowDiag': /function closeRowDiag\s*\(/,
  'modeOfChr': /function modeOfChr\s*\(/,
  'setMode': /function setMode\s*\(/,
  'cycleMode': /function cycleMode\s*\(/,
  'modeBadgeHtml': /function modeBadgeHtml\s*\(/,
  'manualHintFor': /function manualHintFor\s*\(/,
  'ensureChar': /function ensureChar\s*\(/,
  'applyPlan': /function applyPlan\s*\(/,
  'saveState': /function saveState\s*\(/,
  'loadState': /function loadState\s*\(/,
  'CHAR_MODES': /const CHAR_MODES\s*=/,
  'MANUAL_HINTS': /const MANUAL_HINTS\s*=/,
  'BUFFS': /const BUFFS\s*=/,
  'SKILLS': /const SKILLS\s*=/,
  'ECHO_CONFIG': /const ECHO_CONFIG\s*=/,
  'TEAM': /const TEAM\s*=/,
  'axisState': /let axisState\s*=|const axisState\s*=/,
  'LAST_RES': /let LAST_RES\s*=|var LAST_RES\s*=|const LAST_RES\s*=/,
  'HARM_GAUGE': /const HARM_GAUGE\s*=/,
  'MONING': /const MONING\s*=/,
  'ZANFEI_PASSIVE': /const ZANFEI_PASSIVE\s*=/,
  'DUET': /const DUET\s*=/,
  'Engine.Harm': /Engine\.Harm\s*=/,
};
for (const [n, re] of Object.entries(defs)) {
  let idx = -1;
  for (let i = 0; i < lines.length; i++) { if (re.test(lines[i])) { idx = i; break; } }
  out.push(`${n}\t${idx + 1}`);
}
for (const s of [/^<style>/, /^<\/style>/, /^<script>/, /^<\/script>/, /一、数据层/, /二、计算引擎/, /三、渲染层/]) {
  let idx = lines.findIndex(l => s.test(l));
  out.push(`${s}\t${idx + 1}`);
}
fs.writeFileSync('_scripts/_code_map.txt', out.join('\n'), 'utf8');
console.log(out.join('\n'));
