// 输入、轴行和历史栈都是 JSON 数据。JSON 往返可读取 Vue 响应式代理的枚举字段，
// 同时剥离代理身份，避免原生克隆 API 拒绝 Proxy。
export function clonePlain(value) {
  return JSON.parse(JSON.stringify(value))
}
