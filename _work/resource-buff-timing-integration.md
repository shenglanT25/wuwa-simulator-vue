# 资源与 Buff 时序 · 主库集成与 8787 发布

- 主库：`C:\002START\鸣潮伤害模拟器2`
- 来源：`C:\002START\ww-parallel\lane-resource-buff-timing`
- 起点：`4aef8f6e`
- 来源终点：`9c0718835dbcf84f1bcb9a98dee6dc6b56d229ec`
- 边界：仅改动面定向验证；不跑全量 UI、baseline、九闸、指纹或双档串行；不推送；不操作桌面或浏览器。

## 1. 提交映射

| 来源提交 | 主库提交 | 内容 |
|---|---|---|
| `4234b9fcec1202c1c2bd6706d00a72f1fe3c2c73` | `20665ee3` | 全队资源净变化、Buff 逐击覆盖证据、常驻哨兵显示 |
| `57b9eac6f4bdadbc1d1e8f0e246c79dc985f91ba` | `3bb90342` | 资源写点观测、逐笔明细表、旧快照兼容 |
| `9c0718835dbcf84f1bcb9a98dee6dc6b56d229ec` | `98f95f29` | 来源定向 47/47 验证记录；主库冲突解决为合并来源证据、保留主库认领行 |
| — | `850d006f` | 构建发现并修复 `RotationView.vue` 重复 `names` 属性 |

两处 WORKLOG 冲突均保留主库原有记录与本次认领行，没有导入来源 lane 的长表行。主库代码树与来源 `9c071883` 的差异仅为上述一行重复属性修复；`data/`、引擎与基准卡未改。

## 2. 功能与入口

- 入口：输出轴 → 点步号或手机轴卡 → 行检查器。
- 资源区：「资源变化与覆盖」显示本步全队资源逐笔明细、行边界净变化、显式覆盖输入；逐笔记录拍点、动作、角色／资源、前后值、变化量、类型与阶段。
- Buff 区：「本行命中的 Buff 证据」显示本次命中是否有逐击覆盖证据；窗口存在不替代逐击收益判定，缺失时明确显示“无法确认”。
- 无逐笔记录的旧快照显示“逐笔变化未记录”，不补造事件顺序或生成／消耗类型。

## 3. 定向测试

在 `C:\002START\鸣潮伤害模拟器2\ui-v2` 运行：

```powershell
node --import ../.jxai/tmp/resource-test-options.mjs --test --test-isolation=none tests/resourceWrites.test.js tests/resourceStateFlow.test.js tests/resourceStateRowTrace.test.js tests/resourceSave.test.js tests/resourceRules.test.js tests/resourceAnomaly.test.js
```

最终末行：

```text
ℹ tests 47
ℹ suites 0
ℹ pass 47
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 20186.9925
EXIT_CODE=0
```

覆盖：同拍先加后扣净零、全队跨角色净变化、资源上限实际入账、延迟被动归命中拍、异常处置／手填／行末覆盖留痕、旧快照兼容，以及原有资源保存、流转、Buff 窗口与 H3 行末不变量。

## 4. 构建与发布

```powershell
cd C:\002START\鸣潮伤害模拟器2\ui-v2
npm run build
```

- 结果：exit 0，242 modules transformed。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\dist\index.html`：4,350,786 B。
- SHA-256：`161539a6cdd73192bf9adb12259d035d6ca26c91ebe758ce07350065b37560fb`。
- PWA cache version：`161539a6cdd7`。
- 8787 服务：PID `32444`，命令 `node server/serve.mjs --port 8787`，监听 `0.0.0.0:8787`。

| 地址 | HTTP | 字节数 | SHA-256 | 与 dist 逐字节一致 |
|---|---:|---:|---|---|
| `http://127.0.0.1:8787/` | 200 | 4,350,786 | `161539a6…560fb` | 是 |
| `http://10.77.116.130:8787/` | 200 | 4,350,786 | `161539a6…560fb` | 是 |

服务正文标记回读均为 true：「本步全队资源逐笔明细」「本行命中的 Buff 证据」「逐击账本：本次命中有覆盖证据」「逐击覆盖：无法确认」。

## 5. 存档与未跟踪文件保护

- 未调用任何存档写入 API；`GET /api/meta` 返回 version `690`。
- `C:\002START\鸣潮伤害模拟器2\ui-v2\.workspace\workspace.json`：79,126 B，SHA-256 `9fd5ee73aee23b5084bef9072c6d2371a110ce535a0cd36ac3322449900bf3cf`。
- 原有未跟踪项保持原样：`C:\002START\鸣潮伤害模拟器2\_export\`、`C:\002START\鸣潮伤害模拟器2\ui-v2.zip`、`C:\002START\鸣潮伤害模拟器2\技能草稿\`、`C:\002START\鸣潮伤害模拟器2\机制交流\117-爱弥斯机制全覆盖描述.md`。
- `dist/` 未提交；未推送远程。
