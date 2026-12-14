export const echoFields = ['slots', 'subTier', 'fixedAtk', 'echo4c', 'mode']
export const echoCost = slots => slots.reduce((sum, slot) => sum + slot.star, 0)
export const subKey = sub => typeof sub === 'string' ? sub : sub?.k

export function validateEchoLoadout(draft, options, current) {
  if (!Array.isArray(draft.slots) || draft.slots.length !== options.count) {
    throw new Error(`需要 ${options.count} 个声骸槽`)
  }
  if (!options.subTiers.some(tier => tier.value === draft.subTier)) throw new Error('无效的默认副词条档位')
  for (const [index, slot] of draft.slots.entries()) {
    const fail = message => { throw new Error(`槽 ${index + 1} · ${message}`) }
    const star = options.stars.find(option => option.cost === slot?.star)
    // 旧卡允许保留原版词条池未收录的主词条，原引擎继续按无该主条加成结算。
    const original = current.slots[index]
    const unchanged = original?.star === slot?.star && original?.main === slot?.main
    if (!star || (!unchanged && !star.mains.some(main => main.k === slot.main))) fail('主词条与星级不匹配')
    if (!Array.isArray(slot.subs) || slot.subs.length > options.maxSubs) fail(`最多 ${options.maxSubs} 条副词条`)
    for (const sub of slot.subs) {
      const spec = options.subs.find(option => option.key === subKey(sub))
      if (!spec || (typeof sub !== 'string' && !spec.tiers.some(tier => tier.value === sub.t))) {
        fail('副词条或档位无效')
      }
    }
  }
  if (echoCost(draft.slots) > options.maxCost) throw new Error(`声骸总 COST 不能超过 ${options.maxCost}`)
  const { modes } = current
  if (modes.length && !modes.includes(draft.mode)) throw new Error('无效的共鸣模态')
  if (typeof draft.fixedAtk !== 'boolean' || typeof draft.echo4c !== 'boolean') throw new Error('无效的声骸加成设置')
  return {
    slots: draft.slots.map(({ star, main, subs }) => ({
      star, main, subs: subs.map(sub => typeof sub === 'string' ? sub : { k: sub.k, t: sub.t }),
    })),
    subTier: draft.subTier, fixedAtk: draft.fixedAtk, echo4c: draft.echo4c,
    ...(modes.length ? { mode: draft.mode } : {}),
  }
}

export function formatEchoValue(value, flat = false) {
  return flat ? String(value) : `${(value * 100).toFixed(1)}%`
}
