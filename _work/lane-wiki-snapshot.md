# lane-wiki-snapshot · 武器 Wiki JSON 构建兜底与项目内快照

> 工作区：`C:\002START\ww-parallel\lane-wiki-snapshot`
> 分支：`parallel/wiki-snapshot`
> 基线 HEAD：`2fc3627c8f96dfb50fb7c7b426398577c83e242e`
> 派单：数字助理 2026-12-06 18:29

## 1 背景

`ui-v2/build/equipmentTextSource.js` 构建时需要读取武器 Wiki JSON（含武器描述 HTML），用于 UI 的武器说明文本。

原默认路径 `C:\002START\001-game-ww\鸣潮Wiki数据\武器_Weapons.json` 当前缺失，导致不设置 `WEAPON_WIKI_JSON` 环境变量时构建失败。

此前 `ui-ranking-dashboard` 集成会话曾临时使用隔离分支的快照：
`C:\002START\ww-parallel\lane-ui-ranking-dashboard\.jxai\tmp\ui-ranking-dashboard\武器_Weapons.json`
（124 条，未提交、不在 `data/`）。

## 2 本机搜索结果

| 搜索范围 | 结果 |
|---|---|
| `C:\002START\001-game-ww\鸣潮Wiki数据\武器_Weapons.json` | **不存在** |
| `C:\002START` 全盘递归搜索 `武器_Weapons.json` | **仅 1 份** = 隔离分支临时快照 |
| 项目内 `data/`、`_docs/`、`_scripts/` | **无武器 Wiki JSON** |

**结论**：本机无规范武器 Wiki JSON 源。

## 3 快照来源与特征

| 项目 | 值 |
|---|---|
| 快照路径 | `_scripts/data/武器_Weapons.json` |
| 来源 | `lane-ui-ranking-dashboard` 隔离分支的临时快照（`C:\002START\ww-parallel\lane-ui-ranking-dashboard\.jxai\tmp\ui-ranking-dashboard\武器_Weapons.json`） |
| 条目数 | **124** |
| 文件大小 | **2,750,179 B** |
| SHA-256 | `fab4ec354341e2883e15515ac239bf92fb7ffed146ca4e62c35f6847e587290e` |
| 是否含沉冥 | **否**（`data/武器-数据.js` 有沉冥，但 Wiki 快照未收录） |

### 3.1 沉冥缺失说明

`data/武器-数据.js` 中迅刀类有 `"n":"沉冥"`（5 星，crit 副词条，导电相关效果），但 Wiki JSON 快照 124 条中不含此武器。

- 测试 `equipmentTexts.test.js` 已明确断言：`weaponTextOf('沉冥')` 返回 `null`，文案 `'Wiki 快照未收录的武器明确缺档'`。
- 这不影响构建与运行，只是 UI 武器说明下拉中沉冥无描述文本。
- 待后续获取含沉冥的完整 Wiki 数据时替换此快照即可。

## 4 构建兜底顺序

修改 `ui-v2/build/equipmentTextSource.js`，新增 `resolveWeaponWikiFile()` 函数，按以下优先级解析武器 Wiki JSON：

| 优先级 | 来源 | 路径 |
|---|---|---|
| 1 | 环境变量 | `WEAPON_WIKI_JSON` |
| 2 | 项目内快照 | `_scripts/data/武器_Weapons.json` |
| 3 | 外部默认路径 | `../../001-game-ww/鸣潮Wiki数据/武器_Weapons.json` |
| 全缺 | 抛错 | `[equipment-texts] 武器 Wiki JSON 缺失。请按以下任一方式提供：…` |

**行为**：
- 设置 `WEAPON_WIKI_JSON` 时优先使用外部文件（优先级 1）。
- 未设置时自动回落到项目内快照（优先级 2）。
- 全部缺失时抛出明确错误信息，不静默。

## 5 验收读数

### 5.1 ui-v2 全量测试

| 指标 | 读数 |
|---|---|
| 总测试数 | **137** |
| 通过 | **137** |
| 失败 | **0** |
| 跳过 | **0** |
| 耗时 | 10.3s |

### 5.2 418 轴卡对拍（baseline-run）

| 指标 | 读数 |
|---|---|
| 通过 | **1244/1244** |
| 权威漂移 | **0** |
| 未核漂移 | **0** |
| 不适用 | **1** |
| 结论 | **全绿** |

### 5.3 构建产物

| 指标 | 读数 |
|---|---|
| modules | **132** |
| 构建时间 | 1.64s |
| dist 大小 | **2,711,372 B** |
| SHA-256 | `70fec2f770a7f5e77b9f76b875936b6d0965b5ced59f7380611e95c1ba893bbd` |
| 外链 JS | **0** |
| 外链 CSS | **0** |

### 5.4 环境变量优先级验证

- 设置 `WEAPON_WIKI_JSON` 指向外部文件 → 读到 124 条武器 ✓
- 不设置 → 自动回落项目内快照 → 读到 124 条武器 ✓
- 全部缺失 → 抛出明确错误 ✓

## 6 改动清单

| 文件 | 改动 |
|---|---|
| `_scripts/data/武器_Weapons.json` | **新增**（2,750,179 B，从隔离分支快照复制） |
| `ui-v2/build/equipmentTextSource.js` | **修改**（+22 行：`existsSync` 导入 + `resolveWeaponWikiFile()` 函数 + 兜底逻辑） |
| `_work/lane-wiki-snapshot.md` | **新增**（本报告） |

### 6.1 未改动

- 引擎 `鸣潮伤害模拟器.html`：**0 行**
- `data/` 运行时数据：**0 行**
- 基准卡 `rotations/`：**0 张**
- `ui-v2/src/`：**0 行**
- `ui-v2/dist/`：不提交（gitignore）
- `_export/`、`ui-v2.zip`：未碰

## 7 提交说明

显式路径提交：
- `_scripts/data/武器_Weapons.json`（快照，2.75 MB，可复现基线）
- `ui-v2/build/equipmentTextSource.js`（构建兜底）
- `_work/lane-wiki-snapshot.md`（报告）

不推送、不合并主库。
