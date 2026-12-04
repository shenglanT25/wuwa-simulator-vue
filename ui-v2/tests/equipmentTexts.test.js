import assert from 'node:assert/strict'
import test from 'node:test'
import { equipmentTextSource } from '../build/equipmentTextSource.js'
import { componentServer } from './helpers/componentHost.js'
import vue from '@vitejs/plugin-vue'

test('装备文本构建插件把 Wiki 武器描述与两类声骸原文内嵌', () => {
  const plugin = equipmentTextSource()
  const id = plugin.resolveId('virtual:equipment-texts')
  const watched = []
  const code = plugin.load.call({ addWatchFile: file => watched.push(file) }, id)
  assert.ok(code.startsWith('export default '))
  assert.ok(code.includes('千古洑流'))
  assert.ok(code.includes('流涡无垠'))
  assert.ok(code.includes('此间永驻之光'))
  assert.ok(code.includes('梦魇·哀声鸷'))
  assert.ok(code.includes('荣光节使'))
  assert.ok(watched.some(file => file.endsWith('声骸-套装.js')))
  assert.ok(watched.some(file => file.endsWith('声骸-首位.js')))
  assert.ok(watched.some(file => file.endsWith('武器_Weapons.json')))
})

test('名称精确匹配当前下拉值，漂泊者与专武可查，缺档不猜别名', async t => {
  const server = await componentServer(t, { configFile: false, plugins: [vue(), equipmentTextSource()] })
  const { weaponTextOf, setTextOf, firstEchoTextOf } = await server.ssrLoadModule('/src/team/equipmentTexts.js')

  // 漂泊者-衍射默认武器与赞妮专武都按实际 weaponName 命中。
  assert.match(weaponTextOf('千古洑流'), /流涡无垠[\s\S]*共鸣效率提升/)
  assert.match(weaponTextOf('焰光裁定'), /破暗者[\s\S]*光噪效应/)
  assert.equal(weaponTextOf('沉冥'), null, 'Wiki 快照未收录的武器明确缺档')
  assert.equal(weaponTextOf('不存在的武器'), null)

  const set = setTextOf('yongzhu')
  assert.equal(set.name, '此间永驻之光')
  assert.match(set.text, /2件：衍射伤害提升10%/)
  assert.match(set.text, /5件：角色为敌人添加【光噪效应】/)
  assert.equal(setTextOf('missing-set'), null)

  assert.match(firstEchoTextOf('梦魇·哀声鸷'), /273\.60%[\s\S]*光噪效应/)
  assert.match(firstEchoTextOf('荣光节使'), /118\.80%[\s\S]*重击伤害加成提升12\.00%/, '3C 首位声骸也在当前下拉池内')
  assert.equal(firstEchoTextOf('不存在的声骸'), null)
})
