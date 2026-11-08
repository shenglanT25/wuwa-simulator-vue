// 冒烟测试：确认 vendor 进来的 afyg 计算内核能在本地 Node 里跑出正确数字。
// 手工可验算：atk 1000 × 倍率 100% × 暴击期望1.025 × 防御0.48844 × 抗性0.9 ≈ 450.6
import { computeAll } from '../../_vendor/afyg-calc/compute.ts';

const enemy = { type: 'BOSS', defense: 1592, resistances: { 衍射: 10, 热熔: 10 }, dmgReduction: 0 };
const configState = { enemy, characters: [{ echoes: [] }, { echoes: [] }, { echoes: [] }] };
const team = [{ character: '测试角色', weapon: null }];
const charInfoMap = {
  测试角色: { lv90BaseStats: { atk: 1000, hp: 10000, def: 800, tuneBreakBoost: 10 } }
};

const entry = {
  id: 'e1',
  character: '测试角色',
  skillType: '共鸣技能',
  hitName: '测试一击',
  displayName: '测试一击',
  isEffect: false,
  isTuneBreak: false,
  isTuneResponse: false,
  ratioValue: 100,
  ratioUnit: '%',
  damageBaseType: '攻击',
  damageElement: '衍射',
  sourceTimelineBlockId: 'b1',
  hits: 1
};

const out = computeAll([entry], [], {}, { e1: ['衍射伤害'] }, configState, team, charInfoMap, {}, {
  chains: [0, 0, 0],
  refinements: [1, 1, 1]
});

const r = out[0];
console.log('totalDamage      =', r.totalDamage);
console.log('baseValue        =', r.baseValue, r.baseUnit);
console.log('defMulti         =', r.defMulti.toFixed(5));
console.log('resMulti         =', r.resMulti.toFixed(5));
console.log('critAvg(期望)     =', (r.expectedPerHit / r.rawPerHit).toFixed(5));
console.log('非暴击/暴击        =', r.nonCritPerHit, '/', r.critPerHit);
const expect = 1000 * 1 * 1.025 * (1520 / (1592 + 1520)) * 0.9;
console.log('手工验算          =', expect.toFixed(2), '  差 =', (r.totalDamage - expect).toFixed(2));
