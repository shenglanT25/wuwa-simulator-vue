# Vue J-125 · 第三波后 ui-v2 测试重录与离线构建

## 结论

- 起点 HEAD：`36a90cce470a1c53abad5eebb21bdd7b642558ad`。
- ui-v2 全量：改前 `79/89`、`10` 失败；改后 `89/89`、`0` 失败、`0` 跳过。
- 改动文件定向测试：`22/22`。
- `npm run build`：退出码 `0`。
- 离线成品：`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`，`2,572,916` 字节，SHA-256 `d12451fe9553537f595fae18523c04e87149d90dc7e4317c7748f614545b01d2`。
- 静态检查：外链 JS `0`、外链 CSS `0`；内联脚本 `2`、内联样式 `1`。
- Edge `file://` 实测：页面挂载、赞菲光总伤 `2,288,638`、第 35 步焰光 `105 → 65`、`er` 行展示、第 18 步效应 Buff 候选均正常；HTTP(S) 资源请求 `0`。
- 未运行机制九闸；未修改原版引擎、`data/`、`_scripts/` 基线；未推远程；未打包 zip；`_export/`、`ui-v2.zip` 未暂存。

## 生产件核对与改动

| 位置 | 旧期望 / 问题 | 当前生产件事实 | 处理 |
|---|---|---|---|
| `planStore.test.js`、`followUps.test.js`、`bridge.test.js` | `plan_zanfei = 2294977` | 当前原版与桥接总伤均为 `2288637.815045377`，四舍五入 `2288638` | 三处常量同步为 `2288638`，断言强度不变 |
| `blaze.test.js` 第 35 步 | 释放前 `[110,110,115]`，默认扣后 `75` | 当前为 `[105,105,105]`；四组扣后依次为 `65 / 105 / 105 / 95` | 按当前生产件逐项重录 |
| `blaze.test.js` 转化归属 | 第 35 步仍有 1 层光噪转化、焰光 `+5` | 当前第 35 步无转化；真实转化在第 18 步（轴行 `17`），2 层、焰光 `+10` | 断言改到真实事件；关闭该行附加后转化记录消失，后续第 35 步池为 `95 → 55` |
| `blaze.test.js` 其余资源臂 | 前置 25 后按 30 计、六链回补 15、手填 10 实扣 15 等 | 当前生产件分别为 25、回补 20、手填 10 实扣 10；下游终夜实扣 0 | 所有精确数组按生产件重录，未放宽容差 |
| `buffTrace.test.js` | 光噪深化绑第 13 步，且该行候选标为效应增益 | 当前光噪转化属第 18 步；`effectBuffIds` 含 `wp:zan:1`，关闭后效应伤害比恰为 `1.5` | 改核第 18 步，并保留第 13 步无视防御直伤断言 |
| `rowBuffCandidatesSource.js` | 非本行动作者的自身效应增益会被候选过滤掉 | 第 18 步账本已实际读取 `wp:zan:1`，但候选列表缺失 | 仅把本行 `effectBuffIds` 实际读到的条目补回候选，标记 `effect: true` |
| `rowBreakdown.js` | 行拆解字段表漏 `er`，导致 `bridge.test.js:147` 失败 | 生产件 `hit.detail.er = 1` 已存在 | 因子表补 `['er', '共鸣效率']`，只补展示，不改计算 |

## 验证记录

### 测试

- 改前全量：`npm test`，退出码 `1`，原始汇总 `tests 89 / pass 79 / fail 10`。
  - 日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-wave3\test-before.log`
- 改动文件定向：`node --test tests/planStore.test.js tests/followUps.test.js tests/bridge.test.js tests/blaze.test.js tests/buffTrace.test.js`，退出码 `0`，`tests 22 / pass 22 / fail 0`。
  - 日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-wave3\test-targeted-3.log`
- 改后全量：`npm test`，退出码 `0`，`tests 89 / pass 89 / fail 0 / skipped 0`。
  - 日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-wave3\test-full-1.log`

### 构建与离线检查

- 命令：`npm run build`，退出码 `0`，Vite 报告 `107 modules transformed`，单文件插件内联 JS/CSS。
- 成品：`C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`
- 大小：`2,572,916` 字节
- SHA-256：`d12451fe9553537f595fae18523c04e87149d90dc7e4317c7748f614545b01d2`
- 外链 JS/CSS：`0 / 0`
- 内联脚本/样式：`2 / 1`

### Edge `file://`

- 打开地址：`file:///C:/002START/%E9%B8%A3%E6%BD%AE%E4%BC%A4%E5%AE%B3%E6%A8%A1%E6%8B%9F%E5%99%A82/ui-v2/dist/index.html`
- 标题：`鸣潮伤害模拟器 · UI v2`
- `#app` 已挂载，无 Vite 错误覆盖层。
- 切换赞菲光后显示总伤 `2,288,638`，直伤 `2,269,780.07`、效应 `18,857.75`。
- 第 35 步显示：释放前 `105` 点、实际扣除 `40` 点、动作后 `65` 点；因子区显示 `共鸣效率er 1`。
- 第 18 步候选区显示 `武器·焰光裁定（普攻） 光噪效应 effectdeep+50.0% · 赞妮`，状态为`本行独立效应享受`。
- `performance.getEntriesByType('resource')` 中 HTTP(S) 请求 `0`。

## 边界与提交

- 仅修改 ui-v2 测试、行拆解展示与 Buff 候选桥接；原版引擎、`data/`、`_scripts/` 基线零改动。
- `ui-v2/dist/` 按项目 `.gitignore` 属构建产物，不纳入提交；成品通过交付卡片登记。
- `_work/` 属忽略目录；本报告按派单要求显式强制登记并提交。
- 提交只使用显式路径，不包含 `_export/`、`ui-v2.zip` 或其他会话文件。
