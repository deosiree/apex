# 简化菜单版本映射系统设计方案

## 一、设计思路

### 1.1 核心思想

- **全局版本统一**：所有菜单使用相同的版本号（如所有菜单都是"版本1.0"或都是"版本2.0"）
- **版本切换全局化**：版本切换时，所有菜单一起切换
- **租户配置简化**：租户只需存储一个全局版本号（`menuVersionNo`）
- **菜单表职责单一**：菜单表只存储层级关系，不存储版本号
- **版本映射表独立**：所有版本的组件路径存储在版本映射表中

### 1.2 设计优势

1. **逻辑简单**：不需要 `parentVersion` 字段，版本号全局统一
2. **切换便捷**：租户只需切换一个版本号，所有菜单自动切换
3. **维护清晰**：版本配置集中管理，组件路径统一编辑
4. **扩展灵活**：新增版本时自动为所有菜单创建映射

## 二、数据结构设计

### 2.1 版本映射表结构

```typescript
/**
 * 版本映射表项
 */
interface VersionMapping {
  /** 主键ID */
  id: string;
  /** 菜单ID（关联菜单表） */
  menuId: string;
  /** 菜单名称（冗余字段，便于查询） */
  menuName: string;
  /** 版本号（全局统一，格式：版本1.0, 版本2.0...） */
  version: string;
  /** 组件路径 */
  componentPath: string;
  /** 菜单类型（0-目录 1-菜单 2-按钮） */
  type?: number;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
}
```

**关键特点**：
- 不再需要 `parentId` 和 `parentVersion` 字段
- 版本号全局统一，所有菜单的同一版本号对应同一时间点
- 每个菜单在每个版本都有对应的组件路径

### 2.2 租户表结构

```typescript
/**
 * 租户表
 */
interface Tenant {
  /** 主键ID */
  id: string;
  /** 租户名称 */
  tenantName: string;
  /** 全局菜单版本号（如 "版本1.0"） */
  menuVersionNo: string;
  /** 其他租户信息字段 */
  // ... 其他字段
}
```

**关键特点**：
- 每个租户只需存储一个 `menuVersionNo`
- 该版本号决定租户看到的所有菜单的组件路径

### 2.3 菜单表结构（简化）

```typescript
/**
 * 菜单表（简化后）
 */
interface Menu {
  /** 主键ID */
  id: string;
  /** 菜单名称 */
  name: string;
  /** 父菜单ID */
  parentId?: string;
  /** 路由路径 */
  routePath?: string;
  /** 菜单类型 */
  type: number;
  /** 排序 */
  sort: number;
  /** 其他字段 */
  // ...
  // 注意：不再存储 remark（版本号）和 component（组件路径）
  // 这些信息从版本映射表根据 menuVersionNo 查询获取
}
```

## 三、UI 设计

### 3.1 菜单列表页面（index.vue）

**表格列设计**：
```
菜单名称 | 类型 | 路由路径 | 组件路径 | 排序 | 操作 | [版本：下拉框 ▼] [删除版本]
```

**关键元素**：
- **组件路径列**：显示当前版本对应的组件路径（供开发员浏览）
- **版本下拉框**：显示所有可用版本（版本1.0 ~ 版本10.0），当前选中版本高亮
- **删除版本按钮**：删除当前选中的版本

**移除的元素**：
- "备注"列（不再需要，版本信息在右侧统一管理）

### 3.2 版本配置对话框（MenuVersionConfigDialog.vue）

**对话框标题**：显示当前菜单名称（如"版本配置 - 角色管理"）

**表格列设计**：
```
菜单名称 | 版本(备注列) | 组件路径 | 操作（编辑/保存/取消）
```

**工具栏**：
- 新增小版本按钮
- 新增大版本按钮

**功能说明**：
- 显示该菜单的所有版本映射（版本1.0 ~ 版本10.0）
- 可以编辑每个版本的组件路径（行内编辑）
- 可以新增版本（新增后，所有菜单都会创建该版本的映射）

### 3.3 操作按钮说明

**版本下拉框**：
- 显示所有可用版本号列表
- 当前租户使用的版本高亮显示
- 选择版本后，所有菜单的组件路径自动切换

**删除版本按钮**：
- 删除当前选中的版本
- 删除前检查版本数量（若只有1个版本，禁止删除）
- 删除后自动切换到下一个可用版本

## 四、核心功能流程

