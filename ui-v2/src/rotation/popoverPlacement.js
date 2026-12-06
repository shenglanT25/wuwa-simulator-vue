// 滚动容器内的弹出菜单方向判定：上方放不下菜单时改为向下展开，
// 避免首行「更多」向上弹出被视口上沿裁剪。菜单实测高度约 90px，留 120px 余量。
export const MORE_MENU_SPACE = 120
export function menuFitsAbove(spaceAbove, needed = MORE_MENU_SPACE) {
  return spaceAbove >= needed
}