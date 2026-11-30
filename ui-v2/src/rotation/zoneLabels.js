// 乘区中文名：主体取自原版 ZONE_LABEL（经 getZoneCatalog 读入），这里只补它没登记或叫法不够直白的键。
// 计算口径仍以 data\枚举-乘区.js 的 DATA_ZONES 为唯一来源；本文件只决定界面文案。
const extras = {
  effect: '效应加成',
  multType: '类型倍率提升',
  skillBoostMult: '增伤区放大',
  resBoost: '资源倍率放大',
  utility: '状态登记（不进伤害）',
  effCap: '效应层数上限',
  effectSettle: '效应结算窗口',
  effectSettleOnce: '效应单次结算',
  harmMult: '响应倍率提升',
  er: '共鸣效率',
  fixDmg: '固定伤害',
}

// 原版诊断把这两个键叫「防御区」「抗性」，那是区域名而不是属性名，界面改用原文口径。
const clearer = {
  def: '无视防御%',
  res: '抗性穿透',
}

// 优先级：补齐键 < 原版叫法 < 澄清后的叫法。原版已登记的键默认沿用，保证与原版诊断对得上。
export function createZoneLabels(catalog = {}) {
  return { ...extras, ...(catalog.labels ?? {}), ...clearer }
}

export function zoneLabelOf(labels, zone) {
  if (!zone) return ''
  return labels?.[zone] ?? zone
}

// 中文全称 + 原字段，供界面在名称后标注，便于回查数据。
export function zoneTextOf(labels, zone) {
  const label = zoneLabelOf(labels, zone)
  return label === zone ? zone : `${label}（${zone}）`
}