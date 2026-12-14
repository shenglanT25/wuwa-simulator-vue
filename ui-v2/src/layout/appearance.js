export const accentStorageKey = 'ww-ui-v2-accent/1'
export const themeStorageKey = 'ww-ui-v2-theme/1'
export const densityStorageKey = 'ww-ui-v2-density/1'
export const atmosphereStorageKey = 'ww-ui-v2-atmosphere/1'
export const defaultAccent = '#e8a33d'
export const defaultTheme = 'deep'
export const defaultDensity = 'comfortable'
export const defaultAtmosphere = 'plain'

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
export const themePresets = [
  { value: 'deep', name: '原版鸣潮', description: '深海蓝底、暖金强调、卡片层次（对齐原版 HTML）', swatches: ['#0d1117', '#161d2b', '#e8a33d'] },
  { value: 'abyss', name: '紫晶夜', description: '深紫底与星辉色图表', swatches: ['#100f1c', '#1a1830', '#d0a8ff'] },
  { value: 'forest', name: '墨绿夜', description: '低饱和墨绿，适合长时间排轴', swatches: ['#0c1513', '#13211d', '#7bc9d1'] },
  { value: 'ember', name: '暖棕夜', description: '暖棕底色，降低夜间冷光刺激', swatches: ['#17110e', '#211812', '#f0b86d'] },
  { value: 'frost', name: '霜蓝夜', description: '清冷冰蓝底与银白层次', swatches: ['#071218', '#0e202a', '#8ad7ee'] },
  { value: 'crimson', name: '绯红夜', description: '暗酒红底与暖金图表', swatches: ['#140c0f', '#21151a', '#ffb06b'] },
]
export const densityPresets = [
  { value: 'comfortable', name: '舒适', description: '标准字号与留白' },
  { value: 'compact', name: '紧凑', description: '一屏查看更多轨道与数据' },
]
export const atmospherePresets = [
  { value: 'plain', name: '纯色', description: '干净背景，最低干扰' },
  { value: 'aurora', name: '极光渐变', description: '角落柔和极光晕染' },
  { value: 'grid', name: '星图网格', description: '细网格与顶部柔光' },
  { value: 'vignette', name: '聚光暗角', description: '中央提亮、四周压暗' },
]

export function normalizeAccent(value) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
    ? value.toLowerCase()
    : defaultAccent
}

function readChoice(key, allowed, fallback, storage) {
  try {
    const target = storage ?? globalThis.localStorage
    const value = target?.getItem(key)
    return allowed.includes(value) ? value : fallback
  } catch { return fallback }
}
function saveChoice(key, value, allowed, fallback, storage) {
  const next = allowed.includes(value) ? value : fallback
  try {
    const target = storage ?? globalThis.localStorage
    target?.setItem(key, next)
    return { value: next, saved: target !== null && target !== undefined }
  } catch { return { value: next, saved: false } }
}
function applyChoice(attribute, value, presets, fallback, root) {
  const next = presets.some(item => item.value === value) ? value : fallback
  const target = root ?? globalThis.document?.documentElement
  target?.setAttribute?.(attribute, next)
  return next
}

export function readTheme(storage) { return readChoice(themeStorageKey, themePresets.map(item => item.value), defaultTheme, storage) }
export function saveTheme(value, storage) { return saveChoice(themeStorageKey, value, themePresets.map(item => item.value), defaultTheme, storage) }
export function readDensity(storage) { return readChoice(densityStorageKey, densityPresets.map(item => item.value), defaultDensity, storage) }
export function saveDensity(value, storage) { return saveChoice(densityStorageKey, value, densityPresets.map(item => item.value), defaultDensity, storage) }
export function readAtmosphere(storage) { return readChoice(atmosphereStorageKey, atmospherePresets.map(item => item.value), defaultAtmosphere, storage) }
export function saveAtmosphere(value, storage) { return saveChoice(atmosphereStorageKey, value, atmospherePresets.map(item => item.value), defaultAtmosphere, storage) }

export function applyTheme(value, root) { return applyChoice('data-theme', value, themePresets, defaultTheme, root) }
export function applyDensity(value, root) { return applyChoice('data-density', value, densityPresets, defaultDensity, root) }
export function applyAtmosphere(value, root) { return applyChoice('data-atmosphere', value, atmospherePresets, defaultAtmosphere, root) }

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
