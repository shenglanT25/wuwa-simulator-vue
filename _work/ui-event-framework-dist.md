# ui-v2 事件框架单文件离线 HTML 构建回执

- 日期：2026-12-05
- 工作区：`C:\002START\鸣潮伤害模拟器2`
- 派单基线：`9b39cb0df1756892e85d6b2f215dea432abb4aa3`
- 实际开工 HEAD：`9b39cb0df1756892e85d6b2f215dea432abb4aa3`
- 实现提交：`f2060db472c891bad062d818668b477d9c66bab5`（`fix(ui-v2): close axis event dialog after commit`）
- 开工现场：HEAD 与派单一致；仅有长期未跟踪项 `_export/`、`ui-v2.zip`，本批未触碰。

## 1. 结论

| 项目 | 实测结果 |
|---|---|
| ui-v2 全量测试 | **94 / 94 通过，0 失败，0 跳过** |
| 事件定向测试 | **5 / 5 通过** |
| 全量轴卡对拍 | **374 张 / 3394 条命中**，与原版逐项对拍 |
| 正式构建 | `npm run build` exit **0**，110 modules，1.21s |
| 成品 | `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` |
| 成品大小 | **2,594,069 字节** |
| SHA-256 | `844533FF72BA8A891C9EAAD72797CC7C9FF18C0E296FB505499E44E88097D665` |
| 外链 JS / CSS | **0 / 0** |
| 内联脚本 / 样式 | **2 / 1** |
| Edge `file://` | 加载、事件编辑、零伤、保存恢复、导入导出、默认模态均通过 |
| 原版引擎 / `data/` / `_scripts/` | **899 件 SHA-256 跑前跑后 0 变动** |
| 提交范围 | 仅显式路径；不含 `_export/`、`ui-v2.zip`；`dist/` 按仓库忽略规则不入库 |

## 2. Edge 实测发现并修复的缺陷

首轮正式构建后，用 Edge 打开 `file://` 成品添加事件：事件行已写入、总伤不变，但提交后弹窗仍保持打开。

根因：`RotationView.vue` 的 `saveEvent()` 调用 `eventDialog.value.close()`，而 `AxisEventDialog.vue` 原先只 `defineExpose({ open })`，没有向父组件公开 `close()`。浏览器控制台因此出现未捕获异常。

修复仅限 `ui-v2`：

- `ui-v2/src/rotation/AxisEventDialog.vue`：公开 `close()`；原生 `<dialog>` 的 `close` 事件改用 `reset()` 清理草稿，避免与公开关闭接口混用。
- `ui-v2/tests/axisEvent.test.js`：在既有事件编辑器测试中补“公开 `close()` 后原生对话框关闭且表单清理”的回归断言。
- 未改原版引擎、`data/`、`_scripts/`，未改事件契约或伤害计算。

修复前首轮成品为 **2,594,090 B / SHA-256 `C31E66512F016EA45FB6864D5C2526DE2F417C33F25EAD5A521DE9E40BF925AD`**；最终成品为 **2,594,069 B / SHA-256 `844533FF72BA8A891C9EAAD72797CC7C9FF18C0E296FB505499E44E88097D665`**，减少 **21 B**。

## 3. 测试证据

命令（工作目录 `C:\002START\鸣潮伤害模拟器2\ui-v2`）：

```powershell
$env:WEAPON_WIKI_JSON='C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json'
node --test tests/axisEvent.test.js
npm test
```

事件定向原始末行：

```text
ℹ tests 5
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
```

全量最终原始末行：

```text
ℹ tests 94
ℹ suites 0
ℹ pass 94
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 6852.4323
```

退出码均为 `0`。日志：

- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-event-dist-20261205\axis-event-test.txt`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-event-dist-20261205\npm-test-final.txt`

覆盖确认：

