# Buff P3/P4 与 C691 主库集成报告

- 日期：2026-12-13
- 主库：`C:\002START\鸣潮伤害模拟器2`
- 分支：`main`
- 集成前起点：`d3763b1397439a45abe512386bafa7b3e303a4fd`
- 认领提交：`bd1c5773`
- Buff 来源：`e62b361a2279a792b3d60922e406256461b38749` → 主库 **`e1bcf2b6`**
- C691 来源：`1050a16f13f1d49499d3e13219f937467539c29f` → 主库 **`9243d210`**
- 基准／指纹重录：**`54ccbd38`**
- 正式九闸标签：`buff-c691-integration-final-20261213`

## 1. 集成前核对

只读核对结果与交接一致：

- 主库 `main` / `d3763b13`，仅两项 tracked 集成修复：
  - `_scripts/resource-model-adapter.mjs`：证据行 12038 → 12051。
  - `ui-v2/build/resourceModelPackagesData.js`：同步生成包。
- 四项未跟踪保护项保持不变：`_export/鸣潮伤害计算器-手机版.html`、`ui-v2.zip`、`技能草稿/ww-char-mech-fullmap/SKILL.md`、`机制交流/117-爱弥斯机制全覆盖描述.md`。
- 用户存档 SHA-256：`9fd5ee73aee23b5084bef9072c6d2371a110ce535a0cd36ac3322449900bf3cf`。
- 两项主库未提交修复与 Buff `e62b361a` 对应文件哈希完全一致，备份补丁位于 `.jxai/tmp/main-freeze-integration-fixes.patch`。

## 2. 集成过程

1. 更新主库 WORKLOG 认领并单独提交 `bd1c5773`。
2. 从本地 Buff lane fetch `e62b361a` 后 cherry-pick：
   - 仅 `_memory/WORKLOG.md` 内容冲突，按主库集成认领行与 lane 审计整改行／摘要并集解决。
   - 两项主库未提交修复在 cherry-pick 前确认与来源提交逐字节一致，安全还原后由提交承接。
   - 主库提交 `e1bcf2b6`。
3. 从本地 C691 lane fetch `1050a16f` 后 cherry-pick：
   - 仅 WORKLOG 冲突，按并集保留主库集成认领与 C691 完成记录。
   - 主库提交 `9243d210`。
4. 处理 C469/C512、全库剩余 baseline 漂移与 C672/C678 指纹，按显式路径提交 `54ccbd38`。
5. 使用集成前 `d3763b13` 指纹存档运行正式九闸，最终 9/9 通过。

## 3. 定向验收

| 范围 | 实际结果 |
|---|---|
| Buff C844/C848 | **2/2** |
| Buff C839/C843–C848/C485 | **8/8** |
| 资源模型 C743–C745 | **3/3** |
| UI 五文件定向 | **35/35** |
| schema/adapter | **9/9** |
| Buff compile | `ok=true`；supported 10；静态声明 525；缺口 517 |
| schema-check | **H=0**；W71/W1 为既有警告 |
| 资源模型生成件 check | PASS，987607 B |
| C691 | **1/1** |
| C690/C692/C693 | **3/3** |
| C469/C512 | **2/2** |
| C672/C678 | **2/2**；旧轴 234 段漂移 0，重录段 108 |
| 全库 baseline | **1259/1259**；verified 漂移 0；pending 漂移 0 |

## 4. 基准卡重锁归因

### 4.1 第一轮：爱弥斯与露西

- 爱弥斯 `case/z02` c3–c5：`83525.247 → 99874.957`；c6：`116935.346 → 139824.940`。
- 账本新增 `wp:爱弥斯:0`，来源为永远的启明星 `defIgnore onlyTypes:["共鸣解放"]` 按真实伤害类型生效。
- 露西五张输出轴：`e21/r01/z41` 三击新增 `wp:露西:2`，来源为蜃影 `defIgnore onlyTypes:["重击"]` 从错误施放类型映射改为伤害类型生效。
- 生产新旧语义对拍精确复现旧卡值。

