# 角色设备配置 & 设备列表复用原型设计

> 本文基于当前 **未提交的原型代码改动** 进行梳理，描述「角色管理中的设备配置」与「设备管理」复用设备列表组件的原型设计。  
> 当前实现全部基于前端 mock 数据，不接真实接口，目的是快速评估交互与组件拆分方案。

---

## 一、背景与目标

- **背景**
  - 原有 `device/index.vue` 中设备列表为页面内大块模板，难以在其他业务（如角色设备配置）中复用。
  - 角色管理需要新增「设备配置」能力：在角色详情中批量勾选设备，与角色建立绑定关系。
  - 现阶段优先构建 **前端原型**，通过 mock 数据验证：
    - 设备列表交互（筛选、排序、分页）是否满足角色场景需求；
    - 对话框 + 列表的整体交互是否顺滑；
    - 组件拆分是否方便后续接真实接口。

- **目标**
  - 抽象出一个可复用的 **设备列表面板组件**，原型阶段完全使用 mock 数据。
  - 在 `system/role/index.vue` 中接入「设备配置」弹窗，并复用设备列表组件。
  - 在 `device/index.vue` 中也采用该组件作为设备列表原型，统一交互体验。
  - 为后续「从 mock 原型 → 正式代码」的迁移提供清晰的结构基础。

---

## 二、当前原型改动范围

### 2.1 新增 / 修改的核心文件

- **新组件**
  - `DeviceTablePanel.vue`
    - 位置：`src/components/DeviceManage/DeviceTablePanel.vue`
    - 职责：提供「设备列表 + 查询条件 + 分页」的一体化展示组件，内部使用 30 条 mock 设备数据。

- **角色管理页面**
  - `system/role/index.vue`
    - 新增「设备配置」按钮与设备配置弹窗。
    - 弹窗内部复用 `DeviceTablePanel`，通过 `v-model:selected-ids` 同步选中设备 ID。
    - 点击「确定」时仅做前端提示与日志，不调用真实绑定接口。

- **设备管理页面**
  - `deviceManage/device/index.vue`
    - 原页面中的设备列表区域（之前的 `<el-card>` + `<el-table>` + `<pagination>`）在原型阶段被 `<DeviceTablePanel />` 取代。
    - 页面顶部统计卡片、各类弹窗（新建、导入、详情、激活、项目资源绑定等）保持不变。

### 2.2 与原有逻辑的关系

- 原有 **设备管理页** 的接口调用、状态管理、批量操作逻辑仍保留在 `script setup` 内，但当前主列表展示改由 mock 组件负责，暂视为：
  - 页面上半部分：真实数据的统计卡片。
  - 页面下半部分：基于 mock 的交互原型。
- 原有 **角色管理页** 未引入任何与设备相关的接口，本次新增完全是 mock 级别的 UI 与交互。

---

## 三、设备列表复用组件（DeviceTablePanel）原型设计

### 3.1 组件职责与定位

- 提供统一的 **设备列表 UI 原型**，覆盖：
  - 状态多选筛选；
  - 关键字搜索（设备名称 / 设备ID / 机器码 / 设备描述）；
  - 表格列显示/隐藏控制；
  - 前端排序（状态、时间等）与分页。
- 作为 **无接口依赖的纯前端组件**，当前所有数据与筛选逻辑在组件内部完成。
- 通过 `selectedIds` / `update:selectedIds` 支持外层获取和设置已选中的设备 ID，用于角色设备配置等场景。

### 3.2 对外 API（原型阶段）

- **Props**
  - `selectedIds?: number[]`
    - 描述：当前已选中的设备 ID 列表（受控）。
    - 用途：在角色设备配置弹窗中预勾选已有绑定设备。

- **Emits**
  - `update:selectedIds(value: number[])`
    - 在表格勾选发生变化时触发，向外同步最新选中设备 ID 数组。

> 注意：原型阶段暂未暴露 `mode`、`useMock` 等配置参数，默认即为「mock 列表 + 可选择」模式；后续正式实现会在此基础上演进。

### 3.3 内部数据结构与交互逻辑

- **设备数据结构 `DeviceItem`（简化）**
  - `id: number`
  - `deviceName: string`
  - `deviceKey: string`
  - `machineCode: string`
  - `deviceDesc: string`
  - `deviceTypeName: string`
  - `version?: string`
  - `tenantName: string`
  - `status: number`（与 `DEVICE_STATUS_CONFIG` 下标一致）
  - `createTime: string`（`YYYY-MM-DD HH:mm:ss`）
  - `lastOnlineTime?: string`
  - `address: string`

- **查询与筛选 `QueryParams`**
  - `page`, `pageSize`：当前页码与每页条数。
  - `keyword`：关键字模糊搜索字段。
  - `status: number[]`：设备状态多选。
  - `sortKey`, `sortOrder`：前端排序字段与方向（`asc` / `desc` / 空）。

- **列表计算流程**
  1. `allDeviceList`：由 `createMockDevices()` 一次性生成 30 条设备数据。
  2. `filteredDeviceList`：
     - 按状态数组过滤；
     - 按关键字对多个字段进行 `includes` 匹配；
     - 根据 `sortKey` 与 `sortOrder` 做前端排序。
  3. `pagedDeviceList`：
     - 基于 `page` / `pageSize` 做切片；
     - 同步 `total` 为过滤后总数。

