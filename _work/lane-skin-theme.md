# parallel/skin-theme · 皮肤自定义最小可用版

- 工作区：`C:\002START\ww-parallel\lane-skin-theme`
- 分支：`parallel/skin-theme`
- 基线 HEAD：`2fc3627c8f96dfb50fb7c7b426398577c83e242e`
- 派发时间：2026-12-06 18:29
- 范围理解：按 **UI 外观自定义**实现，不做角色皮肤。

## 1. 界面入口与输入输出

### 入口

顶部操作区新增「外观」按钮，桌面与手机共用。点击后打开原生 `<dialog>` 弹窗，支持 Esc、关闭按钮和点击遮罩关闭。

### 输入项

- 8 个预设强调色：默认金、晴空蓝、薄荷青、丁香紫、珊瑚粉、柑橘橙、新芽绿、月光白。
- 「主题强调色」原生颜色选择器，可自定义任意六位十六进制颜色。
- 「恢复默认」按钮，回到 `#f0c67e`。

### 交互输出

- 选择后立即把颜色写入现有 `--accent` CSS 变量，按钮焦点、总伤害、轴行强调、排行/看板选中态等沿用该变量的位置同步变化。
- 颜色保存到当前浏览器 `localStorage`，键为 `ww-ui-v2-accent/1`；刷新后自动读取并恢复。
- 弹窗内显示当前十六进制颜色与保存状态：
  - 成功：`已保存，刷新后自动恢复。`
  - 存储不可用：`本次打开已生效，但浏览器拒绝本地保存。`
- 非法或损坏存档安全回落到默认色，不阻塞页面。

## 2. 实现与边界

- 新增 `ui-v2/src/layout/AppearanceControls.vue`：外观入口、弹窗、预设与自定义颜色交互。
- 新增 `ui-v2/src/layout/appearance.js`：默认色、预设、校验、本地存储和 CSS 变量应用。
- `ui-v2/src/App.vue` 仅接入组件，未改排轴、排行、看板、事件编辑器或计算逻辑。
- 复用 `ui-v2/src/styles/tokens.css` 已有 `--accent`，未引入主题框架或新依赖。
- 未修改引擎、`data/`、`_scripts/`、基准卡、`_export/`、`ui-v2.zip`。
- `ui-v2/dist/index.html` 为构建产物，已被 `ui-v2/.gitignore` 忽略，不提交。

## 3. 测试与验收

### ui-v2 全量测试

首次执行 `npm test` 时，默认武器快照路径 `C:\002START\001-game-ww\鸣潮Wiki数据\武器_Weapons.json` 不存在，进程退出 1。按派单指定方式注入隔离快照后复跑：

```powershell
$env:WEAPON_WIKI_JSON='C:\002START\ww-parallel\lane-ui-ranking-dashboard\.jxai\tmp\ui-ranking-dashboard\武器_Weapons.json'
npm test
```

结果：

```text
ℹ tests 141
ℹ pass 141
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ duration_ms 10628.296
```

其中存量轴卡对拍输出：

```text
✔ 所有存量轴卡与原版回放对拍
ℹ 418 张轴卡，3781 条命中
```

隔离快照仅通过环境变量读取，未复制进 `data/`，未提交。

### 生产构建

```powershell
$env:WEAPON_WIKI_JSON='C:\002START\ww-parallel\lane-ui-ranking-dashboard\.jxai\tmp\ui-ranking-dashboard\武器_Weapons.json'
npm run build
```

结果：`135 modules transformed`，退出码 0。

- 成品：`ui-v2/dist/index.html`
- 字节数：`2,715,820`
- SHA-256：`170b636bd53f4deba5dbbbb46ba77ba9bf766ca255e35c74d505c86b464dce52`

### Edge 桌面与 390px

使用本机 Edge 打开 `http://127.0.0.1:8799/` 实测：

- 桌面 `1280×900`：顶部「外观」可打开；选择「晴空蓝」后颜色即时变化，状态显示已保存；刷新后重新打开仍选中「晴空蓝」并显示 `#7cc7ff`。
- 窄屏 `390×844`：弹窗完整落在视口内；通过键盘选择「薄荷青」，状态显示已保存；刷新后重新打开仍选中「薄荷青」并显示 `#79d6c5`。
- 窄屏未见横向溢出，外观弹窗不遮挡到屏外。

### 保护路径核验

```powershell
git diff --name-only -- 鸣潮伤害模拟器.html data _scripts
```

输出为空，确认引擎、数据、脚本与基准卡零改动。

## 4. 未完成项

MVP 验收项无未完成。

明确不在本轮范围：

- 角色皮肤、立绘或模型换装。
- 亮/暗主题切换、背景图片、字体方案等完整主题系统。
- 强调色跨设备云同步；当前按需求仅保存在本地浏览器。
