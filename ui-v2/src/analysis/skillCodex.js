import { skillCodexCharacters } from './skillCodexData.js'

export const SKILL_CODEX_CATEGORIES = ['常态攻击', '共鸣技能', '共鸣解放', '共鸣回路', '固有技能', '共鸣链文本']

export function normalizeCodexName(value) {
  return String(value ?? '').replace(/[·•・\-—\s]/g, '')
}

const byName = new Map(Object.values(skillCodexCharacters).map(record => [normalizeCodexName(record.name), record]))
export function skillCodexFor(name) {
  return byName.get(normalizeCodexName(name)) ?? null
}

export function skillCodexItems(record, category) {
  if (!record || !SKILL_CODEX_CATEGORIES.includes(category)) return []
  if (category === '共鸣链文本') {
    return (record.chains ?? []).map(chain => ({ name: `C${chain.index} · ${chain.name}`, text: chain.text || '' }))
  }
  return (record.skills?.[category] ?? []).map(item => ({ name: item.name || category, text: item.text || '' }))
}

const colorClasses = {
  Highlight: 'codex-hl', Title: 'codex-title', Ice: 'codex-ice', Fire: 'codex-fire',
  Wind: 'codex-wind', Electric: 'codex-electric', Dark: 'codex-dark', Light: 'codex-light',
}
const escapeHtml = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** 把鸣潮助手技能原文的轻量标记转换为只读安全 HTML（文本先转义）。 */
export function renderCodexText(raw) {
  const tokens = String(raw ?? '').split(/(<[^>]+>)/g)
  const out = [], sizeStack = [], colorStack = []
  for (const token of tokens) {
    if (!token) continue
    if (token.startsWith('<') && token.endsWith('>')) {
      const tag = token.slice(1, -1).trim()
      if (/^size\s*=\s*40$/i.test(tag)) { sizeStack.push(true); out.push('<div class="codex-heading">') }
      else if (/^size\b/i.test(tag)) sizeStack.push(false)
      else if (/^\/size$/i.test(tag)) { if (sizeStack.pop()) out.push('</div>') }
      else if (/^color\s*=/i.test(tag)) {
        const key = /^color\s*=\s*([\w-]+)/i.exec(tag)?.[1] ?? ''
        const cls = colorClasses[key] ?? colorClasses[key.toLowerCase()] ?? 'codex-color'
        colorStack.push(cls)
        out.push(`<span class="${cls}">`)
      } else if (/^\/color$/i.test(tag)) {
        if (colorStack.pop()) out.push('</span>')
      } else if (/^te\b/i.test(tag)) out.push('<span class="codex-term">')
      else if (/^\/te$/i.test(tag)) out.push('</span>')
      else if (/^br\s*\/?$/i.test(tag)) out.push('<br>')
    } else {
      out.push(escapeHtml(token).replace(/\r?\n/g, '<br>'))
    }
  }
  return out.join('')
}
