/**
 * 双引擎逐段对撞：同一份真实轴 → 我们 Engine.Damage.hit  vs  afyg computeAll
 *
 * 做法：把我们的引擎按真实轴跑一遍，抓每一段命中的
 *   { 技能、倍率、生效 buff 对象、声骸加成、面板 }
 * 然后按乘区映射成 afyg 的 DamageEntry + BuffInstance[]（同一组数值、同一个敌人环境），
 * 让他们的引擎独立算一遍，逐段比数字。
 *
 * 差异只可能来自三处：
 *   ① 公式口径（防御/抗性/乘区归属）
 *   ② 我们没有对应乘区的东西（效应加深 / 倍率类 buff / effCap 等）→ 记 unmapped
 *   ③ 映射错误（本文件）→ 需要逐条核对
 *
 * 用法：node _scripts/afyg/parity.mjs [planId]
 */
import { boot } from '../回归探针.mjs';
import { computeAll } from '../../_vendor/afyg-calc/compute.ts';

const PLAN = process.argv[2] || 'plan_jin';

const { run, errs } = await boot();
if (errs.length) {
  console.log('BOOT ERRS:', errs);
  process.exit(1);
}

// ── 1. 挂钩子：抓每段命中的完整上下文 ─────────────────────────────
run(`(function(){
  window.__cap = [];
  if (!window.__origRec) window.__origRec = TL.record;
  TL.record = function(ledger, ev, sd, r, nowActive, targetState) {
    window.__cap.push({
      t: ev.t, scale: sd.scale || 'atk', code: sd.code,
      chr: ev.chr, sid: ev.skill, sdName: sd.name, sdType: sd.type, sdElem: sd.elem,
      mult: r.mult, times: r.times || 1, dmg: r.dmgVal, oneHit: r.oneHit,
      fixDmg: r.fixDmg || 0, types: r.types, castTypes: r.castTypes,
      o: { atk: r.atk, dmgMult: r.dmgMult, deepMult: r.deepMult, vulnMult: r.vulnMult,
           finalMult: r.finalMult, critExp: r.critExp, defF: r.defF, resF: r.resF },
      buffs: nowActive.slice(), buffIds: (r.appliedBuffIds || []).slice()
    });
    return window.__origRec.call(TL, ledger, ev, sd, r, nowActive, targetState);
  };
  return 1;
})()`);

// ── 2. 跑真实轴 ──────────────────────────────────────────────────
run(`applyPlan(${JSON.stringify(PLAN)}); recalc(); 1`);

// ── 3. 在沙箱内补齐面板/声骸加成（这些东西在 hit() 内部算，外面拿不到）──
const enriched = run(`(function(){
  var ecs = {};
  window.__cap.forEach(function(h){
    var key = h.chr + '|' + h.sdElem + '|' + h.sdType;
    if (!(key in ecs)) { try { ecs[key] = echoBonus(h.chr, h.sdElem, h.sdType); } catch(e) { ecs[key] = null; } }
    h.ec = ecs[key];
    h.white = whiteAtkOf(h.chr);
    var c = CHARS[h.chr] || {}; h.baseAtk = c.atk || 0; h.baseHp = c.life || 0; h.baseDef = c.def || 0;
    var w = (typeof wpOf === 'function') ? (wpOf(h.chr) || {}) : {};
    h.wpAtk = w.white || 0; h.wpName = w.name || null;
    h.chain = (ECHO_CONFIG[h.chr] || {}).chain || 0;
  });
  window.__cap.forEach(function(h, i){ h.i = i; });
  return JSON.parse(JSON.stringify({ hits: window.__cap, cum: LAST_RES.cum }));
})()`);

const raw = enriched.hits;
// recalc() 会把 runSimulation 跑两遍（主结果 + 别的用途），__cap 里每段会出现两次。
// 按 (时间, 角色, 技能, 倍率) 去重，否则统计口径翻倍。
const seenHit = new Set();
const hits = raw.filter((h) => {
  const k = `${h.t ?? h.i}|${h.chr}|${h.sid}|${h.mult}`;
  if (seenHit.has(k)) return false;
  seenHit.add(k);
  return true;
});
console.log(`轴 ${PLAN}：${hits.length} 段命中，我们引擎总伤 ${Math.round(enriched.cum).toLocaleString()}`);

