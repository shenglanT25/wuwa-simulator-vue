# B 类规则机制化矩阵（39 段 curated_sections·最终更新）

> 初始审计：2026-12-11｜主库：`C:\002START\鸣潮伤害模拟器2`｜模式：只读静态审计
> 输入：`C:\002START\ww-parallel\lane-agent-docs-audit\_work\agent-text-inventory-2026-12-11.json`、`C:\002START\ww-parallel\lane-agent-docs-audit\_work\agent-text-cleanup-plan.md`
> §0~§7 保留初始审计口径；§8 记录 Top10 检查器合入后的最终状态与删除边界。初始行段沿用 inventory 的审计定位，最终处置以独立克隆 `C:\002START\ww-parallel\lane-agent-docs-final-bclean` 为准。

## 0. 结论先行

1. **39 段全部逐段判定：已覆盖 1、部分覆盖 13、未覆盖 3、不可机械化 7、已过期可删 15。** 330 条正则初判仅用于定位，没有直接升级为最终分类。
2. **最大风险不是缺测试，而是“有测试引用、缺统一不变量台账与 CI 强制闭环”。** 119 的 I1~I18 目前散落在 schema、test-engine、UI 测试和文字中，无法由一条命令证明 18 条全部有效。
3. **环境与验收流程仍有假绿口子：** 开工必读/认领无 hook；`verify-all` 未拒绝正式模式下的 `--only`；M3/M5 不结构化；CI 未跑九闸；deploy 未跑 UI 测试；SKIP/EPERM 不补验时没有永久红灯。
4. **当前主库已发生显著清理漂移：** 当前 `AGENTS.md`、`MEMORY.md`、113 已大幅压缩；两代旧技能与 `协作约定.md` 已不存在。因此 15 段标“已过期可删”，其中多数是“当前已删，禁止恢复”，不是再次删除任务。
5. **不可机械化的 7 段保留 C 类判断，不强行正则化。** 可机械化的子项已在缺口/建议中拆出。
6. **可立即删的是已过期正文/旧数字/停用文件；不可立即删的是仍承载有效规则但尚未完全机械化的文字。** 必须先补强制机制并跑绿、反向自证，再按施工单第二批删 B 类正文。

## 1. 汇总与口径

| 覆盖状态 | 段数 | 占比 | 处置原则 |
|---|---:|---:|---|
| 已覆盖 | 1 | 2.6% | 保留命令/指针；数字正文仍应删除 |
| 部分覆盖 | 13 | 33.3% | 保留规则，补 checker/CI/反向样例后再压缩 |
| 未覆盖 | 3 | 7.7% | 优先实现；不得以“文档已写”代替强制 |
| 不可机械化 | 7 | 17.9% | 保留 C 类；只机械化可验证子项 |
| 已过期可删 | 15 | 38.5% | 删除/维持删除；历史由 Git 与报告承载 |
| **合计** | **39** | **100%** | 段落级主分类，混合段子项见逐行说明 |

> “已覆盖”仅表示**存在可见的常驻强制机制与静态接线证据**，不表示本次运行通过。本轮没有执行任何测试。

## 2. 39 段机制化矩阵

