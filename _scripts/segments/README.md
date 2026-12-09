# `_scripts/segments/` · 技能分段 · 视频帧表解析管线

> 归属：`parallel/skill-segments`（技能分段线）｜依据：`机制交流\114-技能分段规格（阶段0冻结）.md` §2.1 + `重构设计\06-视频逐帧解析（并行任务）.md`
> 一句话：把 `hits.jsonl` 的**源帧号**换算成 60fps 帧表，并把「还不能进生产」的部分（无归属、无实测）**明确挡住**；
> 需要合法帧位做测试时，用**标注清楚的 fixture**顶上，而不是往 `data/角色-技能.js` 里塞猜出来的数。

---

## 1. 三步用法

### 第 1 步 · 抽帧（`extract-frames.mjs`）

```powershell
node _scripts\segments\extract-frames.mjs `
  --video "C:\002START\鸣潮伤害模拟器2\伤害视频\清达维\202611032200.mp4" `
  --out   ".jxai\tmp\segments-frames\real-202611032200-0-1" `
  --fps 60 --from 0 --to 1
```

- `--video` 源 mp4（只读）｜`--out` 输出目录（**写仓库外或 `.jxai\tmp\`**）｜`--fps` 输出帧率（缺省 60）
- `--from` / `--to`：**单位是秒**，缺省 `0` / 视频末尾；给了 `--to` 就只抽这一段
- 产物：`<out>\<frame:06d>.png` + `<out>\frames.json`

```jsonc
{ "video": "...\\202611032200.mp4", "srcFps": 30, "srcFrames": 1611, "outFps": 60, "outFrames": 60,
  "interpolated": true,
  "frames": [ { "frame": 0, "t": 0,        "file": "000000.png" },
              { "frame": 1, "t": 0.016667, "file": "000001.png" } ] }
```

- `frame` = **输出帧号**（`--from` 时基数为 `round(from × outFps)`，`t` 不从头重来）
- `t = round(frame / outFps, 6)` —— 6 位小数（114 §3.1；不要 `toFixed(3)`）
- `outFps ≠ srcFps` ⇒ `interpolated:true`，并在 stdout 打警告

### 第 2 步 · hits → 60fps 帧位（`hits-to-segments.mjs`）

```powershell
node _scripts\segments\hits-to-segments.mjs `
  --hits ".jxai\tmp\video-parse\202611032200\hits.jsonl" `
  --fps 60 --out ".jxai\tmp\segments-frames\hits-60fps.json"
