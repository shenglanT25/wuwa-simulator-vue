import assert from 'node:assert/strict'
import test from 'node:test'
import { SKILL_CODEX_CATEGORIES, renderCodexText, skillCodexFor, skillCodexItems } from '../src/analysis/skillCodex.js'

test('技能文本按角色与六类技能/共鸣链文本读取', () => {
  assert.deepEqual(SKILL_CODEX_CATEGORIES, ['常态攻击', '共鸣技能', '共鸣解放', '共鸣回路', '固有技能', '共鸣链文本'])
  const hiyuki = skillCodexFor('绯雪')
  assert.ok(hiyuki)
  assert.ok(skillCodexItems(hiyuki, '常态攻击').some(item => item.name === '灼樱刀术' && item.text.includes('霜渐效应')))
  assert.ok(skillCodexItems(hiyuki, '共鸣链文本').length === 6)
  assert.equal(skillCodexItems(hiyuki, '共鸣链文本')[0].name, 'C1 · 不见春')
  assert.ok(skillCodexFor('漂泊者-衍射'), '带连字符的角色名可与图鉴别名匹配')
})

test('技能原文渲染保留强调色并转义危险文本', () => {
  const html = renderCodexText('<size=40><color=Title>小标题</color></size>\n<color=Highlight>【寒意】</color>\n<script>alert(1)</script>')
  assert.match(html, /codex-heading/)
  assert.match(html, /codex-title/)
  assert.match(html, /codex-hl/)
  assert.match(html, /【寒意】/)
  assert.doesNotMatch(html, /<script>/)
})
