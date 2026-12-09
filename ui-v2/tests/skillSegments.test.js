import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createServer } from 'vite'
import { getPresetInput, getTeamView } from '../src/engine/bridge.js'
import { SEGMENT_FPS, formatSeconds, frameToSeconds, segmentRows } from '../src/rotation/skillSegments.js'

// 阶段 1 的只读段表：数据侧 segments → 展示行 → 组件渲染。
// 判据分三层：① 纯函数（口径）② 组件（有/无/待校准三种渲染）③ 生产数据贯通（catalog 真的带出 segments）。

const pendingSkill = {
  id: 'r11',
  hits: [198.81, 795.24],
  segments: {
    fps: 60, status: 'pending-video', calibrated: false,
    steps: [
      { id: 's1', name: '第1段', hit: 0, startFrame: 0, damageFrame: 0, endFrame: 0, cancelFromFrame: 0, cancelToFrame: 0 },
      { id: 's2', name: '第2段', hit: 1, startFrame: 0, damageFrame: 0, endFrame: 0, cancelFromFrame: 0, cancelToFrame: 0 },
    ],
    endFrame: 0, source: 'pending', note: '未录帧',
  },
}

const videoSkill = {
  id: '变11',
  hits: [16.9, 16.9, 16.9, 118.3],
  coopSegments: [0, 1, 2],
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

test('段表口径：pending-video 只给段号与倍率，时间列一律 null（不编造帧数）', () => {
  const view = segmentRows(pendingSkill)
  assert.equal(view.calibrated, false)
  assert.equal(view.status, 'pending-video')
  assert.equal(view.rows.length, 2)
  assert.deepEqual(view.rows.map(row => row.mult), [198.81, 795.24])
  for (const row of view.rows) {
    assert.equal(row.windup, null)
    assert.equal(row.damageAt, null)
    assert.equal(row.recovery, null)
    assert.equal(row.cancelFrom, null)
    assert.equal(row.cancelTo, null)
  }
  assert.equal(formatSeconds(view.rows[0].windup), '—')
})

test('段表口径：calibrated 时前摇/判定/后摇/取消窗由整数帧换算，保留 6 位小数', () => {
  const view = segmentRows(videoSkill)
  assert.equal(view.calibrated, true)
  assert.equal(view.rows.length, 4)
  const first = view.rows[0]
  assert.equal(first.windup, frameToSeconds(9))
  assert.equal(first.damageAt, frameToSeconds(9))
  assert.equal(first.recovery, frameToSeconds(6))
  assert.equal(first.cancelFrom, frameToSeconds(15))
  assert.equal(first.cancelTo, frameToSeconds(24))
  assert.equal(frameToSeconds(1), 0.016667)         // 1/60 = 0.0166666… → 6 位
  assert.equal(frameToSeconds(60), 1)
  assert.equal(SEGMENT_FPS, 60)
  assert.equal(formatSeconds(frameToSeconds(9)), '0.15')
})

test('段表口径：协同段标记来自 coopSegments，且无 segments 的技能返回 null', () => {
  const view = segmentRows(videoSkill)
  assert.deepEqual(view.rows.map(row => row.coop), [true, true, true, false])
  assert.equal(segmentRows({ id: 'a01', hits: [51.08] }), null)
  assert.equal(segmentRows(null), null)
})

test('生产数据贯通：catalog 的 skills[] 带出真实 segments，且 pending-video 的帧位全是 0', () => {
  const team = getTeamView(getPresetInput('plan_zanfei'))
  const zanni = team.find(member => member.name === '赞妮')
  assert.ok(zanni, 'plan_zanfei 里应有赞妮')
  const z13 = zanni.skills.find(skill => skill.id === 'z13')
  assert.ok(z13, '赞妮应有 z13')
  assert.ok(z13.segments, 'z13 应带出 segments（阶段 1 数据）')
  assert.equal(z13.segments.status, 'pending-video')
  assert.equal(z13.segments.calibrated, false)
  assert.equal(z13.segments.steps.length, z13.hits.length)
  for (const step of z13.segments.steps) {
    for (const key of ['startFrame', 'damageFrame', 'endFrame', 'cancelFromFrame', 'cancelToFrame']) {
      assert.equal(step[key], 0, `${key} 在 pending-video 下必须是 0`)
    }
  }
  // 没有 segments 的技能必须原样（null），不能被别的技能串味
  const plain = zanni.skills.find(skill => skill.id !== 'z13')
  assert.ok(plain, '赞妮应有其它技能')
  assert.equal(plain.segments, null)
})

test('组件：pending-video 显示「待校准」且不出现具体秒数；calibrated 显示四个时间列；无段表整块不渲染', async t => {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  t.after(() => server.close())
  const { default: Table } = await server.ssrLoadModule('/src/rotation/SkillSegmentTable.vue')
  const render = skill => renderToString(createSSRApp({ render: () => h(Table, { skill }) }))

  const pendingHtml = await render(pendingSkill)
  assert.match(pendingHtml, /data-seg-pending/)
  assert.match(pendingHtml, /待校准/)
  assert.doesNotMatch(pendingHtml, /0\.15s/)

  const videoHtml = await render(videoSkill)
  assert.match(videoHtml, /协同/)
  assert.match(videoHtml, /0\.15s/)          // 前摇 9 帧
  assert.match(videoHtml, /0\.4s/)           // 后摇 6 帧 = 0.1 / 取消窗 24 帧 = 0.4
  assert.doesNotMatch(videoHtml, /data-seg-pending/)

  const noneHtml = await render({ id: 'a01', hits: [51.08] })
  assert.doesNotMatch(noneHtml, /skill-segments/)
})