// ── 4. 乘区映射（我们 → 他们）────────────────────────────────────
const DMG_FULL = {
  普攻: '普攻伤害', 重击: '重击伤害', 共鸣技能: '共鸣技能伤害', 共鸣解放: '共鸣解放伤害',
  声骸技能: '声骸技能伤害', 声骸: '声骸技能伤害', 变奏: '变奏技能伤害', 延奏: '延奏技能伤害',
  协同攻击: '协同攻击伤害', 效应: '效应伤害', 其它: '其它类型伤害'
};
const fullTypes = (arr) => [...new Set((arr || []).map((t) => DMG_FULL[t] || null).filter(Boolean))];

const unmapped = {};
function mapBuff(b) {
  const zones = [];
  const add = (zoneId, value, condition) => {
    if (!value) return;
    zones.push(condition ? { zoneId, value, condition } : { zoneId, value });
  };
  const v = b.value;
  switch (b.zone) {
    case 'atk': add('atkPct', v * 100); break;
    case 'fixAtk': add('atkFlat', v); break;
    case 'hpPct': add('hpPct', v * 100); break;
    case 'defPct': add('defPct', v * 100); break;
    case 'defMult': unmapped['defMult(基于防御的基础伤害)'] = (unmapped['defMult(基于防御的基础伤害)'] || 0) + 1; break;
    case 'dmg': add('bonusDmg', v * 100); break;
    case 'elem':
      // 我们的数据里 elem 用 b.type 存属性、没有 elemType 字段；他们用乘区条件表达
      add('bonusDmg', v * 100, b.type ? { elements: [b.type] } : undefined); break;
    case 'skill': {
      const ts = fullTypes(b.skillTypes || (b.type ? [b.type] : []));
      add('bonusDmg', v * 100, ts.length ? { damageTypes: ts } : undefined); break;
    }
    case 'deep': add('deepenDmg', v * 100); break;
    case 'elemdeep': add('deepenDmg', v * 100, b.type ? { elements: [b.type] } : undefined); break;
    case 'skilldeep': {
      const ts = fullTypes(b.skillTypes || (b.type ? [b.type] : []));
      add('deepenDmg', v * 100, ts.length ? { damageTypes: ts } : undefined); break;
    }
    case 'gndeep': unmapped['gndeep(光噪加深·效应专属)'] = (unmapped['gndeep(光噪加深·效应专属)'] || 0) + 1; break;
    case 'effectdeep': unmapped['effectdeep(效应加深)'] = (unmapped['effectdeep(效应加深)'] || 0) + 1; break;
    case 'effect': unmapped['effect(效应伤害加成)'] = (unmapped['effect(效应伤害加成)'] || 0) + 1; break;
    case 'effCap': unmapped['effCap(效应层数上限)'] = (unmapped['effCap(效应层数上限)'] || 0) + 1; break;
    case 'vuln': {
      const ts = fullTypes(b.type ? [b.type] : []);
      add('dmgTakenInc', v * 100, ts.length ? { damageTypes: ts } : undefined); break;
    }
    case 'crit': add('critRate', v * 100); break;
    case 'cdm': add('critDmg', v * 100); break;
    case 'res': add('resDown', -v * 100); break;      // 我们是负值减抗，他们是正值降抗
    case 'def': add('defPen', v * 100); break;        // 无视防御
    case 'defIgnore': add('defPen', v * 100); break;
    case 'final': add('finalDmg', v * 100); break;
    case 'harm': add('tuneBreakBoost', v); break;
    case 'er': add('recharge', v * 100); break;
    case 'fixDmg': unmapped['fixDmg(固定伤害·乘区外)'] = (unmapped['fixDmg(固定伤害·乘区外)'] || 0) + 1; break;
    case 'mult': case 'multType': case 'multAdd':
      // 倍率类：已折进我们传过去的 ratioValue，不再作为乘区
      break;
    default:
      unmapped[`未知zone:${b.zone}`] = (unmapped[`未知zone:${b.zone}`] || 0) + 1;
  }
  return zones.length ? { id: b.id, name: b.name, zones, scope: 'all' } : null;
}

