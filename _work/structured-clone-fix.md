# structured-clone-fix：Vue 响应式代理深拷贝修复

## 1. 结论

已修复 ui-v2 中原生 `structuredClone` 拒绝 Vue 响应式 Proxy，导致输出轴历史、复制行和段落复制偶发抛错的问题。

- 起点：`66217842258cc51a1203ab033093969608a9a500`
- 新增统一工具：`C:\002START\鸣潮伤害模拟器2\ui-v2\src\utils\clonePlain.js`
- 生产代码替换：8 处（`teamStore` 5、`axisRowActions` 1、`rotationSegments` 2）
- 输入、存档、计算口径、UI 入口：均未改变
- 原版引擎、`data/`、`_scripts/`：对起点 `git diff --exit-code` = 0
- 实现提交：`4d9f39321c11c6ab8255278105316d9dbdb178e5`
- 报告回填提交：见最终 HEAD
- 推送：未推送

## 2. 根因与修复边界

原生 `structuredClone` 不能克隆 Vue 3 的响应式 Proxy。项目输入、轴行、事件和历史栈均为 JSON 数据，因此新增：

```js
export function clonePlain(value) {
  return JSON.parse(JSON.stringify(value))
}
```

JSON 往返会读取 Proxy 的枚举字段，生成脱离响应式系统的普通对象；对既有 JSON 数据保持原有输入、存档和计算语义。

| 模块 | 原调用数 | 修复后用途 |
|---|---:|---|
| `ui-v2/src/team/teamStore.js` | 5 | 历史快照、撤回/重做恢复与反向栈 |
| `ui-v2/src/rotation/axisRowActions.js` | 1 | 复制单行 |
| `ui-v2/src/rotation/rotationSegments.js` | 2 | 按步号段落复制、按时间区间复制 |
| **合计** | **8** | 全部改用 `clonePlain` |

修复后 `ui-v2/src` 中无 `structuredClone` 引用；构建产物中 `structuredClone(` 调用数为 0。

## 3. 界面与数据行为

本批没有新增界面入口，也没有改变既有交互：

| 界面入口 | 输入 | 交互输出 |
|---|---|---|
| 输出轴工具栏「撤回／重做」及 `Ctrl+Z` / `Ctrl+Y` / `Ctrl+Shift+Z` | 既有轴编辑操作 | 恢复对应历史快照；不再因 Proxy 报错 |
| 桌面行操作／手机「更多 → 复制」 | 当前轴行 | 在原行后插入普通对象副本，时间与字段不变 |
| 「段落复制」／循环复制 | 既有段落、份数、间隔与时间轴 | 生成副本并排序；字段、相对间隔和计算口径不变 |

历史栈仍最多 50 步；复制仍保留原行全部 JSON 字段；段落复制的时间取整、稳定排序、半开区间和循环锚点规则均未改动。

## 4. 回归测试

新增 `C:\002START\鸣潮伤害模拟器2\ui-v2\tests\structuredCloneFix.test.js`，覆盖普通对象与 Vue `reactive` 代理两种形态：

1. `clonePlain` 深拷贝、剥离代理、嵌套数据隔离；
2. 历史记录、撤回、重做恢复完整 `input`；
3. 复制行保留字段且副本与源行嵌套数据隔离；
4. `copySegmentRows` 与 `copyRowsInTimeRange` 两种段落复制；
5. 三个生产模块不再引用原生 `structuredClone`。

测试期间将全局原生 `structuredClone` 替换为“调用即抛相同错误”的哨兵，确保生产路径只要误用原生 API 就必然报红。

| 验收 | 实测结果 |
|---|---|
| 定向 `node --test tests/structuredCloneFix.test.js` | **5/5 通过，0 失败，0 跳过** |
| ui-v2 全量 `npm test` | **230/230 通过，0 失败，0 跳过** |
| 轴卡对拍 | **420 张轴卡，3793 条命中** |
| `node _scripts\baseline-run.mjs` | **1246/1246 通过；权威漂移 0；未核漂移 0；exempt 1；exit 0** |
| baseline 闸0 | 60 角色 / **420（输出轴 416＋预设 4）** / 296 / 181 / 288 / 1；文件面 480 |
| baseline 闸1b | 三处逐字相等 |
| baseline 闸2 | 19/19 |

原始日志：

- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\structured-clone-fix\ui-v2-test-final.log`
- `C:\002START\鸣潮伤害模拟器2\.jxai\tmp\structured-clone-fix\baseline-run.log`

## 5. 反向自证

将 `clonePlain` 临时改回 `return structuredClone(value)` 后运行定向测试：

- 5 项中 **4 项失败、1 项通过**；
- 失败项正是 `clonePlain`、历史/撤回/重做、复制行、段落复制四条功能测试；
- 报错与用户现象一致：`Failed to execute 'structuredClone' on 'Window': #<Object> could not be cloned.`。

随后逐字节还原实现，定向测试恢复 **5/5**。还原后的 `clonePlain.js` SHA-256：

`460f32c9b5d7cb8f0ef2ebaca7f921a95132acd64098b8312266af59e21316ed`

反向日志：

`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\structured-clone-fix\reverse-native-clone.log`

## 6. 构建与 dist

执行 `npm run build`，未设置 `WEAPON_WIKI_JSON`。

| 项目 | 实测值 |
|---|---|
| Vite | 6.4.6 |
| 模块数 | **165** |
| 构建耗时 | **1.40 s** |
| 退出码 | **0** |
| 产物 | `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html` |
| 大小 | **2,820,128 B** |
| SHA-256 | **`822c03edba346867edba56cd3daf50dc921f8ed2485e33c6e21c8e4fad5bbb53`** |
| 外链 JS / CSS | **0 / 0** |
| 内联 JS / CSS | **2 / 1** |
| 远程 `src` / `href` / CSS `url()` | **0** |
| `structuredClone(` 调用 | **0** |

构建日志：

`C:\002START\鸣潮伤害模拟器2\.jxai\tmp\structured-clone-fix\build-final.log`

## 7. 验收边界

- 按派单禁令，未使用桌面自动化、windows-mcp、CUA、`browser_*` 或 SendKeys。
- 因此不宣称真实浏览器控制台异常、横向溢出或真机点击已实测；本批证据为生产模块单元/组件测试、420 轴卡对拍、baseline 与构建静态检查。
- `dist/` 为忽略目录，不提交；未触碰 `_export/`、`ui-v2.zip`；未推送远程。