| # | 文档 / 段落（inventory 行段） | 规则摘要 | 现有强制机制 | 状态 | 缺口 / 建议检查器或测试 | 优先级 / 可立即删文字 |
|---:|---|---|---|---|---|---|
| 1 | `C:\002START\鸣潮伤害模拟器2\AGENTS.md` 头部路径与改名史（1-13） | 脚本自推导路径；停用盘/旧目录不得作为基线 | `_vendor\domtest\check-paths.mjs` 仅扫 domtest 的 `.mjs`；lint 禁 active docs 旧路径词 | 部分覆盖 | `_scripts`、ui-v2、afyg 无统一零盘符闸；建议 `global-path-discipline-check`，词法剥离注释而非裸正则 | P0 / 否 |
| 2 | `C:\002START\鸣潮伤害模拟器2\AGENTS.md` 协作规范入口表（14-28） | 规范唯一指针，不复制正文 | lint 查 AGENTS 相对链接及反引号路径；当前入口表链接可见 | 部分覆盖 | 不查 118/119/MEMORY 的重复正文与指针漂移；建议 `active-doc-pointer-and-duplication-lint` | P1 / 否 |
| 3 | `C:\002START\鸣潮伤害模拟器2\AGENTS.md` 工作区记忆指引（29-38） | 开工读 AGENTS/MEMORY/WORKLOG；改测试读 113；先认领 | 无 hook、CI 或启动闸，仅文字要求 | **未覆盖** | 建议 `session-start-gate`：检查最近 read 记录与 WORKLOG claim；缺项 exit 2 | P0 / 否 |
| 4 | `C:\002START\鸣潮伤害模拟器2\AGENTS.md` 编程维护纪律（39-45） | 见名知意、组件化、可读、ui-v2 手写源文件 <200 行 | 无命名/组件品味 checker；lint 的 <200 行只管 AGENTS | 不可机械化 | 工程品味保留 C 类；可另加 ui-v2 源文件行数 lint | P2 / 否 |
| 5 | `C:\002START\鸣潮伤害模拟器2\AGENTS.md` 界面设计纪律（46-51） | 以轴行为诊断入口；区分可编辑/实测/未知；不编造 | ui-v2 有资源账本、命中归属等组件测试，无统一设计契约 | 不可机械化 | 诊断取舍保留 C 类；“来源缺失必须显式 Unknown”可做局部 schema/test | P2 / 否 |
| 6 | `C:\002START\鸣潮伤害模拟器2\AGENTS.md` 省 token 与一键验收（52-73） | 九闸不减；子集不作最终证据；跳过≠通过 | `verify-all.mjs` 固定九闸、落盘 summary、失败上下文、沙箱 SKIP；有 `--selftest` | 部分覆盖 | 无 `--help`；正式模式不拒绝 `--only`；M3/M5 不度量；CI 未跑；建议 `--metrics/--final` | P0 / 否 |
| 7 | `C:\002START\鸣潮伤害模拟器2\AGENTS.md` ui-merge 两批回滚段（74-77） | 回滚原因与批次清单 | 当前已删；lint 禁 `## 已回滚` | **已过期可删** | 无需恢复，Git/历史报告承载 | P3 / 是（当前已删） |
| 8 | `C:\002START\鸣潮伤害模拟器2\AGENTS.md` 最新进度/上一档（78-2656） | 约 60 段逐版验收流水账 | 当前已删；lint 禁 `## 最新进度` 并限字节/行数 | **已过期可删** | 旧读数必过期；维持压缩形态 | P3 / 是（当前已删） |
| 9 | `C:\002START\鸣潮伤害模拟器2\AGENTS.md` 项目/目录/调试/数据源（2657-2750） | 目录树、规模现值、探针命令 | 当前已删旧目录树；MEMORY 留工具入口 | **已过期可删** | 目录树应由脚本生成；探针命令归 `--help` | P3 / 是（旧段已删） |
| 10 | `C:\002START\鸣潮伤害模拟器2\AGENTS.md` 核心概念 1-5（2751-2810） | 技能双命名、buff 条件、资源层数等摘要 | 当前已删；数据/schema/test-engine/MECHANICS-CORE 承载 | **已过期可删** | 旧 resMax 表已分叉，不应维护第二份真值 | P2 / 是（旧表已删） |
| 11 | `C:\002START\鸣潮伤害模拟器2\AGENTS.md` v163 历史（2811-2858） | v163 计数、修复记录与用户要求 | 当前已删；有效口径见 118/119/ADR | **已过期可删** | 历史计数过期；C 类口径已有唯一出处 | P3 / 是（当前已删） |
| 12 | `C:\002START\鸣潮伤害模拟器2\AGENTS.md` 验证清单（2859-2890） | 命令、项数取末行、基线取 BASELINE 输出 | `verify-all` 解析末行/退出码；baseline-run 闸0/1b/2；lint 禁部分旧 KPI | **已覆盖** | 禁词是有限黑名单，不能证明所有读数最新；文档只留命令 | P2 / 是（数字正文已删） |
| 13 | `C:\002START\鸣潮伤害模拟器2\AGENTS.md` 下一步建议（2891-2909） | v362 时代待办 | 当前已删；待办归总账/ADR/派单 | **已过期可删** | 与当前阶段门冲突，不恢复 | P3 / 是（当前已删） |
| 14 | `C:\002START\鸣潮伤害模拟器2\AGENTS.md` 环境（2910-2927） | Node/Python/编码/权限探测；ACL 属运维手册 | MEMORY 仅留环境根因；无 env-probe/CI 环境矩阵 | **未覆盖** | 建议 `env-probe --json` 与 `skip-ledger`，区分 status=1 与 null | P0 / 否 |
| 15 | `C:\002START\鸣潮伤害模拟器2\AGENTS.md` v478~v499（2928-2981） | 通配配置、指纹链、J-36、多怪队列记录 | 当前已删；相关机制由数据/测试承载 | **已过期可删** | 与 MEMORY/报告重复且读数过期 | P3 / 是（当前已删） |
| 16 | `C:\002START\鸣潮伤害模拟器2\_memory\MEMORY.md` 基线与 97 段快照（432-1521、3186-5720） | 历史基线快照 | 当前已压缩；BASELINE/C5/baseline-run 承载现值 | **已过期可删** | 历史快照不应进入自动加载面 | P3 / 是（当前已删） |
| 17 | `C:\002START\鸣潮伤害模拟器2\_memory\MEMORY.md` 数据权威/已知例外（1522-1537） | 实测 > data > appfeng > 备份；例外结构化登记 | 118 §7 有证据等级；MEMORY 指向 skill-overrides/ADR/112；无通用一致性 checker | 不可机械化 | 权威冲突取舍保留 C 类；登记表可做 schema/引用存在性检查 | P2 / 否 |
| 18 | `C:\002START\鸣潮伤害模拟器2\_memory\MEMORY.md` 八条铁律（1538-1548） | 不猜、不吞、不双算、显式提交、不越权 | 118 §2 唯一正文；部分有 C715/C720/C721、resourceAnomaly、baseline/schema | 部分覆盖 | B7 无提交 hook；B8 越权无法由仓库完全证明；建议 commit-scope + 不变量 runner | P1 / 否 |
| 19 | `C:\002START\鸣潮伤害模拟器2\_memory\MEMORY.md` 当前工程状态/上一档（1549-1692） | 当前版本/KPI 快照 | 当前已删；Git 与 verify-all summary 为真值 | **已过期可删** | 每次提交即过期 | P3 / 是（当前已删） |
| 20 | `C:\002START\鸣潮伤害模拟器2\_memory\MEMORY.md` 环境坑表（1693-1708） | 编码、Node 大文件、TEMP、ACL、EPERM | 当前保留 3 条根因；verify-all 对 spawn 失败/SKIP 有状态 | 部分覆盖 | 无统一 env-probe；跳过补验无机器闭环；建议 `env-probe + skip-ledger` | P0 / 否 |
| 21 | `C:\002START\鸣潮伤害模拟器2\_memory\MEMORY.md` 变更日志/复核/旧版本（1709-3185、5721-5955） | 逐版变更日志 | 当前已删；lint 禁 `## 变更日志` 与“现行基线” | **已过期可删** | 与 AGENTS/_work/WORKLOG 三重重复 | P3 / 是（当前已删） |
| 22 | `C:\002START\鸣潮伤害模拟器2\机制交流\118-协作与交付规则-v2.1.md` §1~§4、§6~§10、§14 | 优先级、八底线、G0~G4、DoR/DoD、停止与例外 | 部分底线有测试；阶段门/DoR/DoD/停止清单无流程状态机 | 不可机械化 | 方法论/授权判断保留；仅将可验证产出入 schema/CI | P1 / 否 |
| 23 | `C:\002START\鸣潮伤害模拟器2\机制交流\118-协作与交付规则-v2.1.md` §15 M1~M5（185-197） | 九闸通过率、漂移、反向覆盖、断言增长、上下文 | summary.json 有 M1/M2 原始量；test-engine 末行有 M4；M3/M5 仅文字 | 部分覆盖 | 建议 `verify-all --metrics`，输出 metrics.json 并做批次差分 | P0 / 否 |
| 24 | `C:\002START\鸣潮伤害模拟器2\机制交流\118-协作与交付规则-v2.1.md` §5、§13 | 单写者、独立克隆、同文件串行、WIP、续跑不重派 | WORKLOG/经理调度可记录；无仓库锁或并行冲突闸 | 不可机械化 | 全局会话状态在仓库外；WORKLOG 可做重复 claim lint | P2 / 否 |
| 25 | `C:\002START\鸣潮伤害模拟器2\机制交流\119-资源机制统一模型（草案）.md` §1（14-118） | 三类消费者、确定性、默认满、门控、不吞技能、异常仅元数据 | C715/C720/C721 与 resourceAnomaly 测试覆盖多项；schema 查 max/chainMin/onlyMode/skillPool | 部分覆盖 | 五实体未落地；targetScoped/ambiguous 正向样例不足；不吞技能缺全枚举 | P0 / 否 |
| 26 | `C:\002START\鸣潮伤害模拟器2\机制交流\119-资源机制统一模型（草案）.md` §5 I1~I18（120-160） | 18 条资源不变量 | I1/I2/I6/I8/I9/I14/I18 有明确静态证据；其余部分/引用/待核 | 部分覆盖 | 建议 `invariants-I1-I18.json + 单一 runner`，逐条绑定 checker/test 与反向样例 | P0 / 否 |
| 27 | `C:\002START\鸣潮伤害模拟器2\机制交流\119-资源机制统一模型（草案）.md` §2~§3（60-118） | 五实体与 kind 契约 | 现有 DATA_STATES/rules 弱类型；S2/S5 局部约束；文档明确“待实现” | **未覆盖** | 建议 `resource-model.schema.json + generate/validate`，阻止跨实体错配 | P0 / 否 |
| 28 | `C:\002START\鸣潮伤害模拟器2\机制交流\113-新测试编写规范.md` §0~§7（1-230） | 生产件、反向自证、条件入体、不放宽、环境、覆盖面 | 113 已压缩；baseline/selftest、verify-all selftest、若干 C/UI 测试提供样板 | 部分覆盖 | 无 meta-checker 检查新 C 是否有生产调用/成对臂/改坏还原；建议 assertion-contract-lint | P0 / 否 |
| 29 | `C:\002START\鸣潮伤害模拟器2\机制交流\113-新测试编写规范.md` 样板编号/历史实证（全文） | C 号样板与历史数值 | 当前只留编号、不抄数值；test-engine 自打印读数 | **已过期可删** | 历史数值会过期；编号索引应脚本生成 | P3 / 是（数值已删） |
| 30 | `C:\002START\鸣潮伤害模拟器2\_memory\CASES.md` 9 条案例（20-88） | 场景/根因/后果/规则/证据 | 案例正文是 C；#9 preloadBuffs/resGate 风险无通用 schema 硬拦 | 不可机械化 | 根因教训保留；#9 可转 preload 可达性契约/test | P2 / 否 |
| 31 | `C:\002START\鸣潮伤害模拟器2\_memory\ADR.md` ADR-1~7（20-87） | Wu 拍板口径与理由 | 无强制机制；部分决策已有实现/测试 | 不可机械化 | 决策理由/授权边界必须保留；其他文档改引用 | P2 / 否 |
| 32 | `C:\002START\鸣潮伤害模拟器2\_memory\协作约定.md` 全篇（1-52） | 旧 ACL 结论、停用分工、汇报口径 | 当前文件不存在；有效口径见 AGENTS/118/MEMORY | **已过期可删** | 旧 ACL 结论已被复核否定，禁止重建 | P3 / 是（当前已删） |
| 33 | `C:\002START\鸣潮伤害模拟器2\_memory\MECHANICS-CORE.md` 全篇（1-445） | 公式表、乘区、资源参数与语义 | 公式/参数由引擎、schema、baseline、test-engine 承载；文档仍留公式与旧基线/待办 | 部分覆盖 | 无 doc-code drift checker；§九基线 v313、§十一“36 项”等过期；不能证明每个公式有断言 | P1 / 否（先删过期段） |
| 34 | `C:\002START\鸣潮伤害模拟器2\技能草稿\ww-change-acceptance\SKILL.md` 全篇（1-236） | v438 旧验收流程与读数 | 当前文件不存在；lint `NO-STALE-SKILL` 禁止该路径 | **已过期可删** | 外部在用技能已替代 | P3 / 是（当前已删） |
| 35 | `C:\002START\鸣潮伤害模拟器2\技能草稿\ww-mechanic-intake\SKILL.md` 全篇（1-268） | 旧静态 BUFFS/computeHit 接入流程 | 当前文件不存在；lint `NO-STALE-SKILL` 禁止该路径 | **已过期可删** | 外部在用技能已替代 | P3 / 是（当前已删） |
| 36 | `C:\002START\鸣潮伤害模拟器2\ui-v2\README.md` 构建/部署/测试/PWA（1-292） | npm ci/test/build/dev/serve、产物与部署 | package.json 为命令真值；ui-v2/tests 覆盖大量行为；deploy 执行 npm ci/build | 部分覆盖 | README 混入旧 KPI/哈希；deploy 不跑 npm test；无 README↔package 命令一致性检查 | P1 / 否（删读数、留用法） |
| 37 | `C:\002START\鸣潮伤害模拟器2\_vendor\domtest\README.md` 九支脚本/判据/失真（1-144） | run-all 九支、静态先于行为、路径/清单硬闸 | run-all SUITE 固定 9 支；check-paths/check-data-list/smoke 等；verify-all 解析 9/9 | 部分覆盖 | 无 `--list` 生成文档表；旧 Node/KPI/项数仍在；失真结论是 C | P1 / 否（删旧读数） |
| 38 | `C:\002START\鸣潮伤害模拟器2\_scripts\segments\README.md` 抽帧/帧位/限制（1-149） | 命令、60fps、skillHint 拒写、fixture/生产分界 | hits-to-segments 有拒写；make-fixture 有 --check/--check-file；schema S5 查段表；有 seg 测试 | 部分覆盖 | 无统一 --help；示例未由命令元数据生成；±2 帧是 C；未入九闸/CI | P1 / 否（删示例重复） |
| 39 | `C:\002START\鸣潮伤害模拟器2\_docs\架构说明与调试流程.md` 全篇（1-154） | 旧 computeHit 架构、规模、headless 命令、旧 bug | computeHit 已物理删除；文档仍写成当前链路；无过期闸 | **已过期可删** | 函数/规模/命令/禁令均过期；调试判断可迁留 | P1 / 是（过期段）；否（调试判断） |

