export const SUB_TIERS = [
  { crit: 10.5, cdm: 21.0, atk: 11.6, skill: 11.6, er: 12.4, hp: 11.6, hpFlat: 580, def: 14.7, defFlat: 70 },
  { crit: 9.9, cdm: 19.8, atk: 10.9, skill: 10.9, er: 11.6, hp: 10.9, hpFlat: 540, def: 13.8, defFlat: 60 },
  { crit: 9.3, cdm: 18.6, atk: 10.1, skill: 10.1, er: 10.8, hp: 10.1, hpFlat: 510, def: 12.8, defFlat: 50 },
  { crit: 8.7, cdm: 17.4, atk: 9.4, skill: 9.4, er: 10.0, hp: 9.4, hpFlat: 470, def: 11.8, defFlat: 40 },
  { crit: 8.1, cdm: 16.2, atk: 8.6, skill: 8.6, er: 9.2, hp: 8.6, hpFlat: 430, def: 10.9, defFlat: 40 },
  { crit: 7.5, cdm: 15.0, atk: 7.9, skill: 7.9, er: 8.4, hp: 7.9, hpFlat: 390, def: 10.0, defFlat: 40 },
  { crit: 6.9, cdm: 13.8, atk: 7.1, skill: 7.1, er: 7.6, hp: 7.1, hpFlat: 360, def: 9.0, defFlat: 40 },
  { crit: 6.3, cdm: 12.6, atk: 6.4, skill: 6.4, er: 6.8, hp: 6.4, hpFlat: 320, def: 8.1, defFlat: 40 },
]

export const SET_LABELS = {
  nybs: '凝夜白霜', rslg: '熔山裂谷', ckml: '彻空冥雷', xgcf: '啸谷长风', fuxing: '浮星祛暗',
  chenri: '沉日劫明', yinshi: '隐世回光', qingyun: '轻云出月', bjy: '不绝余音', smwgzy: '碎梦亡鬼之魇',
  jianxin: '剪心辑梦之影', xlls: '雪落无声之愿', thyyzy: '听唤语义之愿', bbfs: '斑驳粉饰之沫',
  clqz: '长路启航之星', ygyczy: '逆光跃彩之约', xgxhz: '星构寻辉之环', liujin: '流金溯真之式',
  lljdzx: '凌冽决断之心', gtgzzq: '高天共奏之曲', yongzhu: '此间永驻之光', yyynzw: '幽夜隐匿之帷',
  wjltzy: '无惧浪涛之勇', lyjs: '流云逝尽之空', bllyzy: '奔狼燎原之焰', ydrgzl: '愿戴荣光之旅',
  xjtdzl: '息界同调之律', rdzfzg: '荣斗铸锋之冠', fylmzy: '焚羽猎魔之影', mtyxzd: '冥途夜行之灯',
  qingxie: '清邪荡煞之心', ylhc: '羽落空尘之歌', sxbazm: '失序彼岸之梦', mlhy: '命理崩毁之弦',
  xmzs: '衔梦照世之心', jyld: '镜影流电之瞬', xrhxzh: '茜染怀想之花', none: '（无套装）',
  xjqyzl: '血棘权欲之路', xhmrzs: '心怀明日之誓',
}

