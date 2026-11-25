// 选择器只投影桥接快照，保留每条命中的原版顺序和轴行归属。
export function selectPresetOptions(catalog) {
  return catalog.presets.map(({ id, name }) => ({ value: id, label: name }))
}

export function selectDamageRows(result) {
  return result.rows.map(({ hitIndexes, ...row }) => ({
    ...row,
    hitCount: hitIndexes.length,
  }))
}
