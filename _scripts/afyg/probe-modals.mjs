// 探针：直接调用三个「点不开」的入口，看是否抛错
import { boot } from '../回归探针.mjs';

const { run, errs } = await boot();
console.log('boot errs:', errs.length, errs[0] || '');

const cases = [
  ['openManualModal(0)', 'openManualModal(0)'],
  ['openRowDiag(0)', 'openRowDiag(0)'],
  ['editWeaponSource()', 'editWeaponSource()'],
  ['editSetSource()', 'editSetSource()'],
  ['editFirstEchoSource()', 'editFirstEchoSource()'],
];

for (const [label, expr] of cases) {
  const out = run(`(function(){
    try { applyPlan('plan_jin'); recalc(); ${expr}; return 'OK'; }
    catch (e) { return 'ERR: ' + (e && e.message || e) + ' @ ' + (e && e.stack ? e.stack.split('\\n')[1] : ''); }
  })()`);
  console.log(label.padEnd(24), '→', out);
}
