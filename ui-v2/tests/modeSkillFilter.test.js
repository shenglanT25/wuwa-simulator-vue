import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createServer } from 'vite'
import { createTeamStore } from '../src/team/teamStore.js'
import { createRotationStore } from '../src/rotation/rotationStore.js'
import {
  MODE_ONLY_SKILLS, isSkillAvailable, modeAtTime, nextRowTime, skillsForMode,
} from '../src/rotation/modeTimeline.js'

const ids = skills => skills.map(skill => skill.id)
const optionValues = html => [...html.matchAll(/<option\b[^>]*\svalue="([^"]*)"/g)].map(match => match[1])
const selectHtml = (html, label) => html.match(new RegExp(`<select[^>]*aria-label="${label}"[^>]*>[\\s\\S]*?<\\/select>`))?.[0] ?? ''

function member(name, modes, mode, skillIds) {
  return {
    key: name, name, echo: { modes, mode },
    skills: skillIds.map(id => ({ id, name: id, type: '变奏', group: '测试分支' })),
  }
}

test('模态时间线与可放技能：默认值、切换边界、同刻轴序、角色隔离与无模态兼容', () => {
  const ls = member('洛瑟菈', ['霜渐', '声骸'], '霜渐', ['a11', 'a21', 'a41', 'e21'])
  const rows = [
    { t: 1, chr: '洛瑟菈', skill: 'a21' },
    { t: 2, chr: '洛瑟菈', event: 'modeSwitch', mode: '声骸' },
    { t: 3, chr: '今汐', event: 'modeSwitch', mode: '声骸' },
  ]
  assert.equal(modeAtTime(ls, rows, 1.999), '霜渐')
  assert.equal(modeAtTime(ls, rows, 2), '声骸')
  assert.equal(modeAtTime(ls, rows, 3), '声骸')
  assert.equal(modeAtTime(ls, rows, 4), '声骸')
  assert.equal(nextRowTime(rows), 3.5)

  const sameTime = [
    { t: 2, chr: '洛瑟菈', event: 'modeSwitch', mode: '声骸' },
    { t: 2, chr: '洛瑟菈', event: 'modeSwitch', mode: '霜渐' },
  ]
  assert.equal(modeAtTime(ls, sameTime, 2), '霜渐')
  assert.deepEqual(ids(skillsForMode(ls, '霜渐')), ['a11', 'a21', 'a41', 'e21'])
  assert.deepEqual(ids(skillsForMode(ls, '声骸')), ['a11', 'a21', 'a41', 'e21'])
  assert.ok(['a11', 'a21', 'a41'].every(id => isSkillAvailable(ls, '霜渐', id) && isSkillAvailable(ls, '声骸', id)))

  const plain = member('今汐', [], '', ['a1', 'e11'])
  assert.equal(modeAtTime(plain, rows, 2), '')
  assert.deepEqual(ids(skillsForMode(plain, '')), ['a1', 'e11'])
})

test('仅原文限定模态的技能被过滤，洛瑟菈/达妮娅不误筛；反向删规则必须漏放', () => {
  const xin = member('心', ['同奏', '电磁'], '电磁', ['变1', '变2', '变3', '变4', '变5', '变6'])
  assert.deepEqual(ids(skillsForMode(xin, '电磁')), ['变1', '变4'])
  assert.deepEqual(ids(skillsForMode(xin, '同奏')), ['变2', '变3', '变5', '变6'])
  assert.deepEqual(ids(skillsForMode(member('爱弥斯', ['震谐', '聚爆'], '聚爆', ['e21', 'a01']), '聚爆')), ['a01'])
  assert.deepEqual(ids(skillsForMode(member('琳奈', ['震谐', '集谐'], '集谐', ['e21', 'e01']), '集谐')), ['e01'])
  assert.deepEqual(ids(skillsForMode(member('达妮娅', ['聚爆', '集谐'], '集谐', ['a01', 'r21']), '集谐')), ['a01', 'r21'])

  const saved = MODE_ONLY_SKILLS.心.变1
  try {
    delete MODE_ONLY_SKILLS.心.变1
    assert.ok(isSkillAvailable(xin, '同奏', '变1'), '删掉生产规则后，电磁专属变1必须漏进同奏候选')
  } finally {
    MODE_ONLY_SKILLS.心.变1 = saved
  }
  assert.equal(isSkillAvailable(xin, '同奏', '变1'), false)
})

