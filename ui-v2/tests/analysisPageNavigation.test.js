import assert from 'node:assert/strict'
import test from 'node:test'
import { nextTick, reactive } from 'vue'
import { axisPageOf, createAxisPageNavigation } from '../src/layout/axisPageNavigation.js'
import { analysisSources, readAnalysisInput, useAnalysisSources } from '../src/analysis/analysisSources.js'

function fakeBrowser(hash = '') {
  const location = { hash, href: `file:///calculator.html${hash}` }
  const calls = []
  function update(kind, url) {
    calls.push([kind, url])
    const next = new URL(url, location.href)
    Object.assign(location, { href: next.href, hash: next.hash })
  }
  return { location, calls, history: {
    pushState: (_state, _title, url) => update('push', url), replaceState: (_state, _title, url) => update('replace', url),
  } }
}

test('分析一级入口支持刷新、历史返回及拒绝丢弃时恢复 URL', () => {
  assert.equal(axisPageOf(''), 'axis')
  assert.equal(axisPageOf('#elsewhere'), 'axis')
  assert.equal(axisPageOf('#analysis'), 'analysis')
  assert.equal(axisPageOf('#echo-import'), 'echo-import')
  const browser = fakeBrowser()
  let allowed = false
  const seen = []
  const nav = createAxisPageNavigation(browser, { canLeave: () => allowed, onSwitch: page => seen.push(page) })
  assert.equal(nav.go('analysis'), false)
  assert.deepEqual(browser.calls, [])
  browser.location.hash = '#analysis'
  assert.equal(nav.sync(), false)
  assert.deepEqual(browser.calls, [['replace', 'file:///calculator.html']])
  allowed = true
  assert.equal(nav.go('analysis'), true)
  browser.location.hash = ''
  assert.equal(nav.sync(), true)
  browser.location.hash = '#analysis'
  assert.equal(nav.sync(), true)
  assert.deepEqual(seen, ['analysis', 'axis', 'analysis'])
  assert.deepEqual(browser.calls.at(-1), ['push', '#analysis'])
})

test('配装图片导入是独立一级页面，可进入并返回编辑页', () => {
  const browser = fakeBrowser()
  const seen = []
  const nav = createAxisPageNavigation(browser, { onSwitch: page => seen.push(page) })
  assert.equal(nav.go('echo-import'), true)
  assert.equal(browser.location.hash, '#echo-import')
  assert.equal(nav.go('axis'), true)
  assert.equal(browser.location.hash, '#axis')
  assert.deepEqual(seen, ['echo-import', 'axis'])
})

test('分析复用草稿快照，已保存轴按自身规则读取并与编辑输入隔离', async () => {
  const draft = { input: { rows: [], resourceRules: { draft: true } }, result: {}, members: [] }
  const stored = { version: 1, rows: [], resourceRules: {} }
  const props = reactive({ active: true, catalog: { presets: [{ id: 'p', name: '可见' }, { id: 'h', hidden: true }] }, plans: [{ name: '保存轴', input: stored }], draft })
  const state = useAnalysisSources(props)
  assert.equal(state.snapshot.value, props.draft)
  assert.deepEqual(state.sources.value.map(item => item.key), ['draft:current', 'plan:保存轴', 'preset:p'])
  const [, saved, preset] = analysisSources(props.catalog, props.plans, draft)
  assert.deepEqual(readAnalysisInput(saved, draft).resourceRules, {})
  let reads = 0
  assert.deepEqual(readAnalysisInput(preset, draft, id => { reads++; return { presetId: id, rows: [] } }), { presetId: 'p', rows: [] })
  assert.equal(reads, 1)
  await state.selectSource(saved.key)
  assert.deepEqual(state.snapshot.value.input, stored)
  assert.notEqual(state.snapshot.value.input, stored)
  props.plans = []
  await nextTick()
  assert.equal(state.snapshot.value, props.draft)
  assert.match(state.error.value, /已删除/)
})