```

- 换算只有两步算术（可手算复验，没有任何拟合）：
  `sec = frames[0] / srcFps` → `frame60 = round(sec × outFps)`；**一律用 `frames[0]` 作真源**，不用 `hits.jsonl` 里只保留 1 位小数的 `t`
- `srcFps` 来源优先级：`--src-fps` > 同目录 `meta.json` 的 `fps` > **报错**（不猜）
- 输出 `{ srcFps, outFps, events:[{ t, frame60, value, elem, sourceFrame, skillHint, chrHint }], attribution:"unknown", stats:{…} }`
- **闸**：`--emit-segments` 时若 `skillHint` 覆盖不足（当前 `hits.jsonl` 全为 `null`）⇒ **退出码 1**，
  错误信息 `缺少技能归属，拒绝生成（不得猜常数）`，**不写任何文件**。

### 第 3 步 · 合成段表 fixture（`make-fixture.mjs`）

```powershell
node _scripts\segments\make-fixture.mjs            # 生成 + 逐个校验（PASS/FAIL）
node _scripts\segments\make-fixture.mjs --check    # 只校验已生成的 fixture
node _scripts\segments\make-fixture.mjs --check-file <任意段表.json…>   # 校验任意文件（反向自证用）
```

产物：`_scripts\segments\fixtures\<角色>.<code>.json`

| 文件 | 技能 | 段数 | hits | coopSegments |
|---|---|---|---|---|
| `绯雪.r11.json` | 预求我身·归刃基础伤害（共鸣解放） | 2 | 2 | — |
| `千咲.r21.json` | 锯环·终结伤害（共鸣解放） | 2 | 2 | — |
| `赞妮.z13.json` | 重斩·终夜伤害（重击） | 2 | 2 | — |
| `坎特蕾拉.变11.json` | 逐浪伤害（变奏） | 4 | 4 | `[0,1,2]` |

---

## 2. 60fps 与源 30fps 的精度边界（**必读**）

实测：`202611032200.mp4` 是 **原生 30fps / 1611 帧 / 53.7 s / 2412×1080**。

- `--fps 60` 抽出来的 60 帧里**只有 30 个不同画面**：`(0,1)(2,3)…(58,59)` 共 30/30 对逐字节相同（sha256 相同）。
  也就是说 **60fps 帧位是「重复帧」而不是真采样**，多出来的一倍分辨率是假的。
- 因此 `damageFrame` 的**真实精度上限 = 1/30 s = 2 帧@60fps**。写成「第 59 帧落地」和「第 58 帧落地」在源里是同一帧，没有区别。
- 段表仍按 `fps: 60` 存（114 §2.1 硬性），但**读帧位的人必须知道 ±2 帧的不确定度**；任何「同一段内差 1~2 帧」的结论都不成立。
- 想真正拿到 60fps 精度，唯一办法是**重新用 60fps 录制**；抽帧脚本不能凭空造时间分辨率。
- 反向证据：`--fps 30` 抽同一段 1 s 得 30 帧且 `interpolated:false`。

---

## 3. `hits.jsonl` 的覆盖率与无归属（已知限制）

现有产物 `.jxai\tmp\video-parse\202611032200\`（只读复制件）：

| 项 | 实测 | 含义 |
|---|---|---|
| `meta.fps` | 30 | `frames` 是**源 30fps 帧号**（`frame = t × 30`） |
| `framesParsed` | 537（`frameStep=3`，10fps 采样） | 逐帧识别本身**不是**逐帧：3 帧一跳，1 帧以内的动作起手/收招会漏 |
| `eventsDetected → eventsExported` | 152 → 59 | 导出的是**目视可判读**的 59 条，其余是场景/UI 误检 |
| `precisionOnCandidates` | 约 60/152 是真数字 | 召回未知且偏低（单字跳字、叠字常漏） |
| `skillHint` / `chrHint` | **59/59 = null** | 颜色只能分元素，分不了角色/技能 ⇒ **无法把伤害帧归属到段** |
| 湮灭属性事件 | **0 条** | 该局队伍里没有千咲/坎特蕾拉，湮灭系技能在本视频**没有任何样本** |

由此得到三条硬限制（写进报告，不许绕过）：

1. **不能生成生产 `segments`**：没有技能归属，就没有「哪一段」。第 2 步脚本在 `--emit-segments` 时直接 exit 1。
2. **不能反推「段数」**：段数真源是 `hits[]`（数据侧已冻结），视频只能给时刻，不能给分区。
3. **覆盖率不完整 ≠ 帧表可用**：59 条事件对应的是一次 53.7 s 的混战，同一秒内多角色出伤时重叠严重；把它当「该技能每一段都测到了」是错的。

---

## 4. fixture 与生产数据的分界（**再强调一次**）

| | fixture（本目录 `fixtures/`） | 生产（`data/角色-技能.js` 的 `sd.segments`） |
|---|---|---|
| 身份标记 | `"_fixture": true` + `"source": "test-fixture: synthesized, NOT measured"` + `note` 写明「仅用于测试，永不写入 data/角色-技能.js」 | `source: "video:…"` 或 `derived:…` |
| 帧位 | **合成值**（只保证 schema 合法） | 实测/派生，`pending-video` 时**全 0** |
| 当前状态 | 4 个技能各一份，`status:"video"`、`calibrated:true` | 这 4 个技能**全部 `pending-video` 全 0 占位**（视频帧表未校准） |
| 用途 | 阶段 2/3 的段执行、倍率、取消窗、滞留测试的输入 | 生产计算（三重闸未满足时仍走旧聚合路径） |
| 改动权限 | 随便改（生成脚本是唯一入口，改完必须 `--check` 全 PASS） | 只走数据线，且必须附实测来源 |

fixture **不携带倍率**：`mult` / `multExpr` / `resBinding` / `segmentAddOnce` / `hits[]` 出现即判红（倍率真源只有 `hits[]`）。

**校验口径** = `_scripts/schema-check.mjs` 的 S5（114 §2.1 C1~C10），另加两条 fixture 专属：

1. 必须自证「我是合成品」（`_fixture` / `source` / `note` 三处）；
2. 与生产数据交叉核对：`steps.length === hits.length`、`coopSegments` 逐项相等（只读 `data/角色-技能.js`，不写）。

反向自证（已验证 10 发全部判红）：`cancelTo > 本段 endFrame` / `hit` 重复 / 帧位倒挂 / 段重叠 / `steps≠hits` /
夹带 `mult` / 全 0 冒充 pending / 去掉 `_fixture` / `id` 重复 / `coopSegments` 越界。

---

## 5. 实现备注（踩过的坑）

- **沙箱里 node 不能 spawn + pipe**：`spawnSync(exe, args)` 默认管道句柄在本机受限令牌下直接 `EPERM`。
  脚本统一改成 `stdio: ['ignore', fdOut, fdErr]`（把 stdout/stderr 指到临时文件再读回），已验证可用。
- `--from` 用**输入侧 `-ss`**（转码时 ffmpeg 默认 `accurate_seek`，帧精确）+ `-t` 限长 + `-vf fps=N` + `-start_number`，
  这样「文件名 = 帧号 = `t×fps`」三者恒等，下游不用再算偏移。
- 抽帧前会清掉 `<out>` 里旧的 `%06d.png`，避免上一次更高帧率的残帧混进 `outFrames`。
- 产物体积大（60 帧 @2412×1080 ≈ 109 MB），**只写 `.jxai\tmp\`**，不要写进仓库跟踪目录。

---

## 6. 段执行的两个回归入口（阶段 3b/6 补）

| 脚本 | 作用 | 判据 |
|---|---|---|
| `node _scripts\segments\seg-baseline.mjs` | **注入式段模式基准**（13 条）：`--update` 重写期望档、`--verbose` 打印读数 | 与 `seg-baseline.expect.json` **逐位一致**；改坏任一处段执行逻辑即红 |
| `node _scripts\segments\seg-lazy-probe.mjs` | **惰性探针**：强行 `segMode=1` 跑 420 张旧轴卡，与 `segMode=0` 逐位对比 | **416 张轴卡逐位相同 / 差异 0**（4 张 `plan_*` 预设方案卡无 `rows`，跳过） |

**为什么基准是注入式而不是静态轴卡**：生产 4 条段表全 `pending-video` ⇒ 三重闸第二道不过 ⇒
静态轴卡只会走旧聚合路径，做成「段模式基准卡」判据恒真（D205 假闸）。所以用 `fixtures\*.json`
（`_fixture:true`）在内存里注入，**永不写入 `data\角色-技能.js`**。

**这两个入口守的是不同的东西**：`seg-baseline` 守「段执行算得对」（时刻/倍率/资源落点/滞留截断），
`seg-lazy-probe` 守「没开段模式的卡一点没动」（含强行打开总闸也惰性）。
`pending-video` 的帧位仍然是 0 —— 真实帧表要按 `_work\video-parse\标注指引.md` 人工标注后重跑管线。