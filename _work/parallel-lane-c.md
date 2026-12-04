# lane-c · 机制测试覆盖与比较器欠账

- 工作区：`C:\002START\ww-parallel\lane-c`
- 分支：`parallel/c`
- 起点：`5b1b8d5`
- 范围：J-71 成对轴、J-87/J-89 相关覆盖、有限血多怪转火、`soloParts/soloBuffIds` 比较器欠账。
- 边界：未改 `AGENTS.md`、`_memory/*`、112/98 等共享文档；未改机制数据或引擎语义；未改 `ui-v2/dist`、`_export`、`ui-v2.zip`；未跑完整 `verify-all` 或两档验收；未推送。

## 1. 比较器欠账：已补齐

生产件原先明确把对照侧 `soloParts/soloBuffIds` 排除在硬闸外（`comparators.mjs` 与 `baseline-gen.mjs` 均有注释）。本批补齐三处：

1. 生成器：`expect.soloParts = s.parts`、`expect.soloBuffIds = s.buffIds`；`numPaths` 把 `soloBuffIds` 纳入重锁留痕。
2. 比较器：对照侧逐段按 `idx + eq3(dmg)` 硬判；对照侧账本按完整去重排序数组硬判；缺字段直接报错。
3. 反向自证：常驻自证 17 → 19 类，新增 `compSoloParts`、`compSoloBuffIds`；C455 的“摘掉比较器”反向同时覆盖 comp 族，C456 扩为 177/177 覆盖与缺字段反向。

重生成结果：51 个含 comp 的角色卡文件变化；结构化比对排除 `generatedAt/engine` 后，共 1,395 条新增路径，全部是 `soloParts/soloBuffIds`，**非 solo 字段变化 0 条**。既有 355 张轴卡结构化变化 0 条。`manifest.relock.oldValues = 0`（只新增字段，没有旧值可重锁）。

## 2. J-71 新增基准卡（4 张，全部 pending）

| 卡 | 整轴累计 | 证明点 |
|---|---:|---|
| `rotation/穗穗@c1.feiC2` | 43,226 | 菲比 `z11→a01`，穗穗 1 链不吃 C2；菲比 a01 = 1,261.577，无 `ss_c2_cdm` |
| `rotation/穗穗@c3.feiC2` | 43,438 | 同轴穗穗 3 链吃 C2；菲比 a01 = 1,473.963，账本含 `ss_c2_cdm` |
| `rotation/秧秧·玄翎@c0.multiKill` | 236,125 | A=75,738，B=1,000,000,000；z51 击杀 A 后转火，kill/switch/clear = 1/1/1；B 的 a04 回到单层 10,127.580 |
| `rotation/秧秧·玄翎@c0.multiNoKill` | 238,219 | 同轴 A/B 均 1e9，不转火；kill/switch/clear = 0/0/0；末发 a04 仍吃 3 层 = 12,221.631 |

说明：

- 112 号旧 TODO 写“穗穗@c0 × 菲比”，但 C2 原文门槛是 2 链；轴卡又只允许 0/1/3/6（C247）。因此用 **3 链吃 ↔ 1 链不吃**，不用 0 链伪造 C2 覆盖。
- A 的血量由同面板单发实测校准：`floor((2×10127.57985362555 + 131222.17560773334)/2) = 75738`，保证两次 a04 后仍活、z51 单发击杀。
- 多怪卡新增通用 `monsters/monMode/expect.mon` 表达；`core.runAxis` 每次复位队列，比较器同时核队列终态、击杀、转火、清层。

## 3. 新增生产件测试