## 3. 三个“未覆盖”项的可执行伪代码

### 3.1 开工必读与认领 gate（对应 #3）

```text
test session-start-gate:
  reads = read_events(session_id).paths()
  assert AGENTS, MEMORY, WORKLOG in reads
  if task.touches("tests" or "baseline" or "domtest"):
      assert "机制交流/113-新测试编写规范.md" in reads
  claim = parse_active_claims(WORKLOG)
  assert exactly_one(claim for session_id and overlapping_file_set)
  on missing: print("BLOCK: 必读/认领证据缺失"); exit 2
```

### 3.2 环境探测与跳过台账（对应 #14）

```text
test environment-probe-and-skip-ledger:
  report = probe(node, python, utf8, spawn_sync, sandbox, port)
  for gate in planned_gates:
      if report[gate.capability] == false:
          record(status="SKIP", reason=capability, remediation=gate.remediation)
      else:
          run(gate); assert exit_code in {0,1}; record(actual_status)
  assert count(SKIP) == 0 for final_acceptance
  assert no SKIP is serialized as PASS
```

### 3.3 119 五实体 schema（对应 #27）

```text
test resource-model-schema-v2:
  for resource in resources:
      assert resource.kind in {continuous, flat, stack, cooldown}
      assert resource.max is integer or null
      assert resource.init between bounds; assert resource.unlock exists
      for source in resource.sources:
          assert source.gen is number or "na"; assert source.anchor exists
      for consumer in resource.consumers:
          assert consumer.take in {N, all, clear}
          assert consumer.stackRef in resource.stacks when stack is true
      for passive in resource.passives:
          assert passive.kind in {threshold, linear}
      assert anomaly.sourceKind valid; assert no unknown entity reference
```