### 4.2 第二轮：全库剩余 18 条漂移

| 角色／卡 | 归因 |
|---|---|
| 卡提希娅 `case/z21` c0–c6 | 不屈命定之冠 `defIgnore` 按伤害类型生效，新增 `wp:卡提希娅:0`，约 +4.27% |
| 秧秧·玄翎 7 张轴卡 | 天之苍苍 `defIgnore onlyTypes:["重击"]` 按伤害类型生效，`e01/z51/z52` 等重击伤害新增穿防 |
| 穗穗 9 张卡 | 新增 `ss_yanzou_deep` 全队全伤加深 25%/30 秒；部分卡数字 +25%，部分仅账本变化 |
| 陆·赫斯 `rotation/@c6.xwXfer` | 白昼之脊 `defIgnore onlyTypes:["普攻"]` 按伤害类型生效，约 +4.39% |

18 条漂移均用生产沙箱新旧语义对拍精确复现旧值。因包含两张 verified 卡（`multiKill`、`multiNoKill`），第二轮使用 `--relock=verified`；两轮 reason、oldValues、history 均保留在 `_scripts/baseline/manifest.json`。

## 5. 指纹与存档

- C672/C678 共用 `_scripts/fingerprint/evcov-pre.json`。
- 本批按“同键替换、不叠加”更新 13 段：
  - 爱弥斯 @3/@6、陆·赫斯 @0/@1/@3、露西 @0/@1/@3/@6：cum/fp 重锁。
  - 穗穗 @0/@1/@3/@6：新增 `ss_yanzou_deep` 账本，fp 变、cum/rows 不变。
- 重录段总数仍为 108，旧轴 234 段漂移归零，判据形状未放宽。
- 集成前存档：`_backup/buff-c691-integration/pre/fp-archive-d3763b13.json`（3,032,898 B）。
- 当前指纹与该存档逐行比对：60 角色 / 236 段轴 / 4253 行 / 27 条事件，差异 0、硬失败 0。

### 5.1 首次九闸红项归因

首次正式九闸自动选中 `_backup/dmg-cardo-c3-integration/pre/fp-archive-agent-text-final.json`，该存档早于本批之前多次集成，产生 315 行历史未登记差异。改用本批集成前 `d3763b13` 存档后，`vs-archive` 差异 0，未放宽判据、未使用 intent-diff 消音。

## 6. 正式九闸

命令：

```powershell
node _scripts/verify-all.mjs --tag buff-c691-integration-final-20261213 --final --metrics --json --vs-archive C:\002START\鸣潮伤害模拟器2\_backup\buff-c691-integration\pre\fp-archive-d3763b13.json
```

结果：

```text
9 项：9 通过 / 0 失败 / 0 跳过｜skipLedger 1｜耗时 142.1s
```

- fingerprint：4253 行 / 差异 0。
- vs-archive：差异 0。
- baseline-run：1259/1259。
- test-engine：840 项。
- schema-check：H=0。
- audit-duplicates：⑥=0、⑦=0。
- audit-role-branches：真分支 0。
- phase-fields：踩点 0。
- domtest：9/9。
- `skipLedger` 仅有固定 `test-engine@sandbox`：需独立受限令牌子会话，`countsAsPass=false`，未计为通过。

## 7. 边界与剩余项

- 未推送远程，未构建 dist，未运行浏览器自动化，未修改用户存档。
- 未访问 v3 lane，未修改引擎协作治理工作区。
- `ss-outro-heal`、`ss-shanhe-extra` 仍为 pending。
- 全库 517 条 Buff admission 缺口仍需后续逐项迁移，不等于 517 个已确认缺陷。
- version 690 攻击差 468.12、增伤 +0.542、抗性 0.98→0.88 等未确认来源不在本批强行归因。
- 引擎协作治理仍未完成，本批未触碰。

## 8. 用户存档

集成前后 SHA-256 均为：

```text
9fd5ee73aee23b5084bef9072c6d2371a110ce535a0cd36ac3322449900bf3cf
```
