import { ECHO_SET_CANDIDATES, MAIN_STATS, SET_LABELS, deletionVariants, digitVariants, matchTier, normalizeStatLabel } from './echoImageData.js'
import { findCostToken, parseCostToken, parseOcrLines } from './echoImageLayout.js'

const SECTION_LABELS = /^(推荐|总计命中|技能|共鸣链|属性展示|共鸣者属性|武器|声骸|装配详情| Cost|COST)/i
const compact = text => String(text || '').replace(/\s+/g, '')
const chineseOnly = text => String(text || '').replace(/[^\u3400-\u9fff]/g, '')

function plainLines(text) {
  return String(text).split(/\r?\n/).map((value, index) => ({ text: value.trim(), top: index, left: 0 })).filter(line => line.text)
}

function parseStatLine(text) {
  const normalized = String(text).replace(/[•·▪●]/g, '').replace(/\s+/g, ' ').replace(/[%％]\d+/g, '%').trim()
  if (!normalized) return null
  const firstChinese = normalized.search(/[\u3400-\u9fff]/)
  const candidate = firstChinese >= 0 ? normalized.slice(firstChinese) : normalized
  const matches = [...candidate.matchAll(/[+-]?\d+(?:[.,]\d+)?/g)]
  const match = matches[0]
  if (!match) return null
  const value = Number(match[0].replace(',', '.'))
  if (!Number.isFinite(value)) return null
  const before = candidate.slice(0, match.index)
  const after = candidate.slice(match.index + match[0].length)
  const percent = /[%％]/.test(candidate) || /^[\s%％为纺]{1,2}/.test(after)
  const key = normalizeStatLabel(before)
  if (!key) {
    const labelChars = chineseOnly(before)
    if (labelChars) return null
    if (!/^[\s:：+\-]?[\d.,]+(?:\s*[%％为纺]+)?\s*$/.test(candidate)) return null
    return { key: null, value, percent, raw: normalized }
  }
  let finalKey = key
  if (key === '攻击') finalKey = percent || (![30, 40, 50, 60].includes(value) && value < 100) ? '攻击%' : '攻击固定'
  if (key === '生命') finalKey = percent || value < 100 ? '生命%' : '生命固定'
  if (key === '防御') finalKey = percent || value < 20 ? '防御%' : '防御固定'
  return { key: finalKey, value, raw: normalized }
}

function editDistance(left, right) {
  const a = [...left], b = [...right]
  const row = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const saved = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1))
      previous = saved
    }
  }
  return row[b.length]
}

function characterHeaders(lines, catalog) {
  const characters = (catalog?.characters ?? []).map(character => ({
    name: character.name,
    key: character.key ?? character.name,
    compact: compact(character.name).replace(/[^\u3400-\u9fff]/g, ''),
  })).filter(item => item.name)
  const headers = []
  const seen = new Set()
  lines.forEach((line, index) => {
    const hasLevel = /L[vV][.,:]?\s*[?0-9Oo]{1,4}/.test(line.text) || /L[vV]/i.test(line.text)
    if (!hasLevel) return
    const prefix = compact(line.text.split(/L[vV]/i)[0]).replace(/[^\u3400-\u9fff]/g, '')
    const exact = characters.filter(character => prefix.includes(character.compact))
      .sort((left, right) => right.compact.length - left.compact.length)[0]
    const fuzzy = exact ?? characters
      .filter(character => character.compact.length >= 2 && prefix.length <= character.compact.length + 2
        && editDistance(prefix.slice(-character.compact.length), character.compact) <= 1)[0]
    if (fuzzy && !seen.has(fuzzy.name)) {
      seen.add(fuzzy.name)
      headers.push({ index, name: fuzzy.name, key: fuzzy.key, line })
    }
  })
  if (!headers.length) {
    const limit = Math.min(lines.length, 80)
    for (let index = 0; index < limit; index++) {
      const line = lines[index]
      const text = compact(line.text).replace(/[^\u3400-\u9fff]/g, '')
      const character = characters.find(item => item.compact && text.includes(item.compact))
      if (character) {
        headers.push({ index, name: character.name, key: character.key, line })
        break
      }
    }
  }
  return headers.sort((a, b) => a.index - b.index)
}

function clearName(value) {
  const text = String(value || '').trim()
  const chinese = text.replace(/[^\u3400-\u9fff]/g, '')
  return chinese || text
}

