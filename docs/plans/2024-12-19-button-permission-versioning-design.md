# 按钮权限版本化设计方案

## 一、设计背景

### 1.1 问题描述

当前版本映射系统只管理菜单（type=0目录, type=1菜单）的组件路径版本化，但按钮权限（type=2）的接口URL（`perm`字段）没有版本化支持。

**问题场景**：
- 版本1.0中，按钮权限"新增用户"的接口URL是 `system/user/add`
- 版本2.0中，按钮权限"新增用户"的接口URL可能变成 `system/user/v2/add`
- 切换版本时，按钮权限的接口URL应该自动切换，但目前没有这个机制

### 1.2 设计目标

1. **按钮权限版本化**：为按钮权限创建独立的版本映射记录，存储每个版本的接口URL
2. **版本切换同步**：切换版本时，自动更新菜单表中按钮权限的 `perm` 字段
3. **统一管理**：在版本配置对话框中统一管理菜单和按钮权限的版本信息
4. **数据一致性**：确保版本映射表和菜单表的数据保持一致

## 二、数据结构设计

### 2.1 版本映射表结构扩展

**当前结构**（仅支持菜单）：
```typescript
interface VersionMappingTableItem {
  id?: string;
  menuId: string;
  menuName: string;
  version: string;
  componentPath: string;  // 仅用于菜单（type=0,1）
  type?: number;           // 0-目录 1-菜单 2-按钮
  createTime?: string;
  updateTime?: string;
}
```

**扩展后结构**（支持按钮权限）：
```typescript
interface VersionMappingTableItem {
  id?: string;
  menuId: string;          // 菜单ID或按钮权限ID
  menuName: string;         // 菜单名称或按钮权限名称
  version: string;          // 版本号（全局统一）
  componentPath?: string;   // 组件路径（仅用于菜单 type=0,1）
  apiUrl?: string;         // 接口URL（仅用于按钮权限 type=2）
  type?: number;           // 0-目录 1-菜单 2-按钮
  parentId?: string;       // 父菜单ID（用于按钮权限，关联到所属菜单）
  createTime?: string;
  updateTime?: string;
}
```

**关键变化**：
1. **`componentPath` 改为可选**：按钮权限不需要组件路径
2. **新增 `apiUrl` 字段**：存储按钮权限的接口URL（对应菜单表的 `perm` 字段）
3. **新增 `parentId` 字段**：按钮权限需要关联到所属菜单，便于查询和管理

**字段使用规则**：
- `type=0`（目录）：只使用 `componentPath`，不使用 `apiUrl`
- `type=1`（菜单）：只使用 `componentPath`，不使用 `apiUrl`
- `type=2`（按钮）：只使用 `apiUrl`，不使用 `componentPath`，必须设置 `parentId`

**接口URL格式**：
- `apiUrl` 字段存储多个接口URL，使用逗号分隔（如 `"system/user/add,system/user/update"`）
- 与菜单表的 `perm` 字段格式保持一致

### 2.2 数据存储示例

**菜单版本映射**（type=1）：
```typescript
{
  id: "vm_2_1.0",
  menuId: "2",
  menuName: "用户管理",
  version: "版本1.0",
  componentPath: "system/user/v1.0/index",
  type: 1,
  parentId: undefined,
}
```

**按钮权限版本映射**（type=2）：
```typescript
{
  id: "vm_201_1.0",
  menuId: "201",              // 按钮权限ID
  menuName: "新增用户",
  version: "版本1.0",
  apiUrl: "system/user/add,system/user/create",  // 版本1.0的接口URL（多个用逗号分隔）
  type: 2,
  parentId: "2",              // 所属菜单ID（用户管理）
}
```

## 三、UI 设计

### 3.1 版本配置对话框扩展

**当前设计**（仅显示菜单）：
```
菜单名称 | 版本 | 组件路径 | 操作
```

**扩展后设计**（显示菜单+按钮权限）：
```
菜单名称 | 类型 | 版本 | 组件路径/接口URL | 操作
```

**表格列说明**：
1. **菜单名称**：显示菜单名称或按钮权限名称
2. **类型**：显示"菜单"或"按钮"标签
3. **版本**：显示版本号（只读）
4. **组件路径/接口URL**：
   - 菜单类型：显示"组件路径"列，可编辑
   - 按钮类型：显示"接口URL"列，可编辑