const set4 = {
  mtyxzd: ['万囮牢·朽躯', '天傀劫煞'], qingxie: ['万囮牢·朽躯', '天傀劫煞'],
  smwgzy: ['共鸣回响·梦魇亚当·重锤'], bbfs: ['共鸣回响·达妮娅'], xlls: ['共鸣回响·鸣式·虚造神型'],
  ygyczy: ['海维夏'], liujin: ['海维夏'], xgxhz: ['炉芯机骸'], fylmzy: ['共鸣回响·鸣式·利维亚坦'],
  sxbazm: ['共鸣回响·芬莱克', '梦魇·赫卡忒'], xjtdzl: ['共鸣回响·芬莱克'],
  gtgzzq: ['梦魇·朔雷之鳞', '梦魇·辉萤军势', '赫卡忒'], fuxing: ['哀声鸷', '角'],
  yinshi: ['无归的谬误', '鸣钟之龟'], qingyun: ['无常凶鹭', '鸣钟之龟'],
  lyjs: ['共鸣回响·芙露德莉斯', '梦魇·凯尔匹'], ydrgzl: ['共鸣回响·芙露德莉斯', '梦魇·凯尔匹'],
  lljdzx: ['异构武装', '梦魇·辉萤军势'], yongzhu: ['梦魇·哀声鸷'],
  rslg: ['梦魇·燎照之骑', '燎照之骑'], chenri: ['无冠者', '无妄者', '梦魇·无冠者'],
  ckml: ['云闪之鳞', '朔雷之鳞', '梦魇·云闪之鳞', '梦魇·朔雷之鳞'],
  yyynzw: ['梦魇·无常凶鹭', '罗蕾莱'], xgcf: ['梦魇·飞廉之猩', '飞廉之猩'],
  rdzfzg: ['伪作的神王', '海之女'], bllyzy: ['荣耀狮像'], wjltzy: ['叹息古龙'],
  nybs: ['辉萤军势'], bjy: ['聚械机偶'], ylhc: ['千傀重楼'], xrhxzh: ['千傀重楼'], jianxin: ['无铭探索者'],
  xjqyzl: ['波莱莫斯'], xhmrzs: ['共鸣回响·沙多里斯', '刻托'],
}
const set3 = {
  jianxin: ['矿岩机麋', '莳植机麋', '迷胧幻蛾', '重工铁蹄'],
  liujin: ['双极·星升辉铳', '双极·渊陨重锋', '莳植机麋', '风鳞蜃甲'],
  xlls: ['格洛犸图', '重工铁蹄', '霜鳞蜃甲', '风鳞蜃甲'], ygyczy: ['重工铁蹄', '锯袭铁影'],
  xgxhz: ['探隧重机', '锯袭铁影', '隐迹铁影', '霜鳞蜃甲'], fylmzy: ['梦魇·绿熔蜥', '蚀脊龙', '角鳄'],
  bllyzy: ['传道者的遗形', '蚀脊龙', '角鳄'], xjtdzl: ['梦魇·青羽鹭', '重塑雕像的拳砾'],
  rdzfzg: ['梦魇·紫羽鹭', '飓力熊'], sxbazm: ['梦魇·振铎乐师', '浮灵偶'],
  ydrgzl: ['传道者的遗形', '荣光节使', '角鳄'], lyjs: ['荣光节使', '重塑雕像的拳砾', '飓力熊'],
  yongzhu: ['凝水贵族', '幻昼骑士', '琉璃刀伶', '荣光节使', '重塑雕像的拳砾'],
  wjltzy: ['幻昼骑士', '持刃贵族', '浮灵偶', '飓力熊'], lljdzx: ['凝水贵族', '巡游骑士', '巨布偶', '毒冠贵族'],
  yyynzw: ['巡游骑士', '巨布偶', '持刃贵族', '暗夜骑士'], gtgzzq: ['暗夜骑士', '毒冠贵族', '浮灵偶', '琉璃刀伶'],
  nybs: ['刺玫菇', '巡哨机傀', '振铎乐师', '游鳞机枢', '雪鬃狼'], ckml: ['奏谕乐师', '游鳞机枢', '紫羽鹭'],
  qingyun: ['坚岩斗士', '箭簇熊', '绿熔蜥', '车刃镰', '雪鬃狼'], fuxing: ['巡哨机傀', '磐石守卫', '踏光兽', '青羽鹭'],
  rslg: ['暗鬃狼', '紫羽鹭', '绿熔蜥'], yinshi: ['冥渊守卫', '坚岩斗士', '戏猿', '磐石守卫'],
  chenri: ['刺玫菇', '振铎乐师', '暗鬃狼'], xgcf: ['戏猿', '车刃镰', '青羽鹭'],
  bjy: ['冥渊守卫', '奏谕乐师', '箭簇熊'], ylhc: ['封庭械囿', '霁息兽尊'], mtyxzd: ['封庭械囿', '霁息兽尊'],
  qingxie: ['封庭械囿', '霁息兽尊'], clqz: ['共鸣回响·冠顶苍隼'],
  xrhxzh: ['异相·巡霄枪卫', '解形煞', '巡霄枪卫'],
  xjqyzl: ['异相·沉舰圣女', '埃巴尔V2·爆破', '铁吼', '失航机鲨·疾速', '失航机鲨·爆破', '沉舰圣女'],
  xhmrzs: ['异相·失航机鲨', '沙星棘盘', '埃巴尔V2·激光', '铁吼·破损', '失航机鲨', '沉舰圣女·破损'],
}

