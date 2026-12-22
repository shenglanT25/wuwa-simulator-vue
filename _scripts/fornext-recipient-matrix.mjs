import { openEngine } from './baseline/core.mjs'

const eng = await openEngine()
const source = '漂泊者-导电'
const marker = 'c851_probe_next'
const chars = JSON.parse(eng.run(`JSON.stringify((window.DATA_CHAR_DB||[]).map(function(c){return c.k;}))`))
const rows = []
const failures = []

eng.run(`BUFFS.push({id:'c851_probe_next',chr:'漂泊者-导电',skill:'延1',forNext:true,offOnLeave:'afterEnter',dur:20,zone:'utility',value:0,name:'C851收件人探针'});`)

function pickSkill(chr) {
  const list = JSON.parse(eng.run(`JSON.stringify((SKILLS[${JSON.stringify(chr)}]||[]).map(function(s){return {id:s.id||s.code,mult:Number(s.mult)||0};}))`))
  return list.find(s => s.mult > 0 && !/^(延|变)/.test(String(s.id))) || list.find(s => s.mult > 0) || list[0]
}

for (const recv of chars) {
  if (recv === source) continue
  eng.restore()
  const third = chars.find(c => c !== source && c !== recv)
  const recvSkill = pickSkill(recv)
  const thirdSkill = pickSkill(third)
  if (!recvSkill || !thirdSkill) {
    failures.push({ recv, reason: 'no-skill' })
    continue
  }
  eng.installBare([source, recv, third])
  const mk = (t, chr, skill, auto = false) => ({ t, chr, skill, mult: null, times: 1, res: 0, note: '', ...(auto ? { auto: true } : {}) })
  const result = eng.runAxis([
    mk(1, source, '延1'),
    mk(1.5, recv, recvSkill.id, true),
    mk(2, recv, recvSkill.id),
    mk(3, third, thirdSkill.id),
    mk(4, recv, recvSkill.id),
  ])
  const hitAt = (t, chr) => result.hits.find(h => h.t === t && h.chr === chr && !h.auto)
  const held = hitAt(2, recv)
  const away = hitAt(3, third)
  const returned = hitAt(4, recv)
  const ok = !!held && held.buffIds.includes(marker)
    && !!away && !away.buffIds.includes(marker)
    && !!returned && !returned.buffIds.includes(marker)
  rows.push({ recv, skill: recvSkill.id, held: !!held && held.buffIds.includes(marker),
    away: !!away && !away.buffIds.includes(marker), returned: !!returned && !returned.buffIds.includes(marker), ok })
  if (!ok) failures.push({ recv, skill: recvSkill.id, held, away, returned })
}

const self = chars.includes(source)
const summary = { total: rows.length + (self ? 1 : 0), recipients: rows.length, selfExcluded: self,
  passed: rows.filter(r => r.ok).length + (self ? 1 : 0), failures, rows }
console.log(JSON.stringify(summary, null, 2))
if (failures.length || rows.length !== chars.length - 1 || !self) process.exitCode = 1
eng.close?.()
