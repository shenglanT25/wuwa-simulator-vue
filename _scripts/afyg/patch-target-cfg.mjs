// 把「目标（敌人）」配置接进 save/load/boot/导航（一次性补丁脚本）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 2026-11-08：工作区已迁到 C:\002START，路径改为按本文件位置自推导（_scripts/afyg 往上两级），搬盘不用再改
const WS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const p = WS + '/鸣潮伤害模拟器.html';
let s = fs.readFileSync(p, 'utf8');
const rep = (a, b, tag) => {
  if (!s.includes(a)) { console.log('MISS', tag); return; }
  s = s.split(a).join(b);
  console.log('OK  ', tag);
};

rep(
  'HG: { max: HARM_GAUGE.max, gain: HARM_GAUGE.gain, lockout: HARM_GAUGE.lockout }',
  'HG: { max: HARM_GAUGE.max, gain: HARM_GAUGE.gain, lockout: HARM_GAUGE.lockout },\n            TARGET: TARGET_CFG',
  'saveState'
);

rep(
  'if (d.HG) harmGaugeRestore(d.HG);            // 偏谐值槽参数（v217 起保存）',
  [
    'if (d.HG) harmGaugeRestore(d.HG);            // 偏谐值槽参数（v217 起保存）',
    '        if (d.TARGET && typeof d.TARGET === "object") {   // 目标（敌人）配置（v351 起保存；旧档没有则用默认）',
    '          const _bd = targetDefaults();',
    '          TARGET_CFG = {',
    '            level: Number(d.TARGET.level) > 0 ? Number(d.TARGET.level) : _bd.level,',
    '            defense: (d.TARGET.defense == null || !isFinite(Number(d.TARGET.defense))) ? _bd.defense : Number(d.TARGET.defense),',
    '            dmgReduction: isFinite(Number(d.TARGET.dmgReduction)) ? Number(d.TARGET.dmgReduction) : 0,',
    '            resist: Object.assign({}, _bd.resist, d.TARGET.resist || {})',
    '          };',
    '        }',
  ].join('\n'),
  'loadState'
);

rep('restoreCritMode(); recalc();', 'restoreCritMode(); renderTargetPanel(); recalc();', 'loadState-recalc');

rep(
  'if (!loadState()) loadDefaultAxis();\n    BOOTED = true;',
  'if (!loadState()) loadDefaultAxis();\n    if (typeof renderTargetPanel === "function") renderTargetPanel();\n    BOOTED = true;',
  'boot'
);

rep(
  '{ id: "secEcho", t: "声骸配置", d: "主副词条" },',
  '{ id: "secTarget", t: "目标（敌人）", d: "等级·抗性·免伤" },\n          { id: "secEcho", t: "声骸配置", d: "主副词条" },',
  'nav'
);

fs.writeFileSync(p, s, 'utf8');
console.log('written');
