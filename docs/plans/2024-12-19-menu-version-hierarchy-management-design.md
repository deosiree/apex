# 菜单版本化组件管理 - 父子版本关联设计方案

## 一、需求概述

### 1.1 业务场景
- **租户A**：工商-工商管理（版本1），用户管理（版本1）
- **租户B**：工商-工商管理（版本2），用户管理（版本1）
- **平台租户**：工商-工商管理（版本3），用户管理（版本2）

### 1.2 核心需求
1. 版本映射表需要记录其 children（子菜单/子目录）
2. 新建版本时，将当前版本的 children 拷贝到新版本下
3. 切换版本时，根据修改后的版本修改当前菜单管理中的显示
4. 修改版本时，如果有非顶部菜单的父菜单，需要弹窗提示用户选择：
   - **更新版本**：拷贝父菜单的版本，在父菜单新版本基础上修改
   - **修改版本**：在当前父菜单版本基础上修改子菜单

## 二、数据结构设计

### 2.1 版本映射数据结构扩展

#### 当前结构（需要扩展）
```typescript
interface VersionMappingItem {
  remark: string;              // 版本号
  componentPath: string;       // 组件路径
}
```

#### 扩展后结构
```typescript
/**
 * 版本映射项（包含子菜单）
 */
interface VersionMappingItem {
  /** 版本号（备注），如"版本1"、"版本2" */
  remark: string;
  /** 组件路径，如"system/user/v1/index" */
  componentPath: string;
  /** 子菜单/子目录的版本映射（可选） */
  children?: VersionMappingItem[];
}
```

#### 完整菜单版本映射结构
```typescript
/**
 * 菜单版本映射（完整结构）
 */
interface MenuVersionMapping {
  /** 菜单ID */
  menuId: string;
  /** 菜单名称 */
  menuName: string;
  /** 当前选中的版本 */
  currentVersion?: string;
  /** 版本映射列表 */
  versions: VersionMappingItem[];
}
```

### 2.2 数据存储方式

#### 菜单表字段
- `remark`：当前选中的版本号（字符串）
- `component`：当前版本对应的组件路径（字符串）
- `versionMap`：版本映射表（JSON字符串），存储为 `VersionMappingItem[]`

#### 存储格式示例
```json
{
  "remark": "版本1",
  "component": "business/manage/v1/index",
  "versionMap": [
    {
      "remark": "版本1",
      "componentPath": "business/manage/v1/index",
      "children": [
        {
          "remark": "版本1",
          "componentPath": "business/manage/user/v1/index"
        }
      ]
    },
    {
      "remark": "版本2",
      "componentPath": "business/manage/v2/index",
      "children": [
        {
          "remark": "版本1",
          "componentPath": "business/manage/user/v1/index"
        }
      ]
    }
  ]
}
```

## 三、功能设计

### 3.1 版本映射表结构（树形）

#### 版本映射表层级关系
```
版本映射表（父菜单）
  ├─ 版本1
  │   ├─ componentPath: "business/manage/v1/index"
  │   └─ children: [
  │       ├─ 用户管理（版本1）
  │       │   └─ componentPath: "business/manage/user/v1/index"
  │       └─ 角色管理（版本1）
  │           └─ componentPath: "business/manage/role/v1/index"
  │   ]
  ├─ 版本2
  │   ├─ componentPath: "business/manage/v2/index"
  │   └─ children: [
  │       ├─ 用户管理（版本1）
  │       │   └─ componentPath: "business/manage/user/v1/index"
  │       └─ 角色管理（版本2）
  │           └─ componentPath: "business/manage/role/v2/index"
  │   ]
  └─ 版本3
      ├─ componentPath: "business/manage/v3/index"
      └─ children: [
          ├─ 用户管理（版本2）
          │   └─ componentPath: "business/manage/user/v2/index"
          └─ 角色管理（版本2")
              └─ componentPath: "business/manage/role/v2/index"
      ]
```

### 3.2 新建版本功能

#### 功能描述
当用户点击"新增版本"时，系统应该：
1. 复制当前选中版本的所有数据（包括 children）
2. 创建新版本条目
3. 允许用户修改新版本的组件路径和子菜单版本

#### 实现逻辑
```typescript
/**
 * 新建版本（基于当前版本）
 */
function createNewVersion(baseVersion: VersionMappingItem): VersionMappingItem {
  // 深拷贝当前版本
  const newVersion: VersionMappingItem = {
    remark: `版本${getNextVersionNumber()}`, // 自动生成版本号
    componentPath: baseVersion.componentPath,
    children: baseVersion.children ? deepClone(baseVersion.children) : undefined,
  };
  return newVersion;
}
```

