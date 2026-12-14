// 多怪队列桥接（parallel/multitarget）：只走原版唯一入口 Mon.setQueue / Mon.setMode（v498），
// 不新增计算通路。input.monsters 每项与 TARGET_CFG 同形，缺字段由引擎 monQueueSet 回落默认怪；
// monMode：0 = 状态1（余量转移不重复计，默认）/ 1 = 状态2（转临死那一击全额）。
// Cost/阶级的计算口径仍是轴级输入 harmCost/targetTier（原版 v430 口径，全轴共用）；
// 逐目标 cost/tier 是登记字段，引擎计算不读它们 —— 这里不改口径。
export const targetQueueSource = `
    function applyTargets(input) {
      if (input.target) {
        const { resist, hp, ...other } = input.target;
        Object.assign(TARGET_CFG, other, { resist: { ...TARGET_CFG.resist, ...resist } });
        if (hp !== undefined) TARGET_CFG.hp = monHpNorm(hp);
      }
      if (Array.isArray(input.monsters) && input.monsters.length) {
        Mon.setQueue(input.monsters);
        Mon.setMode(input.monMode);
      }
    }
    // 队列终态只读视图：全部取引擎旁路账（res.mon），不重算。单目标（队列空）不返回，结果形状不变。
    function monQueueView(input, m) {
      if (!Array.isArray(input.monsters) || !input.monsters.length) return {};
      return { monQueue: {
        idx: m.idx, mode: m.mode, queue: m.queue, book: m.book,
        switches: m.switches, clears: m.clears, overs: m.overs, kills: m.kills,
        misses: m.events.filter(function (e) { return e.kind === "switchMiss"; }),
      } };
    }`