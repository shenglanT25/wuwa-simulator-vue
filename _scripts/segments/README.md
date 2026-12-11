# `_scripts/segments/`：技能分段与视频帧表管线

把 `hits.jsonl` 的源帧号换算为 60fps 帧表，并把无归属、无实测的内容挡在生产数据之外。段执行测试使用合成 fixture，不把猜出的帧位写入 `data/角色-技能.js`。

## 1. 三步命令

### 抽帧：`extract-frames.mjs`

```powershell
node _scripts/segments/extract-frames.mjs `
  --video "<源视频.mp4>" `
  --out ".jxai/tmp/segments-frames/<样本>" `
  --fps 60 --from 0 --to 1
```

| 参数 | 口径 |
|---|---|
| `--video` | 只读源视频。 |
| `--out` | 输出目录；写在仓库外或 `.jxai/tmp/`，不写进跟踪目录。 |
| `--fps` | 输出帧率，缺省 60。 |
| `--from`／`--to` | 单位为秒；缺省 0／视频末尾，给了 `--to` 只抽该区间。 |

产物为 `<out>/<frame:06d>.png` 与 `<out>/frames.json`。`frame` 是输出帧号，`--from` 时从 `round(from × outFps)` 起算；`t = round(frame / outFps, 6)`。源帧率与输出帧率不同时标记 `interpolated:true` 并警告。抽取前清理输出目录旧的六位数字 PNG，避免残帧混入。

### hits 换帧：`hits-to-segments.mjs`

```powershell
node _scripts/segments/hits-to-segments.mjs `
  --hits ".jxai/tmp/video-parse/<样本>/hits.jsonl" `
  --fps 60 --out ".jxai/tmp/segments-frames/<样本>-60fps.json"

node _scripts/segments/hits-to-segments.mjs `
  --hits ".jxai/tmp/video-parse/<样本>/hits.jsonl" `
  --fps 60 --out ".jxai/tmp/segments-frames/<样本>-draft.json" `
  --emit-segments
```

换算：`sec = frames[0] / srcFps` → `frame60 = round(sec × outFps)`；以 `frames[0]` 为真源，不用一位小数的 `t`。源帧率按 `--src-fps`、同目录 `meta.json`、报错取值，不猜。

输出含 `srcFps`、`outFps`、`events`、`attribution`、`stats`；事件保留时间、帧号、数值、元素、源帧与角色／技能提示。

**归属闸：** 使用 `--emit-segments` 时，所有事件必须具有非空 `skillHint`；任一缺失即退出码 1，提示「缺少技能归属，拒绝生成（不得猜常数）」，不写任何文件。归属齐备时只生成段草稿：`damageFrame` 来自实测帧，起手、收招与取消窗留 `null`，必须人工逐帧补齐，禁止照抄伤害帧。

### 合成 fixture：`make-fixture.mjs`

```powershell
node _scripts/segments/make-fixture.mjs
node _scripts/segments/make-fixture.mjs --check
node _scripts/segments/make-fixture.mjs --check-file <段表.json> [<更多段表.json>...]
```

产物在 `_scripts/segments/fixtures/`，覆盖绯雪 `r11`、千咲 `r21`、赞妮 `z13`、坎特蕾拉 `变11`。默认生成并校验；`--check` 只校验；`--check-file` 校验任意文件。

## 2. 60fps 口径与精度边界

- 帧位换算只做上述算术，不做拟合；`frames.json` 的时间保留 6 位小数。
- 源为 30fps、输出为 60fps 时，插值产生重复帧，**不代表真实 60fps 采样**；伤害帧精度上限仍为 `1 / srcFps` 秒，即源 30fps 时约 2 个输出帧。
- 段表仍按规格使用 `fps:60`，但必须保留这一不确定度，不能把同一源帧拆出的相邻输出帧解释成两个真实时刻。
- 真实 60fps 精度只能用 60fps 源视频重新录制与取证，抽帧不能凭空增加时间分辨率。

## 3. `hits.jsonl` 的限制

- `frames` 是源帧号；采样步长、识别漏检与导出筛选都会影响覆盖率。
- `skillHint`／`chrHint` 为空时只能得到未知归属事件，不能据此划分角色或技能段。
- 视频只能提供时刻，不能反推段数；段数真源是生产 `hits[]`。同秒多角色事件可能重叠，一次混战不等于全技能样本。
- 归属不足时拒绝生成生产 `segments`，不猜常数、不以 fixture 冒充实测。

## 4. fixture 与生产数据的分界

| 项目 | fixture（`fixtures/`） | 生产（`data/角色-技能.js` 的 `sd.segments`） |
|---|---|---|
| 身份 | `_fixture:true`、`source:test-fixture: synthesized, NOT measured`，并注明仅测试、永不写入生产 | 来源必须为实测或可追溯派生 |
| 帧位 | 合成值，只保证 schema 合法、可执行、可判红 | 实测／派生；`pending-video` 时全 0 占位 |
| 状态 | `status:video`、`calibrated:true`，但仍是合成测试输入 | 真实帧表满足三重闸后才参与生产段模式 |
| 用途 | 段执行、倍率、取消窗、滞留等测试输入 | 生产计算；未校准时不越过旧聚合路径 |
| 修改权限 | 通过生成脚本修改，改后必须校验全 PASS | 只走数据线并附实测来源，禁止测试脚本写入 |

fixture 不携带倍率或命中列表：出现 `mult`、`multExpr`、`resBinding`、`segmentAddOnce`、`hits[]` 等即失败，倍率真源只有生产 `hits[]`。

校验沿用 `_scripts/schema-check.mjs` 的 S5（114 §2.1 C1~C10），另查合成身份，并只读核对生产 `hits.length` 与 `coopSegments`。反向用例须覆盖帧位倒挂、命中重复、段重叠、取消窗越界、段数与 hits 不符、夹带倍率、全 0 冒充 pending、缺 fixture 标记及协同段越界，且逐项判红。

## 5. 段执行回归入口

| 命令 | 作用与判据 |
|---|---|
| `node _scripts/segments/seg-baseline.mjs` | 在内存注入 fixture 段表，运行固定用例并与 `seg-baseline.expect.json` 逐位一致；验证时刻、倍率、资源落点与滞留截断。 |
| `node _scripts/segments/seg-baseline.mjs --verbose` | 打印各用例读数，便于归因。 |
| `node _scripts/segments/seg-baseline.mjs --update` | 重写期望档；仅用于有意变更后人工复核，不是日常通过命令。 |
| `node _scripts/segments/seg-lazy-probe.mjs` | 注入已校准 fixture 并强制 `segMode=1`，逐张比较旧轴卡与 `segMode=0`，要求逐位一致；无 `rows` 的预设方案卡跳过。 |

基准采用注入式而非静态轴卡：生产段表仍为 `pending-video`、三重闸未满足时，静态轴卡只会走旧聚合路径，无法鉴别段执行。fixture 只挂到内存，永不写回生产数据。`seg-baseline` 守段模式算得对，`seg-lazy-probe` 守未提供段计划的旧轴保持惰性。