### 3.3 版本切换功能

#### 功能描述
当用户在菜单表单中选择不同的版本时：
1. 更新当前菜单的 `remark` 和 `component`
2. 如果该版本有 children，需要同步更新子菜单的版本信息
3. 更新菜单管理列表的显示

#### 实现逻辑
```typescript
/**
 * 切换版本
 */
function switchVersion(
  menuId: string,
  newVersion: string,
  versionMap: VersionMappingItem[]
): void {
  // 1. 查找新版本
  const version = versionMap.find(v => v.remark === newVersion);
  if (!version) return;
  
  // 2. 更新当前菜单
  updateMenu(menuId, {
    remark: newVersion,
    component: version.componentPath,
  });
  
  // 3. 如果有子菜单，递归更新子菜单版本
  if (version.children && version.children.length > 0) {
    updateChildrenVersions(menuId, version.children);
  }
}
```

### 3.4 修改版本时的父菜单提示

#### 场景分析
当用户修改子菜单的版本时：
- 如果子菜单有父菜单（且父菜单不是顶级菜单）
- 需要提示用户选择处理方式

#### 提示模态框设计

**模态框标题**：`版本修改提示`

**提示内容**：
```
当前菜单【用户管理】的父菜单【工商管理】当前版本为【版本2】。

请选择处理方式：
1. 更新版本：将父菜单【工商管理】更新为新版本，并在新版本基础上修改当前菜单
2. 修改版本：在父菜单【工商管理】的当前版本（版本2）基础上修改当前菜单
```

**按钮**：
- **更新版本**：创建父菜单新版本，并在新版本基础上修改
- **修改版本**：在当前父菜单版本基础上修改
- **取消**：取消操作

#### 实现逻辑

```typescript
/**
 * 检查是否需要父菜单版本提示
 */
function checkParentVersionPrompt(
  menuId: string,
  parentId: string
): boolean {
  // 检查是否有非顶级菜单的父菜单
  if (!parentId || parentId === "0") {
    return false; // 顶级菜单，不需要提示
  }
  
  const parentMenu = findMenuById(parentId);
  if (!parentMenu || !parentMenu.versionMap) {
    return false; // 父菜单没有版本映射，不需要提示
  }
  
  return true; // 需要提示
}

/**
 * 处理版本修改（带父菜单提示）
 */
async function handleVersionModifyWithPrompt(
  menuId: string,
  newVersion: string
): Promise<void> {
  const menu = findMenuById(menuId);
  if (!menu || !menu.parentId || menu.parentId === "0") {
    // 顶级菜单，直接修改
    await modifyVersion(menuId, newVersion);
    return;
  }
  
  // 检查父菜单
  const parentMenu = findMenuById(menu.parentId);
  if (!parentMenu || !parentMenu.versionMap) {
    // 父菜单没有版本映射，直接修改
    await modifyVersion(menuId, newVersion);
    return;
  }
  
  // 显示提示模态框
  const choice = await showParentVersionPromptDialog({
    currentMenu: menu,
    parentMenu: parentMenu,
  });
  
  if (choice === "update") {
    // 更新版本：创建父菜单新版本
    await updateParentVersionAndModify(menu.parentId, menuId, newVersion);
  } else if (choice === "modify") {
    // 修改版本：在当前父菜单版本基础上修改
    await modifyVersionInCurrentParent(menu.parentId, menuId, newVersion);
  }
}
```

### 3.5 更新版本流程

#### 流程描述
当用户选择"更新版本"时：
1. 获取父菜单的当前版本
2. 创建父菜单的新版本（基于当前版本）
3. 在新版本的 children 中添加/更新当前子菜单的版本
4. 更新父菜单的当前版本为新版本
5. 更新子菜单的版本信息