5. **操作**：编辑/保存/取消按钮

**数据分组显示**：
- **采用方案A**：平铺显示（菜单和按钮权限混在一起，按版本号排序）
- 排序规则：先按版本号升序，相同版本号时菜单（type=1）在前，按钮权限（type=2）在后

### 3.2 版本配置对话框加载逻辑

**打开对话框时**：
1. 获取当前菜单ID（如 `menuId="2"`，用户管理）
2. 查询该菜单的所有版本映射（type=1）
3. 查询该菜单下所有按钮权限的所有版本映射（type=2, parentId="2"）
4. 合并显示在表格中

**数据加载代码示例**：
```typescript
async function loadVersionMappings() {
  const menuId = props.menuId;
  
  // 1. 加载菜单的版本映射
  const menuMappings = await VersionMappingAPI.getListByMenuId(menuId);
  
  // 2. 加载该菜单下所有按钮权限的版本映射
  const buttonMappings = await VersionMappingAPI.getByParentId(menuId);
  
  // 3. 合并数据并排序（平铺显示）
  versionMappings.value = [
    ...menuMappings.map(m => ({ ...m, displayType: '菜单' })),
    ...buttonMappings.map(m => ({ ...m, displayType: '按钮' }))
  ].sort((a, b) => {
    // 先按版本号升序排序
    if (a.version !== b.version) {
      return a.version.localeCompare(b.version);
    }
    // 相同版本号时，菜单（type=1）在前，按钮权限（type=2）在后
    return (a.type || 0) - (b.type || 0);
  });
}
```

## 四、核心功能流程

### 4.1 版本切换流程扩展

**当前流程**（仅更新菜单）：
1. 用户选择新版本
2. 获取新版本的所有菜单映射
3. 更新菜单列表的组件路径

**扩展后流程**（同时更新菜单和按钮权限）：
1. 用户选择新版本（如"版本2.0"）
2. 获取新版本的所有菜单映射（type=0,1）
3. 获取新版本的所有按钮权限映射（type=2）
4. 更新菜单表的 `component` 字段（菜单）
5. 更新菜单表的 `perm` 字段（按钮权限）
6. 刷新菜单列表显示

**代码逻辑**：
```typescript
async function handleVersionChange(newVersion: string) {
  // 1. 更新租户配置
  await TenantAPI.updateTenantMenuVersion(currentTenantId, newVersion);
  
  // 2. 获取新版本的所有映射（菜单+按钮权限）
  const allMappings = await VersionMappingAPI.getMappingsByVersion(newVersion);
  
  // 3. 分离菜单映射和按钮权限映射
  const menuMappings = allMappings.filter(m => m.type !== 2);
  const buttonMappings = allMappings.filter(m => m.type === 2);
  
  // 4. 更新菜单表的 component 字段（菜单）
  for (const mapping of menuMappings) {
    await MenuAPI.update({
      id: mapping.menuId,
      component: mapping.componentPath,
      remark: newVersion, // 更新版本号
    });
  }
  
  // 5. 更新菜单表的 perm 字段（按钮权限）
  // 注意：apiUrl 格式为逗号分隔的多个URL，直接赋值给 perm 字段
  for (const mapping of buttonMappings) {
    await MenuAPI.update({
      id: mapping.menuId,
      perm: mapping.apiUrl || "", // 多个URL用逗号分隔
      remark: newVersion, // 更新版本号
    });
  }
  
  // 6. 刷新菜单列表
  await handleQuery();
}
```

### 4.2 新增版本流程扩展

**当前流程**（仅创建菜单映射）：
1. 获取当前版本的所有菜单映射
2. 为所有菜单创建新版本映射

**扩展后流程**（同时创建菜单和按钮权限映射）：
1. 获取当前版本的所有菜单映射（type=0,1）
2. 获取当前版本的所有按钮权限映射（type=2）
3. 为所有菜单创建新版本映射（组件路径相同）
4. 为所有按钮权限创建新版本映射（接口URL相同）

