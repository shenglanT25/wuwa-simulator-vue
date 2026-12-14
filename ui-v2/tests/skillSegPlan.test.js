import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { createSSRApp, h, nextTick, reactive } from 'vue'
import { compileScript, parse } from 'vue/compiler-sfc'
import { renderToString } from 'vue/server-renderer'
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'
import { skillOriginalSource } from '../build/skillOriginalSource.js'
import { equipmentTextSource } from '../build/equipmentTextSource.js'
import { createTeamStore } from '../src/team/teamStore.js'
import { createPlanStore } from '../src/plans/planStore.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'
import { getPresetInput, getTeamView, simulateAxis } from '../src/engine/bridge.js'
import { encodePlan, readPlan } from '../src/plans/planFile.js'
import { copySegmentRows } from '../src/rotation/rotationSegments.js'
import { selectRowBreakdown } from '../src/rotation/rowBreakdown.js'
import { normalizeSegPlan, normalizeSwitchPolicy, toggleSegmentSelection } from '../src/rotation/skillSegmentPlan.js'
import { mountComponent } from './helpers/componentHost.js'

const videoSkill = {
  id: '变11', name: '测试多段技能', type: '共鸣解放', castTypes: ['共鸣解放'],
  hits: [16.9, 16.9, 16.9, 118.3], coopSegments: [0, 1, 2],
  segments: {
    fps: 60, status: 'video', calibrated: true,
    steps: [
      { id: 's1', name: '第1段', hit: 0, startFrame: 0, damageFrame: 9, endFrame: 15, cancelFromFrame: 15, cancelToFrame: 24 },
      { id: 's2', name: '第2段', hit: 1, startFrame: 15, damageFrame: 22, endFrame: 30, cancelFromFrame: 30, cancelToFrame: 38 },
      { id: 's3', name: '第3段', hit: 2, startFrame: 38, damageFrame: 45, endFrame: 52, cancelFromFrame: 52, cancelToFrame: 60 },
      { id: 's4', name: '第4段', hit: 3, startFrame: 60, damageFrame: 70, endFrame: 80, cancelFromFrame: 80, cancelToFrame: 90 },
    ],
    endFrame: 95, source: 'video:fixture#frame540', note: 'fixture',
  },
}
const pendingSkill = {
  ...videoSkill,
  segments: {
    ...videoSkill.segments, status: 'pending-video', calibrated: false,
    steps: videoSkill.segments.steps.map(step => ({ ...step, startFrame: 0, damageFrame: 0, endFrame: 0, cancelFromFrame: 0, cancelToFrame: 0 })),
    endFrame: 0, source: 'pending', note: '未录帧',
  },
}

function memory() {
  const values = new Map()
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
}
function boot(storage) {
  const team = createTeamStore()
  return { team, workspace: createPlanStore(team, () => storage), rotation: createRotationStore(team) }
}

async function componentServer(t) {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    configFile: false,
    resolve: { preserveSymlinks: true },
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null, ws: false },
    plugins: [skillOriginalSource(), equipmentTextSource(), {
      name: 'ssr-sfc-no-esbuild',
      enforce: 'pre',
      load(id) {
        if (!id.endsWith('.vue')) return
        const filename = id.split('?')[0]
        const { descriptor } = parse(readFileSync(filename, 'utf8'), { filename })
        return compileScript(descriptor, { id, inlineTemplate: true }).content
      },
    }],
  })
  t.after(() => server.close())
  return server
}

function ledgerFixture() {
  const action = {
    idx: 0, rowIdx: 0, t: 1, dmg: 0, name: '动作起点', segAction: true, castSegs: 4,
    plannedEndFrame: 95, actualEndFrame: 52, endedEarly: true, segDropped: 2, switchPolicy: 'frames', factors: [],
    // ★ 审查四轮：`segEmpty` / `subsetSegs` / `truncatedSegs` 必须经 rowBreakdown 转发到视图（旧白名单缺这 4 个 ⇒ 标签永不渲染）
    segEmpty: false, subsetSegs: 2, truncatedSegs: 1,
  }
  const segment = {
    idx: 1, rowIdx: 0, t: 1.15, dmg: 10, name: '第1段', segmentIndex: 0, castSegs: 4, hitT: 1.15, coop: true, factors: [],
  }
  const result = {
    rows: [{ rowIndex: 0, t: 1, chr: 'jin', skill: '变11', direct: 10, hitIndexes: [0, 1] }],
    hits: [action, segment], spectroApplications: [],
  }
  return selectRowBreakdown(result, 0)
}

