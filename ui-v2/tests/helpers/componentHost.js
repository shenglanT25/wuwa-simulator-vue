import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { compileScript, parse } from 'vue/compiler-sfc'
import { createRenderer } from 'vue'
import { createServer } from 'vite'

export async function componentServer(t, { configFile, plugins = [] } = {}) {
  const project = fileURLToPath(new URL('../../', import.meta.url))
  const server = await createServer({
    root: project,
    ...(configFile === undefined ? {} : { configFile }),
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
    }, ...plugins],
  })
  t.after(() => server.close())
  return server
}

export function mountComponent(t, component, props) {
  const make = (tag, text = '') => ({ tag, text, children: [], props: {},
    showModal() { this.open = true }, close() { this.open = false; this.props.onClose?.() },
    focus() { this.focused = true }, click() { this.clicked = true }, setAttribute() {}, removeAttribute() {},
    get options() { return this.children.filter(child => child.tag === 'option') },
    addEventListener() {},
  })
  function remove(node) {
    if (!node.parent) return
    node.parent.children.splice(node.parent.children.indexOf(node), 1)
    node.parent = null
  }
  const root = make('root')
  function insert(node, parent, anchor) {
    remove(node)
    parent.children.splice(anchor ? parent.children.indexOf(anchor) : parent.children.length, 0, node)
    node.parent = parent
  }
  const { createApp } = createRenderer({
    createElement: make, createText: text => make('#text', text), createComment: text => make('#comment', text),
    setText: (node, text) => { node.text = text }, setElementText: (node, text) => { node.text = text; node.children = [] },
    parentNode: node => node.parent,
    nextSibling: node => node.parent?.children[node.parent.children.indexOf(node) + 1],
    patchProp: (node, key, before, value) => { node.props[key] = value }, remove,
    insertStaticContent(content, parent, anchor) {
      const node = make('#static', content)
      insert(node, parent, anchor)
      return [node, node]
    },
    insert,
  })
  const app = createApp(component, props)
  app.mount(root)
  t.after(() => app.unmount())
  function find(node, matches) {
    if (matches(node)) return node
    for (const child of node.children) {
      const result = find(child, matches)
      if (result) return result
    }
  }
  return predicate => find(root, predicate)
}