**代码逻辑**：
```typescript
async function handleAddVersion(isMinor: boolean) {
  const currentVersion = await TenantAPI.getCurrentTenantMenuVersion();
  const newVersion = isMinor 
    ? getNextMinorVersion(currentVersion)
    : getNextMajorVersion(currentVersion);
  
  // 1. 获取当前版本的所有映射（菜单+按钮权限）
  const currentMappings = await VersionMappingAPI.getMappingsByVersion(currentVersion);
  
  // 2. 为所有映射创建新版本（组件路径/接口URL相同）
  const newMappings = currentMappings.map(m => ({
    ...m,
    version: newVersion,
    id: undefined, // 新创建
  }));
  
  await VersionMappingAPI.batchCreate(newMappings);
  
  // 3. 刷新版本配置对话框
  loadVersionMappings();
  emit("versionCreated", newVersion);
}
```

### 4.3 删除版本流程扩展

**当前流程**（仅删除菜单映射）：
1. 删除该版本所有菜单的映射

**扩展后流程**（同时删除菜单和按钮权限映射）：
1. 删除该版本所有菜单的映射（type=0,1）
2. 删除该版本所有按钮权限的映射（type=2）

**代码逻辑**：
```typescript
async function handleDeleteVersion(version: string) {
  // 1. 检查版本数量
  const allVersions = await VersionMappingAPI.getAllVersions();
  if (allVersions.length <= 1) {
    ElMessageBox.alert("当前只有1个版本，删除后将无法使用，禁止删除", "警告");
    return;
  }
  
  // 2. 确认删除（显示该版本的所有菜单和按钮权限）
  const mappings = await VersionMappingAPI.getMappingsByVersion(version);
  const menuCount = mappings.filter(m => m.type !== 2).length;
  const buttonCount = mappings.filter(m => m.type === 2).length;
  
  await ElMessageBox.confirm(
    `确定要删除版本 ${version} 吗？\n将删除 ${menuCount} 个菜单映射和 ${buttonCount} 个按钮权限映射。`,
    "确认删除"
  );
  
  // 3. 删除版本（自动删除该版本的所有映射，包括菜单和按钮权限）
  await VersionMappingAPI.deleteVersion(version);
  
  // 4. 自动切换版本
  const nextVersion = getNextVersionAfterDelete(version, allVersions);
  await handleVersionChange(nextVersion);
}
```

### 4.4 编辑接口URL流程

**触发**：用户在版本配置对话框中编辑按钮权限的接口URL

**流程**：
1. 用户点击按钮权限行的"编辑"按钮
2. 该行进入编辑状态，显示输入框（接口URL）
3. 用户修改接口URL
4. 用户点击"保存"按钮
5. 调用 `VersionMappingAPI.updateApiUrl(menuId, version, apiUrl)`
6. 更新版本映射表
7. 如果当前版本是租户使用的版本，同时更新菜单表的 `perm` 字段

**代码逻辑**：
```typescript
async function handleSaveRow(row: VersionMappingTableItem, index: number) {
  if (row.type === 2) {
    // 按钮权限：更新接口URL
    await VersionMappingAPI.updateApiUrl(row.menuId, row.version, row.apiUrl!);
    
    // 如果当前版本是租户使用的版本，同步更新菜单表
    const currentVersion = await TenantAPI.getCurrentTenantMenuVersion();
    if (row.version === currentVersion) {
      await MenuAPI.update({
        id: row.menuId,
        perm: row.apiUrl,
      });
    }
  } else {
    // 菜单：更新组件路径（现有逻辑）
    await VersionMappingAPI.updateComponentPath(row.menuId, row.version, row.componentPath!);
  }
  
  row.editing = false;
  showNotification("保存成功", { type: "success" });
}
```

## 五、API 设计

### 5.1 版本映射 API 扩展

**新增方法**：
```typescript
const VersionMappingAPI = {
  // ... 现有方法 ...
  
  /**
   * 根据父菜单ID查询按钮权限的版本映射
   * @param parentId 父菜单ID
   * @returns 按钮权限版本映射列表
   */
  getByParentId(parentId: string): Promise<VersionMappingTableItem[]>;
  
  /**
   * 更新指定按钮权限指定版本的接口URL
   * @param menuId 按钮权限ID
   * @param version 版本号
   * @param apiUrl 接口URL
   * @returns 更新结果
   */
  updateApiUrl(menuId: string, version: string, apiUrl: string): Promise<void>;
};
```