test('segPlan/switchPolicy 经方案 JSON 导出导入往返不丢，且 only/skip 分行保留', () => {
  const input = {
    version: 1,
    rows: [
      { t: 0, chr: 'jin', skill: '变11', segPlan: { only: [0, 2], at: 'first', keepOnSwitch: [3] }, switchPolicy: { mode: 'frames', lingerFrames: 42, leaveFrame: 60, keepPendingSegments: true } },
      { t: 1, chr: 'jin', skill: '变11', segPlan: { skip: [1], cancelAfter: 0, at: 'last' }, switchPolicy: { mode: 'none', keepPendingSegments: true } },
    ],
  }
  const text = encodePlan('段计划往返', { input, source: null })
  const restored = readPlan(JSON.parse(text))
  assert.deepEqual(restored.input, input)
})

test('工作区存档与 JSON 文件导入都保留 segPlan/switchPolicy', () => {
  const disk = memory()
  const first = boot(disk)
  // `member.skills`（teamStore 精简版）与 `catalog.skills`（引擎 loadSkillsFor 白名单）都**不带** segments；
// 段表只由 `getTeamView()`（build/factorySource.js 从 window.DATA_SKILLS_DB 带出）提供 —— 见阶段 1 的贯通测试。
  const view = getTeamView(getPresetInput('plan_zanfei'))
  const holder = view.find(item => item.skills.some(s => s.segments?.steps?.length))
  assert.ok(holder, '生产 getTeamView 应有带 segments 的技能')
  const skill = holder.skills.find(s => s.segments?.steps?.length)
  first.team.selectPreset('plan_zanfei')
  const idOf = (s) => s?.id ?? s?.code ?? s?.skill ?? s?.sid
  const member = first.team.current.value.members.find(item => (item.skills || []).some(s => idOf(s) === skill.id))
  assert.ok(member, `应有角色拥有该技能（${skill.id}）`)
  assert.equal(first.rotation.appendSkill(member.key, skill.id), true)
  const key = first.rotation.rows.value.at(-1).key
  assert.equal(first.rotation.updateRow(key, 'segPlan', { skip: [1], cancelAfter: 0, at: 'first' }), true)
  assert.equal(first.rotation.updateRow(key, 'switchPolicy', { mode: 'frames', lingerFrames: 30, leaveFrame: null, keepPendingSegments: true }), true)
  first.workspace.saveAs('段计划存档')
  const expected = first.team.current.value.input.rows
  assert.deepEqual(expected.at(-1).segPlan, { skip: [1], cancelAfter: 0, at: 'first' })
  assert.deepEqual(expected.at(-1).switchPolicy, { mode: 'frames', lingerFrames: 30, keepPendingSegments: true })

  const reopened = boot(disk)
  assert.deepEqual(reopened.team.current.value.input.rows, expected)
  const imported = boot(memory())
  assert.equal(imported.workspace.importFile(first.workspace.exportFile(), '段计划.json'), true)
  assert.deepEqual(imported.team.current.value.input.rows, expected)
})

test('空对象、空数组、null 与 false 不写 segPlan/switchPolicy 键', () => {
  assert.equal(normalizeSegPlan({ only: [], skip: [], cancelAfter: null }, 4), undefined)
  assert.equal(normalizeSwitchPolicy({ mode: '', lingerFrames: null, leaveFrame: null, keepPendingSegments: false }), undefined)
  const input = { version: 1, rows: [{ t: 0, chr: 'jin', skill: 'a1', segPlan: {}, switchPolicy: { leaveFrame: null } }] }
  const parsed = JSON.parse(encodePlan('空值', { input, source: null }))
  assert.equal(Object.hasOwn(parsed.input.rows[0], 'segPlan'), false)
  assert.equal(Object.hasOwn(parsed.input.rows[0], 'switchPolicy'), false)
})

test('only 与 skip 互斥：选任一项都会清空另一项', () => {
  assert.deepEqual(toggleSegmentSelection({ only: [0] }, 'skip', 1, 4), { skip: [1] })
  assert.deepEqual(toggleSegmentSelection({ skip: [1] }, 'only', 2, 4), { only: [2] })
  assert.deepEqual(normalizeSegPlan({ only: [0], skip: [1] }, 4), { only: [0] })
})

