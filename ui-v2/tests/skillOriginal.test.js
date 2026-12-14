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
    const textBlock = details.match(/<p class="original-text"[^>]*>([\s\S]*?)<\/p>/)?.[1]
    assert.ok(textBlock)
    const renderedText = textBlock.replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<span class="current-skill-badge"[^>]*>当前技能<\/span>/g, '')
      .replace(/<\/span>\s*<span[^>]*>/g, '\n').replace(/<[^>]+>/g, '')
    assert.equal(renderedText, original)
    assert.equal(details.match(/data-current-skill=/g)?.length, 1)
    assert.equal(textBlock.match(/class="[^"]*original-line[^"]*"/g)?.length, original.split('\n').length)
    const heading = { z11: '重斩·破晓', z12: '重斩·将明', z13: '重斩·终夜' }[code]
    const current = textBlock.match(/<span class="[^"]*is-current[^"]*"[^>]*>([\s\S]*?)<\/span>/)?.[1]
    const expectedLine = original.split('\n').find(line => line.includes(heading))
    assert.equal(current?.replace(/<[^>]+>/g, ''), `${expectedLine}当前技能`)
    const firstLine = textBlock.match(/<span class="original-line"[^>]*>([\s\S]*?)<\/span>/)?.[1]
    assert.equal(firstLine?.replace(/<[^>]+>/g, ''), original.split('\n')[0], '非当前行不得带高亮 class')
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

test('技能原文只标当前技能行，绯雪归刃命中子技能标题且保留全文换行', async t => {
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  t.after(() => server.close())
  const { default: SkillOriginal } = await server.ssrLoadModule('/src/rotation/SkillOriginal.vue')
  const { skillOriginalLines } = await server.ssrLoadModule('/src/rotation/skillOriginals.js')
  const skill = { id: 'r11', name: '预求我身·归刃基础伤害', group: '预求我身', sname: '预求我身·归刃' }
  const html = await renderToString(createSSRApp(SkillOriginal, { actor: '绯雪', code: 'r11', skill }))
  assert.equal(html.match(/data-current-skill=/g)?.length, 1)
  const current = html.match(/<span class="[^"]*is-current[^"]*"[^>]*>([\s\S]*?)<\/span>/)?.[1]
  assert.equal(current?.replace(/<[^>]+>/g, ''), '预求我身·归刃当前技能')
  assert.match(html, /<span class="original-line"[^>]*>预求我身·见心/)

  const sample = { text: '标题甲\n正文提到标题乙\n标题乙\n代码行 r77\n其他' }
  assert.deepEqual(skillOriginalLines(sample, { name: '标题甲', group: '标题乙' }, 'r77').map(line => line.current), [true, false, false, false, false])
  assert.deepEqual(skillOriginalLines(sample, { name: '正文提到标题乙' }, '').map(line => line.current), [false, true, false, false, false])
  assert.deepEqual(skillOriginalLines(sample, { name: '不存在' }, 'r77').map(line => line.current), [false, false, false, true, false])
  assert.deepEqual(skillOriginalLines(sample, { name: '不存在' }, '').map(line => line.current), [false, false, false, false, false])
  assert.equal(skillOriginalLines(sample, { name: '不存在' }, '').map(line => line.text).join('\n'), sample.text)
})