// ── 5. 逐段对撞 ──────────────────────────────────────────────────
const rows = [];
const bySid = new Map();

for (const h of hits) {
  const ec = h.ec || {};
  const buffSets = [];
  const boundIds = [];
  const seen = new Set();
  // ★ 只取「我们引擎在这一段实际吃到的 buff」（appliedBuffIds），而不是窗口内全部 nowActive。
  //   否则会把他们算 ours 没算的 buff 也喂进去，对比就没意义了。
  const applied = new Set(h.buffIds || []);
  for (const b of h.buffs) {
    if (seen.has(b.id)) continue;
    seen.add(b.id);
    if (applied.size && !applied.has(b.id)) continue;
    const mapped = mapBuff(b);
    if (mapped) { buffSets.push(mapped); boundIds.push(mapped.id); }
  }

  // 声骸/武器加成 → 他们模型里的乘区（等价于我们的 ec）
  const echoZones = [];
  if (ec.atkPct) echoZones.push({ zoneId: 'atkPct', value: ec.atkPct * 100 });
  if (ec.fixAtk) echoZones.push({ zoneId: 'atkFlat', value: ec.fixAtk });
  if (ec.lifePct) echoZones.push({ zoneId: 'hpPct', value: ec.lifePct * 100 });
  if (ec.flatLife) echoZones.push({ zoneId: 'hpFlat', value: ec.flatLife });
  if (ec.defPct) echoZones.push({ zoneId: 'defPct', value: ec.defPct * 100 });
  if (ec.crit) echoZones.push({ zoneId: 'critRate', value: ec.crit * 100 });
  if (ec.cdm) echoZones.push({ zoneId: 'critDmg', value: ec.cdm * 100 });
  if (ec.elem) echoZones.push({ zoneId: 'bonusDmg', value: ec.elem * 100, condition: { elements: [h.sdElem] } });
  if (ec.skill) echoZones.push({ zoneId: 'bonusDmg', value: ec.skill * 100, condition: { damageTypes: fullTypes([h.sdType]) } });
  if (ec.defIgnore) echoZones.push({ zoneId: 'defPen', value: ec.defIgnore * 100 });
  if (ec.gndeep) unmapped['ec.gndeep(声骸/武器光噪加深)'] = (unmapped['ec.gndeep(声骸/武器光噪加深)'] || 0) + 1;
  if (echoZones.length) { buffSets.push({ id: '__echo', name: '声骸/武器', zones: echoZones, scope: 'all' }); boundIds.push('__echo'); }

  const dmgTypes = fullTypes(h.types || [h.sdType]);
  const entry = {
    id: `h${h.i}`,
    character: h.chr,
    skillType: h.sdType,
    hitName: h.sdName || h.sid,
    displayName: h.sdName || h.sid,
    isEffect: false, isTuneBreak: false, isTuneResponse: false,
    ratioValue: h.mult,
    ratioUnit: '%',
    damageBaseType: h.scale === 'life' ? '生命' : h.scale === 'def' ? '防御' : '攻击',
    damageElement: h.sdElem,
    sourceTimelineBlockId: 'b',
    hits: h.times || 1
  };
  const team = [{ character: h.chr, weapon: h.wpName || null }];
  const charInfoMap = {
    [h.chr]: { lv90BaseStats: { atk: h.baseAtk, hp: h.baseHp, def: h.baseDef, tuneBreakBoost: 0 } }
  };
  const weaponInfoMap = h.wpName ? { [h.wpName]: { lv90BaseAtk: h.wpAtk, substat: null } } : {};
  const configState = {
    enemy: { type: 'BOSS', defense: 1592, resistances: { [h.sdElem]: 10 }, dmgReduction: 0 },
    characters: [{ echoes: [] }, { echoes: [] }, { echoes: [] }]
  };

  let theirs = null, err = null;
  if (process.env.DBG && h.i === 0) {
    console.log('DBG elem=', h.sdElem, 'type=', h.sdType, 'mult=', h.mult);
    console.log('DBG buffs=', JSON.stringify(buffSets.map((b) => ({ id: b.id, z: b.zones }))));
    console.log('DBG bound=', boundIds.length, 'types=', JSON.stringify(dmgTypes));
  }
  try {
    const out = computeAll([entry], buffSets, { [entry.id]: boundIds }, { [entry.id]: dmgTypes },
      configState, team, charInfoMap, weaponInfoMap, { chains: [h.chain, 0, 0], refinements: [1, 1, 1] });
    theirs = out[0];
  } catch (e) { err = String(e && e.message || e).split('\n')[0]; }

  const oursPerHit = h.oneHit;
  const theirsPerHit = theirs ? theirs.totalDamage : null;
  const row = {
    i: h.i, chr: h.chr, sid: h.sid, name: h.sdName, types: (h.types || []).join('/'),
    mult: h.mult, times: h.times,
    ours: oursPerHit, theirs: theirsPerHit,
    diff: theirsPerHit == null ? null : theirsPerHit - oursPerHit,
    pct: theirsPerHit == null || !oursPerHit ? null : (theirsPerHit / oursPerHit - 1) * 100,
    err,
    o: h.o,
    entBase: entry.damageBaseType,
    tBase: theirs ? { unit: theirs.baseUnit, value: theirs.baseValue, atk: theirs.totalAtk, hp: theirs.totalHp, def: theirs.totalDef } : null,
    t: theirs ? {
      atk: theirs.totalAtk, bonus: theirs.dmgBonus, deep: theirs.deepen, vuln: theirs.vulnerability,
      crit: theirs.critRate, cdm: theirs.critDmg, final: theirs.finalDmg,
      def: theirs.defMulti, res: theirs.resMulti, red: theirs.dmgRedMulti
    } : null,
    zones: theirs ? theirs.multiplierZones : null,
    baseOurs: h.scale === 'life' ? 'life' : h.scale === 'def' ? 'def' : 'atk'
  };
  rows.push(row);
  const k = h.sid;
  if (!bySid.has(k)) bySid.set(k, []);
  bySid.get(k).push(row);
}