test('桌面表格与手机卡片按各自行时刻筛选技能，并显示当前模态标签', async t => {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  t.after(() => server.close())
  const { default: RotationView } = await server.ssrLoadModule('/src/rotation/RotationView.vue')
  const xin = member('心', ['同奏', '电磁'], '电磁', ['变1', '变2', '变3', '变4', '变5', '变6'])
  const rows = [
    { key: 'r0', rowIndex: 0, t: 1, chr: '心', skill: '变1', direct: 0, hitCount: 0 },
    { key: 'r1', rowIndex: 1, t: 2, chr: '心', event: 'modeSwitch', mode: '同奏', direct: 0, hitCount: 0 },
    { key: 'r2', rowIndex: 2, t: 3, chr: '心', skill: '变2', direct: 0, hitCount: 0 },
    { key: 'r3', rowIndex: 3, t: 4, chr: '心', skill: '变1', direct: 0, hitCount: 0 },
  ]
  const props = {
    rows, names: new Map([['心', '心']]), members: [xin], rotation: {},
    result: { rows: [], hits: [], autoSources: [], direct: 0, effect: 0 },
  }
  let desktop = false
  const previous = globalThis.matchMedia
  globalThis.matchMedia = () => ({ matches: desktop })
  t.after(() => {
    if (previous === undefined) delete globalThis.matchMedia
    else globalThis.matchMedia = previous
  })
  for (desktop of [true, false]) {
    const html = await renderToString(createSSRApp(RotationView, props))
    const firstLabel = desktop ? '第 1 步技能' : '切换第 1 步技能'
    const thirdLabel = desktop ? '第 3 步技能' : '切换第 3 步技能'
    const legacyLabel = desktop ? '第 4 步技能' : '切换第 4 步技能'
    const first = optionValues(selectHtml(html, firstLabel))
    const third = optionValues(selectHtml(html, thirdLabel))
    const legacy = optionValues(selectHtml(html, legacyLabel))
    assert.ok(first.includes('变1') && first.includes('变4') && !first.includes('变2'))
    assert.ok(third.includes('变2') && !third.includes('变1'))
    assert.ok(legacy.includes('变1') && legacy.includes('变2'), '旧轴当前技能必须作为保留项显示')
    assert.match(html, desktop ? /class="axis-mode-tag"[^>]*>模态 · 电磁</ : /class="card-mode-tag"[^>]*> · 模态 · 电磁</)
    assert.match(html, desktop ? /class="axis-mode-tag"[^>]*>模态 · 同奏</ : /class="card-mode-tag"[^>]*> · 模态 · 同奏</)
  }
})

test('底栏全部技能与快捷技能按追加时刻的模态过滤', async t => {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  t.after(() => server.close())
  const { default: QuickAxisBar } = await server.ssrLoadModule('/src/rotation/QuickAxisBar.vue')
  const xin = member('心', ['同奏', '电磁'], '电磁', ['变1', '变2', '变3', '变4', '变5', '变6'])
  const render = rows => renderToString(createSSRApp(QuickAxisBar, { members: [xin], rows, hasRows: rows.length > 0 }))
  const initial = await render([])
  assert.ok(optionValues(selectHtml(initial, '全部技能')).includes('变1'))
  assert.ok(!optionValues(selectHtml(initial, '全部技能')).includes('变2'))
  const switched = await render([{ t: 1, chr: '心', event: 'modeSwitch', mode: '同奏' }])
  assert.ok(optionValues(selectHtml(switched, '全部技能')).includes('变2'))
  assert.ok(!optionValues(selectHtml(switched, '全部技能')).includes('变1'))
  assert.doesNotMatch(switched, /data-quick="[1-4]"[\s\S]*?变1/)
})

test('写回层拒绝当前模态不可放技能，但允许旧轴原样载入与保留', () => {
  const team = createTeamStore()
  const key = team.catalog.characters.find(character => character.name === '心').key
  team.changeCharacter('main', key)
  assert.ok(team.current.value.members.some(member => member.key === key), team.error.value)
  team.changeLoadout(key, 'mode', '电磁')
  assert.equal(team.current.value.members.find(member => member.key === key).echo.mode, '电磁', team.error.value)
  const rotation = createRotationStore(team)
  assert.equal(rotation.appendSkill(key, '变1'), true, team.error.value)
  assert.equal(rotation.appendSkill(key, '变2'), false)
  assert.match(team.error.value, /电磁/)

  assert.equal(rotation.appendEvent({ t: 0.5, chr: key, event: 'modeSwitch', mode: '同奏' }) != null, true, team.error.value)
  assert.equal(rotation.appendSkill(key, '变2'), true, team.error.value)
  assert.equal(rotation.appendSkill(key, '变1'), false)
  assert.match(team.error.value, /同奏/)

  const oldRows = [
    { t: 0, chr: '心', skill: '变1' },
    { t: 0.5, chr: '心', event: 'modeSwitch', mode: '同奏' },
    { t: 1, chr: '心', skill: 'a01' },
  ]
  assert.ok(team.replaceRows(oldRows), team.error.value)
  const lastKey = rotation.rows.value.at(-1).key
  assert.equal(rotation.updateRow(lastKey, 'skill', '变1'), false)
  assert.match(team.error.value, /同奏/)
  assert.equal(team.current.value.input.rows.at(-1).skill, 'a01')
})