## 4. 119 的 18 条不变量简表

| 不变量 | 状态 | 静态证据 / 缺口 |
|---|---|---|
| I1 非目标角色/既有轴逐位不变 | 已覆盖 | baseline-run 漂移列与闸0；verify-all 解析 |
| I2 指纹差异登记且硬失败 | 已覆盖 | migrate-fingerprint `--vs-archive`；verify-all 解析 |
| I3 数值/层数默认满 | 部分覆盖 | schema S5 查 def==init；C720 枚举 FULL_KEYS；新资源漏入枚举无自动发现 |
| I4 字段/轴控件有声明与规则 | 部分覆盖 | phase-fields 查字段可读；schema 查 chainMin；缺声明级+规则级双写对账 |
| I5 显式缺省与资源映射 | 部分覆盖 | 119 引用 C515；本轮未可靠定位，按待核处理 |
| I6 自动枚举不存在引用 | 已覆盖 | C721 与 schema S5 skillPool/resName 对账（已静态阅读） |
| I7 仅已解锁资源可轴级编辑 | 部分覆盖 | 字段存在性有 S5；默认满值全集自动枚举不足 |
| I8 锁态归零/开态上限/摘门反向 | 已覆盖 | C715 自动枚举 chainMin/onlyMode，锁态 0、开态上限、摘门反向 |
| I9 显式 0 优先 | 已覆盖 | C720 显式 0 通道；rowEditingGates 等 UI 测试 |
| I10 `take:N` 按实际资源扣 | 部分覆盖 | resourceAnomaly 测试与 `Math.min(cur,want)`；缺所有 take:N 规则全枚举反向 |
| I11 `take:all/clear` 归零 | 部分覆盖 | C728/C732 等具体断言；缺全枚举 |
| I12 唯一异常判定入口 | 部分覆盖 | UI 有 `resourceAnomalySource`；119 所写 `resAnomalyScan` 名称本轮未核到 |
| I13 异常仅元数据、不改伤害/台账 | 部分覆盖 | Bounds ⑧ 查处置不改伤害/台账；缺专门改坏 damage 路径的反向注入 |
| I14 上游变化使 stale/blocking 失效 | 已覆盖 | resourceAnomaly.test.js 与 Bounds ⑤ |
| I15 targetScoped 只作用目标 | 部分覆盖 | schema 查布尔与 stack 互斥；UI 测试明确当前数据 0 例，未证明跨目标不透传 |
| I16 ambiguous 自动阻塞 | 部分覆盖 | 仅断言当前样例无 ambiguous；缺“多分支 ⇒ ambiguous 且阻塞”正向样例 |
| I17 `gen:0`/`na` 不误报未知 | 部分覆盖 | 测试注释声明按已知；未见直接注入 gen:0/gen:'na' 的断言 |
| I18 一次确认只解决当前事件 | 已覆盖 | resourceAnomaly.test.js：后续同类仍异常 |