function headerPrefix(headerText) {
  const text = String(headerText || '')
  const match = findCostToken(text)
  if (!match) return ''
  return clearName(text.slice(0, match.index))
}

function canonicalEchoName(name) {
  const compactName = chineseOnly(name)
  if (!compactName) return ''
  const names = Object.keys(ECHO_SET_CANDIDATES)
  if (names.includes(compactName)) return compactName
  let best = '', distance = Infinity
  for (const candidate of names) {
    const next = editDistance(compactName, chineseOnly(candidate))
    if (next < distance) { best = candidate; distance = next }
  }
  const limit = compactName.length <= 2 ? 0 : Math.max(1, Math.floor(compactName.length / 2))
  return distance <= limit ? best : ''
}

function inferCost(stats) {
  const fixedAtk = stats.find(stat => (stat.key === '攻击固定' || stat.key === '攻击') && [100, 150].includes(Math.round(stat.value)))
  if (fixedAtk) return fixedAtk.value >= 150 ? 4 : 3
  if (stats.some(stat => (stat.key === '生命固定' || stat.key === '生命') && Math.round(stat.value) === 2280)) return 1
  for (const cost of [4, 3, 1]) {
    const allowed = MAIN_STATS[cost] ?? {}
    if (stats.some(stat => stat.key && Object.hasOwn(allowed, stat.key) && Math.abs(allowed[stat.key] - stat.value) <= 1)) return cost
  }
  return null
}

function mainValueMatches(value, expected) {
  if (Math.abs(value - expected) <= 1.2) return true
  return [...digitVariants(value), ...deletionVariants(value)].some(variant => Math.abs(variant - expected) <= 0.25)
}

function parseEchoCardLines(headerText, linesBefore, statLines) {
  const stats = statLines.map(line => parseStatLine(typeof line === 'string' ? line : line.text)).filter(Boolean)
  const headerCost = parseCostToken(headerText)
  const inferred = inferCost(stats)
  const cost = inferred ?? headerCost
  const previousName = [...linesBefore].reverse().find(line => {
    const text = clearName(line)
    return text && !parseCostToken(text) && !parseStatLine(text) && text.length <= 20
  })
  const name = canonicalEchoName(clearName(previousName) || headerPrefix(headerText))
  const warnings = []
  if (!cost) warnings.push('未识别 COST')
  const allowedMain = MAIN_STATS[cost] ?? {}
  const used = new Set()
  let main = null
  for (let index = 0; index < Math.min(stats.length, 4); index++) {
    const stat = stats[index]
    if (!stat.key || !Object.hasOwn(allowedMain, stat.key)) continue
    const expected = allowedMain[stat.key]
    if (mainValueMatches(stat.value, expected)) {
      main = { ...stat, value: expected }
      used.add(index)
      break
    }
  }
  if (!main) {
    for (let index = 0; index < Math.min(stats.length, 4); index++) {
      if (used.has(index)) continue
      const stat = stats[index]
      const candidates = Object.entries(allowedMain).filter(([, expected]) => mainValueMatches(stat.value, expected))
      if (!candidates.length) continue
      const matching = stat.key ? candidates.find(([key]) => key === stat.key) : null
      const [key, expected] = matching ?? candidates[0]
      main = { ...stat, key, value: expected }
      used.add(index)
      break
    }
  }
  const secondSpec = { 1: { atk: 0, hp: 2280 }, 3: { atk: 100, hp: 0 }, 4: { atk: 150, hp: 0 } }[cost] ?? { atk: 0, hp: 0 }
  let fixedSecond = null
  if (secondSpec.hp) {
    const index = stats.findIndex((stat, statIndex) => !used.has(statIndex)
      && (stat.key === '生命固定' || stat.key === '生命' || !stat.key) && Math.abs(stat.value - secondSpec.hp) <= 2)
    if (index >= 0) { used.add(index); fixedSecond = stats[index] }
  }
  if (secondSpec.atk) {
    const index = stats.findIndex((stat, statIndex) => !used.has(statIndex)
      && (stat.key === '攻击固定' || stat.key === '攻击' || !stat.key) && Math.abs(stat.value - secondSpec.atk) <= 2)
    if (index >= 0) { used.add(index); fixedSecond = stats[index] }
  }
  const subs = []
  for (let index = 0; index < stats.length && subs.length < 5; index++) {
    if (used.has(index)) continue
    const stat = stats[index]
    if (!stat.key) continue
    let key = stat.key
    if (key === '暴击率' || key === '暴击伤害') {
      const other = key === '暴击率' ? '暴击伤害' : '暴击率'
      const rank = tier => tier?.confidence === 'high' ? 3 : tier?.confidence === 'medium' ? 2 : 1
      if (rank(matchTier(other, stat.value)) > rank(matchTier(key, stat.value))) key = other
    }
    const tier = matchTier(key, stat.value)
    subs.push({ k: key, ...(tier ? { t: tier.tier } : {}), value: tier?.value ?? stat.value, confidence: tier?.confidence ?? 'low' })
  }
  if (!name) warnings.push('未识别声骸名')
  if (!main) warnings.push('未识别主词条')
  if (main && allowedMain[main.key] != null && Math.abs(allowedMain[main.key] - main.value) > 0.8) warnings.push(`主词条数值异常：${main.raw}`)
  if (!fixedSecond) warnings.push('未识别第二主条')
  return {
    star: cost ?? 0,
    echoName: name,
    main: main?.key ?? '',
    mainValue: main?.value ?? null,
    fixedSecond: fixedSecond ? { k: fixedSecond.key, value: fixedSecond.value } : null,
    subs,
    warnings,
  }
}

