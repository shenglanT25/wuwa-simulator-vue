// 伤害 / DPS 的显示口径（Wu 2026-12-10）：界面只显示整数并带千分位。
// 只在渲染这一层取整：引擎结果、缓存、排序、CSV/JSON 导出仍保留完整精度；
// 倍率（%）、时间（秒）、层数/资源/属性面板等**不是伤害**的数字沿用各自的精度，不走这里。
const integer = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 })

export const formatDamage = integer.format
export const formatDps = integer.format