> 简表口径：已覆盖 7、部分覆盖 11。它不改变 39 段主分类的计数；#25/#26 两段整体仍为“部分覆盖”。

## 5. 最值得先实现的 10 个检查器

| 排名 | 检查器 | 优先级 | 范围与验收要点 |
|---:|---|---|---|
| 1 | `resource-invariant-runner` | P0 | I1~I18 单一 manifest；逐条绑定 checker/test；缺失即红；输出 `invariants.json` |
| 2 | `assertion-contract-lint` | P0 | 113 六问可验证子集：新 C 号调用生产入口、成对臂、改坏与还原；不替代语义判断 |
| 3 | `environment-probe-and-skip-ledger` | P0 | 探测 Node/Python/编码/spawn/端口/权限；status=1 与 null 分流；SKIP 永不计 PASS |
| 4 | `ci-required-gates` | P0 | 串行跑 lint selftest/test、verify-all、ui-v2 npm test；失败禁止 deploy |
| 5 | `verify-all-metrics-and-final-mode` | P0 | `--metrics` 输出 M1~M5；`--final` 拒绝 `--only`；强制声明 skip/归因/反向证据 |
| 6 | `global-path-discipline-check` | P0 | 扫 `_scripts`/ui-v2/`_vendor`，禁绝对盘符与停用根；注释剥离须词法安全 |
| 7 | `doc-code-drift-check` | P1 | README 命令对 package/scripts；MECHANICS-CORE 公式/旧函数/旧基线对当前源码与工具输出 |
| 8 | `active-doc-pointer-and-duplication-lint` | P1 | 所有 active docs 链接/路径/唯一正文指针；检测 118/119/ADR 重复规则 |
| 9 | `resource-model-schema-v2` | P0 | 五实体 JSON Schema/类型：kind、max/init/unlock/ui、来源、消费者、被动、异常 |
| 10 | `commit-scope-hook` | P1 | `git add` 显式路径 Allowlist；拒 dist/_export/ui-v2.zip/越界文件；输出 staged 清单 |