**扩展现有方法**：
```typescript
/**
 * 获取指定版本的所有菜单映射（包括菜单和按钮权限）
 * @param version 版本号
 * @returns 版本映射列表（菜单+按钮权限）
 */
getMappingsByVersion(version: string): Promise<VersionMappingTableItem[]>;
```

### 5.2 菜单 API 扩展

**无需新增方法**，使用现有的 `MenuAPI.update` 方法更新按钮权限的 `perm` 字段。

## 六、Mock 数据设计

### 6.1 版本映射表 Mock 数据扩展

**要求**：
- 为所有菜单创建版本1.0 ~ 版本10.0的映射（type=0,1）
- 为所有按钮权限创建版本1.0 ~ 版本10.0的映射（type=2）
- 按钮权限的版本映射必须设置 `parentId` 字段

**示例数据**：
```typescript
const versionMappingTable: VersionMappingTableItem[] = [
  // 用户管理（menuId: 2）- 菜单版本映射
  {
    id: "vm_2_1.0",
    menuId: "2",
    menuName: "用户管理",
    version: "版本1.0",
    componentPath: "system/user/v1.0/index",
    type: 1,
  },
  // ... 版本2.0 ~ 版本10.0
  
  // 新增用户按钮（menuId: 201）- 按钮权限版本映射
  {
    id: "vm_201_1.0",
    menuId: "201",
    menuName: "新增用户",
    version: "版本1.0",
    apiUrl: "system/user/add,system/user/create", // 多个URL用逗号分隔
    type: 2,
    parentId: "2", // 所属菜单：用户管理
  },
  {
    id: "vm_201_2.0",
    menuId: "201",
    menuName: "新增用户",
    version: "版本2.0",
    apiUrl: "system/user/v2/add,system/user/v2/create", // 版本2.0的接口URL不同
    type: 2,
    parentId: "2",
  },
  // ... 版本3.0 ~ 版本10.0
  
  // 所有其他按钮权限都需要创建版本1.0 ~ 版本10.0的映射
];
```

### 6.2 按钮权限识别

**如何识别按钮权限**：
- 菜单表中 `type=2` 的菜单项就是按钮权限
- 按钮权限的 `parentId` 指向所属菜单
- 按钮权限的 `perm` 字段存储接口URL

**Mock 数据生成逻辑**：
```typescript
function generateButtonPermissionVersions(buttonPermissions: MenuVO[]) {
  const mappings: VersionMappingTableItem[] = [];
  
  for (const button of buttonPermissions) {
    // 为每个按钮权限创建版本1.0 ~ 版本10.0的映射
    for (let major = 1; major <= 10; major++) {
      const version = `版本${major}.0`;
      mappings.push({
        id: `vm_${button.id}_${major}.0`,
        menuId: button.id!,
        menuName: button.name!,
        version: version,
        apiUrl: button.perm || `system/button/${button.id}/v${major}/action`, // 默认接口URL（多个URL用逗号分隔）
        type: 2,
        parentId: button.parentId,
      });
    }
  }
  
  return mappings;
}
```

## 七、数据一致性保证

### 7.1 版本切换时的数据同步

**问题**：版本切换时，需要同时更新菜单表的 `component` 和 `perm` 字段

**解决方案**：
1. 版本切换时，批量更新所有菜单和按钮权限
2. 使用事务确保数据一致性（后端实现）
3. 前端显示加载状态，等待所有更新完成

### 7.2 编辑时的数据同步

**问题**：在版本配置对话框中编辑接口URL后，如果当前版本是租户使用的版本，需要同步更新菜单表

**解决方案**：
1. 保存时检查当前版本是否是租户使用的版本
2. 如果是，同时更新版本映射表和菜单表
3. 如果不是，只更新版本映射表

## 八、关键实现细节

### 8.1 版本配置对话框表格列

**动态列显示**：
- 菜单类型：显示"组件路径"列，隐藏"接口URL"列
- 按钮类型：显示"接口URL"列，隐藏"组件路径"列
- 或者：使用同一列，根据类型显示不同的标题和内容