function parseCardFromText(text) {
  const lines = String(text || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  const headerIndex = lines.findIndex(line => parseCostToken(line) !== null)
  if (headerIndex >= 0) {
    return parseEchoCardLines(lines[headerIndex], lines.slice(0, headerIndex), lines.slice(headerIndex + 1))
  }
  const nameIndex = lines.findIndex(line => /[\u3400-\u9fff]/.test(line) && !parseStatLine(line))
  const linesBefore = nameIndex >= 0 ? [lines[nameIndex]] : []
  const statLines = lines.filter((_, index) => index !== nameIndex)
  return parseEchoCardLines('', linesBefore, statLines)
}

function mergeParsedCards(parsed) {
  if (parsed.length === 1) return parsed[0]
  const confidenceRank = value => value === 'high' ? 3 : value === 'medium' ? 2 : 1
  const score = card => (card.star ? 2 : 0) + (card.main ? 20 : 0) + (card.mainValue != null ? 2 : 0)
    + (card.warnings.includes('未识别第二主条') ? 0 : 10) + (card.echoName ? 2 : 0)
    + card.subs.length * 4 + card.subs.reduce((sum, sub) => sum + confidenceRank(sub.confidence) * 2, 0)
  const best = parsed.reduce((current, card) => score(card) > score(current) ? card : current)
  const merged = { ...best, subs: best.subs.map(sub => ({ ...sub })), warnings: [...best.warnings] }
  if (!merged.star) merged.star = parsed.map(card => card.star).find(Boolean) ?? 0
  if (!merged.echoName) merged.echoName = parsed.map(card => card.echoName).find(Boolean) ?? ''
  if (!merged.main) {
    const withMain = parsed.find(card => card.main)
    if (withMain) { merged.main = withMain.main; merged.mainValue = withMain.mainValue }
  }
  const fixed = best.fixedSecond ?? parsed.map(card => card.fixedSecond).find(Boolean) ?? null
  if (fixed) merged.fixedSecond = fixed
  const mergedSubs = []
  const lowSubs = []
  for (const card of parsed) {
    for (const sub of card.subs) {
      if (!sub.k) continue
      if (fixed && sub.k === fixed.k && Math.abs(sub.value - fixed.value) < 0.8) continue
      if (sub.confidence === 'low') { lowSubs.push(sub); continue }
      const index = mergedSubs.findIndex(item => item.k === sub.k)
      if (index >= 0) {
        if (confidenceRank(sub.confidence) > confidenceRank(mergedSubs[index].confidence)) mergedSubs[index] = { ...sub }
      } else if (mergedSubs.length < 5) {
        mergedSubs.push({ ...sub })
      }
    }
  }
  for (const sub of lowSubs) {
    if (mergedSubs.length >= 5) break
    if (!mergedSubs.some(item => item.k === sub.k)) mergedSubs.push({ ...sub })
  }
  merged.subs = mergedSubs
  const warnings = best.warnings.filter(message => !['未识别 COST', '未识别声骸名', '未识别主词条', '未识别第二主条'].includes(message))
  if (!merged.star) warnings.unshift('未识别 COST')
  if (!merged.echoName) warnings.push('未识别声骸名')
  if (!merged.main) warnings.push('未识别主词条')
  if (!merged.fixedSecond) warnings.push('未识别第二主条')
  merged.warnings = warnings
  return merged
}

function scoreSet(cards) {
  const scores = new Map()
  for (const card of cards) {
    for (const setId of ECHO_SET_CANDIDATES[card.echoName] ?? []) {
      const weight = card.star === 4 ? 10 : card.star === 3 ? 2 : 1
      scores.set(setId, (scores.get(setId) ?? 0) + weight)
    }
  }
  return [...scores.entries()].sort((a, b) => b[1] - a[1])
}

function parseWeapon(section) {
  const weaponIndex = section.findIndex(line => /^武器$/.test(line.text.trim()))
  if (weaponIndex < 0) return { weaponName: '', weapon: 1 }
  for (let index = weaponIndex + 1; index < Math.min(section.length, weaponIndex + 5); index++) {
    const text = section[index].text
    const match = text.match(/^(.+?)\s*Lv\.?\s*\d+/i)
    if (match && !/武器星级|攻击|暴击|共鸣效率/.test(match[1])) {
      return { weaponName: match[1].replace(/\s+/g, '').trim(), weapon: Number(text.match(/谐振\s*([1-5])/i)?.[1]) || 1 }
    }
  }
  return { weaponName: '', weapon: 1 }
}

function parseChain(header) {
  const text = header?.text?.replace(/L[vV][.,:]?\s*[?0-9Oo]{1,4}/g, '').replace(/[★☆]/g, ' ') ?? ''
  const values = [...text.matchAll(/\b([0-6])\b/g)].map(match => Number(match[1]))
  return values.length ? values.at(-1) : null
}

function buildLoadout(header, cards, lines, resultSetName) {
  const setScores = scoreSet(cards)
  const setId = setScores[0]?.[0] ?? ''
  const weapon = parseWeapon(lines)
  const warnings = []
  if (cards.length !== 5) warnings.push(`识别到 ${cards.length} 个声骸槽，应为 5 个`)
  if (!setId) warnings.push('无法根据声骸名确定套装')
  else if (setScores.length > 1 && setScores[0][1] === setScores[1][1]) warnings.push('套装候选存在并列，请复核')
  return {
    schema: 'ww-echo-loadout/1',
    character: header.name,
    characterKey: header.key,
    chain: parseChain(header.line),
    ...weapon,
    set: setId,
    setName: SET_LABELS[setId] ?? '',
    first4c: cards.find(card => card.star === 4)?.echoName ?? '',
    subTier: 7,
    fixedAtk: true,
    echo4c: true,
    slots: cards.map(card => ({ star: card.star, main: card.main, echoName: card.echoName, mainValue: card.mainValue, subs: card.subs })),
    warnings: [...warnings, ...cards.flatMap((card, index) => card.warnings.map(message => `槽 ${index + 1}：${message}`))],
    source: '库街区图片离线识别',
  }
}

export function parseEchoImageOcr(ocr, catalog) {
  const tsvLines = ocr?.tsv ? parseOcrLines(ocr.tsv) : []
  const lines = tsvLines.length ? tsvLines : plainLines(ocr?.text)
  const headers = characterHeaders(lines, catalog)
  const results = []
  headers.forEach((header, headerIndex) => {
    const start = header.index
    const end = headers[headerIndex + 1]?.index ?? lines.length
    const section = lines.slice(start, end)
    let cards
    if (Array.isArray(ocr?.cardTexts) && ocr.cardTexts.length) {
      cards = ocr.cardTexts.map(item => {
        const variants = typeof item === 'string'
          ? [item]
          : [...new Set([item.text, item.altText, item.fullText].filter(Boolean))]
        const parsed = variants.map(text => parseCardFromText(text))
        return mergeParsedCards(parsed)
      })
    } else {
      const cardHeaders = []
      section.forEach((line, offset) => {
        if (parseCostToken(line.text) !== null) cardHeaders.push({ line, index: start + offset })
      })
      cards = cardHeaders.map((cardHeader, index) => {
        const cardEnd = cardHeaders[index + 1]?.index ?? end
        const statLines = lines.slice(cardHeader.index + 1, cardEnd).map(line => line.text)
        return parseEchoCardLines(cardHeader.line.text, [], statLines)
      })
    }
    results.push(buildLoadout(header, cards, section))
  })
  return results
}
