const TSV_HEADER = ['level', 'page_num', 'block_num', 'par_num', 'line_num', 'word_num', 'left', 'top', 'width', 'height', 'conf', 'text']

export function parseOcrRows(tsv = '') {
  const raw = String(tsv || '').split(/\r?\n/).filter(Boolean)
  if (!raw.length) return []
  let header = TSV_HEADER
  if (raw[0].startsWith('level\t')) header = raw.shift().split('\t')
  const index = name => header.indexOf(name)
  return raw.flatMap(line => {
    const cells = line.split('\t')
    const text = cells[index('text')]?.trim()
    const left = Number(cells[index('left')]) || 0
    const top = Number(cells[index('top')]) || 0
    const width = Number(cells[index('width')]) || 0
    const height = Number(cells[index('height')]) || 0
    if (!text || width + height <= 0) return []
    return [{ text, left, top, width, height, right: left + width, bottom: top + height }]
  })
}

export function parseOcrLines(tsv = '') {
  const raw = String(tsv || '').split(/\r?\n/).filter(Boolean)
  if (!raw.length) return []
  let header = TSV_HEADER
  if (raw[0].startsWith('level\t')) header = raw.shift().split('\t')
  const index = name => header.indexOf(name)
  const groups = new Map()
  for (const line of raw) {
    const cells = line.split('\t')
    const text = cells[index('text')]?.trim()
    if (!text) continue
    const key = ['block_num', 'par_num', 'line_num'].map(name => cells[index(name)]).join(':')
    const left = Number(cells[index('left')]) || 0
    const top = Number(cells[index('top')]) || 0
    const width = Number(cells[index('width')]) || 0
    const height = Number(cells[index('height')]) || 0
    if (width + height <= 0) continue
    if (!groups.has(key)) groups.set(key, { text: '', left: Infinity, top: Infinity, right: 0, bottom: 0 })
    const group = groups.get(key)
    group.text += `${group.text ? ' ' : ''}${text}`
    group.left = Math.min(group.left, left)
    group.top = Math.min(group.top, top)
    group.right = Math.max(group.right, left + width)
    group.bottom = Math.max(group.bottom, top + height)
  }
  return [...groups.values()]
    .map(line => ({ ...line, width: line.right - line.left, height: line.bottom - line.top }))
    .sort((left, right) => left.top - right.top || left.left - right.left)
}

const COST_PATTERNS = [
  /C\s*[O0D]\s*[O0D9]{0,2}\s*[S539Z]{0,2}\s*[T7]\s*([134])(?![0-9])/i,
  /C\s*[O0D]\s*[O0D9]{0,2}\s*[S539Z]{0,2}\s*([134])(?![0-9])/i,
]

export function findCostToken(text) {
  const value = String(text || '')
  for (const pattern of COST_PATTERNS) {
    const match = pattern.exec(value)
    if (match) return { cost: Number(match[1]), index: match.index, length: match[0].length }
  }
  return null
}

/** OCR 文本中声骸 COST 行的容错解析（COST/CO0ST/C05T/CO3T 等）。 */
export function parseCostToken(text) {
  return findCostToken(text)?.cost ?? null
}

const compactText = text => String(text || '').replace(/\s+/g, '')
const centerX = line => (line.left + line.right) / 2
const isSectionLine = text => /^(技能|共鸣链|共鸣者信息|装配声骸详情)$/.test(compactText(text))

function clusterColumns(headers, width) {
  const tolerance = Math.max(80, width * 0.12)
  const columns = []
  for (const header of headers) {
    const center = centerX(header.line)
    let column = columns.find(item => Math.abs(item.center - center) <= tolerance)
    if (!column) {
      column = { center, items: [] }
      columns.push(column)
    }
    column.items.push(header)
    column.center = column.items.reduce((sum, item) => sum + centerX(item.line), 0) / column.items.length
  }
  return columns.sort((left, right) => left.center - right.center)
}

/**
 * 从整图 OCR 行定位角色配装页里的声骸卡区域。
 * 只依据文本坐标聚类，不依赖具体角色/图片尺寸；没有 COST 行时返回空，走通用文本回落。
 */
function headerFromWords(words) {
  const headers = []
  const consumed = new Set()
  for (const word of words) {
    if (consumed.has(word)) continue
    let cost = parseCostToken(word.text)
    let text = word.text
    let right = word.right
    let top = word.top
    let bottom = word.bottom
    if (!cost && /C[O0D]/i.test(word.text)) {
      const near = words
        .filter(other => other !== word && !consumed.has(other) && /^[134]$/.test(other.text.trim())
          && other.left >= word.left && other.left <= word.right + 120
          && Math.abs(other.top - word.top) <= 24)
        .sort((left, right) => Math.abs(left.top - word.top) - Math.abs(right.top - word.top)
          || Math.abs(left.left - word.left) - Math.abs(right.left - word.left))[0]
      if (near) {
        cost = Number(near.text.trim())
        text += near.text
        right = Math.max(right, near.right)
        top = Math.min(top, near.top)
        bottom = Math.max(bottom, near.bottom)
        consumed.add(near)
      }
    }
    if (!cost) continue
    consumed.add(word)
    headers.push({ cost, text, line: { text, left: word.left, right, top, bottom, width: right - word.left, height: bottom - top } })
  }
  return headers
}

