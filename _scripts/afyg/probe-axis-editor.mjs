import { boot } from '../回归探针.mjs';

const { run, errs } = await boot();
console.log('boot errs:', errs.length);

const cases = [
  ['openAxisSkillEditor(0)', 'openAxisSkillEditor(0)'],
  ['openRowDiag(0)', 'openRowDiag(0)'],
  ['openManualModal(0)', 'openManualModal(0)'],
];

for (const [label, expr] of cases) {
  const out = run(`(function(){
    try { applyPlan('plan_jin'); recalc(); ${expr}; return 'OK'; }
    catch (e) { return 'ERR: ' + (e && e.message || e) + ' @ ' + ((e && e.stack || '').split('\\n')[1] || ''); }
  })()`);
  console.log(label.padEnd(24), '→', out);
}
