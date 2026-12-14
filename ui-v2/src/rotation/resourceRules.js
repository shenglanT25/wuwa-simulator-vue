export const dustGainSkills = ['a01','a02','a03','a04','s1','z01','z11','z21','空1','变1']
export function validateResourceRules(rules = {}) {
  if (!rules || typeof rules !== 'object' || Array.isArray(rules)) throw new Error('生成规则格式错误')
  for (const [skill, gain] of Object.entries(rules)) {
    if (!dustGainSkills.includes(skill) || !Number.isInteger(gain) || gain < 0 || gain > 100) throw new Error('生成规则须为支持的技能及 0–100 整数点数')
  }
  return { ...rules }
}
export function readEmbeddedRules(doc) {
  return validateResourceRules(JSON.parse(doc.getElementById('resource-rules').textContent))
}
export function shareResourceRules(doc, rules) {
  const root = doc.documentElement.cloneNode(true)
  root.querySelector('#app').replaceChildren()
  root.querySelector('#resource-rules').textContent = JSON.stringify(validateResourceRules(rules))
  if (root.querySelector('script[type="module"][src]')) throw new Error('请使用离线构建版导出')
  return '<!doctype html>\n' + root.outerHTML
}