**推荐方案**：使用同一列，根据类型动态显示：
```vue
<el-table-column label="组件路径/接口URL" min-width="300">
  <template #default="{ row }">
    <el-input
      v-if="row.editing && row.type === 1"
      v-model="row.componentPath"
      placeholder="请输入组件路径，如：system/user/v1.0/index"
    />
    <el-input
      v-if="row.editing && row.type === 2"
      v-model="row.apiUrl"
      placeholder="请输入接口URL，多个用逗号分隔，如：system/user/add,system/user/create"
    />
    <span v-else>
      {{ row.type === 2 ? row.apiUrl : row.componentPath }}
    </span>
  </template>
</el-table-column>
```

**注意**：
- 按钮权限的接口URL输入框提示：多个URL用逗号分隔
- 保存时验证格式：确保是有效的URL格式（可选）

### 8.2 按钮权限查询优化

**问题**：如何高效查询某个菜单下的所有按钮权限？

**解决方案**：
1. 在版本映射表中添加 `parentId` 字段（已设计）
2. 使用 `getByParentId(parentId)` 方法查询
3. 或者：在 `getMappingsByVersion` 中同时返回菜单和按钮权限，前端过滤

### 8.3 版本切换性能优化

**问题**：如果按钮权限很多，版本切换时批量更新可能很慢

**解决方案**：
1. 使用批量更新API（`MenuAPI.batchUpdate`）
2. 显示加载进度条
3. 异步更新，不阻塞UI

## 九、实施计划

### 9.1 第一阶段：数据结构扩展

1. 更新 `VersionMappingTableItem` 接口：
   - `componentPath` 改为可选
   - 新增 `apiUrl` 字段（可选）
   - 新增 `parentId` 字段（可选）
2. 更新版本映射 API：
   - 新增 `getByParentId` 方法
   - 新增 `updateApiUrl` 方法
   - 扩展 `getMappingsByVersion` 返回按钮权限映射

### 9.2 第二阶段：Mock 数据更新

1. 更新版本映射表 Mock 数据：
   - 为所有按钮权限创建版本1.0 ~ 版本10.0的映射
   - 设置 `parentId` 字段
   - 设置 `apiUrl` 字段
2. 更新 Mock API 实现：
   - 实现 `getByParentId` 方法
   - 实现 `updateApiUrl` 方法
   - 扩展 `getMappingsByVersion` 方法

### 9.3 第三阶段：UI 扩展

1. 更新版本配置对话框：
   - 加载按钮权限的版本映射
   - 表格显示菜单和按钮权限
   - 支持编辑按钮权限的接口URL
2. 更新版本切换逻辑：
   - 同时更新菜单的 `component` 和按钮权限的 `perm` 字段
   - 刷新菜单列表显示

### 9.4 第四阶段：功能测试

1. 测试版本切换功能（菜单+按钮权限）
2. 测试新增版本功能（菜单+按钮权限）
3. 测试删除版本功能（菜单+按钮权限）
4. 测试编辑接口URL功能
5. 测试数据一致性

## 十、注意事项

1. **字段使用规则**：
   - 菜单（type=0,1）：只使用 `componentPath`，不使用 `apiUrl`
   - 按钮权限（type=2）：只使用 `apiUrl`，不使用 `componentPath`，必须设置 `parentId`
   - 接口URL格式：多个URL用逗号分隔（如 `"system/user/add,system/user/update"`）

2. **数据展示方式**：
   - 版本配置对话框采用平铺显示：菜单和按钮权限混在一起，按版本号排序
   - 排序规则：先按版本号升序，相同版本号时菜单在前，按钮权限在后

2. **数据一致性**：
   - 版本切换时，确保菜单表和版本映射表的数据一致
   - 编辑接口URL时，如果当前版本是租户使用的版本，需要同步更新菜单表

3. **性能优化**：
   - 按钮权限可能很多，批量更新时使用批量API
   - 显示加载状态，提升用户体验

4. **向后兼容**：
   - 现有的菜单版本映射不受影响
   - 新增的按钮权限版本映射是扩展功能

---

**设计完成日期**：2024-12-19  
**设计状态**：待实施  
**设计版本**：v1.0（按钮权限版本化扩展）