// ── 6. 报表 ─────────────────────────────────────────────────────
const ok = rows.filter((r) => r.pct != null);
const bad = ok.filter((r) => Math.abs(r.pct) > 0.5);
console.log(`\n可对比 ${ok.length} 段，其中偏差 >0.5% 的有 ${bad.length} 段\n`);

console.log('序号 角色        技能     倍率      我们/段      他们/段      偏差%');
for (const r of rows.slice(0, 200)) {
  const p = r.pct == null ? (r.err ? 'ERR' : '  - ') : r.pct.toFixed(2).padStart(7);
  console.log(
    String(r.i + 1).padStart(4),
    String(r.chr).padEnd(11),
    String(r.sid).padEnd(8),
    String(r.mult == null ? '' : r.mult.toFixed(1)).padStart(8),
    String(r.ours == null ? '' : Math.round(r.ours)).padStart(13),
    String(r.theirs == null ? '' : Math.round(r.theirs)).padStart(13),
    p
  );
}

console.log('\n=== 未映射到他们模型的乘区（这些项两边天然对不上）===');
for (const [k, v] of Object.entries(unmapped)) console.log(`  ${k}  ×${v}`);

const errsList = rows.filter((r) => r.err);
if (errsList.length) {
  console.log('\n=== 报错条目 ===');
  const uniq = new Set(errsList.map((r) => r.err));
  for (const e of uniq) console.log('  ', e, `×${errsList.filter((r) => r.err === e).length}`);
}

import { writeFileSync } from 'node:fs';
writeFileSync(`_scripts/afyg/report-${PLAN}.json`, JSON.stringify({ plan: PLAN, rows, unmapped }, null, 1), 'utf8');
console.log(`\n明细已写入 _scripts/afyg/report-${PLAN}.json`);
