# PermissionDialog 权限分配弹窗组件

## 功能特性

- ✅ 父子级联动复选框
- ✅ 全选/清空当前标签页权限
- ✅ 支持多标签页权限管理
- ✅ 响应式设计，支持桌面端和移动端
- ✅ TypeScript 类型支持

## 使用方法

```vue
<template>
  <PermissionDialog
    v-model:visible="dialogVisible"
    v-model:selectedIds="selectedMenuIds"
    :role-name="roleName"
    :role-id="roleId"
    :menu-options="menuOptions"
    @submit="handlePermissionSubmit"
  />
</template>

<script setup lang="ts">
import PermissionDialog from "./components/PermissionDialog.vue";
import type { PermNode, PermissionSubmitData } from "./components/types";

// 组件状态
const dialogVisible = ref(false);
const selectedMenuIds = ref<number[]>([]);
const roleName = ref("管理员");
const roleId = ref("1");

// 菜单权限数据
const menuOptions = ref<PermNode[]>([
  {
    id: "1",
    name: "安全管理",
    children: [
      {
        id: "2",
        name: "用户管理",
        children: [
          { id: "3", name: "查看用户", meta: { title: "查看用户" } },
          { id: "4", name: "新增用户", meta: { title: "新增用户" } },
          { id: "6", name: "编辑用户", meta: { title: "编辑用户" } },
          { id: "7", name: "重置密码", meta: { title: "重置密码" } }
        ]
      }
    ]
  }
]);

// 处理权限分配提交
function handlePermissionSubmit(data: PermissionSubmitData) {
  console.log("权限分配提交:", data);
  // 调用API保存权限分配
}
</script>
```

## Props

| 属性名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| visible | boolean | 是 | false | 控制弹窗显示/隐藏 |
| roleName | string | 是 | - | 角色名称 |
| roleId | string \| number | 否 | - | 角色ID |
| menuOptions | PermNode[] | 是 | [] | 菜单权限选项 |
| selectedIds | number[] | 是 | [] | 已选中的权限ID列表 |

## Events

| 事件名 | 参数类型 | 说明 |
|--------|----------|------|
| update:visible | boolean | 弹窗显示状态变化 |
| update:selectedIds | number[] | 选中权限ID列表变化 |
| submit | PermissionSubmitData | 权限分配提交 |

## 父子级联动说明

- **父级控制子级**：勾选父级权限会自动选中所有子级权限，取消父级权限会自动取消所有子级权限
- **子级影响父级**：部分选中子级权限时，父级显示半选状态（indeterminate）
- **全选状态**：当所有子级权限都被选中时，父级自动变为全选状态
- **实时联动**：子级权限的变化会实时反映到父级复选框的状态上

### 联动逻辑

1. **父级复选框状态**：
   - `checked = true`：所有子级都被选中
   - `indeterminate = true`：部分子级被选中
   - `checked = false`：没有子级被选中

2. **操作响应**：
   - 点击父级复选框：全选/取消全选所有子级
   - 点击子级复选框：自动更新父级状态

## 数据结构

```typescript
interface PermNode {
  id?: number | string;
  ID?: number | string;
  name?: string;
  meta?: { title?: string };
  children?: PermNode[];
}

interface PermissionSubmitData {
  roleId: string | number;
  menuIds: number[];
}
```