- **C637**：comp 对照侧欠账收口。177/177 卡有 `soloParts` 与 `soloBuffIds`；反向证明对照侧多段换序、剥字段、多怪证明缺失/改血量都会判红。
- **C638**：J-71 有限血多怪与 J-87/J-89 现状边界。
  - J-71：转火臂 kill/switch/clear=1/1/1，B 首层=1；不转火臂末击层=3；摘掉 `Mon.takeSwitches` 清层 hook 后 clear=0、末击层=3，反向成立。
  - J-87（仍挂）：清宵+陆·赫斯无谐度破坏时 `state/layers/cap = 0/3/3`；谐度破坏后 `state/layers = 2/3`；达妮娅 C6 `layers/cap = 3/2`，确认“伤害侧仍取上限/可越上限”的现状未被测试掩盖。
  - J-89（仍挂）：A 被 z01 击杀并转火后，第二只怪的锁定仍为 3（没有重新触发首击 +1），`ningshiFirst=false`；失去意识事件规则数=0。
- 测试项数：629 → **631**（末行实测）。

## 4. 实测与日志

全部日志在 `C:\002START\ww-parallel\lane-c\.jxai\tmp\lane-c\`。

| 命令 | 退出码 | 末行/摘要 |
|---|---:|---|
| `node _scripts\test-engine.mjs` | 0 | `全部通过 (631 项)` |
| `node _scripts\baseline-run.mjs` | 0 | `汇总：1181/1181 通过 ｜ 权威(verified) 漂移 0 条 ｜ 未核(pending) 漂移 0 条 ｜ 不适用(exempt) 1 条`；闸0 ✓；闸1b 三处逐字；闸2 19 类 |
| `node _scripts\schema-check.mjs` | 0 | `S0~S5 H=0`（S3 W74 / S4 W1，其余 W0） |
| `node _scripts\migrate-fingerprint.mjs` | 0 | `合计：命中 4023 行（阈值 |Δ| < 1e-9）｜差异 0 行` |

- `test-engine` 最终日志：`test-engine-final.txt`
- `baseline-run` 最终日志：`baseline-run-final.txt`
- `schema-check` 日志：`schema-check.txt`
- `migrate-fingerprint` 日志：`migrate-fingerprint.txt`
- 生成器日志：`baseline-gen.txt`（退出码 0）

基线变化：卡数 **1177 → 1181**，全部来自 4 张新卡；既有卡与既有轴数值 0 漂移。两条预设 KPI 仍为 `plan_jin=1091341`、`plan_zanfei=2291162`。

## 5. 仍挂项

1. **J-87**：干涉伤害侧仍按上限近似；无谐度破坏也吃 cap 层；达妮娅 C6 可越 cap；基础上限原文仍缺。
2. **J-89**：清宵“失去意识”无事件；`ningshiFirst` 多怪不按目标重置；凝识逐层衰减原文未给。
3. 本批没有为覆盖改上述机制语义；C638 是现状与边界表征，不是结案。
4. 多怪队列的存档/UI 表达不在本批范围；本批只补基准卡运行期装载与硬比较。

## 6. 受测文件哈希

| 文件 | SHA-256 |
|---|---|
| `_scripts/baseline-gen.mjs` | `56E9B5FDD8E0FE257B63665B3CFED06DA83FDBC27B0152B267D5503E31F4ED0A` |
| `_scripts/baseline/comparators.mjs` | `7AA25BEA0F3D26A7535B3CB9266703ADDA684ADE3B5F4FB7DE80D5F5C4932ED1` |
| `_scripts/baseline/core.mjs` | `CABF3299D9AA4C9428B9185398BB3A525772BB568D4617F4E4568BF60E886B85` |
| `_scripts/baseline/selftest.mjs` | `206464AAC28BF995F669D1540CD8A4949C9F0C10E5EAF667D8AABB5D08AD7401` |
| `_scripts/test-engine.mjs` | `8D56A1B17EF24F1CCC6B1BFE941BAF4DFE9B84DA5A31811DF1F36F9958BBBCDC` |
| `_scripts/baseline/manifest.json` | `B473F4EEB3EBFFCDA8ACA08AB01BE1A5C0A277DBEDB495FFED73748176E81C3C` |
