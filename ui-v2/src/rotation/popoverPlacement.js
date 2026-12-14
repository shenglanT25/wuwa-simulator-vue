// 滚动容器内的弹出菜单方向判定：上方放不下菜单时改为向下展开，
// 避免首行「更多」向上弹出被视口上沿裁剪。菜单实测高度约 90px，留 120px 余量。
export const MORE_MENU_SPACE = 120
export function menuFitsAbove(spaceAbove, needed = MORE_MENU_SPACE) {
  return spaceAbove >= needed
}

// 悬浮浮窗水平定位：默认右缘对齐触发按钮右缘；左缘越界时右移、右缘越界时左移，
// 使浮窗整体留在视口内（浮窗宽度须 ≤ 视口宽 − 2×margin）。返回 inset-inline-end 的偏移量。
export function popoverShift(triggerRight, width, viewportWidth, margin = 16) {
  let shift = 0
  if (triggerRight - width < margin) shift = margin - (triggerRight - width)
  if (triggerRight + shift > viewportWidth - margin) shift = viewportWidth - margin - triggerRight
  return shift
}