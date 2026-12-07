# UI v2 PWA 与 GitHub Pages 部署准备

## 1. 范围与起点

- 主库：`C:\002START\鸣潮伤害模拟器2`
- 起点 HEAD：`2f3393dd9fa31ec6db2c592c8d7759d09cb4dd56`（实测一致）
- 分支：`main`
- 本轮只升级 `ui-v2` 的安装/离线/更新外壳与静态部署配置；不改变伤害计算、数据、存档结构或基准卡。
- 未购买域名、未配置公网 IP、未推送 GitHub。

## 2. 界面入口、交互与输出

| 入口 | 用户操作 | 输出 |
|---|---|---|
| 顶部「添加到桌面」 | 浏览器触发 `beforeinstallprompt` 后点击；调用浏览器安装提示 | 接受安装后按钮消失；`appinstalled` 同步清除状态 |
| 顶部「发现新版本，立即更新」 | Service Worker 已有 waiting 版本时点击 | 向 waiting worker 发送 `SKIP_WAITING`；接管后刷新一次 |
| 顶部 PWA 错误提示 | 仅在 HTTPS/localhost 注册失败时出现 | 明确提示网页仍可使用，不进入计算或存档状态 |

`file://` 直接打开时静默跳过 PWA，不显示安装/更新入口，原有单文件离线计算不变。PWA 状态只来自 `navigator.serviceWorker`、`beforeinstallprompt` 与安装事件，不读取或写入方案、工作区和伤害输入。

## 3. 实现清单

### PWA

- `ui-v2/public/manifest.webmanifest`：名称「鸣潮伤害模拟器」、短名「鸣潮模拟器」、`start_url: ./`、`scope: ./`、`display: standalone`、主题/背景色 `#102a2e`、192/512 PNG。
- `ui-v2/public/sw.js`：
  - 缓存前缀 `ww-ui-v2-pwa-`，版本化缓存名；
  - 预缓存 scope 下的 `index.html`、manifest 与两枚图标；
  - 导航 network-first，离线回退 `index.html`；
  - 同源静态资源 cache-first；
  - `/api/` 路径不拦截，避免局域网存档接口被缓存；
  - activate 删除旧版本缓存并 `clients.claim()`；
  - 支持 `SKIP_WAITING` 消息。
- `ui-v2/src/pwa.js`：相对路径注册 `./sw.js`（scope `./`）；`file://` 静默返回；捕获安装提示；检测 waiting；仅用户请求更新后的 `controllerchange` 才刷新，首次 claim 不刷新；提供监听清理。
- `ui-v2/src/pwa/PwaControls.vue`：安装/更新按钮、忙碌防重复提交、错误事件。
- `ui-v2/src/App.vue`：顶部接入控件，PWA 错误独立展示。
- `ui-v2/index.html`：manifest、theme-color、Apple PWA meta、apple-touch-icon。
- `ui-v2/public/icons/icon-192.png` / `icon-512.png`：System.Drawing 自绘抽象波浪/柱状图形，非官方游戏素材。

### 构建期缓存版本

- `ui-v2/build/pwaCacheVersion.js`：用最终 `dist/index.html` 的 SHA-256 前 12 位写入 `dist/sw.js` 的 `CACHE_VERSION`。
- 页面变化会改变 SW 字节，浏览器可据此发现新版本；避免只更新 HTML 而 SW 字节不变、预缓存长期不刷新。
- `ui-v2/vite.config.js` 保留 `base: './'`，接入缓存版本插件。

### GitHub Pages

- 新增 `.github/workflows/deploy-pages.yml`：
  - 触发：推送 `main` 或手动 `workflow_dispatch`；
  - Node 20；
  - `working-directory: ui-v2`；
  - `npm ci` → `npm run build`；
  - 上传 `ui-v2/dist`；
  - `actions/deploy-pages@v4` 部署；
  - Pages/ID Token 权限与并发组齐全。
- `ui-v2/README.md` 增加两种发布方式：
  1. 手动上传 `dist/` 全部内容到仓库根目录或 `docs/`；
  2. 推送 `main` 后 Actions 自动部署。
- 说明首次需在 GitHub Settings → Pages 将 Source 设为 GitHub Actions；手动 `docs/` 方式不要与 Actions 混用。

## 4. 相对路径与子路径证据

- Vite 既有 `base: './'` 未改。
- `dist/index.html` 的 manifest 与 apple-touch-icon 均为 `./...`。
- manifest 的 `start_url`、`scope`、图标 `src` 均为 `./...`。
- SW 全部预缓存地址由 `new URL(path, self.registration.scope)` 解析。
- 静态契约测试以 `https://user.github.io/repo/` 为 base 验证 scope 下资源地址与本地文件存在性。
- 构建产物只有 `index.html`、manifest、SW、两枚图标；JS/CSS 内联，无外链资源。