### 4.1 版本切换流程

**触发**：用户在菜单列表右侧选择版本下拉框

**流程**：
1. 用户选择新版本（如"版本2.0"）
2. 调用 `TenantAPI.updateTenantMenuVersion(tenantId, "版本2.0")`
3. 调用 `VersionMappingAPI.getMappingsByVersion("版本2.0")` 获取该版本所有菜单映射
4. 更新菜单列表，组件路径列显示版本2.0对应的路径
5. 刷新菜单列表显示

**代码逻辑**：
```typescript
async function handleVersionChange(newVersion: string) {
  // 1. 更新租户配置
  await TenantAPI.updateTenantMenuVersion(currentTenantId, newVersion);
  
  // 2. 获取新版本的所有菜单映射
  const mappings = await VersionMappingAPI.getMappingsByVersion(newVersion);
  
  // 3. 更新菜单列表的组件路径显示
  updateMenuListComponentPaths(mappings);
  
  // 4. 刷新菜单列表
  loadMenuList();
}
```

### 4.2 新增版本流程

**触发**：用户在版本配置对话框中点击"新增小版本"或"新增大版本"

**流程**：
1. 获取当前租户使用的版本号（如"版本1.0"）
2. 获取当前版本的所有菜单映射
3. 生成新版本号（小版本：版本1.0 → 版本1.1，大版本：版本1.9 → 版本2.0）
4. 为所有菜单创建新版本映射（组件路径与当前版本相同）
5. 版本配置对话框自动刷新，显示新版本
6. 用户可以在版本配置中编辑新版本的组件路径

**代码逻辑**：
```typescript
async function handleAddVersion(isMinor: boolean) {
  // 1. 获取当前版本
  const currentVersion = await TenantAPI.getTenantMenuVersion(currentTenantId);
  
  // 2. 生成新版本号
  const newVersion = isMinor 
    ? getNextMinorVersion(currentVersion)
    : getNextMajorVersion(currentVersion);
  
  // 3. 获取当前版本的所有菜单映射
  const currentMappings = await VersionMappingAPI.getMappingsByVersion(currentVersion);
  
  // 4. 为所有菜单创建新版本映射（基于当前版本的组件路径）
  const newMappings = currentMappings.map(m => ({
    ...m,
    version: newVersion,
    id: undefined, // 新创建
  }));
  
  await VersionMappingAPI.batchCreate(newMappings);
  
  // 5. 刷新版本配置对话框
  loadVersionMappings();
}
```

### 4.3 删除版本流程

**触发**：用户在菜单列表右侧点击"删除版本"按钮

**流程**：
1. 检查版本数量：
   - 若只有1个版本：弹窗提示"当前只有1个版本，删除后将无法使用，禁止删除"
   - 若有多个版本：继续删除流程
2. 显示确认对话框（"确定要删除版本X.0吗？"）
3. 用户确认后，删除该版本所有菜单的映射
4. 自动切换到下一个可用版本：
   - 优先切换到上一个小版本（如删除"版本1.1"，切换到"版本1.0"）
   - 若无小版本，切换到上一个大版本（如删除"版本2.0"，切换到"版本1.9"）
   - 若无，切换到第一个可用版本
5. 更新租户配置为新版本
6. 刷新菜单列表

**代码逻辑**：
```typescript
async function handleDeleteVersion(version: string) {
  // 1. 获取所有版本
  const allVersions = await VersionMappingAPI.getAllVersions();
  
  // 2. 检查版本数量
  if (allVersions.length <= 1) {
    ElMessageBox.alert("当前只有1个版本，删除后将无法使用，禁止删除", "警告");
    return;
  }
  
  // 3. 确认删除
  await ElMessageBox.confirm(`确定要删除版本 ${version} 吗？`, "确认删除");
  
  // 4. 删除版本（删除该版本所有菜单的映射）
  await VersionMappingAPI.deleteVersion(version);
  
  // 5. 自动切换版本
  const nextVersion = getNextVersionAfterDelete(version, allVersions);
  await TenantAPI.updateTenantMenuVersion(currentTenantId, nextVersion);
  
  // 6. 刷新菜单列表
  loadMenuList();
}

function getNextVersionAfterDelete(deletedVersion: string, allVersions: string[]): string {
  const parsed = parseVersion(deletedVersion);
  if (!parsed) return "版本1.0";
  
  // 1. 尝试上一个小版本
  const prevMinor = formatVersion(parsed.major, parsed.minor - 1);
  if (allVersions.includes(prevMinor)) return prevMinor;
  
  // 2. 尝试上一个大版本
  const prevMajor = formatVersion(parsed.major - 1, 0);
  if (allVersions.includes(prevMajor)) return prevMajor;
  
  // 3. 返回第一个版本
  return allVersions[0] || "版本1.0";
}
```