#### 实现逻辑
```typescript
/**
 * 更新父菜单版本并修改子菜单
 */
async function updateParentVersionAndModify(
  parentMenuId: string,
  childMenuId: string,
  newChildVersion: string
): Promise<void> {
  const parentMenu = findMenuById(parentMenuId);
  const childMenu = findMenuById(childMenuId);
  
  if (!parentMenu || !childMenu) return;
  
  // 1. 获取父菜单当前版本
  const currentParentVersion = parentMenu.remark;
  const parentVersionMap = parseVersionMap(parentMenu.versionMap);
  const currentVersionItem = parentVersionMap.find(
    v => v.remark === currentParentVersion
  );
  
  if (!currentVersionItem) return;
  
  // 2. 创建父菜单新版本（基于当前版本）
  const newParentVersion = createNewVersion(currentVersionItem);
  
  // 3. 在新版本的 children 中更新子菜单版本
  if (!newParentVersion.children) {
    newParentVersion.children = [];
  }
  
  // 查找或创建子菜单的版本映射
  const childVersionIndex = newParentVersion.children.findIndex(
    c => c.menuId === childMenuId
  );
  
  if (childVersionIndex >= 0) {
    // 更新现有子菜单版本
    newParentVersion.children[childVersionIndex].remark = newChildVersion;
    newParentVersion.children[childVersionIndex].componentPath = 
      getComponentPathByVersion(childMenuId, newChildVersion);
  } else {
    // 添加新的子菜单版本映射
    newParentVersion.children.push({
      menuId: childMenuId,
      remark: newChildVersion,
      componentPath: getComponentPathByVersion(childMenuId, newChildVersion),
    });
  }
  
  // 4. 更新父菜单的版本映射表
  parentVersionMap.push(newParentVersion);
  await updateMenu(parentMenuId, {
    versionMap: JSON.stringify(parentVersionMap),
    remark: newParentVersion.remark,
    component: newParentVersion.componentPath,
  });
  
  // 5. 更新子菜单的版本信息
  await updateMenu(childMenuId, {
    remark: newChildVersion,
    component: getComponentPathByVersion(childMenuId, newChildVersion),
  });
}
```

### 3.6 修改版本流程

#### 流程描述
当用户选择"修改版本"时：
1. 获取父菜单的当前版本
2. 在父菜单当前版本的 children 中更新子菜单的版本
3. 更新子菜单的版本信息

#### 实现逻辑
```typescript
/**
 * 在当前父菜单版本基础上修改子菜单版本
 */
async function modifyVersionInCurrentParent(
  parentMenuId: string,
  childMenuId: string,
  newChildVersion: string
): Promise<void> {
  const parentMenu = findMenuById(parentMenuId);
  const childMenu = findMenuById(childMenuId);
  
  if (!parentMenu || !childMenu) return;
  
  // 1. 获取父菜单当前版本
  const currentParentVersion = parentMenu.remark;
  const parentVersionMap = parseVersionMap(parentMenu.versionMap);
  const currentVersionItem = parentVersionMap.find(
    v => v.remark === currentParentVersion
  );
  
  if (!currentVersionItem) return;
  
  // 2. 在当前版本的 children 中更新子菜单版本
  if (!currentVersionItem.children) {
    currentVersionItem.children = [];
  }
  
  const childVersionIndex = currentVersionItem.children.findIndex(
    c => c.menuId === childMenuId
  );
  
  if (childVersionIndex >= 0) {
    // 更新现有子菜单版本
    currentVersionItem.children[childVersionIndex].remark = newChildVersion;
    currentVersionItem.children[childVersionIndex].componentPath = 
      getComponentPathByVersion(childMenuId, newChildVersion);
  } else {
    // 添加新的子菜单版本映射
    currentVersionItem.children.push({
      menuId: childMenuId,
      remark: newChildVersion,
      componentPath: getComponentPathByVersion(childMenuId, newChildVersion),
    });
  }
  
  // 3. 更新父菜单的版本映射表
  await updateMenu(parentMenuId, {
    versionMap: JSON.stringify(parentVersionMap),
  });
  
  // 4. 更新子菜单的版本信息
  await updateMenu(childMenuId, {
    remark: newChildVersion,
    component: getComponentPathByVersion(childMenuId, newChildVersion),
  });
}
```

## 四、界面设计

### 4.1 版本配置对话框（扩展）

#### 表格结构
```
版本配置对话框
├─ 版本列表（表格）
│   ├─ 版本号
│   ├─ 组件路径
│   ├─ 展开/折叠按钮（如果有子菜单）
│   └─ 操作（编辑、删除）
│
└─ 子菜单版本（可展开）
    ├─ 用户管理（版本1）
    ├─ 角色管理（版本2）
    └─ ...
```

#### 表格列设计
- **版本号**：可编辑
- **组件路径**：可编辑
- **子菜单**：展开/折叠按钮，点击后显示子菜单版本列表
- **操作**：编辑、删除

