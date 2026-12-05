# parallel/p · 通用命中内晚判（C651）

- 克隆：`C:\002START\ww-parallel\lane-p`
- 分支：`parallel/p`
- 起点：`3004b0b577bd30b013d1dcff31a9abc120d775a9`
- 提交：`c6b1d99722dbbbb077cea654f66a4a1b55622718`（`parallel/p`，145 个显式路径）
- 范围：只在本克隆工作；未碰主仓库或其他 lane；未跑 `verify-all`/两档；未构建 `ui-v2/dist`。

## 1. 根因与裁定

菲比 C1 告解态 `r1` 的 `target` 补层写在 `beforeHit`，位于原 `TL.lateTrig` 之后；卡提希娅 C4 `ch__4_elem_31` 只认 `realAttach` 的真实附加账。因此补层已经落账，但原晚判已经跑完，C4 当拍读不到。

本批采用窄版引擎方案：

1. 保留原 `TL.lateTrig`，不重构 buff 桶累计顺序。
2. 在主命中 `Mech.hitAdds` 之后调用 `opts.afterHitAdds`，再补一次**仅面向 `realAttach` 族**的晚判。
3. 第二道读同一份已累积附加账 `Mech.attachOf()`；原晚判已成功处理的 id 记入本事件 `realAttachDone`，第二道跳过，避免双开/重复续窗。
4. `realAttach` 新窗只写 `buffMap`，不加入本击 `activeBuffs`：**触发那一击不吃新窗，从下一击起生效**。已有旧窗仍按原值生效。
5. 非 `realAttach` 的 `onAny:"effect:"` / `offset:` 仍只走原晚判，行为不变。
6. 补判回调只活到主命中结束，后续追加/派生命中不再借本事件旧账开窗。

## 2. C651 覆盖

新增固定编号 **C651**，六组全部打生产件：

| 组 | 覆盖 | 实测 |
|---|---|---|
| ① | 源码窄门、去重集合、本击不入表 | 通过 |
| ② | 菲比 C1 告解 `e11 → r1(skipEffects + target 补到 10) → a01` | 窗 `2-22`；r1 本击不吃；a01 下一击吃 |
| ③ | 队友达妮娅 `a04` 附加聚爆 | 窗 `1-21`；队友本击不吃；菲比下一击吃 |
| ④ | 非目标技能 + 非目标效应 | 无附加、骇破偏移均不开窗 |
| ⑤ | 已有旧窗 | r1 仍吃旧窗；同 id 只有一条 `1-23` |
| ⑥ | 反向自证 | 停用命中内补判后窗空、下一击不吃；还原后伤害逐位回来 |

旧测试中“附加当击即吃”的期望已按新语义改为“当击不吃、下一击吃”；C610 的非 realAttach 行为保持原样。

## 3. 基线与数字变化

执行：

```powershell
node _scripts\baseline-gen.mjs --relock=verified --reason="parallel/p C651: realAttach 新窗从下一击起生效；菲比r1命中内target补层当拍不吃、下一击吃"
```

- `manifest.relock.oldValues`：**90 个文件 / 889 条路径**（12 张角色卡、78 条轴卡）。
- `plan_zanfei`：**2,294,977 → 2,288,638（−6,339）**。
- `plan_zanfei_50s_ref`：**5,283,294 → 5,275,153（−8,141）**。
- `plan_jin`：**1,091,341 一位未动**。
- 代表轴：
  - 清宵：312,925 → 299,244（−13,681）
  - 千咲：109,380 → 108,924（−456）
  - 洛瑟菈 `echoPath`：13,409 → 13,142（−267）
  - 秧秧·玄翎 `echoPath`：23,827 → 22,245（−1,582）
  - 菲比：205,345 → 200,942（−4,403）
- 清宵 `comp/清宵/z11/afterSelf` 的人工区间随新机制更新为 `[1.78, 1.83]`：r1 前置后 z11 吃到 `qing_4c_trig`、`qing_set5`、`qing_set5c` 三窗 + 1 层心识锁定，实测比值 `1.804453653`；生成器与卡面同批改口。

## 4. 指纹归因

- 改前存档：`C:\002START\ww-parallel\lane-p\_backup\parallel-p\pre\fp-archive-pre-3004b0b.json`
- 改后存档：`C:\002START\ww-parallel\lane-p\_backup\parallel-p\post\fp-archive-parallel-p.json`
- 改前 → 改后：**54 行差异 / 96 条硬失败**，全部为 realAttach 新窗不再被触发当击消费的有意变化。
- 涉及角色：清宵、千咲、心、露西、丽贝卡、穗穗、夏空、卜灵、漂泊者-导电、漂泊者-衍射、卡提希娅、洛瑟菈、秧秧·玄翎。
- 改后对 post 存档：**4025 行 / 差异 0 / 未登记 0 / 硬失败 0**。

## 5. 指定四闸（最终生产件）

| 闸 | 原始结果 | 退出码 |
|---|---|---|
| `test-engine` | `全部通过 (645 项)`；C651 PASS | 0 |
| `baseline-run` | `1189/1189 通过`；闸0 ✓；闸1b 三处逐字；闸2 19/19；漂移 0/0 | 0 |
| `schema-check` | S0~S5 `H=0`；W 72（S3）+ 1（S4） | 0 |
| `migrate-fingerprint --vs-archive post` | 60 角色 / 234 段轴 / 4025 行；差异 0 / 硬失败 0 | 0 |

原始日志：

- `C:\002START\ww-parallel\lane-p\.jxai\tmp\parallel-p\test-engine-delivery.txt`
- `C:\002START\ww-parallel\lane-p\.jxai\tmp\parallel-p\baseline-run-delivery.txt`
- `C:\002START\ww-parallel\lane-p\.jxai\tmp\parallel-p\schema-check-delivery.txt`
- `C:\002START\ww-parallel\lane-p\.jxai\tmp\parallel-p\fingerprint-delivery.txt`
- 改前指纹差异：`C:\002START\ww-parallel\lane-p\.jxai\tmp\parallel-p\fingerprint-diffs.txt`

## 6. 交付哈希

| 文件 | SHA-256 |
|---|---|
| `鸣潮伤害模拟器.html` | `4F8B359ECD34DDBFA586C24F59D5CB5C68ECCA7B5A20E25DA9DF52BACCC17124` |
| `_scripts\test-engine.mjs` | `CB7DB63F03A07F045E48EA333F55F815963B45C0B4DF5C5584A3E1280BEE421D` |
| `_scripts\baseline-gen.mjs` | `C954F086BEC71A8441CBD0D16293B58584C335A63DFA56C4A27404ECD0E0F36B` |
| `_scripts\baseline\manifest.json` | `7E41258D4456D6DAA41DB2E676ECD9334C37766D0F24B884CC5081B452FAA7C2` |
| post 指纹存档 | `E9F3F652A86C9BF284C61FCC84F3573A8EC5F54C33DEFD28BC7C19DF9606386D` |

## 7. 环境备注

首次 `baseline-gen` 因克隆缺少被忽略的 `.jxai\tmp\echo_final2.json` 退出 1；从主仓库只读复制该物料到本克隆后重跑成功。未写入主仓库。