### 4.4 编辑组件路径流程

**触发**：用户在版本配置对话框中点击"编辑"按钮

**流程**：
1. 打开版本配置对话框，显示当前菜单的所有版本映射
2. 用户点击某行的"编辑"按钮，该行进入编辑状态
3. 用户修改组件路径
4. 用户点击"保存"按钮，更新版本映射表（只更新该菜单的该版本）
5. 用户点击"取消"按钮，恢复原始值

**代码逻辑**：
```typescript
async function handleSaveComponentPath(menuId: string, version: string, componentPath: string) {
  await VersionMappingAPI.updateComponentPath(menuId, version, componentPath);
  showNotification("保存成功", { type: "success" });
  loadVersionMappings(); // 刷新列表
}
```

## 五、API 设计

### 5.1 版本映射 API

```typescript
const VersionMappingAPI = {
  /**
   * 获取所有可用版本号列表
   * @returns 版本号数组，如 ["版本1.0", "版本2.0", ...]
   */
  getAllVersions(): Promise<string[]>;

  /**
   * 获取指定菜单的所有版本映射
   * @param menuId 菜单ID
   * @returns 版本映射列表
   */
  getMappingsByMenuId(menuId: string): Promise<VersionMapping[]>;

  /**
   * 获取指定版本的所有菜单映射
   * @param version 版本号
   * @returns 版本映射列表
   */
  getMappingsByVersion(version: string): Promise<VersionMapping[]>;

  /**
   * 创建新版本（为所有菜单创建该版本的映射，基于当前版本）
   * @param newVersion 新版本号
   * @param baseVersion 基础版本号（当前版本）
   * @returns 创建结果
   */
  createVersion(newVersion: string, baseVersion: string): Promise<void>;

  /**
   * 更新指定菜单指定版本的组件路径
   * @param menuId 菜单ID
   * @param version 版本号
   * @param componentPath 组件路径
   * @returns 更新结果
   */
  updateComponentPath(menuId: string, version: string, componentPath: string): Promise<void>;

  /**
   * 删除版本（删除该版本所有菜单的映射）
   * @param version 版本号
   * @returns 删除结果
   */
  deleteVersion(version: string): Promise<void>;
};
```

### 5.2 租户 API

```typescript
const TenantAPI = {
  /**
   * 获取租户配置（包括 menuVersionNo）
   * @param tenantId 租户ID
   * @returns 租户信息
   */
  getTenantConfig(tenantId: string): Promise<Tenant>;

  /**
   * 更新租户的菜单版本号
   * @param tenantId 租户ID
   * @param version 版本号
   * @returns 更新结果
   */
  updateTenantMenuVersion(tenantId: string, version: string): Promise<void>;

  /**
   * 获取当前租户的菜单版本号
   * @returns 版本号
   */
  getCurrentTenantMenuVersion(): Promise<string>;
};
```

## 六、Mock 数据设计

### 6.1 版本映射表初始化

**要求**：
- 所有菜单（menuId: 2, 605, ...）都创建版本1.0 ~ 版本10.0 共10个版本
- 每个版本的组件路径格式：`system/user/v1.0/index`, `system/user/v2.0/index`, ...

**示例数据**：
```typescript
const versionMappingTable: VersionMapping[] = [
  // 用户管理（menuId: 2）- 10个版本
  {
    id: "vm_2_1.0",
    menuId: "2",
    menuName: "用户管理",
    version: "版本1.0",
    componentPath: "system/user/v1.0/index",
    type: 1,
  },
  {
    id: "vm_2_2.0",
    menuId: "2",
    menuName: "用户管理",
    version: "版本2.0",
    componentPath: "system/user/v2.0/index",
    type: 1,
  },
  // ... 版本3.0 ~ 版本10.0
  
  // 角色管理（menuId: 605）- 10个版本
  {
    id: "vm_605_1.0",
    menuId: "605",
    menuName: "角色管理",
    version: "版本1.0",
    componentPath: "business/manage/role/v1.0/index",
    type: 1,
  },
  // ... 版本2.0 ~ 版本10.0
  
  // 所有其他菜单都需要创建版本1.0 ~ 版本10.0
];
```

