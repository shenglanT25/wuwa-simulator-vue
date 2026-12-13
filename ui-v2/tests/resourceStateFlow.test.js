import assert from 'node:assert/strict'
import test from 'node:test'
import { createSSRApp, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { componentServer, mountComponent } from './helpers/componentHost.js'
import { getPresetInput, getRowSettings, parseRowOverrides, simulateAxis } from '../src/engine/bridge.js'
import { closeReasonLabel, overrideDraft, overridePayload, resourceKindLabel, selectBuffFlow, selectResourceChanges, selectResourceFlow } from '../src/rotation/resourceFlow.js'
import { createPlanStore } from '../src/plans/planStore.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'

// ★ resource-buff-editing（2026-12-10）：
//   守「统一资源台账 + 手填覆盖 + Buff 流转」三件事，全部打在**生产件**上
//   （ui-v2 构建旁路的引擎注入 + rowSettings/parseRowOverrides + 组件 SSR），不复刻副本。
//   旧轴 0 漂移另有 420 卡对拍（importAxisCard.test.js）与 baseline-run 守；这里只守新能力。

const row = (t, chr, skill, extra) => ({ t, chr, skill, mult: null, times: 1, res: 0, ...(extra ?? {}) })
const FEIXUE = { main: '绯雪', sub1: '洛瑟菈', sub2: '穗穗' }
const event = (t, chr, kind, extra) => ({ t, chr, event: kind, ...(extra ?? {}) })

/** 绯雪三行小轴：a01 → r01（自带霜渐 ⇒ 雪锈 +1）→ r11（读层数）。 */
function snowAxis(extra = {}) {
  return {
    version: 1, team: FEIXUE,
    rows: [row(1, '绯雪', 'a01', extra.a01), row(2, '绯雪', 'r01', extra.r01), row(3, '绯雪', 'r11')],
  }
}

/** 今汐穿凝夜白霜：霜层只在通用套装块里声明，最能验证 stack.* 的生产合并口。 */
function frostAxis() {
  const input = getPresetInput('plan_jin')
  return { ...input, loadout: { ...(input.loadout ?? {}), jin: { ...((input.loadout ?? {}).jin ?? {}), set: 'nybs' } } }
}

/** 洛瑟菈：胶卷/变焦同时有 res 与 stack 声明，必须只显示一行。 */
function filmAxis() {
  return {
    version: 1, team: { main: '洛瑟菈', sub1: null, sub2: null },
    rows: [row(1, '洛瑟菈', 'a21'), row(2, '洛瑟菈', 'a11')],
  }
}

/** 莫特斐：加强音是 stack-only，且行内会真实叠层。 */
function songAxis() {
  return {
    version: 1, team: { main: '莫特斐', sub1: null, sub2: null },
    rows: [row(1, '莫特斐', 'r01'), row(2, '莫特斐', 'r11'), row(3, '莫特斐', 'r11')],
  }
}

test('全队资源净变化按账本行和时间区间归属，不推断生成/消耗类型', () => {
  const records = [{ rowIndex: 3, chrName: '绯雪', t: 1.48, lastT: 2.1,
    before: { 绯雪: { 雪锈: 2, luoxueIcd: -99 }, 洛瑟菈: { juan: 1 } },
    after: { 绯雪: { 雪锈: 1, luoxueIcd: 26.48 }, 洛瑟菈: { juan: 3 } },
    delta: { 绯雪: { 雪锈: -1, luoxueIcd: 125.48 }, 洛瑟菈: { juan: 2 } },
    writes: [
      { actor: '绯雪', key: '雪锈', label: '雪锈', internal: false },
      { actor: '绯雪', key: 'luoxueIcd', label: '【落雪】下次可获得时刻', internal: true },
      { actor: '洛瑟菈', key: 'juan', label: '胶卷', internal: false },
    ] }];
  const changes = selectResourceChanges(records, { rowIndex: 3, names: new Map([['洛瑟菈', '洛瑟菈']]) });
  assert.deepEqual(changes.map(item => [item.rowIndex, item.start, item.end, item.actor, item.key, item.label, item.before, item.after, item.delta]), [
    [3, 1.48, 2.1, '绯雪', '雪锈', '雪锈', 2, 1, -1], [3, 1.48, 2.1, '洛瑟菈', 'juan', '胶卷', 1, 3, 2],
  ]);
  assert.ok(changes.every(item => item.typeLabel.includes('类型未记录')));
  const withInternal = selectResourceChanges(records, { rowIndex: 3, includeInternal: true });
  assert.equal(withInternal.find(item => item.key === 'luoxueIcd').label, '【落雪】下次可获得时刻');
  assert.deepEqual(selectResourceChanges(records, { rowIndex: 2 }), []);
});

test('资源台账：每个轴行都有前/后快照，雪锈这类此前不可见的资源能看到层数变化', () => {
  const result = simulateAxis(snowAxis())
  const ledger = result.resourceStateLedger
  assert.equal(ledger.length, 3, '一行一条记录')
  assert.deepEqual(ledger.map(entry => entry.rowIndex), [0, 1, 2])
  // r01 自带 4 层霜渐 ⇒ 固有【细雪】+1（与审计 §7.2 场景 A 同一事实）
  // ★ default-full-resources（2026-12-10）：【雪锈】默认满值（0~2 链 1 层 / 3 链 3 层）⇒ 本轴（链 0）起手 1 层，
  //   r01 的 +1 落到 2 层；delta 仍是 +1（这一条测的「能看见层数变化」不变）。
  const r01 = ledger[1]
  assert.equal(r01.chrName, '绯雪')
  assert.equal(r01.before['绯雪'].雪锈, 1)
  assert.equal(r01.after['绯雪'].雪锈, 2)
  assert.equal(r01.delta['绯雪'].雪锈, 1)
  // 声明表是数据驱动：绯雪的全部 res 键都在（雪锈是玩家资源，fx* 是内部记账键）
  const settings = getRowSettings(snowAxis(), 2, result)
  const keys = settings.resourceStates.rows.map(item => item.key)
  for (const key of ['雪锈', 'fxJoinDone', 'fxJoinAt', 'fxReviveAt']) assert.ok(keys.includes(key), key)
  assert.equal(settings.resourceStates.rows.find(item => item.key === '雪锈').max, 3)
  assert.equal(settings.resourceStates.rows.find(item => item.key === 'fxJoinAt').internal, true)
  // 流转选择器：默认不显示内部键，勾选后显示
  // ★ critical-resource-fix（2026-12-10）：绯雪新增五条**真资源**（心念/寒意/武霜·居合/淬寒·枯霜/锻雪·归刃，
  //   默认满值、本轴里会被消耗 ⇒ 出现在默认视图）；形态位（fxForm）与 C2 剩余次数（fxHy2）声明了
  //   `internal:true`（执行器簿记，不占资源面板），flag/时间戳键仍按启发式折叠。
  const visible = selectResourceFlow(settings)
  // ★ dmg-r5-form-c（2026-12-12）：绯雪新增【居合架势】形态位与【jhBlocked】可得性诊断（都是 count ⇒ 默认视图可见，
  //   与灯灯/莫宁的 `blocked` 同口径；形态位 `fxForm`/`fxHy2` 仍 internal、不进默认视图）。
  assert.deepEqual(visible.map(item => item.key), ['雪锈', 'xn', 'hy', 'ws', 'ch', 'dg', '居合架势', 'jhBlocked', '落雪'])
  assert.equal(visible.find(item => item.key === '落雪').fromStack, true, '通用套装块的 stack.落雪 应进入默认视图')
  const all = selectResourceFlow(settings, { includeInternal: true })
  assert.ok(all.length >= 4)
  assert.equal(all.find(item => item.key === '雪锈').before, 2)
  assert.equal(all.find(item => item.key === '雪锈').after, 2)
})

test('stack 资源纳入流转表：霜层/胶卷/加强音可见，res-stack 同键不双算', () => {
  const frost = frostAxis()
  const frostResult = simulateAxis(frost)
  const frostSettings = getRowSettings(frost, 0, frostResult)
  const frostDecl = frostSettings.resourceStates.rows.filter(item => item.key === '霜层')
  assert.equal(frostDecl.length, 1, '通用套装块的 stack.霜层 只声明一次')
  assert.equal(frostDecl[0].max, 3)
  assert.equal(frostDecl[0].fromStack, true)
  const frostFlow = selectResourceFlow(frostSettings)
  assert.equal(frostFlow.find(item => item.key === '霜层').before, 0)
  assert.equal(frostFlow.some(item => item.key === 'jzUntil'), false, '时间戳默认折叠')
  assert.equal(selectResourceFlow(frostSettings, { includeInternal: true }).some(item => item.key === 'jzUntil'), true)

  const film = filmAxis()
  const filmResult = simulateAxis(film)
  const filmSettings = getRowSettings(film, 0, filmResult)
  const filmDecl = filmSettings.resourceStates.rows
  assert.equal(filmDecl.filter(item => item.key === 'juan').length, 1, 'res/stack 同键胶卷只显示一行')
  assert.equal(filmDecl.find(item => item.key === 'juan').fromStack, false, '同键以 res 声明为准')
  assert.equal(filmDecl.find(item => item.key === 'juan').max, 10)
  assert.equal(filmDecl.filter(item => item.key === 'jiao').length, 1)
  const filmFlow = selectResourceFlow(filmSettings)
  assert.deepEqual(
    [filmFlow.find(item => item.key === 'juan').before, filmFlow.find(item => item.key === 'juan').after,
      filmFlow.find(item => item.key === 'juan').delta],
    [10, 10, 0],
  )

  const song = songAxis()
  const songResult = simulateAxis(song)
  const songSettings = getRowSettings(song, 1, songResult)
  const songDecl = songSettings.resourceStates.rows.filter(item => item.key === '加强音')
  assert.equal(songDecl.length, 1)
  assert.equal(songDecl[0].max, 50)
  assert.equal(songDecl[0].fromStack, true)
  const songFlow = selectResourceFlow(songSettings).find(item => item.key === '加强音')
  assert.deepEqual([songFlow.before, songFlow.after, songFlow.delta], [0, 1, 1])
  assert.equal(selectResourceFlow(songSettings).some(item => item.key === 'mtSongIcd'), false, 'ICD 时间戳默认折叠')
  assert.equal(selectResourceFlow(songSettings, { includeInternal: true }).some(item => item.key === 'mtSongIcd'), true)

  const jian = { version: 1, team: { main: '鉴心', sub1: null, sub2: null }, rows: [row(1, '鉴心', 'z1')] }
  const jianResult = simulateAxis(jian)
  const jianSettings = getRowSettings(jian, 0, jianResult)
  assert.equal(selectResourceFlow(jianSettings).some(item => item.key === 'qx'), false, 'flag 默认折叠')
  assert.equal(selectResourceFlow(jianSettings, { includeInternal: true }).some(item => item.key === 'qx'), true)
})

test('stack 覆盖保存：生产白名单接纳霜层/胶卷/加强音并按上限夹取', () => {
  const frost = frostAxis()
  const frostRow = parseRowOverrides(frost, 0, { resourceStateOverrides: { before: { 霜层: 9 } } })
  assert.deepEqual(frostRow.resourceStateOverrides, { before: { 霜层: 3 } })
  const frostInput = { ...frost, rows: frost.rows.map((item, index) => index === 0 ? frostRow : item) }
  const frostRecord = simulateAxis(frostInput).resourceStateLedger[0]
  assert.deepEqual(frostRecord.manualBefore, ['霜层'])
  assert.equal(frostRecord.before['今汐'].霜层, 3)

  const film = filmAxis()
  const filmRow = parseRowOverrides(film, 0, { resourceStateOverrides: { before: { juan: 99 } } })
  assert.deepEqual(filmRow.resourceStateOverrides, { before: { juan: 10 } }, 'res/stack 同键仍按 res.max 夹取')

  const song = songAxis()
  const songRow = parseRowOverrides(song, 1, { resourceStateOverrides: { before: { 加强音: 99 } } })
  assert.deepEqual(songRow.resourceStateOverrides, { before: { 加强音: 50 } })
  const songInput = { ...song, rows: song.rows.map((item, index) => index === 1 ? songRow : item) }
  const songRecord = simulateAxis(songInput).resourceStateLedger[1]
  assert.deepEqual(songRecord.manualBefore, ['加强音'])
  assert.equal(songRecord.before['莫特斐'].加强音, 50)
})

test('旧轴兼容：无覆盖预设伤害不变且不注入 resourceStateOverrides', () => {
  const input = getPresetInput('plan_jin')
  const result = simulateAxis(input)
  assert.equal(Math.round(result.total), 1134033)
  assert.equal(Object.hasOwn(input.rows[0], 'resourceStateOverrides'), false)
  const settings = getRowSettings(input, 0, result)
  assert.equal(settings.resourceStates.rows.some(item => item.key === '惊蛰' && item.fromStack), true)
  assert.equal(selectResourceFlow(settings).some(item => item.key === '惊蛰'), true)
})

test('手填覆盖：本行前值按资源上限夹取并真的改数字，默认无键 = 旧轴逐位相同', () => {
  // ★ default-full-resources（2026-12-10）：【雪锈】默认满值（链 0 = 1 层）⇒ 细雪窗会在第一行就以 30% 打开，
  //   「3 层 vs 1 层」的对照就看不出来了。这里给**两臂**都加「首行前值显式 0」（演示的正是本批的显式 0 通道），
  //   再让 r01 行的覆盖把 3 层顶上 ⇒ 60% vs 30% 仍只差那一格。
  const zeroFirst = { a01: { resourceStateOverrides: { before: { 雪锈: 0 } } } }
  const base = simulateAxis(snowAxis(zeroFirst))
  const overridden = simulateAxis(snowAxis({ ...zeroFirst, r01: { resourceStateOverrides: { before: { 雪锈: 3 } } } }))
  // 覆盖走 Mech.stateSet（同一份 _set）⇒ 本行起始 3 层，r11 读到 effectdeep 60%（base 是 30%）
  const settings = getRowSettings(snowAxis({ ...zeroFirst, r01: { resourceStateOverrides: { before: { 雪锈: 3 } } } }), 1, overridden)
  assert.deepEqual(settings.resourceStateOverrides, { before: { 雪锈: 3 } })
  assert.equal(settings.resourceStateRecords[0].manualBefore.includes('雪锈'), true)
  const layer3 = overridden.buffWindowHistory.find(window => window.id === 'bx_sf_deep')
  const layer1 = base.buffWindowHistory.find(window => window.id === 'bx_sf_deep')
  assert.match(layer3.name, /60%/)
  assert.match(layer1.name, /30%/)
  // 上限夹取：填 9 保存成 3
  const saved = parseRowOverrides(snowAxis(), 1, { resourceStateOverrides: { before: { 雪锈: 9 } } })
  assert.deepEqual(saved.resourceStateOverrides, { before: { 雪锈: 3 } })
  // 未知资源 / 负值判错（不静默吞）
  assert.throws(() => parseRowOverrides(snowAxis(), 1, { resourceStateOverrides: { before: { 不存在: 1 } } }), /没有声明资源/)
  assert.throws(() => parseRowOverrides(snowAxis(), 1, { resourceStateOverrides: { before: { 雪锈: -1 } } }), /非负/)
  // 空串 = 删键（旧轴逐位不变的前提）
  const cleared = parseRowOverrides(snowAxis({ r01: { resourceStateOverrides: { before: { 雪锈: 2 } } } }), 1,
    { resourceStateOverrides: { before: { 雪锈: '' } } })
  assert.equal(Object.hasOwn(cleared, 'resourceStateOverrides'), false)
  // 覆盖是用户显式行为：台账里记 manualBefore，且**没有**覆盖的行不受影响
  const ledger = simulateAxis(snowAxis({ ...zeroFirst, r01: { resourceStateOverrides: { before: { 雪锈: 3 } } } })).resourceStateLedger
  // ★ default-full-resources（2026-12-10）：两臂首行都有「显式 0」覆盖 ⇒ 第 0 行也是手动项
  assert.deepEqual(ledger.map(entry => entry.manualBefore), [['雪锈'], ['雪锈'], []])
  // 默认（无覆盖）= 与旧输入逐位相同：去掉该字段重算，伤害与 Buff 账本一致
  const plain = simulateAxis(snowAxis({ ...zeroFirst, r01: { resourceStateOverrides: undefined } }))
  assert.equal(plain.total, base.total)
  assert.deepEqual(plain.hits.map(hit => hit.dmg), base.hits.map(hit => hit.dmg))
})

test('引擎旁路拒绝负数资源覆盖：记入 ignored，不写状态', () => {
  const input = snowAxis({ r01: { resourceStateOverrides: { before: { 雪锈: -1 } } } })
  const record = simulateAxis(input).resourceStateLedger[1]
  assert.deepEqual(record.ignoredBefore, ['雪锈'])
  assert.deepEqual(record.manualBefore, [])
  // ★ default-full-resources（2026-12-10）：负值被忽略 ⇒ 保持**默认满值**那一档（链 0 = 1 层），不是 0
  assert.equal(record.before['绯雪'].雪锈, 1)
})

test('下一事件前值覆盖：把行末资源压回 0，下一行读到 0 层（显式覆盖，不伪装成自动结算）', () => {
  const input = snowAxis({ r01: { resourceStateOverrides: { after: { 雪锈: 0 } } } })
  const result = simulateAxis(input)
  const ledger = result.resourceStateLedger
  assert.deepEqual(ledger[1].manualAfter, ['雪锈'])
  assert.equal(ledger[1].after['绯雪'].雪锈, 0)
  assert.equal(ledger[2].before['绯雪'].雪锈, 0, '下一行的前值必须读到覆盖后的 0')
  // 30% 的那条（1 层档）与「无层数」在 r11 上是可区分的：0 层时没有细雪 buff
  const settings = getRowSettings(input, 2, result)
  assert.equal(selectResourceFlow(settings)[0].before, 0)
})

test('资源覆盖随方案往返：saveAs → readPlan 不丢字段', () => {
  const disk = new Map()
  const storage = { getItem: key => disk.get(key) ?? null, setItem: (key, value) => disk.set(key, value) }
  const team = createTeamStore()
  const plans = createPlanStore(team, () => storage)
  const input = { ...snowAxis({ r01: { resourceStateOverrides: { before: { 雪锈: 2 }, after: { 雪锈: 1 } } } }) }
  assert.ok(team.restoreInput(input), team.error.value)
  plans.saveAs('资源覆盖往返')
  const name = plans.active.value
  const reloaded = createTeamStore()
  const reloadPlans = createPlanStore(reloaded, () => storage)
  assert.equal(reloadPlans.open(name), true, reloaded.error.value)
  const rows = reloaded.current.value.input.rows
  assert.deepEqual(rows[1].resourceStateOverrides, { before: { 雪锈: 2 }, after: { 雪锈: 1 } })
  // 其余行不带键（默认无覆盖 ⇒ 旧轴逐位不变）
  assert.equal(Object.hasOwn(rows[0], 'resourceStateOverrides'), false)
  assert.equal(Object.hasOwn(rows[2], 'resourceStateOverrides'), false)
})

test('换角色清除旧角色私有资源覆盖，切回也不复活', () => {
  const team = createTeamStore()
  assert.ok(team.restoreInput(snowAxis({ r01: { resourceStateOverrides: { before: { 雪锈: 2 } } } })), team.error.value)
  const rotation = createRotationStore(team)
  const target = rotation.rows.value[1]
  const member = team.current.value.members.find(item => item.name === '洛瑟菈')
  assert.ok(member?.skills.length)
  assert.equal(rotation.updateRow(target.key, 'chr', member.key), true, team.error.value)
  assert.equal(team.current.value.input.rows[1].chr, member.key)
  assert.equal(Object.hasOwn(team.current.value.input.rows[1], 'resourceStateOverrides'), false)
  assert.equal(rotation.updateRow(target.key, 'chr', '绯雪'), true, team.error.value)
  assert.equal(Object.hasOwn(team.current.value.input.rows[1], 'resourceStateOverrides'), false)
})

test('Buff 流转：本行来源窗口按行号取，关闭原因区分 off / end_of_axis / delete', () => {
  // ① 规则撤销（off）：达妮娅 聚爆延1 开窗 → 切集谐后再延奏 ⇒ 同一 id 被 off 撤掉
  const danya = {
    version: 1, team: { main: '达妮娅', sub1: '千咲', sub2: '守岸人' },
    rows: [
      event(1, '达妮娅', 'modeSwitch', { mode: '聚爆' }),
      row(2, '达妮娅', '延1'),
      event(3, '达妮娅', 'modeSwitch', { mode: '集谐' }),
      row(4, '达妮娅', '延1'),
      row(5, '达妮娅', 'a01'),
    ],
  }
  const result = simulateAxis(danya)
  const off = result.buffWindowHistory.find(window => window.id === 'da_yy_pb')
  assert.equal(off.closeReason, 'off')
  assert.equal(off.closedAt, 4)
  assert.equal(off.closeKnown, true)
  assert.equal(off.sourceRowIdx, 1)
  assert.equal(closeReasonLabel('off'), '规则撤销（off）')
  const flow = selectBuffFlow(result.buffWindowHistory, 1)
  assert.ok(flow.own.some(window => window.id === 'da_yy_pb'))
  // ② 轴末终态：常驻条目不再留空 closeReason
  const end = result.buffWindowHistory.filter(window => window.closeReason === 'end_of_axis')
  assert.ok(end.length >= 1)
  for (const window of end) {
    assert.equal(window.closedAt, null)
    assert.equal(window.closeKnown, false)
  }
  assert.equal(closeReasonLabel('end_of_axis'), '轴结束仍开着')
  // ③ delete 与 off 不同名、文案不猜
  assert.equal(closeReasonLabel('delete'), '清理（delete）')
  assert.equal(closeReasonLabel('expire'), '自然到期')
  assert.equal(closeReasonLabel('refresh'), '同一 Buff 重新触发（覆盖）')
  // ④ 续窗（静态条目被本行续窗）不混进「本行来源窗口」
  const jin = getPresetInput('plan_jin')
  const jinResult = simulateAxis(jin)
  const target = jinResult.buffWindowHistory.find(window => (window.rowHits ?? []).length >= 2)
  const touched = selectBuffFlow(jinResult.buffWindowHistory, target.rowHits[1].rowIdx)
  assert.ok(touched.touched.includes(target))
  assert.equal(touched.own.includes(target), false)
})

test('Buff 流转：多人 off 按目标 id 逐一消费，落空不吞后续受益者', () => {
  const input = {
    version: 1, team: { main: '爱弥斯', sub1: '千咲', sub2: '守岸人' },
    rows: [
      row(1, '爱弥斯', '延1'), row(2, '爱弥斯', '延1'),
      row(5, '千咲', 'a01'), row(6, '守岸人', 'a01'),
    ],
  }
  const result = simulateAxis(input)
  const old = result.buffWindowHistory.filter(window => window.id.startsWith('aim_mode_') && window.start === 1)
  // team.all 的第一个删除目标是爱弥斯本人（没有窗口）；千咲/守岸人的两条真实窗口都必须保留 off 语义。
  assert.deepEqual(old.map(window => [window.id, window.closeReason, window.closedAt, window.closeKnown]),
    [['aim_mode_千咲', 'off', 2, true], ['aim_mode_守岸人', 'off', 2, true]])
  assert.equal(old.some(window => window.closeReason === 'delete'), false)
})

test('stack 资源组件：霜层/胶卷/加强音均渲染，加强音覆盖保存走回调', async t => {
  const server = await componentServer(t)
  const { default: Section } = await server.ssrLoadModule('/src/rotation/ResourceFlowSection.vue.test-client.js')
  for (const [key, input, index] of [['霜层', frostAxis(), 0], ['juan', filmAxis(), 0], ['加强音', songAxis(), 1]]) {
    const result = simulateAxis(input)
    const settings = getRowSettings(input, index, result)
    const html = await renderToString(createSSRApp(Section, { settings, save: () => '' }))
    assert.match(html, new RegExp(`data-resource="${key}"`), key)
  }

  const input = songAxis()
  const result = simulateAxis(input)
  const settings = getRowSettings(input, 1, result)
  const label = settings.resourceStates.rows.find(item => item.key === '加强音').label
  let submitted = null
  const find = mountComponent(t, Section, { settings, save: patch => (submitted = patch, '') })
  const before = find(node => node.props['aria-label'] === `${label} 本行前值`)
  assert.ok(before, 'stack-only 资源必须可编辑')
  before.props.onInput({ target: { value: '99' } })
  await nextTick()
  find(node => node.props['data-save-resource-state'] !== undefined).props.onClick()
  assert.deepEqual(submitted, { resourceStateOverrides: { before: { 加强音: 99 } } })
  assert.deepEqual(parseRowOverrides(input, 1, submitted).resourceStateOverrides, { before: { 加强音: 50 } })
})

test('资源流转组件：渲染前值/后值/差值与两个覆盖输入，保存走回调', async t => {
  const server = await componentServer(t)
  const { default: Section } = await server.ssrLoadModule('/src/rotation/ResourceFlowSection.vue.test-client.js')
  const input = snowAxis({ r01: { resourceStateOverrides: { before: { 雪锈: 2 } } } })
  const result = simulateAxis(input)
  const settings = getRowSettings(input, 2, result)
  const html = await renderToString(createSSRApp(Section, { settings, save: () => '' }))
  assert.match(html, /data-resource-flow/)
  assert.match(html, /资源变化与覆盖 · 绯雪/)
  assert.match(html, /data-resource="雪锈"/)
  assert.match(html, /上限 3/)
  assert.match(html, /本行前/)
  assert.match(html, /下一事件前/)
  assert.doesNotMatch(html, /本行后/)
  assert.match(html, /data-save-resource-state/)
  // 内部记账键默认折叠
  assert.equal(html.includes('data-resource="fxJoinAt"'), false)
  // 覆盖草稿 → 提交载荷（空值不写键）
  assert.deepEqual(overridePayload(overrideDraft({ before: { 雪锈: 2 } })), { before: { 雪锈: 2 } })
  assert.deepEqual(overridePayload({ before: { 雪锈: '' }, after: {} }), null)
  assert.equal(resourceKindLabel('gate'), '门槛（只开门）')
  assert.equal(resourceKindLabel('mult'), '进倍率')
})

test('未声明覆盖可见 → 清除 → 生产保存通过', async t => {
  const input = snowAxis({ r01: { resourceStateOverrides: {
    before: { 雪锈: 2, 不存在: 7 }, after: { 不存在: 8 },
  } } })
  const result = simulateAxis(input)
  const settings = getRowSettings(input, 1, result)
  const stale = selectResourceFlow(settings, { onlyChanged: true }).find(item => item.key === '不存在')
  assert.ok(stale)
  assert.equal(stale.overrideOnly, true)
  assert.equal(stale.ignored, true)
  assert.equal(stale.overrideBefore, 7)
  assert.equal(stale.overrideAfter, 8)
  const noDecl = selectResourceFlow({ resourceStates: { chr: '绯雪', rows: [] },
    resourceStateOverrides: { before: { 孤儿: 1 } } })
  assert.equal(noDecl.length, 1)
  assert.equal(noDecl[0].overrideOnly, true)
  assert.deepEqual(selectResourceFlow(null), [])

  const server = await componentServer(t)
  const { default: Section } = await server.ssrLoadModule('/src/rotation/ResourceFlowSection.vue.test-client.js')
  let submitted = null, savedRow = null
  const find = mountComponent(t, Section, { settings, save: patch => {
    submitted = patch
    savedRow = parseRowOverrides(input, 1, patch)
    return ''
  } })
  const staleRow = find(node => node.props['data-resource'] === '不存在' && node.props['data-override-only'] === 'yes')
  assert.ok(staleRow, '未声明覆盖必须渲染成 overrideOnly 行')
  const badge = find(node => node.props['data-ignored'] !== undefined)
  assert.match([badge.text, ...badge.children.map(child => child.text)].join(''), /不属于本行角色（换角色\/导入残留）/)
  assert.equal(find(node => node.props['aria-label'] === '不存在 本行前值'), undefined, '无效覆盖不应提供数值输入')
  const clear = find(node => node.props['data-clear-resource-override'] !== undefined)
  assert.ok(clear)
  clear.props.onClick()
  await nextTick()
  const save = find(node => node.props['data-save-resource-state'] !== undefined)
  assert.notEqual(save.props.disabled, true, '清除后保存按钮应启用')
  save.props.onClick()
  assert.deepEqual(submitted, { resourceStateOverrides: { before: { 雪锈: 2 } } })
  assert.deepEqual(savedRow.resourceStateOverrides, { before: { 雪锈: 2 } })
  assert.equal(Object.hasOwn(savedRow.resourceStateOverrides.before, '不存在'), false)
})

test('Buff 流转组件：显示窗口名、起止、关闭原因与来源角色/技能', async t => {
  const server = await componentServer(t)
  const { default: Section } = await server.ssrLoadModule('/src/rotation/BuffFlowSection.vue.test-client.js')
  const windows = [
    { id: 'b1', name: '测试·撤销窗', start: 1, end: 9, closedAt: 4, closeReason: 'off', closeKnown: true,
      sourceChr: '达妮娅', sourceSkillId: '延1', sourceSkillName: '未竟的谎言', sourceRowIdx: 1, rowHits: [{ rowIdx: 1, t: 1 }], sequence: 1 },
    { id: 'b2', name: '测试·常驻', start: 0, end: 10000, closedAt: null, closeReason: 'end_of_axis', closeKnown: false,
      sourceChr: '', sourceSkillId: '', sourceSkillName: '', sourceRowIdx: 1, rowHits: [], sequence: 2 },
    { id: 'b4', name: '测试·已刷新常驻规则', start: 1.48, end: 1000.48, closedAt: 1.6, closeReason: 'refresh', closeKnown: true,
      sourceChr: '绯雪', sourceSkillId: 'a03', sourceSkillName: '普攻第三段', sourceRowIdx: 1, rowHits: [], sequence: 4 },
  ]
  const html = await renderToString(createSSRApp(Section, { windows, rowIndex: 1, names: new Map(), hits: [
    { t: 2, name: '重击', buffIds: ['b1', 'b2', 'b3'], buffs: ['测试·撤销窗', '测试·常驻', '证据缺失'],
      buffTrace: [{ id: 'b1', name: '测试·撤销窗', status: 'skill' }, { id: 'b2', name: '测试·常驻', status: 'character' }] },
  ] }))
  assert.match(html, /data-buff-flow/)
  assert.match(html, /data-hit-buff-status="covered"/)
  assert.match(html, /data-hit-buff-status="unknown"/)
  assert.match(html, /本次命中是否吃到：无法确认/)
  assert.match(html, /0 → 常驻规则/)
  assert.match(html, /测试·撤销窗/)
  assert.match(html, /data-close-reason="off"/)
  assert.match(html, /规则撤销（off）/)
  assert.match(html, /达妮娅 · 未竟的谎言/)
  // 别的行的窗口不出现
  assert.equal(html.includes('测试·常驻'), true)
  assert.match(html, /测试·常驻<\/b><span class="bf-span">0 → 常驻规则<\/span>/)
  assert.match(html, /测试·已刷新常驻规则<\/b><span class="bf-span">1.48 → 常驻规则<\/span>/)
  assert.match(html, /同一 Buff 重新触发（覆盖） · 1.6 秒/)
  assert.doesNotMatch(html, /10000|1000\.48/)
})