## 6. 重点文档结论

| 重点 | 结论 |
|---|---|
| AGENTS 路径纪律 | 仅 domtest 有硬闸；其他脚本目录未统一覆盖，不能标已覆盖 |
| AGENTS 验收清单 | 命令与末行解析已机制化；正式范围、M3/M5、CI 与跳过补验仍有缺口 |
| 113 六问/反向自证/环境/覆盖面 | 有样板与 selftest，但缺新断言 meta-checker；语义判断保留 C 类 |
| 118 指标/阶段门/DoD | M1/M2/M4 有原始量；M3/M5 与 G0~G4/DoD 无强制流程状态 |
| 119 18 不变量 | 7 条有明确静态覆盖、11 条部分覆盖；不能宣称 18 条已全部机械化 |
| MECHANICS-CORE 公式表 | 公式主要由引擎/测试承载，但文档旧基线与待办仍误导；需 doc-code drift checker |
| ui-v2 README 命令 | package.json 是真值；README 旧 KPI/哈希过期，deploy 未先跑测试 |
| domtest/segments/afyg README | 命令与部分行为已有机制；文档表应改由 `--list/--help` 生成，失真与不确定度保留 C 类 |

## 7. 抽样方法、置信度与边界

- **抽样方法：** 以 39 个 `curated_sections` 为全集逐段判定；330 条正则命中只作定位。另对 119 I1~I18 做静态证据简表；未重复盘点 285 份文档。
- **静态证据：** 当前 AGENTS/MEMORY/113/118/119/CASES/ADR/MECHANICS-CORE、schema-check、verify-all、agent-text-lint、workflows、domtest、ui-v2 package/README/resourceAnomaly 测试，以及选读的 test-engine 段落。
- **置信度：** 文件存在性、当前文本、可见静态接线为**高**；运行时是否真拦截为**中**（未跑测试）；仅靠文档引用或超大 test-engine 未定位条目的结论为**中低**，已标“部分覆盖/待核”。
- **明确未做：** 未运行测试、构建、CI；未穷举所有 C 号；未证明每条公式均有断言；未修改任何主库文件、盲化包或 Git 状态。
- **删除边界：** “可立即删”仅针对已过期正文、旧数字和停用文件；有效 B 类规则须先补强制机制并跑绿、反向自证，再删除。C 类判断不因本矩阵而删除。

