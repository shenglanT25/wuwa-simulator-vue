# 鸣潮伤害模拟器 · Vue 版

> 非官方玩家工具 · 与库洛游戏无关联 · 游戏数据与文本版权归库洛游戏所有

一个基于 **Vue 3 + Vite** 的《鸣潮》输出轴伤害计算器，支持桌面与手机、离线 PWA、配装截图离线 OCR、伤害构成分析、输出轴时间线、多方案叠图、链阶扫描、技能文本图鉴等。

在线体验（GitHub Pages）：<https://shenglant25.github.io/wuwa-simulator-vue/>

## 功能概览

- **输出轴编辑**：技能/事件行、别名与角色切换、倍率/次数/条件/前置、行检查器、六类分组的逐条 Buff 编辑、轴体检与定位。
- **队伍与配装**：角色、链阶、武器、声骸套装、主词条/副词条、主副词条模板，支持离线识别库街区配装截图并提取主副词条。
- **伤害计算与验证**：基于 `鸣潮伤害模拟器.html` 的原版引擎切片；输出轴分析包含时间线、伤害构成环形图、持续累积曲线、轴步与命中明细、Buff 覆盖率与流转、异常效应统计。
- **多方案分析**：方案叠图（最多 4 条曲线）、35 档链阶扫描、养成对比、多轴对比、DPS 排行。
- **技能文本图鉴**：61 名角色的技能/共鸣链文本，支持检索与原始排版高亮。
- **外观**：6 套主题、4 种氛围、舒适/紧凑密度，跟随配置保存到当前浏览器。
- **离线 PWA**：构建为单文件应用，附 `manifest.webmanifest` 与 Service Worker；OCR 资源随站点缓存。

## 目录结构

```text
ui-v2/                     Vue 3 + Vite 源码、测试与构建脚本
ui-v2/src/                 页面、组件、分析/计算桥接、队伍与输出轴状态
ui-v2/build/               构建期注入原版引擎切片、观测与数据虚拟模块
ui-v2/tests/               数百个 Node 单元/组件测试（实际数量以 npm test 输出为准）
ui-v2/public/              PWA manifest、Service Worker、图标、OCR 离线资源
data/                      角色、技能、武器、声骸、套装、Buff 等数据表
鸣潮伤害模拟器.html       原版单文件引擎（构建期切片来源 / 对照基线）
_scripts/                  构建与测试所需的最小脚本与基准轴卡
```

## 本地运行

需要 Node.js 20+（推荐 22 LTS）。

```bash
cd ui-v2
npm ci
npm test        # 运行测试
npm run dev     # 本地开发（Vite）
npm run build   # 生成单文件成品到 ui-v2/dist/
npm run serve   # 本地/局域网静态服务 + 工作区存档接口（默认 8787）
```

浏览器打开 <http://127.0.0.1:8787/> 即可使用（局域网内其他设备访问终端打印的地址）。

## GitHub Pages 部署

仓库已包含 `.github/workflows/pages.yml`：

1. 把代码推送到 `main` 分支；
2. 在仓库 **Settings → Pages** 中将 Source 设为 **GitHub Actions**；
3. 等待 Actions 中的 `Deploy Vue app to GitHub Pages` 完成；
4. 访问 `https://<你的用户名>.github.io/<仓库名>/`。

## 安全与隐私

- 计算、配装与 OCR 识别全部在浏览器本地完成，不上传个人数据。
- 详见 [SECURITY.md](SECURITY.md)；许可证与游戏内容声明见 [LICENSE](LICENSE) 与 [NOTICE.md](NOTICE.md)。
- **请勿**提交 GitHub token、密码、Cookie、`.env`、个人截图或用户存档；本仓库的 `.gitignore` 已默认忽略依赖与构建产物。

## 许可证

- 本项目自有代码采用 **MIT License**，版权人 `shenglanT25`，全文见 [LICENSE](LICENSE)。
- 游戏内名称、技能文本、数值等版权归库洛游戏所有，详见 [NOTICE.md](NOTICE.md)。
- 第三方开源组件（Vue、Vite、Tesseract.js、ECharts 等）遵循各自许可证。

## 致谢

感谢原版单文件引擎与社区数据整理工作；本项目仅为玩家学习与配装讨论用途。