## 5. 验收结果

| 验收项 | 实测结果 | 证据 |
|---|---|---|
| PWA 契约测试（全量内） | 10/10，失败 0，跳过 0 | `.jxai\tmp\pwa-ui-tests-final.log` |
| ui-v2 全量 | **256/256 · fail 0 · skipped 0** | `.jxai\tmp\pwa-ui-tests-final.log` |
| 轴卡对拍 | **420 张轴卡 / 3793 条命中** | 全量日志第 213 行 |
| baseline-run | **1246/1246 · 权威漂移 0 · 未核漂移 0 · exempt 1 · exit 0** | `.jxai\tmp\pwa-baseline-run-final.log` |
| npm ci | exit 0 | `.jxai\tmp\pwa-npm-ci.log` |
| npm run build | exit 0，170 modules，1.47s | `.jxai\tmp\pwa-build.log` |
| dist 必需文件 | 5/5 在位 | `.jxai\tmp\pwa-dist-audit.json` |
| 外链 JS/CSS | **0/0** | 同上 |
| 远程 src/href | 0 | 同上 |
| 内联 JS/CSS | 2/1 | 同上 |
| SW 缓存版本 | `1736533feab5` = index SHA-256 前 12 位 | 同上 |
| 保护面 | 引擎 html / `data/` / `_scripts/` 对起点 diff 0 | `git diff --exit-code 2f3393dd -- ...` exit 0 |

PWA 测试覆盖：file:// 静默、相对注册路径、安装提示只消费一次、waiting/SKIP_WAITING/controllerchange、首次 claim 不刷新、注册失败、预缓存、旧缓存清理、导航离线回退、静态 cache-first、API 不拦截、manifest/图标/HTML 契约、缓存版本随页面变化、Pages 工作流契约。

## 6. dist 指纹

| 项目 | 字节 / SHA-256 |
|---|---|
| dist 总大小（5 文件） | **2,850,893 B** |
| `index.html` | **2,833,904 B** |
| `index.html` SHA-256 | **`1736533feab595128907cfe5e6ad1b8422d3ed918ee83d6947c11e463fc814a4`** |
| `manifest.webmanifest` | 564 B |
| `sw.js` | 2,121 B |
| `icon-192.png` | 3,686 B；SHA-256 `497c6608691943edb0e18f9da085b224c4838cf864b7681bfd21d8fdface1682` |
| `icon-512.png` | 10,618 B；SHA-256 `5c2a5ac438da9c12ef29b77879c344e89d87340c19032540b057c189612c2887` |

## 7. 纪律、边界与未验证项

- 按派单禁用 windows-mcp、CUA、`browser_*`、SendKeys、窗口切换、桌面点击、Alt+F4；**未做真实浏览器/真机安装、控制台与横向溢出验收，不宣称这些已实测**。SW 行为由真实 `public/sw.js` 在隔离 VM 中执行验证，PWA 控件由 Vue 组件渲染测试验证。
- 未运行 `verify-all` 九闸：本轮未改引擎、`data/`、`_scripts/` 或基准卡，派单验收列为 ui-v2 全量、420 轴卡对拍、baseline-run 与 build；保护面 diff 为 0。
- 未提交 `dist/`、`_export/`、`ui-v2.zip`；后两者为既有未跟踪项，未触碰。
- 未推送 GitHub，未在远端启用 Pages；workflow 仅完成本地静态契约检查，未在 GitHub 实际执行。
- 手动发布必须上传 `dist/` 全部内容，不能只上传 `index.html`，否则 manifest/SW/图标会 404。
- PWA 安装能力最终由浏览器与 HTTPS/localhost 安全上下文决定；不支持安装的浏览器不显示按钮。

## 8. 过程问题与修正

- 首次调用 git 使用相对路径 `_tools\Git\cmd\git.exe`，PowerShell 按模块名解析失败；改用绝对路径 `C:\002START\_tools\Git\cmd\git.exe` 后状态与 HEAD 读取正常。
- 图标生成脚本首次因 PowerShell `New-Object Drawing.PointF(...)` 参数解析失败；改为 `[Drawing.PointF]::new(...)` 后成功输出 192/512 PNG。
- PWA 定向测试首轮 4 项失败均为测试夹具问题（Map 调用、缓存夹具未暴露 stores、离线静态资源未预缓存、SFC 客户端渲染入口）；生产逻辑未为此放宽判据，修正夹具后 8/8，新增缓存版本与工作流契约后全量 10 项 PWA 测试随 256/256 全绿。
- dist 审计脚本首次把 manifest/apple-touch-icon 的 `<link>` 误计为 CSS，得外链 CSS 2；按 `rel=stylesheet` 修正统计口径后复测为 **0/0**，实际远程 src/href 始终为 0。
