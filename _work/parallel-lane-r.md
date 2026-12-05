# parallel/r · Q-01 声骸随机副词条「防御固定」

- 克隆：`C:\002START\ww-parallel\lane-r`
- 分支：`parallel/r`
- 基线 HEAD：`3004b0b577bd30b013d1dcff31a9abc120d775a9`
- 测试编号：**C652**
- 结论：**已完成并提交到 `parallel/r`**；未跑 `verify-all`/两档，未构建 `ui-v2/dist`。

## 1. 来源与数值裁定

| 来源 | 可证明内容 | 采用情况 |
|---|---|---|
| [Prydwen · Echoes Stats](https://www.prydwen.gg/wuthering-waves/guides/echo-stats) | 副词条池不随 COST 改变；固定防御范围 **40–70** | 采用范围 |
| [WuWa Tools · Echo Substat Math](https://wuwa.uk/zh/articles/echo-substat-math) | 固定防御逐值 **40 / 50 / 60 / 70**，且固定词条为 4 档 | 采用四档 |
| 库街区 GameKee「COST数值与声骸属性」 | 页面正文由 JS 动态加载，直抓只返回站名；搜索摘要不完整 | 不作为数值出处 |
| `_scripts\afyg\sample-project.json` | 有 `mainStat` 与既有副词条样本，但**没有固定防御样本** | 仅用于确认仓库样本结构，不用于固定防御数值 |

裁定：固定防御公开 Roll 为 **40 / 50 / 60 / 70**。为保持 `DATA_SUB_TIERS` 现有 8 行形状并满足 `defFlat` 契约，写入：

```text
① 70  ② 60  ③ 50  ④ 40  ⑤ 40  ⑥ 40  ⑦ 40  ⑧ 40
```

引擎对「防御固定」只开放前 4 档；后四档重复最低值，不伪装成额外 Roll。未配置字符串继承统一档位（默认⑦ = 40）；显式档位值与字段缺失严格区分。

## 2. 改动点

| 文件 | 改动 |
|---|---|
| `data\枚举-声骸.js` | `DATA_ECHO_SUB` 12→13，新增「防御固定」；`DATA_SUB_TIERS` 每行补 `defFlat` |
| `鸣潮伤害模拟器.html` | `subValue/subTierCount/subTierLabel` 支持固定防御 4 档；`echoBonus.fixDef`；原版常驻摘要、固定防御/防御面板、配装来源表；`panel.def`、`scale:"def"` 伤害基准、治疗 `_defH` 同步读取固定防御 |
| `ui-v2\build\echoLoadoutSource.js` | 词条选项标记 flat；`equipmentPanel.fixedDef`；总防御 = `(基础防御 + fixDef) × (1 + 防御%)` |
| `ui-v2\src\team\EquipmentPanel.vue` | 有效面板新增「固定防御」行 |
| `_scripts\schema-check.mjs` | 载入 `枚举-声骸.js`；新增 S0b：13 类无重复、必须含防御固定、8 档 `defFlat` 有限非负、前四档必须 70/60/50/40 |
| `_scripts\baseline-gen.mjs` | 附加轴支持 `ex.echo` 面板覆盖；莫宁新增 `defFlat0`/`defFlat70` 成对轴 |
| `_scripts\test-engine.mjs` | 新增固定 **C652** |
| `_scripts\baseline\rotations\莫宁.defFlat0@c0.json` | 新卡：固定防御 0 对照，3 步轴，累计 **16624.086** |
| `_scripts\baseline\rotations\莫宁.defFlat70@c0.json` | 新卡：固定防御 +70，累计 **17450.562** |
| `_scripts\baseline\cards\莫宁.json`、`manifest.json`、`report\manual-checklist.md` | 重生成莫宁卡头/索引/人工清单；轴数 365→367 |
| `机制交流\112-机制层完善_待你评判.md` | P0-3 标记已结 |
| `机制交流\98-近似机制清单.md` | 缺陷登记改为已结 |
| `_memory\MEMORY.md`、`_memory\WORKLOG.md` | 开工与完成留痕 |

防御%原路径未改：仍是 `(基础防御 + 固定防御) × (1 + 防御%)`，固定防御只在括号内加一次。

## 3. C652 覆盖与实测

C652 一组断言内含四组判据：

1. **词条池与档位**：13 类且无重复；四档 `[70,60,50,40]`；固定防御只开放 4 档；继承值 40；缺字段得到 `undefined`，显式 0 得到 `0`；空池 `echoBonus.fixDef === 0`。
2. **面板与伤害**：莫宁 `r11`（DEF 缩放）固定防御 0→70，伤害 **16010.008300 → 16836.483655**；实测比 **1.051622419**，与 `(1356+70)/1356` 自算逐位相同；来源表出现「防御固定 70」。
3. **Vue/原版/schema 与成对卡**：Vue flat 选项、`fixedDef`、总防御公式与面板行；原版固定防御/防御面板；schema S0b；两张莫宁卡只差固定防御。
4. **反向自证**：生产件 `SUB_TIERS[0].defFlat` 70→0，伤害逐位回到 0 臂；恢复后逐位回到 70 臂。

原始末行：

```text
PASS C652 ... ①池 13 类、档位 [70,60,50,40]/4、继承=40、缺字段=undefined、显式0=0、空池fixDef=0｜②r11 16010.008300→16836.483655、比 1.051622419 vs 自算 1.051622419、来源表含固定防御=true｜③成对卡 16624.086→17450.562、Vue=true、原版面板=true、schema=true｜REV 70→0 16010.008300(=0臂 true)、还原 16836.483655(=70臂 true)
全部通过 (645 项)
```

## 4. 指定四闸

| 命令 | 结果 |
|---|---|
| `node _scripts\test-engine.mjs` | **全部通过 (645 项)**，exit 0；C652 PASS |
| `node _scripts\baseline-run.mjs` | **1191/1191 通过**；权威漂移 0、未核漂移 0、exempt 1；闸0 ✓、闸1 ✓、闸1b ✓、闸2 **19/19**；exit 0 |
| `node _scripts\schema-check.mjs` | **H=0**；S0b H=0/W=0；S3 W72、S4 W1；exit 0 |
| `node _scripts\migrate-fingerprint.mjs --vs-archive ...wave2.json` | 60 角色 / 234 段轴 / **4025 行**；差异 0、未登记 0、硬失败 0；exit 0 |

日志目录：`C:\002START\ww-parallel\lane-r\.jxai\tmp\q01\`。

### 基线变化

- 卡网：**1189 → 1191**，仅新增 2 张莫宁成对轴。
- 既有卡：**数字漂移 0**；莫宁卡文件仅生成戳记/引擎哈希刷新。
- 两条预设 KPI 一位不动：
  - `plan_jin = 1091341`
  - `plan_zanfei = 2294977`
- 指纹：既有 4025 行 **0 差异**。性质是默认配装/指纹轴没有配置固定防御；固定防御的真实消费由 C652 与两张新卡守。
- `manifest.relock.mode = pending`，reason 已写 Q-01；新卡不算“重锁”，故 `oldValues = 0`。原 wave2 relock 旧值已保留进 `history`，未丢证据。

## 5. 环境与未执行项

- 按派单**未跑** `verify-all`、两档串行验收。
- 按派单**未构建** `ui-v2/dist`。
- 额外尝试 `node --test ui-v2/tests/echoLoadout.test.js`：沙箱子进程 `spawn EPERM`；直接运行又因克隆缺 `vue` 依赖失败。**该 UI 测试不计通过**。C652 已对 Vue 生产源码做固定防御接线断言，但未形成 Vue 运行时对拍。
- 缺物料 `echo_final2.json` 与 wave2 指纹存档均从主仓库**只读复制**到 `.jxai\tmp\q01\`，未修改主仓库。
- 仍挂：无本项机制缺口；UI 运行时测试需在具备 `ui-v2/node_modules` 且可起子进程的环境补跑。

## 6. 提交

- 分支：`parallel/r`
- 提交：`29b1496`
- 推送：未推送（本任务只要求显式路径提交到 `parallel/r`）。
