# T2 官方面板爆伤生成 / T5 负零显示修复

## 0. 工作区与边界

| 项 | 实测 |
|---|---|
| 主库起点 | `C:\002START\鸣潮伤害模拟器2` HEAD `213a369779a431b89ef3c913f043fdf35ed80d5d` |
| 独立克隆 | `C:\002START\ww-parallel\lane-fix-t2-t5` |
| 分支 | `parallel/fix-t2-t5`，起点 `213a3697` |
| Clone 方式 | 本地 `git clone --no-hardlinks --no-checkout` 后切分支；`read-tree HEAD` 补齐索引 |
| `.git` 独立性 | 实体目录（非 gitfile）；`--git-common-dir=.git`；无 `objects/info/alternates`、无 `commondir`；对象为本克隆 pack/loose object |
| 保护面 | 未改 `data/`、引擎、基准卡、资源模型包/准入、构建配置；未运行生成器 `main()` 写生产 data；未跑九闸/build/8787；未推送 |

## 1. T2：生成器不再把 `bCdm` 硬编码为 0

### 1.1 修法

涉及：

- `C:\002START\ww-parallel\lane-fix-t2-t5\_scripts\gen_official_panel.py`
- `C:\002START\ww-parallel\lane-fix-t2-t5\_scripts\check_panel_wiki.py`
- 新增 `C:\002START\ww-parallel\lane-fix-t2-t5\_scripts\test_gen_official_panel.py`

1. 生成器拆成可只读测试的纯函数：`build_official_panel`、`render_official_panel`、`sync_panel_source`；模块导入不再要求 `WW_EXT_ROOT`，也不再在 import 时读写数据。只有 `__main__` 才进入写盘入口。
2. 官方 90 级 tab 的「暴击伤害」是**总爆伤**，按 `bCdm = round(total_cdm - 1.5, 4)` 推导突破爆伤。例如 `150%（166%）` → `0.16`，`150%` → `0.0`。
3. `pct_of` 补全角百分号归一：官方卡卡罗等条目写 `166％`，旧正则会漏取括号值而错拿 `150%`。
4. 官方缺「暴击伤害」单元格时，才使用 `_scripts/_appfeng-cache` 的 `skillprop` 兜底：
   - 单条「暴击伤害提升」直接采用；
   - 真实九人固定的 `2.40%×2 + 5.60%×2` 四条成对结构可加；
   - 同名多 id、缺值、其它多条结构一律跳过，不静默求和。
5. 官方与缓存都没有时，输出**省略** `bCdm`，同步函数保留 `DATA_CHAR_DB` 原值；显式官方 0 与缺失严格区分。
6. 官方源存在时优先官方源；本批未增加官方/缓存冲突报警。

### 1.2 测试与反向自证

`python -m unittest discover -s _scripts -p test_gen_official_panel.py -v`：**6/6 OK**。

| 测试 | 证明 |
|---|---|
| 真实九人 16% 官方推导 | 从真实缓存识别九名 `bCdm=0.16` 角色，逐一构造官方 `150%（166％）` tab；生成值与生产 DB 九人全部相等，同步结果仍为 `0.16` |
| 真实缓存兜底 | 官方缺爆伤单元格时，真实九人缓存仍全部得到 `0.16` |
| 歧义多条不静默求和 | 分别构造 `2.40%/2.40%/5.60%` 三条不完整结构、`2.40%×4` 同值重复；缓存均跳过、输出省略、同步保留 DB `0.16` |
| 缺失 vs 显式 0 | 两源缺失不写字段；官方明确 `150%` 写 `0.0` |
| 无生产写副作用 | import/render 前后两份生产 data 字节相同 |
| 旧行为改坏必红 | 临时把官方分支恢复为 `bCdm=0.0`，九人测试 FAIL（九名全部缺失 `0.16`）；还原后 6/6 复绿 |

额外只读实测（未运行 `main()`）：读取 `C:\001-game-ww\鸣潮Wiki数据\角色_Characters.json`，生成 **62 个官方条目**；九人均为 `0.16`，与生产 DB 全部一致；`data/角色-官方面板.js`、`data/角色-面板.js` 前后 SHA-256 均未变。