- **列配置与本地持久化**
  - 使用 `tableColumns` + `selectedColumns` 计算 `visibleColumns`；
  - 将列显示配置存入 `localStorage("device_table_panel_columns")`，保持用户习惯。

---

## 四、角色页「设备配置」原型设计

### 4.1 入口与布局

- **入口按钮**
  - 文件：`src/views/system/role/index.vue`
  - 位置：角色列表操作列中新增按钮：
    - 文案：`设备配置`
    - 仅对非「超级管理员」角色显示。

- **弹窗布局**
  - 使用 `el-dialog`，宽度约 80%，标题为「设备配置 - {角色名}」。
  - 主体区域嵌入：
    - `<DeviceTablePanel v-model:selected-ids="selectedDeviceIdsForRole" />`
  - 底部统一 footer：
    - 左：空；
    - 右：`取消`、`确定` 两个按钮。

### 4.2 原型行为

- **打开弹窗**
  - 方法：`handleOpenDeviceConfig(row: RolePageVO)`
  - 行为：
    - 记录当前角色 `currentRoleForDevice`。
    - 基于 `row.id` 简单推导一组 mock 设备 ID（如 `[1+base, 2+base, 3+base]`）作为「已绑定设备」，赋值给 `selectedDeviceIdsForRole`。
    - 打开 `deviceConfigDialogVisible`。

- **选择设备**
  - 在 `DeviceTablePanel` 中点击多选列，与 `selectedDeviceIdsForRole` 双向绑定。
  - 支持跨页勾选，`selectedIds` 管理所有页的合集。

- **点击「确定」**
  - 方法：`handleConfirmDeviceConfig()`
  - 当前仅做原型行为：
    - 使用 `console.log` 打印 `{roleName, selectedDeviceIdsForRole}`。
    - 弹出 `showNotification("已模拟保存设备配置（mock，无真实接口调用）", "success")`。
    - 关闭对话框。

> 说明：本阶段不涉及任何角色-设备绑定后端接口，也不更新角色行中的任何「设备数量」展示，仅用于验证交互与组件接口设计。

---

## 五、设备管理页复用原型设计

### 5.1 页面结构调整

- 文件：`src/views/deviceManage/device/index.vue`
- 改动：
  - 保留顶部 **设备概览卡片区域**（真实接口驱动）。
  - 将原有下半部分「设备列表 + 工具栏 + 表格 + 分页」整体替换为：
    - `<DeviceTablePanel />`
  - 所有既有弹窗（新增/编辑、导入、详情、激活、项目资源绑定等）维持不变，暂与 mock 列表脱耦。

### 5.2 原型阶段的意义

- 通过在 **设备管理页** 直接使用 mock 列表：
  - 验证新组件在主体页面中的布局与视觉效果；
  - 评估列配置、筛选、分页在实际视图下的表现；
  - 为后续将 `DeviceTablePanel` 切换到「真实接口模式」提供基础。

> 注意：当前设备管理页顶部统计信息仍基于真实接口，但列表区域为 mock，与真实数据暂时不一致，这是原型阶段可接受的状态，后续在迁移计划中会统一处理。

---

## 六、后续从原型到正式实现的初步思路（草案）

> 本小节仅是为后续 `@pdd-skill1_9-proto2planning` 的进一步规划预埋思路，非当前必须执行项。

- **阶段 A：组件模式扩展**
  - 为 `DeviceTablePanel` 新增：
    - `mode: 'prototype' | 'manage' | 'roleBind'`；
    - `useMock: boolean`（默认 `true`，正式切换时改为 `false`）；
    - `fetcher?: (query: QueryParams) => Promise<{ list: DeviceItem[]; total: number }>`。
  - 将当前 mock 逻辑封装到 `mode === 'prototype'` 或 `useMock === true` 分支中。

- **阶段 B：角色设备配置接入真实接口**
  - 根据后端契约补充：
    - 获取角色现有设备绑定列表 API；
    - 保存角色设备绑定关系 API。
  - 在打开弹窗时拉取真实绑定设备 ID，填充到 `selectedDeviceIdsForRole`。
  - 在点击「确定」时调用真实保存接口，并根据结果更新角色行展示（如设备数量）。

- **阶段 C：设备管理页切换真实列表**
  - 将 `DeviceTablePanel` 的数据源从 mock 切换为 `DeviceAPI.get`。
  - 使 `queryParams` 与页面原有查询参数对齐，保持分页/排序/筛选行为一致。
  - 按需通过插槽或 props 将「新建 / 导入 / 导出 / 批量分配/解绑租户 / 项目资源绑定」按钮回迁到组件或父级。

---

## 七、验收要点（仅针对当前原型）

- 角色管理页：
  - 每行角色都有「设备配置」按钮（超级管理员除外）。
  - 点击后弹出对话框，标题包含当前角色名。
  - 列表中有 30 条左右 mock 设备，可搜索、筛选、分页。
  - 勾选设备后点击「确定」，关闭弹窗并展示「已模拟保存设备配置」提示。

- 设备管理页：
  - 顶部统计卡片正常展示真实数据。
  - 下方列表区域样式、交互与角色设备配置弹窗中的列表一致，数据来自相同的 mock 集。

> 若后续需要对本原型设计做评审或扩展，可在此文基础上，通过新的文档增量补充「接口契约」、「任务拆分」、「真实实现规划」等内容。