### 6.2 租户表初始化

**要求**：
- Mock 完整的租户信息
- 每个租户都有 `menuVersionNo` 字段，默认值为 "版本1.0"

**示例数据**：
```typescript
const tenants: Tenant[] = [
  {
    id: "1",
    tenantName: "平台租户",
    menuVersionNo: "版本1.0",
    // ... 其他租户信息字段
  },
  {
    id: "2",
    tenantName: "租户A",
    menuVersionNo: "版本1.0",
    // ... 其他租户信息字段
  },
  {
    id: "3",
    tenantName: "租户B",
    menuVersionNo: "版本2.0",
    // ... 其他租户信息字段
  },
];
```

### 6.3 菜单表更新

**要求**：
- 移除 `remark` 字段（不再存储版本号）
- 保留 `component` 字段（但不再使用，组件路径从版本映射表读取）
- 所有菜单项的 `remark` 字段在 mock 数据中都需要有值（用于向后兼容，但实际不使用）

## 七、版本号工具函数

### 7.1 版本号格式

- 统一格式：`版本X.Y`（如 "版本1.0", "版本1.1", "版本2.0"）
- 初始版本：`版本1.0`

### 7.2 版本号生成规则

**新增小版本**：
- 版本1.0 → 版本1.1
- 版本1.1 → 版本1.2
- 版本1.9 → 版本2.0（自动升级为大版本）

**新增大版本**：
- 版本1.0 → 版本2.0
- 版本1.9 → 版本2.0
- 版本2.0 → 版本3.0

### 7.3 工具函数

```typescript
/**
 * 解析版本号，提取大版本号和小版本号
 * 支持格式：
 * - "版本1.0" -> { major: 1, minor: 0 }
 * - "版本1" -> { major: 1, minor: 0 } (向后兼容)
 */
function parseVersion(version: string): { major: number; minor: number } | null;

/**
 * 生成版本号字符串
 * @param major 大版本号
 * @param minor 小版本号
 * @returns 版本号字符串，如 "版本1.0"
 */
function formatVersion(major: number, minor: number): string;

/**
 * 获取下一个小版本号
 * @param currentVersion 当前版本号，如 "版本1.0"
 * @returns 下一个小版本号，如 "版本1.1"
 */
function getNextMinorVersion(currentVersion: string): string;

/**
 * 获取下一个大版本号
 * @param currentVersion 当前版本号，如 "版本1.1"
 * @returns 下一个大版本号，如 "版本2.0"
 */
function getNextMajorVersion(currentVersion: string): string;

/**
 * 获取初始版本号
 * @returns 初始版本号 "版本1.0"
 */
function getInitialVersion(): string;
```

## 八、数据流示例

### 8.1 场景1：切换版本

**用户操作**：在菜单列表右侧选择"版本2.0"

**数据流**：
1. 前端调用 `TenantAPI.updateTenantMenuVersion(tenantId, "版本2.0")`
2. 后端更新租户表的 `menuVersionNo` 字段
3. 前端调用 `VersionMappingAPI.getMappingsByVersion("版本2.0")`
4. 后端返回版本2.0的所有菜单映射
5. 前端更新菜单列表，组件路径列显示版本2.0对应的路径
6. 前端刷新菜单列表显示

### 8.2 场景2：新增版本

**用户操作**：在版本配置对话框中点击"新增小版本"

**数据流**：
1. 前端获取当前租户版本（如"版本1.0"）
2. 前端调用 `VersionMappingAPI.getMappingsByVersion("版本1.0")`
3. 后端返回版本1.0的所有菜单映射
4. 前端生成新版本号（"版本1.1"）
5. 前端为所有菜单映射创建新版本（组件路径与版本1.0相同）
6. 前端调用 `VersionMappingAPI.batchCreate(newMappings)`
7. 后端为所有菜单创建版本1.1的映射
8. 前端刷新版本配置对话框，显示新版本

### 8.3 场景3：删除版本

**用户操作**：在菜单列表右侧点击"删除版本"

