# 菜单版本映射表设计方案（独立表结构）

## 一、设计思路

### 1.1 核心思想
- **去掉菜单的 `versionMap` 属性**：不再在菜单表中存储版本映射
- **独立的版本映射表**：使用扁平化的菜单结构存储版本映射关系
- **菜单只存储当前版本**：每个菜单只存储自己的 `remark`（版本号）和 `component`（组件路径）
- **条件查询**：通过查询版本映射表获取版本信息

### 1.2 优势
1. **数据清晰**：版本映射和菜单数据分离，职责明确
2. **查询高效**：通过条件查询快速获取版本信息
3. **维护简单**：版本映射独立管理，不影响菜单结构
4. **扩展性强**：支持复杂的版本查询和统计

## 二、数据结构设计

### 2.1 版本映射表结构

#### 表结构定义
```typescript
/**
 * 版本映射表项（扁平化菜单结构）
 */
interface VersionMappingTableItem {
  /** 主键ID */
  id?: string;
  /** 菜单ID（关联菜单表） */
  menuId: string;
  /** 菜单名称（冗余字段，便于查询） */
  menuName: string;
  /** 父菜单ID（用于构建层级关系） */
  parentId?: string;
  /** 版本号 */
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

#### 存储示例
```json
[
  {
    "id": "1",
    "menuId": "605",
    "menuName": "角色管理",
    "parentId": "603",
    "version": "版本1",
    "componentPath": "business/manage/role/v1/index",
    "type": 1
  },
  {
    "id": "2",
    "menuId": "605",
    "menuName": "角色管理",
    "parentId": "603",
    "version": "版本2",
    "componentPath": "business/manage/role/v2/index",
    "type": 1
  },
  {
    "id": "3",
    "menuId": "604",
    "menuName": "用户管理",
    "parentId": "603",
    "version": "版本1",
    "componentPath": "business/manage/user/v1/index",
    "type": 1
  }
]
```

### 2.2 菜单表结构（简化）

#### 菜单表字段
```typescript
interface Menu {
  id: string;
  name: string;
  parentId?: string;
  type: number;
  routePath: string;
  component?: string;      // 当前版本对应的组件路径
  remark?: string;         // 当前选中的版本号
  // 不再需要 versionMap 字段
}
```

### 2.3 父子菜单版本关联

#### 存储方式
每个菜单及其子菜单的版本映射都存储在版本映射表中，通过 `menuId` 和 `parentId` 关联：

```
版本映射表（扁平化）
├─ 工商管理（menuId: 603, version: 版本1, componentPath: ...）
├─ 工商管理（menuId: 603, version: 版本2, componentPath: ...）
├─ 工商管理（menuId: 603, version: 版本3, componentPath: ...）
├─ 用户管理（menuId: 604, parentId: 603, version: 版本1, componentPath: ...）
├─ 用户管理（menuId: 604, parentId: 603, version: 版本2, componentPath: ...）
├─ 角色管理（menuId: 605, parentId: 603, version: 版本1, componentPath: ...）
└─ 角色管理（menuId: 605, parentId: 603, version: 版本2, componentPath: ...）
```

## 三、功能设计

### 3.1 查询版本映射

#### 查询单个菜单的所有版本
```typescript
/**
 * 查询菜单的所有版本
 */
function getMenuVersions(menuId: string): VersionMappingTableItem[] {
  return versionMappingTable.filter(item => item.menuId === menuId);
}
```

#### 查询菜单的特定版本
```typescript
/**
 * 查询菜单的特定版本
 */
function getMenuVersion(
  menuId: string,
  version: string
): VersionMappingTableItem | undefined {
  return versionMappingTable.find(
    item => item.menuId === menuId && item.version === version
  );
}
```

#### 查询父菜单版本下的所有子菜单版本
```typescript
/**
 * 查询父菜单版本下的所有子菜单版本
 */
function getChildrenVersionsByParentVersion(
  parentMenuId: string,
  parentVersion: string
): VersionMappingTableItem[] {
  // 先找到父菜单的版本映射
  const parentVersionItem = getMenuVersion(parentMenuId, parentVersion);
  if (!parentVersionItem) return [];
  
  // 查询该父菜单下的所有子菜单
  const childrenMenus = menuTable.filter(m => m.parentId === parentMenuId);
  
  // 查询这些子菜单在该父版本下的版本映射
  // 这里需要根据业务逻辑确定：子菜单版本是否与父菜单版本关联
  return versionMappingTable.filter(
    item => 
      childrenMenus.some(m => m.id === item.menuId) &&
      // 可以根据需要添加其他条件
  );
}
```

### 3.2 菜单表单下拉框查询

#### 实现逻辑
```typescript
/**
 * 获取菜单的版本选项（用于下拉框）
 */