## 8. 最终状态（Top10 合入后）

### 8.1 Top10 完成口径

Top10 检查器/门禁已合入主库起点 `7bec784d`，并在本独立克隆完成指定检查。**“已完成”指入口、自证与既有 CI 接线落地，不等于所有规则都是硬闸，也不等于 11 条资源 partial 已完成。**

| # | 检查器 / 门禁 | 最终状态 | 仍不能宣称 |
|---:|---|---|---|
| 1 | `resource-invariant-runner` | CI `--check` 校验 I1~I18、命令、锚点与证据；`--run` 可串行执行 | 当前 7 covered / 11 partial / 0 missing；partial 不因 exit 0 升级 |
| 2 | `assertion-contract-lint` | 已实现，CI 以 warn 模式运行，支持 `--strict` | 关键词齐全不等于语义正确；CI 未启用 strict |
| 3 | `env-probe` + `verify-all skipLedger` | 已实现能力探测与 SKIP/EPERM 台账 | 探测 exit 0 不证明能力齐全；补验仍需允许权限档 |
| 4 | `ci-gates.yml` | 已串入 lint、路径、漂移、资源 check、断言 warn、提交范围、schema、engine、baseline、domtest、UI test | 未调用 `verify-all`，未调用 `resource-model-schema` |
| 5 | `verify-all --final --metrics` | 已实现完整九闸、M1~M5、skipLedger，`--final` 拒绝 `--only` | 未接 CI，只在校验方显式调用时强制 |
| 6 | `check-paths` | 已成为 CI 硬闸，扫描 341 个代码文件 | 不扫文档，不覆盖所有目录 |
| 7 | `doc-code-drift-check` | 已成为 CI 硬闸，检查 11 份重点文档与 npm 脚本存在性 | 模式匹配，不是完整语义漂移检查 |
| 8 | `agent-text-lint` / `active-doc-duplication-lint` | lint 硬跑；duplication 已实现但 CI 为 warn | 两者当前 activeDocs 仅 4 份；CI 未开 strict-path-refs |
| 9 | `resource-model-schema` | 五实体静态契约与 selftest 已实现 | 未接 CI/verify-all；生产五实体迁移未完成 |
| 10 | `check-commit-scope` | 已成为 CI 硬闸，拒禁用路径与空变更 | 不是任务级 Allowlist，不能证明文件都属于认领范围 |

