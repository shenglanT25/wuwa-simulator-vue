// 事件编辑器的字段可见性；隐藏字段不参与本类事件的展示，也不改写事件存储结构。
const BASE_FIELDS = ['chr', 't', 'target', 'note']

export const EVENT_FIELDS = Object.freeze({
  damaged: [...BASE_FIELDS, 'hpAfter'],
  revive: BASE_FIELDS,
  fieldEnter: BASE_FIELDS,
  modeSwitch: ['chr', 't', 'mode'],
  lockOn: ['chr', 't', 'target'],
  switchTarget: ['chr', 't', 'target'],
  down: BASE_FIELDS,
})

export function eventFieldsFor(type) {
  return EVENT_FIELDS[type] ?? BASE_FIELDS
}