function getMenuVersionOptions(menuId: string): string[] {
  const versions = getMenuVersions(menuId);
  return versions.map(v => v.version).filter((v, i, arr) => arr.indexOf(v) === i);
}
```

### 3.3 修改版本

#### 流程描述
1. 修改菜单的 `remark` 和 `component`
2. 更新版本映射表中对应记录的 `componentPath`（如果需要）

#### 实现逻辑
```typescript
/**
 * 修改菜单版本
 */
async function updateMenuVersion(
  menuId: string,
  newVersion: string
): Promise<void> {
  // 1. 从版本映射表查询新版本的组件路径
  const versionMapping = getMenuVersion(menuId, newVersion);
  if (!versionMapping) {
    throw new Error(`菜单 ${menuId} 不存在版本 ${newVersion}`);
  }
  
  // 2. 更新菜单表
  await updateMenu(menuId, {
    remark: newVersion,
    component: versionMapping.componentPath,
  });
  
  // 3. 如果需要，更新版本映射表（例如组件路径变更）
  // await updateVersionMapping(menuId, newVersion, { ... });
}
```

### 3.4 创建/更新版本

#### 流程描述
1. 先将版本映射表中当前版本的非顶部菜单的祖先菜单信息拷贝一份
2. 修改版本信息（版本号、组件路径等）
3. 最后修改菜单表中的版本信息

#### 实现逻辑
```typescript
/**
 * 创建新版本（基于当前版本）
 */
async function createNewVersion(
  menuId: string,
  newVersion: string,
  newComponentPath: string
): Promise<void> {
  const menu = getMenuById(menuId);
  if (!menu) return;
  
  // 1. 获取当前版本
  const currentVersion = menu.remark;
  if (!currentVersion) {
    // 如果没有当前版本，直接创建新版本映射
    await createVersionMapping({
      menuId,
      menuName: menu.name,
      parentId: menu.parentId,
      version: newVersion,
      componentPath: newComponentPath,
      type: menu.type,
    });
    return;
  }
  
  // 2. 拷贝非顶部菜单的祖先菜单版本映射
  if (menu.parentId && menu.parentId !== "0") {
    await copyAncestorVersions(menu.parentId, currentVersion, newVersion);
  }
  
  // 3. 创建新版本映射
  await createVersionMapping({
    menuId,
    menuName: menu.name,
    parentId: menu.parentId,
    version: newVersion,
    componentPath: newComponentPath,
    type: menu.type,
  });
  
  // 4. 更新菜单表
  await updateMenu(menuId, {
    remark: newVersion,
    component: newComponentPath,
  });
}

/**
 * 拷贝祖先菜单的版本映射
 */
async function copyAncestorVersions(
  parentMenuId: string,
  baseVersion: string,
  newVersion: string
): Promise<void> {
  const parentMenu = getMenuById(parentMenuId);
  if (!parentMenu) return;
  
  // 1. 获取父菜单当前版本的版本映射
  const parentVersionMapping = getMenuVersion(parentMenuId, baseVersion);
  if (!parentVersionMapping) return;
  
  // 2. 创建父菜单的新版本映射（基于当前版本）
  await createVersionMapping({
    menuId: parentMenuId,
    menuName: parentMenu.name,
    parentId: parentMenu.parentId,
    version: newVersion,
    componentPath: parentVersionMapping.componentPath, // 可以修改
    type: parentMenu.type,
  });
  
  // 3. 递归处理祖先菜单
  if (parentMenu.parentId && parentMenu.parentId !== "0") {
    await copyAncestorVersions(parentMenu.parentId, baseVersion, newVersion);
  }
}
```

### 3.5 修改版本时的父菜单提示

#### 实现逻辑
```typescript
/**
 * 修改版本（带父菜单提示）
 */
async function modifyVersionWithParentPrompt(
  menuId: string,
  newVersion: string,
  newComponentPath: string
): Promise<void> {
  const menu = getMenuById(menuId);
  if (!menu) return;
  
  // 检查是否有非顶部菜单的父菜单
  if (menu.parentId && menu.parentId !== "0") {
    const parentMenu = getMenuById(menu.parentId);
    if (parentMenu && parentMenu.remark) {
      // 显示提示模态框
      const choice = await showParentVersionPromptDialog({
        currentMenu: menu,
        parentMenu: parentMenu,
      });
      
      if (choice === "update") {
        // 更新版本：拷贝祖先菜单，创建新版本
        await createNewVersion(menuId, newVersion, newComponentPath);
      } else if (choice === "modify") {
        // 修改版本：在当前父菜单版本基础上修改
        await modifyVersionInCurrentParent(
          menu.parentId,
          menuId,
          newVersion,
          newComponentPath
        );
      }
      return;
    }
  }
  
  // 没有父菜单或父菜单没有版本，直接修改
  await modifyVersion(menuId, newVersion, newComponentPath);
}

/**
 * 在当前父菜单版本基础上修改
 */