**数据流**：
1. 前端调用 `VersionMappingAPI.getAllVersions()` 获取所有版本
2. 前端检查版本数量，若只有1个，禁止删除
3. 前端显示确认对话框
4. 用户确认后，前端调用 `VersionMappingAPI.deleteVersion("版本1.0")`
5. 后端删除版本1.0的所有菜单映射
6. 前端计算下一个可用版本（如"版本2.0"）
7. 前端调用 `TenantAPI.updateTenantMenuVersion(tenantId, "版本2.0")`
8. 后端更新租户配置
9. 前端刷新菜单列表

### 8.4 场景4：编辑组件路径

**用户操作**：在版本配置对话框中编辑某行的组件路径

**数据流**：
1. 用户点击"编辑"按钮，该行进入编辑状态
2. 用户修改组件路径
3. 用户点击"保存"按钮
4. 前端调用 `VersionMappingAPI.updateComponentPath(menuId, version, componentPath)`
5. 后端更新版本映射表
6. 前端刷新版本配置对话框

## 九、关键实现细节

### 9.1 版本号格式统一

- 所有版本号统一为"版本X.Y"格式（版本1.0, 版本2.0, ..., 版本10.0）
- Mock 数据中所有版本号都使用统一格式
- 版本号工具函数支持向后兼容（"版本1" → "版本1.0"）

### 9.2 删除版本检查

- 删除前检查版本数量，若只有1个版本，禁止删除
- 删除后自动切换到下一个可用版本
- 切换优先级：上一个小版本 > 上一个大版本 > 第一个版本

### 9.3 新增版本逻辑

- 新增版本时，为所有菜单创建新版本映射
- 新版本的组件路径与当前版本相同
- 用户可以在版本配置中编辑新版本的组件路径

### 9.4 租户版本管理

- 每个租户只需存储一个 `menuVersionNo`
- 版本切换时，更新租户配置
- 菜单列表根据租户的 `menuVersionNo` 显示对应的组件路径

## 十、实施计划

### 10.1 第一阶段：数据结构调整

1. 更新版本映射表结构（移除 `parentId` 和 `parentVersion` 字段）
2. 创建租户表结构（包含 `menuVersionNo` 字段）
3. 更新菜单表结构（移除 `remark` 字段的使用）

### 10.2 第二阶段：Mock 数据更新

1. 更新版本映射表 Mock 数据（所有菜单创建版本1.0 ~ 版本10.0）
2. 创建租户表 Mock 数据（包含完整的租户信息）
3. 更新菜单表 Mock 数据（移除 `remark` 字段的使用）

### 10.3 第三阶段：UI 调整

1. 更新菜单列表页面（移除"备注"列，保留"组件路径"列，添加版本下拉框和删除按钮）
2. 更新版本配置对话框（显示当前菜单的所有版本，支持编辑组件路径）
3. 实现版本切换功能
4. 实现新增版本功能
5. 实现删除版本功能

### 10.4 第四阶段：API 实现

1. 实现版本映射 API（getAllVersions, getMappingsByMenuId, getMappingsByVersion, createVersion, updateComponentPath, deleteVersion）
2. 实现租户 API（getTenantConfig, updateTenantMenuVersion, getCurrentTenantMenuVersion）
3. 更新 Mock API 实现

### 10.5 第五阶段：测试和优化

1. 测试版本切换功能
2. 测试新增版本功能
3. 测试删除版本功能
4. 测试编辑组件路径功能
5. 优化查询性能

## 十一、注意事项

1. **版本号格式统一**：所有版本号必须使用"版本X.Y"格式
2. **版本数量检查**：删除版本前必须检查版本数量，至少保留1个版本
3. **租户配置同步**：版本切换时必须同步更新租户配置
4. **数据一致性**：确保版本映射表和租户表的数据一致
5. **向后兼容**：版本号工具函数需要支持旧格式（"版本1" → "版本1.0"）

## 十二、设计优势总结

### 12.1 逻辑简单

- 不需要 `parentVersion` 字段，版本号全局统一
- 版本切换逻辑清晰，所有菜单一起切换

### 12.2 切换便捷

- 租户只需切换一个版本号，所有菜单自动切换
- 版本下拉框操作简单直观

### 12.3 维护清晰

- 版本配置集中管理，组件路径统一编辑
- 版本映射表结构简单，易于维护

### 12.4 扩展灵活

- 新增版本时自动为所有菜单创建映射
- 支持版本号格式的统一管理

---

**设计完成日期**：2024-12-19  
**设计状态**：待实施  
**设计版本**：简化版（移除 parentVersion 字段）
