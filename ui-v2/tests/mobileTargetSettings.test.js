import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { compileScript, parse } from 'vue/compiler-sfc'
import { createRenderer, createSSRApp, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createServer } from 'vite'

const snapshot = {
  input: { critMode: 'crit', target: { hp: 5000 } },
  result: { calculationSettings: { axisInputs: { weaponLy: 3, xkMain: 1 }, conditionKeys: [] } },
}
const catalog = {
  monsters: [], monsterTiers: [], targetDefaults: { resist: { 衍射: 10 } },
  axisInputs: [
    { key: 'targetTier', def: 1, opts: [{ v: 1, label: '怒涛级 / 海啸级' }] },
    { key: 'weaponLy', label: '武器谐振层数', type: 'int', def: -1, unit: '层', note: '按各自最大层' },
    { key: 'xkMain', label: '交响诗·主音颜色', type: 'select', def: 0, note: '绿为风蚀，黄为光噪',
      opts: [{ v: 0, label: '绿色' }, { v: 1, label: '黄色' }] },
  ],
}

test('手机目标入口可找到，打开使用同一表单；轴级用法区分默认值和当前值', async t => {
  const project = fileURLToPath(new URL('../', import.meta.url))
  const server = await createServer({
    root: project,
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null, ws: false },
    plugins: [{
      name: 'test-client-sfc',
      enforce: 'pre',
      // 用实际 SFC 编译客户端 render，再交给 Vite 解析已有导入。
      resolveId(id, importer) {
        if (!id.endsWith('.vue.test-client.js')) return
        if (id.startsWith('/src/')) return resolve(project, id.slice(1))
        if (id.startsWith('.')) return resolve(dirname(importer), id)
      },
      load(id) {
        if (!id.endsWith('.vue.test-client.js')) return
        const filename = id.slice(0, -'.test-client.js'.length)
        const { descriptor } = parse(readFileSync(filename, 'utf8'), { filename })
        return compileScript(descriptor, { id, inlineTemplate: true }).content
          .replace(/(from '[^']+\.vue)'/g, '$1.test-client.js\'')
      },
    }],
  })
  t.after(() => server.close())
  const { default: Drawer } = await server.ssrLoadModule('/src/layout/MobileTargetDrawer.vue')
  const { default: ClientDrawer } = await server.ssrLoadModule('/src/layout/MobileTargetDrawer.vue.test-client.js')
  const { default: Settings } = await server.ssrLoadModule('/src/calculation/CalculationSettings.vue')
  const html = await renderToString(createSSRApp(Drawer, { catalog, snapshot }))
  assert.match(html, /<button[^>]*aria-haspopup="dialog"[^>]*>目标设置<\/button>/)
  assert.match(html, /<dialog[^>]*aria-labelledby="mobile-target-title"/)
  assert.doesNotMatch(html, /<form/, '未打开时不挂载手机表单')

  const render = expanded => renderToString(createSSRApp(Settings, { catalog, snapshot, expanded }))
  const mobile = await render(true)
  assert.match(mobile, /^<details[^>]*\bopen\b/)
  assert.match(mobile, /<legend>单目标<\/legend>/)
  assert.match(mobile, /<input[^>]*value="5000"/)
  assert.match(mobile, />应用并重算<\/button>/)
  assert.match(mobile, /name="axis:weaponLy"[^>]*value="3"/)
  const help = [...mobile.matchAll(/<details[^>]*class="axis-help"[^>]*>(.*?)<\/details>/gs)].map(match => match[1])
  assert.equal(help.length, 2)
  assert.match(help[0], /用法与默认值/)
  assert.match(help[0], /默认：-1层/)
  assert.match(help[0], /按各自最大层/)
  assert.match(help[1], /默认：绿色/)
  assert.match(help[1], /绿为风蚀，黄为光噪/)
  assert.doesNotMatch(await render(false), /^<details[^>]*\bopen\b/, '桌面继续默认折叠')

  // 测试宿主运行真实 Vue 事件处理，不加载正在并行修改的引擎或启动浏览器。
  const previous = Object.getOwnPropertyDescriptors(globalThis)
  const globals = {
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    FormData: class { constructor(form) { this.values = form.values } get(key) { return this.values[key] ?? null } },
  }
  for (const [name, value] of Object.entries(globals)) Object.defineProperty(globalThis, name, { configurable: true, value })
  t.after(() => {
    for (const name of Object.keys(globals)) {
      if (previous[name]) Object.defineProperty(globalThis, name, previous[name])
      else delete globalThis[name]
    }
  })
  const make = (tag, text = '') => ({ tag, text, children: [], props: {},
    showModal() { this.open = true }, close() { this.open = false; this.props.onClose?.() },
    focus() { this.focused = true }, setAttribute() {}, removeAttribute() {},
  })
  function remove(node) {
    if (!node.parent) return
    node.parent.children.splice(node.parent.children.indexOf(node), 1)
    node.parent = null
  }
  const { createApp } = createRenderer({
    createElement: make, createText: text => make('#text', text), createComment: text => make('#comment', text),
    setText: (node, text) => { node.text = text }, setElementText: (node, text) => { node.text = text; node.children = [] },
    parentNode: node => node.parent,
    nextSibling: node => node.parent?.children[node.parent.children.indexOf(node) + 1],
    patchProp: (node, key, before, value) => { node.props[key] = value }, remove,
    insert(node, parent, anchor) {
      remove(node)
      parent.children.splice(anchor ? parent.children.indexOf(anchor) : parent.children.length, 0, node)
      node.parent = parent
    },
  })
  const actions = []
  let accept = false
  const app = createApp(ClientDrawer, { catalog, snapshot, error: '目标未保存', applySettings: settings => (actions.push(settings), accept) })
  const root = make('root')
  app.mount(root)
  t.after(() => app.unmount())
  function find(node, matches) {
    if (matches(node)) return node
    for (const child of node.children) {
      const result = find(child, matches)
      if (result) return result
    }
  }
  const byTag = tag => find(root, node => node.tag === tag)
  const trigger = byTag('button')
  const dialog = byTag('dialog')
  trigger.props.onClick()
  await nextTick()
  assert.equal(dialog.open, true)
  const hp = find(root, node => node.tag === 'input' && node.props.placeholder === '不限制')
  hp.props.onInput({ target: { value: '9000' } })
  await nextTick()
  const form = byTag('form')
  form.values = { critMode: 'crit', 'axis:weaponLy': '3', 'axis:xkMain': '1' }
  const submit = () => form.props.onSubmit({ currentTarget: form, preventDefault() {} })
  submit()
  await nextTick()
  assert.equal(actions[0].target.hp, 9000)
  assert.equal(actions[0].axisInputs.weaponLy, 3)
  assert.equal(dialog.open, true, '提交失败仍可继续编辑')
  assert.ok(find(root, node => node.props.role === 'alert' && node.text === '目标未保存'))
  accept = true
  submit()
  await nextTick()
  assert.deepEqual(actions[1], actions[0])
  assert.equal(dialog.open, false)
  assert.equal(byTag('form'), undefined)
  assert.equal(trigger.focused, true)
})