const echoAliases = {
  '无咎的谬误': '无归的谬误',
  '封庭围圃': '封庭械囿',
  '啸聚尊兽': '霁息兽尊',
  '赭石守卫': '坚岩斗士',
}

export const ECHO_SET_CANDIDATES = Object.fromEntries(
  [...new Set([...Object.values(set4).flat(), ...Object.values(set3).flat()])].map(name => [name, [
    ...Object.entries(set4).filter(([, names]) => names.includes(name)).map(([id]) => id),
    ...Object.entries(set3).filter(([, names]) => names.includes(name)).map(([id]) => id),
  ]]),
)
for (const [alias, canonical] of Object.entries(echoAliases)) {
  ECHO_SET_CANDIDATES[alias] = ECHO_SET_CANDIDATES[canonical] ?? []
}
const oneCostSets = {
  '心傀·祈': ['qingxie'], '金庭候': ['qingxie'],
  '冰盈舞者': ['yinshi'], '矿岩熊蜂': ['yinshi'], '游弋蝶': ['yinshi'], '呼咪咪': ['yinshi'],
  '心傀·恐': ['xrhxzh'], '心傀·悲': ['xrhxzh'], '心傀·思': ['xrhxzh'], '心傀·怒': ['xrhxzh'],
  '米拉波MBD-01·破损': ['xjqyzl'], '爆爆飞弹犬': ['xjqyzl'], '雷迪欧LDR600·破损': ['xjqyzl'],
  '巡掘矿工·破损': ['xjqyzl'], '米拉波MBD-01': ['xjqyzl'],
  '爆爆飞弹犬·破损': ['xhmrzs'], '雷迪欧LDR600': ['xhmrzs'], '巡掘矿工': ['xhmrzs'], '深掘者': ['xhmrzs'],
}
for (const [name, ids] of Object.entries(oneCostSets)) {
  ECHO_SET_CANDIDATES[name] = [...new Set([...(ECHO_SET_CANDIDATES[name] ?? []), ...ids])]
}

export const MAIN_STATS = {
  1: { '攻击%': 18, '生命%': 22.8, '防御%': 18 },
  3: { '气动增伤': 30, '热熔增伤': 30, '冷凝增伤': 30, '导电增伤': 30, '衍射增伤': 30, '湮灭增伤': 30, '攻击%': 30, '生命%': 30, '防御%': 38, '共鸣效率': 32 },
  4: { '暴击率': 22, '暴击伤害': 44, '攻击%': 33, '生命%': 33, '防御%': 41.8, '治疗加成': 26.4 },
}

const statAliases = [
  [/共鸣解放(?:伤害)?加成|解放(?:伤害)?加成/, '共鸣解放增伤'],
  [/共鸣技能(?:伤害)?加成|技能(?:伤害)?加成/, '共鸣技能增伤'],
  [/普攻(?:伤害)?加成|常态攻击(?:伤害)?加成/, '普攻增伤'],
  [/重击(?:伤害)?加成/, '重击增伤'],
  [/气动(?:伤害)?加成/, '气动增伤'], [/热熔(?:伤害)?加成/, '热熔增伤'],
  [/冷凝(?:伤害)?加成/, '冷凝增伤'], [/导电(?:伤害)?加成/, '导电增伤'],
  [/衍射(?:伤害)?加成/, '衍射增伤'], [/湮灭(?:伤害)?加成/, '湮灭增伤'],
  [/暴击伤害|暴伤/, '暴击伤害'], [/暴击率|暴击(?!伤)/, '暴击率'], [/共鸣效率/, '共鸣效率'],
  [/攻击力|攻击/, '攻击'], [/生命值|生命/, '生命'], [/防御力|防御/, '防御'], [/治疗(?:效果)?加成/, '治疗加成'],
]