#### 子菜单版本显示
当展开某个版本时，显示该版本下的子菜单版本映射：
- 子菜单名称
- 子菜单版本号
- 子菜单组件路径
- 操作（编辑、删除）

### 4.2 父菜单版本提示模态框

#### 模态框布局
```
标题：版本修改提示

内容：
┌─────────────────────────────────────┐
│ 当前菜单【用户管理】的父菜单         │
│ 【工商管理】当前版本为【版本2】。   │
│                                     │
│ 请选择处理方式：                    │
│ 1. 更新版本：将父菜单【工商管理】   │
│    更新为新版本，并在新版本基础上   │
│    修改当前菜单                     │
│ 2. 修改版本：在父菜单【工商管理】   │
│    的当前版本（版本2）基础上修改    │
│    当前菜单                         │
└─────────────────────────────────────┘

按钮：
[更新版本] [修改版本] [取消]
```

## 五、数据同步机制

### 5.1 版本切换时的数据同步

#### 同步规则
1. **父菜单版本切换**：
   - 更新父菜单的 `remark` 和 `component`
   - 如果新版本有 children，同步更新所有子菜单的版本

2. **子菜单版本切换**：
   - 检查是否需要父菜单版本提示
   - 根据用户选择更新父菜单版本或修改当前版本

### 5.2 版本映射表更新

#### 更新时机
1. 新建版本时
2. 修改版本时
3. 删除版本时
4. 切换版本时

#### 更新范围
- 当前菜单的 `versionMap`
- 如果涉及父菜单，更新父菜单的 `versionMap`
- 如果涉及子菜单，更新子菜单的版本信息

## 六、实施步骤

### 6.1 第一阶段：数据结构扩展
1. 扩展 `VersionMappingItem` 接口，添加 `children` 字段
2. 更新数据解析和序列化逻辑
3. 更新 Mock 数据格式

### 6.2 第二阶段：版本配置功能扩展
1. 扩展版本配置对话框，支持显示子菜单版本
2. 实现新建版本时的 children 拷贝
3. 实现版本切换时的数据同步

### 6.3 第三阶段：父菜单版本提示
1. 创建父菜单版本提示模态框组件
2. 实现版本修改时的父菜单检查逻辑
3. 实现"更新版本"和"修改版本"两种处理方式

### 6.4 第四阶段：数据同步和测试
1. 实现版本切换时的数据同步
2. 实现父子菜单版本关联逻辑
3. 测试各种场景

## 七、关键实现细节

### 7.1 版本映射表 children 结构

#### children 中的菜单标识
```typescript
interface ChildVersionMapping {
  /** 子菜单ID（用于标识是哪个子菜单） */
  menuId: string;
  /** 子菜单名称（用于显示） */
  menuName?: string;
  /** 版本号 */
  remark: string;
  /** 组件路径 */
  componentPath: string;
  /** 子菜单的子菜单（递归结构） */
  children?: ChildVersionMapping[];
}
```

### 7.2 版本拷贝逻辑

#### 深拷贝函数
```typescript
function deepCloneVersionMapping(
  version: VersionMappingItem
): VersionMappingItem {
  return {
    remark: version.remark,
    componentPath: version.componentPath,
    children: version.children
      ? version.children.map(child => deepCloneVersionMapping(child))
      : undefined,
  };
}
```

### 7.3 版本查找逻辑

#### 根据菜单ID查找版本
```typescript
function findChildVersionInParent(
  parentVersion: VersionMappingItem,
  childMenuId: string
): ChildVersionMapping | undefined {
  if (!parentVersion.children) return undefined;
  return parentVersion.children.find(c => c.menuId === childMenuId);
}
```

## 八、注意事项

1. **数据一致性**：确保父子菜单的版本映射保持一致
2. **递归处理**：支持多级菜单的版本管理
3. **版本继承**：新建版本时正确拷贝子菜单版本
4. **用户提示**：修改子菜单版本时，明确提示用户选择处理方式
5. **数据迁移**：现有菜单的版本映射需要兼容处理

## 九、后续优化建议

1. **版本对比**：支持对比不同版本的差异
2. **批量操作**：支持批量切换版本
3. **版本历史**：记录版本变更历史
4. **版本回滚**：支持回滚到之前的版本

---

**设计完成日期**：2024-12-19  
**设计状态**：待实施
