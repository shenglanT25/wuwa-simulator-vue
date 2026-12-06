# parallel/dropdown-sort · 角色/武器/怪物下拉拼音分组排序

- 工作区：`C:\002START\ww-parallel\lane-dropdown-sort`
- 分支：`parallel/dropdown-sort`
- 基线：`5221e89`
- 结论：实现完成，ui-v2 全量 **163/163 通过，0 失败，0 跳过**；未构建 dist，未推送。

## 1. 界面入口与交互

| 入口 | 输入 | 交互输出 |
|---|---|---|
| 桌面队员配置卡 / 手机队员配置抽屉 → 角色 | 原生 `<select>` | 先按 `char.element || '未知'` 分组，属性顺序为衍射、气动、雷、火、冰、水、风、未知；组内按拼音 A–Z，选项显示 `A · 名称` |
| 桌面队员配置卡 / 手机队员配置抽屉 → 武器 | 原生 `<select>` | 按拼音首字母 A–Z 分组，选项显示 `A · 名称`；当前已选武器即使不在候选列表也保留，提交值仍是原始武器名 |
| 单目标设置 / 多怪队列每只目标 → 目标来源 | 原生 `<select>` | 先按 1C、3C、4C、Cost 未知分组；同 Cost 内按拼音 A–Z；单目标与队列共用同一排序函数 |

手机抽屉增加一行分组说明；桌面与手机没有两套排序实现，均复用 `CharSlotCard.vue`。

## 2. 实现

### 2.1 稳定排序模块

新增 `ui-v2/src/team/nameSort.js`：

- `pinyinInitial(name)`：从静态索引取首字母；未知名称返回 `#`。
- `compareByName(a, b)`：先首字母 A–Z，再完整拼音；未知组排最后；同拼音返回 `0`，保留原生稳定排序的原顺序。
- `groupByInitial(items)`：生成按 A–Z、`#` 排序的组，组内同样稳定排序。
- `groupCharacters(characters)`：按指定属性顺序分组，组内按拼音排序。
- `groupMonsters(monsters)`：按 1C、3C、4C、未知 Cost 分组，组内按拼音排序。

### 2.2 静态拼音索引

新增 `ui-v2/src/team/namePinyin.js`：

- 使用本机临时安装的 `pinyin-pro@3.26.0` 一次性生成，运行时只导入本地静态对象，不引入网络或拼音库依赖。
- 名称来源为当前生产件：`catalog.characters`、`DATA_WEAPON_DB` 全部武器、`catalog.monsters`。
- 共 **466 个唯一非空名称**，覆盖 **60 角色 / 124 武器 / 310 怪物**；测试逐件核对缺失为 0。
- 已人工复核全部生成结果；修正一处库误读：`嚣风戏猿` 的“嚣”由 `ao` 改为普通话 `xiao`。
- 临时生成脚本与复核表留在 `.jxai/tmp/dropdown-sort-tools/`，不作为运行时依赖。

### 2.3 组件接入

- `CharSlotCard.vue`：角色属性分组、武器拼音分组、字母前缀、当前武器保留。
- `MobileNavDrawer.vue`：共用角色卡，并补充分组说明。
- `SingleTargetSettings.vue`：怪物 Cost＋拼音分组。
- `MonsterQueueEntry.vue`：与单目标共用同一怪物分组。

## 3. 测试与验收

新增 `ui-v2/tests/nameSort.test.js` 9 条：

1. 静态首字母与未知 `#`。
2. A–Z、未知最后、同拼音稳定。
3. `groupByInitial` 组顺序与组内顺序。
4. 角色属性顺序与组内拼音。
5. 怪物 1C/3C/4C/未知与组内拼音。
6. 静态索引覆盖当前角色、全部武器、怪物。
7. 角色/武器原生 `optgroup`、字母前缀、当前选中武器不丢。
8. 390px 手机抽屉路径使用原生 `<select>`，打开后角色/武器分组可用，武器提交值不带前缀。
9. 单目标与多怪队列 Cost 分组和选项顺序完全一致，缺失的当前目标仍可见。

全量命令：

```powershell
cd C:\002START\ww-parallel\lane-dropdown-sort\ui-v2
npm test
```

末行原文：

```text
ℹ tests 163
ℹ suites 0
ℹ pass 163
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

日志：`.jxai/tmp/dropdown-sort-tools/ui-v2-test-final3.log`

### 3.1 390px 说明

- 自动化测试走真实 `MobileNavDrawer.vue` 客户端渲染与事件处理，确认 390px 手机入口仍使用原生 `<select>/<optgroup>`，不使用自定义 listbox，且能选中原始武器名。
- 另尝试用内嵌浏览器做视觉验收，但桌面右栏当前处于收起状态，实际视口仅 `43×43`；headed 浏览器也因本机 Edge 启动失败未起窗。因此**不把本次浏览器尝试记作 390px 视觉通过**，390px 结论仅限上述真实组件路径与原生控件结构测试。

## 4. 边界与后续

- 当前克隆的 `catalog.characters` 没有 `element` 字段，按派单要求全部先落「未知」；集成层补 `CHARS[key].elem` 后会自动进入对应属性组。
- 静态索引覆盖当前生产名称；以后新增角色/武器/怪物时，覆盖测试会失败，需重新生成并人工复核索引。
- 未修改 `factorySource.js`、`App.vue`、`RotationView.vue`、`TopSummaryBar.vue`、`axisTiming.js`、`buffLaneModel.js`。
- 引擎、`data/`、`_scripts/`、基准卡对基线 `git diff --exit-code` 为 0。
- 未构建 `ui-v2/dist`，未碰 `_export/` 与 `ui-v2.zip`，未推送。