async function modifyVersionInCurrentParent(
  parentMenuId: string,
  childMenuId: string,
  newVersion: string,
  newComponentPath: string
): Promise<void> {
  const parentMenu = getMenuById(parentMenuId);
  if (!parentMenu || !parentMenu.remark) return;
  
  // 1. 更新或创建子菜单的版本映射
  const existingMapping = getMenuVersion(childMenuId, newVersion);
  if (existingMapping) {
    // 更新现有版本映射
    await updateVersionMapping(childMenuId, newVersion, {
      componentPath: newComponentPath,
    });
  } else {
    // 创建新版本映射
    const childMenu = getMenuById(childMenuId);
    await createVersionMapping({
      menuId: childMenuId,
      menuName: childMenu?.name || "",
      parentId: parentMenuId,
      version: newVersion,
      componentPath: newComponentPath,
      type: childMenu?.type,
    });
  }
  
  // 2. 更新菜单表
  await updateMenu(childMenuId, {
    remark: newVersion,
    component: newComponentPath,
  });
}
```

## 四、API设计（Mock）

### 4.1 版本映射表API

#### 查询API
```typescript
// 查询菜单的所有版本
GET /api/version-mapping/list?menuId=605
Response: VersionMappingTableItem[]

// 查询菜单的特定版本
GET /api/version-mapping/get?menuId=605&version=版本1
Response: VersionMappingTableItem

// 查询父菜单版本下的子菜单版本
GET /api/version-mapping/children?parentMenuId=603&parentVersion=版本2
Response: VersionMappingTableItem[]
```

#### 修改API
```typescript
// 创建版本映射
POST /api/version-mapping/create
Body: VersionMappingTableItem

// 更新版本映射
POST /api/version-mapping/update
Body: { id: string, ...VersionMappingTableItem }

// 删除版本映射
POST /api/version-mapping/delete
Body: { ids: string[] }
```

### 4.2 菜单API（简化）

#### 菜单表不再需要 versionMap 字段
```typescript
// 创建菜单
POST /api/menu/create
Body: {
  // ... 其他字段
  remark?: string,      // 当前版本号
  component?: string,   // 当前组件路径
  // 不再需要 versionMap
}

// 更新菜单
POST /api/menu/update
Body: {
  // ... 其他字段
  remark?: string,
  component?: string,
  // 不再需要 versionMap
}
```

## 五、界面设计

### 5.1 菜单表单下拉框

#### 数据加载
```typescript
// 在菜单表单中加载版本选项
const remarkOptions = computed(() => {
  if (!formData.value.id) return [];
  
  // 从版本映射表查询
  return getMenuVersionOptions(formData.value.id);
});
```

### 5.2 版本配置对话框

#### 数据加载
```typescript
// 打开版本配置对话框时
function handleOpenVersionConfigDialog(row: MenuVO) {
  // 从版本映射表查询该菜单的所有版本
  const versions = await getMenuVersions(row.id);
  versionConfigDialog.versionMappings = versions;
}
```

## 六、数据同步机制

### 6.1 版本切换时的同步

#### 同步规则
1. **菜单表更新**：更新 `remark` 和 `component`
2. **版本映射表查询**：从版本映射表获取新版本的组件路径
3. **子菜单同步**：如果父菜单版本切换，需要同步子菜单版本（根据业务规则）

### 6.2 创建版本时的同步

#### 同步规则
1. **拷贝祖先菜单版本**：如果存在非顶部父菜单，拷贝其版本映射
2. **创建新版本映射**：在版本映射表中创建新记录
3. **更新菜单表**：更新菜单的 `remark` 和 `component`

## 七、实施步骤

### 7.1 第一阶段：数据结构调整
1. 移除菜单表的 `versionMap` 字段
2. 创建版本映射表的数据结构
3. 创建版本映射表的 Mock API

### 7.2 第二阶段：查询功能实现
1. 实现版本映射表的查询功能
2. 修改菜单表单，从版本映射表查询版本选项
3. 修改版本配置对话框，从版本映射表加载数据

### 7.3 第三阶段：修改功能实现
1. 实现版本修改功能
2. 实现版本创建功能（包含祖先菜单拷贝）
3. 实现父菜单版本提示功能

### 7.4 第四阶段：数据迁移和测试
1. 将现有 `versionMap` 数据迁移到版本映射表
2. 测试各种场景
3. 优化查询性能

## 八、关键优势总结

### 8.1 数据清晰
- 版本映射独立存储，职责明确
- 菜单表结构简化，只存储当前版本信息

### 8.2 查询高效
- 通过条件查询快速获取版本信息
- 支持复杂的版本查询和统计

### 8.3 维护简单
- 版本映射独立管理，不影响菜单结构
- 支持批量操作和版本迁移

### 8.4 扩展性强
- 支持版本历史记录
- 支持版本对比和回滚
- 支持版本使用统计

## 九、注意事项

1. **数据一致性**：确保菜单表和版本映射表的数据一致
2. **查询性能**：版本映射表可能很大，需要优化查询性能
3. **数据迁移**：需要将现有的 `versionMap` 数据迁移到版本映射表
4. **向后兼容**：确保现有功能不受影响

---

**设计完成日期**：2024-12-19  
**设计状态**：待实施