## 2. T5：负小数不再显示 `-0`

### 2.1 修法

涉及：

- `C:\002START\ww-parallel\lane-fix-t2-t5\ui-v2\src\format\damage.js`
- `C:\002START\ww-parallel\lane-fix-t2-t5\ui-v2\tests\damageIntegerDisplay.test.js`

显示层共用 `normalizeIntegerZero`：

- `-0`、`-Number.MIN_VALUE`、`(-0.5, 0)` 区间负数统一为数字 `0`；
- 恰好 `-0.5` 仍按既有 `Intl.NumberFormat` 四舍五入为 `-1`；
- `formatDamage` 与 `formatDps` 同口径；
- 引擎结果、缓存、排序、CSV/JSON 精度不变。

### 2.2 边界测试

新增测试同时覆盖两个格式器：

| 输入 | 输出 |
|---|---|
| `-0.4` / `-0.49` / `-0` / `-Number.MIN_VALUE` | `0` |
| `-0.5` / `-0.500001` | `-1` |
| `0.4` / `0.49` | `0` |
| `0.5` | `1` |
| `-1.4` / `-1.5` / `-1234.5` | `-1` / `-2` / `-1,235` |

反向自证：临时让格式器直接调用 `integer.format(value)`，边界测试报 `actual '-0' / expected '0'`；还原后复绿。既有整数千分位、SSR 展示面、CSV 全精度测试仍由 ui-v2 全量守护。

## 3. 指定验收（最终件）

| 命令 | 结果 |
|---|---|
| Python 定向测试 | **6/6 OK** |
| `npm test`（ui-v2 全量） | **463/463 PASS，0 FAIL** |
| `node _scripts/test-engine.mjs` | **771 项全部通过** |
| `node _scripts/baseline-run.mjs` | **1254/1254**；verified 漂移 **0**、pending 漂移 **0**；闸0计数齐；闸2反向 **19/19** |
| `node _scripts/schema-check.mjs` | **H=0**；W=72（S3 71 + S4 1，既有警告） |
| `resource-model-runtime-verify --default-vs-explicit-off` | **425 轴逐位一致，差异 0**；默认臂 1/1、关闭臂 1/0 |
| `resource-model-runtime-verify --admission --check` | **309/309/0**，冻结件 sha256 `d61f6b2d19062243b32f8d1f17652d932e6e530e01be0d9e397153ef59af73ea` |
| `agent-text-lint --strict-path-refs` | errors **0** / warnings **0** / failedChecks **0** / passedChecks **29** |
| `doc-code-drift-check` | **11 文档 / 0 violations** |
| `check-paths` | **351 文件 / 0 violations** |

日志：`C:\002START\ww-parallel\.jxai\tmp\lane-fix-t2-t5\`。

## 4. 保护面

- 生产 `data/角色-官方面板.js`、`data/角色-面板.js` 未改；九人当前 DB 的 `0.16` 未被触碰。
- `鸣潮伤害模拟器.html`、`ui-v2/src/engine`、基准卡、指纹、资源模型运行时/包/准入未改。
- 没有重锁基线、没有更新测试台输入哈希、没有构建 dist、没有启动 8787、没有浏览器/桌面操作。
- 所有提交仅使用显式路径；不推送。

## 5. 剩余边界

1. 按派单未运行生成器写生产 data，因此磁盘 `data/角色-官方面板.js` 的旧 `bCdm:0` **本批仍在**；它要等唯一集成阶段在明确授权后重生成。当前生产 DB 九人数值正确，本批消除的是“再次生成会清零”的路径。
2. 缓存兜底是保守闸：只接受真实九人的成对结构；未来缓存结构变化会跳过兜底并保留 DB，需要人工复核，不会静默相加。
3. 官方源存在时优先官方源；若未来官方与缓存冲突，本批不会自动告警，只记录“官方优先”的当前口径。
4. T5 只修伤害/DPS 显示；倍率、时间、资源、属性面板及 CSV/JSON 导出不在本次取整范围内。非有限数等既有 `Intl` 行为未扩展。