test('switchPolicy.mode 三态与字段归一化不写死', () => {
  assert.deepEqual(normalizeSwitchPolicy({ mode: 'frames', lingerFrames: 15, leaveFrame: 30, keepPendingSegments: true }),
    { mode: 'frames', lingerFrames: 15, leaveFrame: 30, keepPendingSegments: true })
  assert.deepEqual(normalizeSwitchPolicy({ mode: 'none', lingerFrames: 99 }), { mode: 'none' })
  assert.deepEqual(normalizeSwitchPolicy({ mode: 'remainingAction' }), { mode: 'remainingAction' })
})

test('复制轴行保留 segPlan/switchPolicy', () => {
  const row = { t: 1, chr: 'jin', skill: '变11', segPlan: { skip: [1] }, switchPolicy: { mode: 'frames', lingerFrames: 30 } }
  const copied = copySegmentRows([row], 1, 1, 2, 0)
  assert.equal(copied.length, 2)
  for (const item of copied) {
    assert.deepEqual(item.segPlan, row.segPlan)
    assert.deepEqual(item.switchPolicy, row.switchPolicy)
  }
})

test('组件交互：only/skip 当场互斥，switchPolicy 模式与帧数可编辑', async t => {
  const server = await componentServer(t)
  const { default: Editor } = await server.ssrLoadModule('/src/rotation/SkillSegmentPlanEditor.vue')
  const calls = []
  const row = reactive({ segPlan: { only: [0] } })
  const find = mountComponent(t, Editor, {
    row, skill: videoSkill,
    apply: (field, value) => {
      calls.push({ field, value })
      row[field] = value
      return true
    },
  })
  const nodes = []
  const visit = node => { nodes.push(node); for (const child of node.children ?? []) visit(child) }
  visit(find(node => node.tag === 'section'))
  const policyFieldset = nodes.find(node => node.tag === 'fieldset' && node.props['data-seg-switch-policy'] !== undefined)
  assert.notEqual(policyFieldset.props.disabled, true, '已启用 segPlan 时滞留控件必须可用')
  const checkboxes = nodes.filter(node => node.tag === 'input' && node.props.type === 'checkbox')
  checkboxes[6].props.onChange({ target: { checked: true } })
  assert.deepEqual(calls.at(-1), { field: 'segPlan', value: { skip: [1] } })
  const selects = nodes.filter(node => node.tag === 'select')
  selects[2].props.onChange({ target: { value: 'frames' } })
  assert.deepEqual(calls.at(-1), { field: 'switchPolicy', value: { mode: 'frames', lingerFrames: 0 } })
  const numbers = nodes.filter(node => node.tag === 'input' && node.props.type === 'number')
  numbers[0].props.onChange({ target: { value: '42' } })
  assert.deepEqual(calls.at(-1), { field: 'switchPolicy', value: { mode: 'frames', lingerFrames: 42 } })
})

test('组件交互：未启用 segPlan 时切人滞留整组禁用并提示，启用后解锁', async t => {
  const server = await componentServer(t)
  const { default: Editor } = await server.ssrLoadModule('/src/rotation/SkillSegmentPlanEditor.vue')
  const calls = []
  const row = reactive({})
  const find = mountComponent(t, Editor, {
    row, skill: videoSkill,
    apply: (field, value) => { calls.push({ field, value }); row[field] = value; return true },
  })
  const collect = () => {
    const nodes = []
    const visit = node => { nodes.push(node); for (const child of node.children ?? []) visit(child) }
    visit(find(node => node.tag === 'section'))
    return nodes
  }
  const textOf = node => {
    const texts = []
    const visit = current => { texts.push(current.text); for (const child of current.children ?? []) visit(child) }
    visit(node)
    return texts.join('')
  }
  let nodes = collect()
  const disabledFieldset = () => nodes.find(node => node.tag === 'fieldset' && node.props['data-seg-switch-policy'] !== undefined)
  assert.equal(disabledFieldset().props.disabled, true)
  const hint = nodes.find(node => node.props?.['data-seg-switch-policy-disabled'] !== undefined)
  assert.match(textOf(hint), /未启用段计划时，滞留\/离场设置不会生效/)

  nodes.find(node => node.tag === 'input' && node.props.type === 'checkbox').props.onChange({ target: { checked: true } })
  await nextTick()
  nodes = collect()
  assert.notEqual(disabledFieldset().props.disabled, true)
  assert.equal(nodes.find(node => node.props?.['data-seg-switch-policy-disabled'] !== undefined), undefined)
  nodes.filter(node => node.tag === 'select')[2].props.onChange({ target: { value: 'none' } })
  assert.deepEqual(calls.at(-1), { field: 'switchPolicy', value: { mode: 'none' } })
})

