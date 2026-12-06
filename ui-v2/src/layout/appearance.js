export const accentStorageKey = 'ww-ui-v2-accent/1'
export const defaultAccent = '#f0c67e'

export const accentPresets = [
  { name: '默认金', value: defaultAccent },
  { name: '晴空蓝', value: '#7cc7ff' },
  { name: '薄荷青', value: '#79d6c5' },
  { name: '丁香紫', value: '#b7a2ff' },
  { name: '珊瑚粉', value: '#ff9fbd' },
  { name: '柑橘橙', value: '#ffb36b' },
  { name: '新芽绿', value: '#a7d879' },
  { name: '月光白', value: '#e8eef5' },
]

export function normalizeAccent(value) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
    ? value.toLowerCase()
    : defaultAccent
}

export function readAccentColor(storage) {
  try {
    const target = storage ?? globalThis.localStorage
    return normalizeAccent(target?.getItem(accentStorageKey))
  } catch {
    return defaultAccent
  }
}

export function saveAccentColor(value, storage) {
  const color = normalizeAccent(value)
  try {
    const target = storage ?? globalThis.localStorage
    target?.setItem(accentStorageKey, color)
    return { color, saved: target !== null && target !== undefined }
  } catch {
    return { color, saved: false }
  }
}

export function applyAccentColor(value, root) {
  const color = normalizeAccent(value)
  const target = root ?? globalThis.document?.documentElement
  target?.style?.setProperty('--accent', color)
  return color
}