function columnLines(words, bounds) {
  const inside = words.filter(word => {
    const center = (word.left + word.right) / 2
    return center >= bounds.left && center < bounds.right
  }).sort((left, right) => left.top - right.top || left.left - right.left)
  const rows = []
  for (const word of inside) {
    const row = rows.find(item => Math.abs(item.top - word.top) <= Math.max(16, Math.min(item.height, word.height) * 0.8))
    if (!row) {
      rows.push({ top: word.top, bottom: word.bottom, height: word.height, left: word.left, right: word.right, words: [word] })
      continue
    }
    row.top = Math.min(row.top, word.top)
    row.bottom = Math.max(row.bottom, word.bottom)
    row.left = Math.min(row.left, word.left)
    row.right = Math.max(row.right, word.right)
    row.height = Math.max(row.height, word.height)
    row.words.push(word)
  }
  return rows.map(row => ({
    ...row,
    text: row.words.sort((left, right) => left.left - right.left).map(item => item.text).join(' '),
  })).sort((left, right) => left.top - right.top)
}

function groupWordsIntoRows(words) {
  const rows = []
  for (const word of [...words].sort((left, right) => left.top - right.top || left.left - right.left)) {
    const row = rows.find(item => Math.abs(item.top - word.top) <= Math.max(16, Math.min(item.height, word.height) * 0.8))
    if (!row) {
      rows.push({ top: word.top, bottom: word.bottom, height: word.height, words: [word] })
      continue
    }
    row.top = Math.min(row.top, word.top)
    row.bottom = Math.max(row.bottom, word.bottom)
    row.height = Math.max(row.height, word.height)
    row.words.push(word)
  }
  return rows.map(row => ({
    ...row,
    text: row.words.sort((left, right) => left.left - right.left).map(word => word.text).join(' '),
  })).sort((left, right) => left.top - right.top)
}

export function detectEchoCardLayoutFromOcr(tsv, width, height) {
  const words = parseOcrRows(tsv)
  if (!words.length) return { columns: [], cards: [] }
  const allRows = groupWordsIntoRows(words)
  const headingIndex = allRows.findIndex(row => /装配/.test(compactText(row.text)))
  if (headingIndex < 0) return { columns: [], cards: [] }
  const heading = allRows[headingIndex]
  const endRow = allRows.slice(headingIndex + 1).find(row => row.top > heading.top + 200
    && /常态攻击/.test(compactText(row.text)))
  const endY = endRow ? endRow.top - 10 : height
  const sectionWords = words.filter(word => word.top >= heading.bottom && word.top < endY)

  const statWords = sectionWords.filter(word => /攻击|暴击|伤害|生命|防御|共鸣|解放|技能|普攻|重击|效率|加成|治疗/.test(word.text))
  const rightStats = statWords.filter(word => (word.left + word.right) / 2 > width / 2)
  const columns = rightStats.length >= 3
    ? [{ center: width * 0.25, left: 0, right: Math.round(width / 2) }, { center: width * 0.75, left: Math.round(width / 2), right: width }]
    : [{ center: width / 2, left: 0, right: width }]

  const sectionRows = groupWordsIntoRows(sectionWords)
  if (!sectionRows.length) return { columns, cards: [] }
  const segments = []
  let current = []
  for (const row of sectionRows) {
    if (current.length && row.top - current.at(-1).top > 105) {
      segments.push(current)
      current = []
    }
    current.push(row)
  }
  if (current.length) segments.push(current)
  let bands = segments.map(rows => ({ rows, top: rows[0].top, bottom: rows.at(-1).bottom }))
  const MIN_HEIGHT = 420
  let merged = true
  while (merged && bands.length > 1) {
    merged = false
    for (let index = 0; index < bands.length; index++) {
      const band = bands[index]
      if (band.bottom - band.top >= MIN_HEIGHT) continue
      const prevGap = index > 0 ? band.top - bands[index - 1].bottom : Infinity
      const nextGap = index < bands.length - 1 ? bands[index + 1].top - band.bottom : Infinity
      const MAX_MERGE_GAP = 160
      if (prevGap > MAX_MERGE_GAP && nextGap > MAX_MERGE_GAP) continue
      if (prevGap <= nextGap && index > 0) {
        bands[index - 1] = { rows: [...bands[index - 1].rows, ...band.rows], top: bands[index - 1].top, bottom: band.bottom }
        bands.splice(index, 1)
      } else if (index < bands.length - 1) {
        bands[index + 1] = { rows: [...band.rows, ...bands[index + 1].rows], top: band.top, bottom: bands[index + 1].bottom }
        bands.splice(index, 1)
      }
      merged = true
      break
    }
  }

  const cells = []
  bands.forEach((band, rowIndex) => {
    const cropTop = Math.max(heading.bottom + 4, Math.round(band.top - 110))
    const nextBand = bands[rowIndex + 1]
    const cropBottom = nextBand
      ? Math.round(Math.min(endY, nextBand.top - 45, band.bottom + 100))
      : Math.round(Math.min(endY, band.bottom + 180))
    columns.forEach((column, columnIndex) => {
      const content = band.rows.flatMap(row => row.words).filter(word => {
        const center = (word.left + word.right) / 2
        return center >= column.left && center < column.right
      })
      if (content.length < 2) return
      if (!content.some(word => /\d/.test(word.text)) || !content.some(word => /[\u3400-\u9fff]/.test(word.text))) return
      const top = Math.max(0, cropTop)
      const bottom = Math.min(height, Math.max(top + 120, cropBottom))
      const text = groupWordsIntoRows(content).map(row => row.text).join('\n')
      cells.push({
        column: columnIndex,
        row: rowIndex,
        cost: null,
        name: '',
        headerText: '',
        header: null,
        text,
        crop: { x: column.left, y: top, width: Math.max(1, column.right - column.left), height: Math.max(1, bottom - top) },
      })
    })
  })
  return { columns, cards: cells }
}

