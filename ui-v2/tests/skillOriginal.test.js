import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createServer } from 'vite'
import { getPresetInput, getTeamView } from '../src/engine/bridge.js'

const cache = id => JSON.parse(readFileSync(new URL(`../../_scripts/_appfeng-cache/${id}.json`, import.meta.url), 'utf8')).skill
const asPlainText = text => text.replace(/<[^>]+>/g, '')
const escapeText = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;')

test('行检查器在本行设置之前折叠展示选中技能的缓存原文，分段和缺档不串文', async t => {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  t.after(() => server.close())
  const { default: Drawer } = await server.ssrLoadModule('/src/rotation/RowBreakdownDrawer.vue')
  const team = getTeamView(getPresetInput('plan_zanfei'))
  const names = new Map(team.map(member => [member.key, member.name]))
  const render = (actor, code) => renderToString(createSSRApp({
    render: () => h(Drawer, {
      row: { rowIndex: 0, chr: actor, skill: code, t: 0, direct: 0, spectroApplications: [], hits: [] },
      names, skill: team.find(member => member.key === actor)?.skills.find(skill => skill.id === code),
    }, { default: () => h('h3', '本行设置') }),
  }))
  const original = asPlainText(cache(1507).find(entry => entry.name === '黯夜将明').des)
  for (const [code, name] of [['z11', '重斩·破晓伤害'], ['z12', '重斩·将明伤害'], ['z13', '重斩·终夜伤害']]) {
    const html = await render('zan', code)
    const details = html.match(/<details\b[^>]*>[\s\S]*?<\/details>/)?.[0]
    assert.ok(details, '实际抽屉中应有折叠面板')
    assert.match(details, /<summary[^>]*>技能原文<\/summary>/)
    assert.doesNotMatch(details.split('>')[0], /\bopen\b/)
    assert.ok(html.indexOf(details) < html.indexOf('<h3>本行设置</h3>'))
    assert.ok(details.includes(`本行动作：${code} · ${name}`))
    assert.match(details, /共鸣回路「黯夜将明」[^<]*（所属分支全文）/)
    assert.equal(details.match(/<p class="original-text"[^>]*>([\s\S]*?)<\/p>/)?.[1], escapeText(original))
  }
  const fei = await render('fei', 'z11')
  assert.match(fei, /本行动作：z11 · 圣祷赦罪伤害/)
  assert.match(fei, /交错星辉的祝祷/)
  assert.doesNotMatch(fei, /黯夜将明/)
  for (const code of ['进战', '谐1']) {
    const html = await render('zan', code)
    assert.match(html, /本地技能缓存未找到与本行动作对应的原文/)
    assert.doesNotMatch(html, /class="original-text"|固定伤害：基础值/)
  }
})