### 8.2 39 段最终分类

| 最终分类 | 段数 | 处置 |
|---|---:|---|
| 已过期 / 已迁移，维持删除 | 15 | 不恢复历史正文、旧读数、停用技能与旧协作约定 |
| B 类文字已工具化，删除或改短指针 | 12 | 保留命令入口与检查器名，删除重复流程、参数表、指标表与旧清单 |
| C 类判断主体保留 | 9 | 工程品味、测试语义、协作授权、案例与 ADR 理由不强行正则化；其中 3 段压缩可验证 B 子项 |
| 资源语义保留在 119 | 3 | 保留 §1~§4、§6 与 I1~I18；只更新覆盖状态和实际入口名 |
| **合计** | **39** | **100%** |

11 条 partial 明确为：**I2、I3、I4、I7、I10、I11、I12、I13、I15、I16、I17**，仍归伤害 B1~B5。资源模型语义只在 119 维护；`MECHANICS-CORE` 等通用文档改为指针。

### 8.3 本批删除 / 保留边界

- 已删除或压缩：AGENTS 重复验收护栏、MEMORY 重复环境判定、WORKLOG 历史 KPI 长表、113 重复样板编号与验收护栏、118 M1~M5 长表、MECHANICS-CORE 资源语义副本、架构说明分闸命令表、DOM 脚本清单、segments 长命令块。
- 已保留：113 六问与语义判断、118 阶段门/DoR/DoD/授权、119 资源语义与待裁、MECHANICS-CORE 公式与乘区、README 产品与能力边界、CASES/ADR 理由与证据。
- 未完成：无 session-start/认领机器闸；无全局单写者锁；`resource-model-schema` 未接 CI；生产五实体迁移未完成；11 条资源 partial 未完成；`assertion-contract-lint` 与 duplication 仍是 warn；`verify-all --final` 未接 CI。