- 事件行新增、写回、复制、删除、上下移动、时间排序。
- 插入事件行后总伤与命中数不变，派生来源下标随零伤行过滤正确重映射。
- 桌面表格与手机卡片共用事件入口和五类事件编辑器。
- 轴卡导入、方案导出/恢复保留事件字段。
- 爱弥斯默认模态显示并写回配装。
- 全量 **374 张轴卡 / 3394 条命中** 与原版对拍通过。

## 4. 正式构建与静态离线检查

命令：

```powershell
$env:WEAPON_WIKI_JSON='C:\001-game-ww\鸣潮Wiki数据\武器_Weapons.json'
npm run build
```

构建末行：

```text
✓ 110 modules transformed.
dist/index.html  2,594.07 kB │ gzip: 527.82 kB
✓ built in 1.21s
```

退出码：`0`。日志：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-event-dist-20261205\npm-build-final.txt`。

静态解析最终成品：

- `script[src]`：**0**。
- `link[rel=stylesheet]`：**0**。
- 内联 `<script>`：**2**；内联 `<style>`：**1**。
- HTTP(S) 资源引用：**0**。
- UTF-8 全文件读取成功。

审计结果：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-event-dist-20261205\dist-static.json`。

## 5. Edge `file://` 真浏览器验收

打开地址：

```text
file:///C:/002START/鸣潮伤害模拟器2/ui-v2/dist/index.html
```

实测记录：

1. 页面标题为 `鸣潮伤害模拟器 · UI v2`；默认今折守总伤 **1,091,341**，输出轴 **48 步**，直伤 **1,091,341.22**、效应 **0**。
2. 添加 `damaged` 事件：角色守岸人、时间 `0`、目标 `Edge验收目标`、受击后血量 `1234`、备注 `Edge事件验收`。
3. 添加后输出轴 **48 → 49 步**；总伤仍 **1,091,341**，直伤仍 **1,091,341.22**、效应仍 **0**；事件行显示“不产生伤害”“事件行 · 无命中”；弹窗正常关闭。
4. 自动保存后 `localStorage` 的 `ww-ui-v2-workspace/1` 含完整事件字段；另存为 `Edge事件验收方案` 后刷新，仍恢复 **49 步**、同一事件与总伤；手动“保存”状态为 `saved`。
5. 导出方案得到 `ww-ui-v2-plan/1` JSON，含 **49 行**和事件字段；删除事件恢复 48 行后重新导入，恢复 **49 步**、事件字段与总伤均一致。
6. 爱弥斯默认模态下拉显示 `震谐 / 聚爆`；切换到 `聚爆` 后保存，`loadout` 中持久化为 `mode: "聚爆"`。
7. `performance.getEntriesByType('resource')` 为 **0 条**，无外部 HTTP(S) 资源请求。

结构化记录：`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-event-dist-20261205\edge-acceptance.json`。

## 6. 原版保护复核

开工对 `鸣潮伤害模拟器.html`、`data/`、`_scripts/` 共 **899 件**记录 SHA-256；收尾复核：

```text
BASELINE_FILES=899 CHANGED=0 MISSING=0
```

清单与复核：

- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-event-dist-20261205\baseline-hashes.json`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\ui-event-dist-20261205\baseline-recheck.json`

## 7. 提交与交付

实现提交：`f2060db472c891bad062d818668b477d9c66bab5`。

实现提交显式路径：

```text
ui-v2/src/rotation/AxisEventDialog.vue
ui-v2/tests/axisEvent.test.js
```

本报告与 `_memory/WORKLOG.md` 随后以独立 docs 提交入库，最终提交号见本轮交付回执。

不提交：

- `ui-v2/dist/index.html`：仓库 `dist/` 忽略规则；成品通过交付卡片提供。
- `_export/`、`ui-v2.zip`：长期未跟踪项，未触碰、未暂存。
- `.jxai/tmp/`：测试日志与验收记录，仅作本地证据。

本批为 ui-v2 构建与浏览器验收，未改原版机制，未运行共享九闸或两档 `test-engine`。仓库无远程，本批未推送。
