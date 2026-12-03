// 仅在 UI v2 的引擎切片中插入观测。原版锚点变动时显式报错。
export function engineObservation(source) {
  function replace(anchor, code) {
    const index = source.indexOf(anchor)
    if (index < 0 || source.indexOf(anchor, index + anchor.length) >= 0) {
      throw new Error(`原版观测锚点缺失或重复：${anchor}`)
    }
    source = source.slice(0, index) + code + source.slice(index + anchor.length)
  }
  return {
    replace,
    replaceAll: (anchor, code, expected) => {
      const count = source.split(anchor).length - 1
      if (count !== expected) throw new Error(`原版观测锚点数量不符：${anchor}（${count} ≠ ${expected}）`)
      source = source.split(anchor).join(code)
    },
    before: (anchor, code) => replace(anchor, `${code}\n${anchor}`),
    after: (anchor, code) => replace(anchor, `${anchor}\n${code}`),
    result: () => source,
  }
}
