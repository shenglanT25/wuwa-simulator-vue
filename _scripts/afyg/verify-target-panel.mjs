// 校验「目标（敌人）」面板能渲染出输入框
import { boot } from '../回归探针.mjs';

const { run, errs } = await boot();
console.log('boot errs:', errs.length);

const out = JSON.parse(run(`(function(){
  renderTargetPanel();
  var el = document.getElementById('targetPanel');
  var html = el.innerHTML || '';
  return JSON.stringify({
    len: html.length,
    inputs: (html.match(/type="number"/g) || []).length,
    hasLevel: html.indexOf("setTargetField('level'") >= 0,
    hasDef: html.indexOf("setTargetField('defense'") >= 0,
    hasRed: html.indexOf("setTargetField('dmgReduction'") >= 0,
    res: (html.match(/setTargetResist/g) || []).length,
    cfg: TARGET_CFG
  });
})()`));

console.log('面板 HTML 长度:', out.len);
console.log('数字输入框:', out.inputs, '（期望 10）');
console.log('等级/防御/免伤字段:', out.hasLevel, out.hasDef, out.hasRed);
console.log('属性抗性输入:', out.res, '（期望 7）');
console.log('默认配置:', JSON.stringify(out.cfg));