test('组件交互：旧行只有 switchPolicy 时显示残留提示，不自动删字段', async t => {
  const server = await componentServer(t)
  const { default: Editor } = await server.ssrLoadModule('/src/rotation/SkillSegmentPlanEditor.vue')
  const calls = []
  const row = reactive({ switchPolicy: { mode: 'frames', lingerFrames: 42 } })
  const find = mountComponent(t, Editor, {
    row, skill: videoSkill,
    apply: (field, value) => { calls.push({ field, value }); row[field] = value; return true },
  })
  const collect = () => {
    const nodes = []
    const visit = node => { nodes.push(node); for (const child of node.children ?? []) visit(child) }
    visit(find(node => node.tag === 'section'))
    return nodes
  }
  const textOf = node => {
    const texts = []
    const visit = current => { texts.push(current.text); for (const child of current.children ?? []) visit(child) }
    visit(node)
    return texts.join('')
  }
  let nodes = collect()
  const hint = nodes.find(node => node.props?.['data-seg-switch-policy-residual'] !== undefined)
  assert.ok(hint, '孤立 switchPolicy 必须有可见残留提示')
  assert.match(textOf(hint), /字段会原样保留、当前不参与结算/)
  assert.deepEqual(calls, [], '渲染提示不得自动调用 apply')
  assert.deepEqual(row.switchPolicy, { mode: 'frames', lingerFrames: 42 })

  nodes.find(node => node.tag === 'input' && node.props.type === 'checkbox').props.onChange({ target: { checked: true } })
  await nextTick()
  assert.deepEqual(calls.at(-1), { field: 'segPlan', value: { at: 'last' } })
  assert.deepEqual(row.switchPolicy, { mode: 'frames', lingerFrames: 42 }, '启用段计划不得顺手删除旧策略')
  nodes = collect()
  assert.equal(nodes.find(node => node.props?.['data-seg-switch-policy-residual'] !== undefined), undefined)
})

test('引擎：同一 switchPolicy 无 segPlan 不生效，有 segPlan 才截断', () => {
  const chr = String.fromCharCode(0x574e, 0x7279, 0x857e, 0x62c9)
  const code = String.fromCharCode(0x53d8) + '11'
  const segments = {
    fps: 60, status: 'video', calibrated: true, endFrame: 40,
    steps: [0, 10, 20, 30].map((frame, index) => ({
      id: `s${index + 1}`, name: `第${index + 1}段`, hit: index,
      startFrame: frame, damageFrame: frame, endFrame: frame + 6,
      cancelFromFrame: frame + 2, cancelToFrame: frame + 6,
    })),
    source: 'probe', note: 'probe',
  }
  const overrides = { [`${chr}|${code}`]: { segments } }
  const run = row => simulateAxis({
    version: 1, team: { main: chr, sub1: '千咲', sub2: '守岸人' },
    rows: [{ t: 0, chr, skill: code, mult: null, times: 1, res: 0, ...row }],
    axisInputs: { segMode: 1 }, skillSegmentOverrides: overrides,
  })
  const plain = run({})
  const ignored = run({ switchPolicy: { mode: 'none', leaveFrame: 0 } })
  const active = run({ segPlan: { at: 'last' }, switchPolicy: { mode: 'none', leaveFrame: 0 } })
  assert.equal(ignored.total, plain.total, '无 segPlan 时策略必须逐位无效')
  assert.equal(plain.hits.length, 4)
  assert.equal(active.total, 296.27213642353195)
  assert.equal(active.hits.length, 2, '有 segPlan 时只保留动作起点与第 1 段')
})

