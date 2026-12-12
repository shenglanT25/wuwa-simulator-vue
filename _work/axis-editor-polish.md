# 输出轴编辑收尾 · Astra Medium 试用记录

- 起点 `d69c6833e0bbeba63eff13e89b516f703c78ca51`，独立克隆分支 `parallel/axis-editor-polish`。主库与用户工作区存档不写入。原版计算、资源/Buff 时序区及数据不改。
- 本批只处理行编辑：状态列起手/段计划/孤立切人策略；旧 `resourceOverrides` 死键按生产读者判据清除；本行数值与快捷轴级输入校验保草稿；废弃行内条件禁止新增/改值并保留移除入口；检查器时间格式化。已在基线上存在的恢复自动与资源流转草稿保护继续复验。
- 使用入口：输出轴状态列或手机轴卡；点步号进入「行检查器 → 本行设置」。清除旧覆盖位于「倍率与资源」，旧条件点 × 后应用；「轴级输入 · 整条轴共用」单独提交。仍可从「轴体检」定位旧资源覆盖。

## 定向证据

在 `ui-v2` 运行：

```powershell
node --test tests/axisEditorPolish.test.js tests/axisHealth.test.js tests/axisHealthRouting.test.js tests/axisEditing.test.js tests/axisRowEditorUi.test.js tests/rowOverrides.test.js tests/resourceSave.test.js tests/rowEditingGates.test.js tests/inspectorReadouts.test.js tests/resourceLedger.test.js tests/skillSegPlan.test.js tests/rowDeadFieldCleanup.test.js tests/rowAxisFieldsFirstRow.test.js
```

- 最终 Node 测试末行：70 项通过、0 失败、0 跳过，`duration_ms 7430.2839`。生产 SFC 挂载/SSR 和 Node 计算桥接，不操作真实浏览器。
- 清除死资源覆盖前后整份计算结果深比较一致：总伤 `16489.29667993662`；读者仍保留 `before: 0, spend: 11`。废弃条件移除前后总伤均为 `2196.634751963065`，完整结果仅条件候选目录去掉旧键。
- 手填 4 点绯雪资源（上限 3）不保存，草稿仍为 4；旧轴 4 点的引擎结果继续等于 3 点。次数 0、起手 4、快捷输入越界/非法均不落轴；改正后可提交显式 0。时间原值 `0.30000000000000004` / `1.2000000000000002` 不变，显示 `0.3` / `1.2` 秒。
- 反向自证 5 发各 `0 pass / 1 fail`：去起手徽标、允许清活键、放开废弃条件、高精度时间回退到原始插值、去快捷输入上限；全部还原后走上述定向复绿。
- 首轮 32/35：恢复次数留空默认 1，旧资源测试区分「旧轴计算夹取」与「新提交拒绝」；条件渲染改用带已有旧值的对照。第二轮 63/64：确认旧条件删除会让只读条件目录少一键，改用其余字段全量深比较，不放宽伤害期望。未跑全量、九闸、指纹；未构建、未推送。