export function detectEchoCardLayout(lines, width, height) {
  const headers = lines
    .map((line, index) => ({ line, index, cost: parseCostToken(line.text) }))
    .filter(item => item.cost)
  if (!headers.length) return { columns: [], cards: [] }

  const columns = clusterColumns(headers, width)
  const bounds = columns.map((column, index) => ({
    left: index === 0 ? 0 : Math.round((columns[index - 1].center + column.center) / 2),
    right: index === columns.length - 1 ? width : Math.round((column.center + columns[index + 1].center) / 2),
  }))
  const linesByColumn = columns.map(column => lines.filter(line => {
    const center = centerX(line)
    const owner = columns.reduce((best, item, index) =>
      Math.abs(item.center - center) < Math.abs(columns[best].center - center) ? index : best, 0)
    return columns[owner] === column
  }))

  const cards = []
  columns.forEach((column, columnIndex) => {
    const bound = bounds[columnIndex]
    const ordered = column.items.sort((left, right) => left.line.top - right.line.top)
    ordered.forEach((item, cardIndex) => {
      const columnLines = linesByColumn[columnIndex]
      const headerTop = item.line.top
      const candidates = columnLines.filter(line => line.top < headerTop && line.top >= headerTop - 150
        && !parseCostToken(line.text) && !/\d/.test(line.text) && line.text.trim().length <= 20)
      const nameLine = candidates.sort((left, right) => right.top - left.top)[0] ?? null
      const start = Math.max(0, Math.round(nameLine ? nameLine.top - 10 : headerTop - 75))
      const next = ordered[cardIndex + 1]
      let end
      if (next) {
        const nextLines = columnLines.filter(line => line.top < next.line.top && line.top >= next.line.top - 150
          && !parseCostToken(line.text) && !/\d/.test(line.text) && line.text.trim().length <= 20)
        const nextName = nextLines.sort((left, right) => right.top - left.top)[0] ?? null
        end = Math.round((nextName ? nextName.top : next.line.top - 75) - 10)
      } else {
        const section = lines
          .filter(line => line.top > headerTop + 180 && isSectionLine(line.text))
          .sort((left, right) => left.top - right.top)[0]
        const cap = headerTop + 940
        end = Math.round(Math.min(height, cap, section ? section.top - 12 : Infinity))
      }
      const top = Math.max(0, start)
      const bottom = Math.min(height, Math.max(top + 120, end))
      cards.push({
        column: columnIndex,
        cost: item.cost,
        name: nameLine?.text ?? '',
        headerText: item.line.text,
        header: { left: item.line.left, top: item.line.top, right: item.line.right, bottom: item.line.bottom },
        crop: { x: bound.left, y: top, width: Math.max(1, bound.right - bound.left), height: Math.max(1, bottom - top) },
      })
    })
  })

  // 按卡片行（而不是按整列）排序，保持界面里 4C/3C 左右并排的槽位阅读顺序。
  cards.sort((left, right) => left.crop.y - right.crop.y || left.crop.x - right.crop.x)
  const rows = []
  for (const card of cards) {
    const row = rows.find(item => Math.abs(item.y - card.crop.y) <= 150)
    if (row) { row.cards.push(card); row.y = Math.min(row.y, card.crop.y) }
    else rows.push({ y: card.crop.y, cards: [card] })
  }
  rows.sort((left, right) => left.y - right.y)
  const orderedCards = rows.flatMap(row => row.cards.sort((left, right) => left.crop.x - right.crop.x))
  return { columns: columns.map((column, index) => ({ center: column.center, ...bounds[index] })), cards: orderedCards }
}