test('rowBreakdown：段行从动作起点行继承收尾字段（真转发判据，段行自身不带任何字段）', () => {
  // 为什么不用 ledgerFixture：它是**预计算过**的（内部已调 selectRowBreakdown），改坏转发也不影响它。
  // 这里给一条「段行什么都不带」的原始账本，字段只能来自 rowBreakdown 的 castEnd 转发。
  const result = {
    rows: [{ rowIndex: 0, t: 1, chr: 'jin', skill: '变11', direct: 10, hitIndexes: [0, 1] }],
    hits: [
      { idx: 0, segAction: true, castSegs: 4, endedEarly: true, plannedEndFrame: 95, actualEndFrame: 52, subsetSegs: 2, segEmpty: false, factors: [] },
      { idx: 1, segmentIndex: 0, factors: [] },
    ],
    spectroApplications: [],
  }
  const seg = selectRowBreakdown(result, 0).hits[1]
  assert.equal(seg.endedEarly, true, '段行必须继承 endedEarly（只能由转发提供）')
  assert.equal(seg.plannedEndFrame, 95)
  assert.equal(seg.actualEndFrame, 52)
  assert.equal(seg.castSegs, 4)
  assert.equal(seg.subsetSegs, 2)
})

test('SSR：有 segments 的行检查器出现段计划控件、pending-video 未校准提示与账本段标签', async t => {
  const server = await componentServer(t)
  const { default: Drawer } = await server.ssrLoadModule('/src/rotation/RowBreakdownDrawer.vue')
  const row = ledgerFixture()
  const render = skill => renderToString(createSSRApp({ render: () => h(Drawer, {
    row, names: new Map([['jin', '测试角色']]), selectedHit: 0, skill, showShaoguangSummary: false,
    followUp: null, followUpKind: '', unknownGroup: null, followUpSummary: null, applySegment: () => true,
  }) }))

  const html = await render(videoSkill)
  assert.match(html, /段计划与切人滞留/)
  assert.match(html, /只打这几段/)
  assert.match(html, /第几段后取消后摇/)
  assert.match(html, /加性\/资源倍率落点/)
  assert.match(html, /滞留模式/)
  assert.match(html, /动作起点（0 伤）/)
  assert.match(html, /第 1\/4 段 · t=1\.15s/)
  assert.match(html, /协同段/)
  assert.match(html, /被打断（95\/52）/)
  // ★ 审查四轮必修：`subsetSegs` 必须真的渲染成「只打了 M/N 段」（旧白名单缺字段 ⇒ 永不出现 / castSegs 为 undefined）
  assert.match(html, /只打了 2\/4 段/)
  assert.match(html, /资源 \/ Buff \/ 偏谐在此拍一次/)
  assert.match(html, /只结算命中与扣血/)

  const pendingHtml = await render(pendingSkill)
  assert.match(pendingHtml, /帧位未校准，段模式不会生效/)
  assert.match(pendingHtml, /控件可先编辑并保存/)

  // ★ 审查五轮 B：上面的「只打了 2/4 段」「被打断（95/52）」渲染的是**动作起点行**，它**自带**这些字段，
  //   所以那两条断言**不经过** `rowBreakdown.js` 的 `castEnd` 转发（假绿）。段行（`selectedHit: 1`）不自带
  //   `endedEarly/plannedEndFrame/actualEndFrame`，只能由转发提供 ⇒ 渲段行才是真判据。
  const segHtml = await renderToString(createSSRApp({ render: () => h(Drawer, {
    row, names: new Map([['jin', '测试角色']]), selectedHit: 1, skill: videoSkill, showShaoguangSummary: false,
    followUp: null, followUpKind: '', unknownGroup: null, followUpSummary: null, applySegment: () => true,
  }) }))
  assert.match(segHtml, /被打断（95\/52）/)
})

test('SSR：无 segments 不显示段计划；轴级 segMode 由数据驱动自动出现', async t => {
  const server = await componentServer(t)
  const { default: Drawer } = await server.ssrLoadModule('/src/rotation/RowBreakdownDrawer.vue')
  const { default: Settings } = await server.ssrLoadModule('/src/calculation/CalculationSettings.vue')
  const row = ledgerFixture()
  const drawerHtml = await renderToString(createSSRApp({ render: () => h(Drawer, {
    row, names: new Map([['jin', '测试角色']]), selectedHit: 0, skill: { id: 'a1', hits: [1] }, showShaoguangSummary: false,
    followUp: null, followUpKind: '', unknownGroup: null, followUpSummary: null, applySegment: () => true,
  }) }))
  assert.doesNotMatch(drawerHtml, /段计划与切人滞留/)

  const team = createTeamStore()
  assert.ok(team.catalog.axisInputs.some(field => field.key === 'segMode' && field.def === 0))
  const settingsHtml = await renderToString(createSSRApp({ render: () => h(Settings, {
    snapshot: team.current.value, catalog: team.catalog, expanded: true,
  }) }))
  assert.match(settingsHtml, /技能分段·段执行/)
})
