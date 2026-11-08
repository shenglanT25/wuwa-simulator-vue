# 交接说明 · 2026-11-08 声骸插槽制 / 副词条扩充 / 赞菲光轴

> 给「一直在改这个界面」的会话：本文件列出**另一个会话（本会话）改过的地方**，避免撞车。
> 所有改动都在 `鸣潮伤害模拟器.html` + `data/枚举-声骸.js`，备份见文末。

---

## 0. 结论先行

| 版本 | 改了什么 | 备份 |
|---|---|---|
| v206 | 声骸「插槽制」：`ECHO_CONFIG` 结构从 c1a..c4 改成 `slots[5]{star,main,subs}` | `_backup/v207-UI12-slots.html` |
| v208 | 赞菲光轴时间口径（02:00 倒计时）+ 旧档修复 `repairZanfeiAxis()` | `_backup/v208-axis-zanfei-time.html` |
| v209 | 副词条扩充：生命% / 生命固定 / 共鸣效率（+固定攻击 4 档） | `_backup/v209-substats-hp-er.html` |
| v210 | 再补 防御%；按用户截图录入 赞妮/菲比/漂泊者 的真实声骸 | `_backup/v210-echo-data.html` |
| v211 | **修「累计总伤害曲线消失」**（`cumSeries` 被 map 成字符串） | `_backup/v211-cumchart-fix.html` |

---

## 1. 数据结构（最重要，别按旧字段写 UI）

```js
ECHO_CONFIG[chr] = {
  slots: [ { star:1|3|4, main:"攻击%", subs:[ "暴击率" 或 {k:"暴击率", t:3} ] } × 5 ],
  set, first4c, echo4c, weaponName, weapon, chain, fixedAtk, subTier, harmBoost/jxLayers/...
}
```

- **已删除**的旧字段：`c1a / c1b / c3a / c3b / c4 / subsEcho / subMode`（运行期不再读，只有 `migrateEchoCfg()` 读旧档）
- **已删除**的函数：`subModeOf()` / `setSubMode()` / `emptySubsEcho()`
  → 如果 UI 里有调用，请改成 `cfgSlots(cfg)` / `totalStars(cfg)`
- **新增**函数（都可直接调）：
  `mainPoolOf(star)` `mainStatOf(star,key)` `secondMainOf(star)` `cfgSlots(cfg)` `totalStars(cfg)`
  `slotFixAtkSum(cfg)` `slotFlatLifeSum(cfg)` `defaultSlots(elem)` `setSlotStar(i,v)` `setSlotMain(i,v)`
  `setSubTier(slotIdx, subIdx, tier)` `removeEchoSub(slotIdx, subIdx)` `subTierCount(k)` `subTierLabel(k,n)`
  `migrateEchoCfg(cfg)` `repairZanfeiAxis()` `AXIS_ZANFEI`（常量，67 行）

## 2. 声骸面板 UI（`renderEchoPanel`）

- 原来是「5 个主词条下拉 + 5 块副词条」，现在是 **5 行槽位卡片**：
  每行 `星级下拉(1/3/4) + 主词条下拉(按星级过滤) + 副词条 chips + ＋添加`
- 顶部显示 `总星数 x/12`，超限在 `setSlotStar()` 里直接拒绝（`ECHO_STAR_MAX`）
- 副词条 chip 的档位下拉**按词条给档数**：固定攻击 4 档（+60/+50/+40/+30），其余 8 档
- 每槽最多 5 条副词条（`addEchoSubTo` 里有拦截）
- 面板底部的「常驻加成」摘要多了 `生命% / 固定生命`

## 3. 数据源 `data/枚举-声骸.js`

```js
DATA_ECHO_MAIN.c3  +=  {k:"攻击%",v:0.30}  {k:"生命%",v:0.30}
DATA_ECHO_SUB      = 12 种：暴击率 暴击伤害 攻击% 攻击固定 生命% 生命固定 防御% 共鸣效率 重击/普攻/共鸣技能/共鸣解放增伤
DATA_SUB_TIERS     每档多 3 列：hp(=atk) / hpFlat / def / er
DATA_SUB_ATK_FLAT  = [60,50,40,30]      // 固定攻击只有 4 档
```
`DATA_FILES["枚举-声骸.js"]` 的导出变量表已加 `DATA_SUB_ATK_FLAT`（否则保存会丢）。

## 4. 计算口径（改了，KPI 会变）

1. **3★ 主词条「攻击% 30%」现在真的进乘区**（旧代码只认 c3 里的「增伤」）
2. **每槽第二主条**：4★+150攻 / 3★+100攻 / 1★+2280生命（`STAR_SECOND_MAIN`），仍受 `fixedAtk` 开关控制
3. `echoBonus` 新增返回 `lifePct / flatLife / defPct / erPct`
   - `scale==="life"` 的技能：`(基础生命 + 固定生命) × (1+生命%)`
   - `scale==="def"`：`基础防御 × (1+防御%)`
4. 老配置里的字符串 `"攻击固定"` 仍按 50 算（`subValue` 里 t 越界时回落 `SUB_FIX_ATK`），所以旧数字不变

## 5. 输出轴（`PLANS.plan_zanfei`）

- 67 行提成常量 `AXIS_ZANFEI`，`t = 120 − 倒计时读数`（0.18 → 24.90）
- `loadState()` 里新增 `repairZanfeiAxis()`：识别旧存档（首行 `zan/r11` = 整条反了；或首行 `fei/r1` 且 t<0.1 = 从 0 起算）→ **弹 confirm**，同意就换成 `AXIS_ZANFEI`
- ⚠️ 若其它会话也在改这个轴的 UI（拖拽/编辑），只要不写死 `t` 的基准就没冲突

## 6. 本次修的 bug（累计曲线消失）

`recalc()` 里：

```js
// 旧（错）：把对象和数字相加 → 字符串 "[object Object]12345"
res.cumSeries = res.cumSeries.map(v => v + res.effTotal);
// 新（对）
res.cumSeries = res.cumSeries.map(p => ({ t: p.t, cum: p.cum + res.effTotal }));
```

- 触发条件：`res.effTotal != 0`（有异常效应 DOT 的轴，比如赞菲光的光噪 69,389）
- 症状：`renderCum` 拿到的点是 `[undefined, NaN]` → ECharts 线条整条消失（色带和 KPI 还在）
- 今折守 `effTotal = 0`，所以只有切到赞菲光时才看得出来
- 修复后实测：赞菲光 67 个点，首点 `[0.18, 95222]`、末点 `[24.9, 2023710]`，全部 `isFinite`

## 7. 回归基线（`_scripts/test-engine.mjs`，28 项）

```
今折守 1,360,169   赞菲光（期望）2,023,710
```
> 赞菲光在 2026-11-08 按用户截图录入真声骸后，从 1,900,474 → 2,023,710（+123,236）。
> 用户自己在浏览器里改过轴/声骸的话，他看到的数字可能不同 —— **那是 localStorage 覆盖了文件里的默认值**：
> `loadState()` 会用存档里的 `ECHO_CONFIG` / `PLANS` 整体替换内存对象，文件里的字面量只对"无存档"生效。

## 8. 备份清单

```
_backup/v207-UI12-slots.html      插槽制
_backup/v208-axis-zanfei-time.html 轴时间口径
_backup/v209-substats-hp-er.html   副词条扩充
_backup/v210-echo-data.html        三角色真声骸
_backup/v211-cumchart-fix.html     累计曲线修复（最新，LATEST 指向它）
_backup/data历史/枚举-声骸.js.bak-v209 / .bak-v210
_backup/test-engine.v207.mjs / v210.mjs
```