export function normalizeStatLabel(text) {
  let value = String(text).replace(/\s/g, '').replace(/[^\u3400-\u9fff]/g, '')
  value = value
    .replace(/[景时紧肾术梳韦对反骏]击伤/g, '暴击伤')
    .replace(/[景时紧肾术梳韦对反骏]击/g, '暴击')
    .replace(/玫击|下击|攻去|改击|必击|了击|芭击/g, '攻击')
    .replace(/莹攻/g, '普攻')
    .replace(/伤[二考十囊雪定韦]/g, '伤害')
    .replace(/挛/g, '率')
  for (const [pattern, key] of statAliases) if (pattern.test(value)) return key
  if (/解放/.test(value)) return '共鸣解放增伤'
  if (/技能/.test(value)) return '共鸣技能增伤'
  if (/普攻|常态攻击/.test(value)) return '普攻增伤'
  if (/重击/.test(value)) return '重击增伤'
  if (/气动/.test(value)) return '气动增伤'
  if (/热熔/.test(value)) return '热熔增伤'
  if (/冷凝/.test(value)) return '冷凝增伤'
  if (/导电/.test(value)) return '导电增伤'
  if (/衍射/.test(value)) return '衍射增伤'
  if (/湮灭/.test(value)) return '湮灭增伤'
  if (/治疗/.test(value)) return '治疗加成'
  if (/防/.test(value)) return '防御'
  if (/击伤/.test(value)) return '暴击伤害'
  if (/暴击|暴伤/.test(value)) return /伤/.test(value) ? '暴击伤害' : '暴击率'
  if (/效率/.test(value)) return '共鸣效率'
  if (/攻击/.test(value)) return '攻击'
  if (/生命/.test(value)) return '生命'
  if (/防御/.test(value)) return '防御'
  return ''
}

const digitLookalikes = {
  0: ['8', '6', '9'], 1: ['7', '4'], 2: ['7', '1', '3'], 3: ['8', '5', '9'], 4: ['9', '1'],
  5: ['3', '6', '8'], 6: ['5', '8', '0'], 7: ['1', '2'], 8: ['3', '6', '9', '0', '5'], 9: ['3', '8', '4'],
}

function nearestTierIndex(values, numeric) {
  let best = 0
  let distance = Infinity
  values.forEach((value, index) => {
    const next = Math.abs(value - numeric)
    if (next < distance) { distance = next; best = index }
  })
  return { index: best, distance }
}

export function digitVariants(numeric) {
  const text = String(numeric)
  const variants = new Set()
  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    if (!/\d/.test(char)) continue
    for (const replacement of digitLookalikes[char] ?? []) {
      const next = Number(text.slice(0, index) + replacement + text.slice(index + 1))
      if (Number.isFinite(next) && next > 0) variants.add(next)
    }
  }
  return [...variants]
}

export function deletionVariants(numeric) {
  const text = String(numeric)
  if (!/^\d{3,}$/.test(text)) return []
  const variants = new Set()
  for (let index = 0; index < text.length; index++) {
    const next = Number(text.slice(0, index) + text.slice(index + 1))
    if (Number.isFinite(next) && next > 0) variants.add(next)
  }
  return [...variants]
}

export function matchTier(key, value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return null
  let values, field
  if (key === '攻击固定') values = [60, 50, 40, 30]
  else if (key === '生命固定' || key === '防御固定') {
    field = key === '生命固定' ? 'hpFlat' : 'defFlat'
    values = SUB_TIERS.map(tier => tier[field])
  } else {
    field = { '暴击率': 'crit', '暴击伤害': 'cdm', '攻击%': 'atk', '生命%': 'hp', '防御%': 'def', '共鸣效率': 'er' }[key]
      ?? (key.endsWith('增伤') ? 'skill' : '')
    if (!field) return null
    values = SUB_TIERS.map(tier => tier[field])
  }
  let resolved = numeric
  let match = nearestTierIndex(values, resolved)
  if (match.distance > 0.8 && key !== '攻击固定' && key !== '生命固定' && key !== '防御固定') {
    const scaled = numeric / 10
    const scaledMatch = nearestTierIndex(values, scaled)
    if (scaledMatch.distance <= 0.35 && scaledMatch.distance < match.distance) {
      resolved = scaled
      match = scaledMatch
    }
  }
  if (match.distance > 0.8) {
    const candidates = []
    for (const variant of digitVariants(numeric)) {
      const next = nearestTierIndex(values, variant)
      if (next.distance <= 0.15) candidates.push({ variant, index: next.index, distance: next.distance })
    }
    for (const variant of deletionVariants(numeric)) {
      const next = nearestTierIndex(values, variant)
      if (next.distance <= 0.15) candidates.push({ variant, index: next.index, distance: next.distance })
    }
    const best = candidates.sort((left, right) => left.distance - right.distance)[0]
    if (best) {
      resolved = best.variant
      match = { index: best.index, distance: best.distance }
    }
  }
  const confidence = match.distance <= 0.35 ? 'high' : match.distance <= 0.8 ? 'medium' : 'low'
  return { tier: match.index + 1, confidence, value: values[match.index] }
}
