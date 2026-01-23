<template>
  <div class="permission-tree-container">
    <!-- 搜索框和操作按钮 - 固定在顶部 -->
    <div class="tree-search-wrapper">
      <el-input
        v-model="treeSearchKeyword"
        placeholder="请输入关键字进行搜索"
        clearable
        class="tree-search-input"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
      <div class="tree-action-buttons">
        <el-button type="primary" plain size="small" @click="selectAllNodes">全选</el-button>
        <el-button type="primary" plain size="small" @click="clearAllStates">清空</el-button>
      </div>
    </div>
    <div class="tree-wrapper">
      <el-tree
        ref="treeRef"
        :key="treeKey"
        :data="treeData"
        :props="treeProps"
        :default-expand-all="true"
        show-checkbox
        node-key="id"
        :check-strictly="false"
        :filter-node-method="filterNode"
        :default-checked-keys="defaultCheckedKeys"
        @check="handleTreeCheck"
      >
        <template #default="{ data }">
          <span class="tree-node">
            <span class="node-label-wrapper">
              <span
                v-if="data.type !== undefined"
                class="node-type-badge"
                :class="{
                  'badge-catalog': data.type === MenuTypeEnum.CATALOG,
                  'badge-menu': data.type === MenuTypeEnum.MENU,
                  'badge-button': data.type === MenuTypeEnum.BUTTON,
                }"
              >
                {{
                  data.type === MenuTypeEnum.CATALOG
                    ? "目录"
                    : data.type === MenuTypeEnum.MENU
                      ? "菜单"
                      : "按钮"
                }}
              </span>
              <span class="node-label">{{ data.menuName || "" }}</span>
              <span v-if="isNodeDisabled(data)" class="required-badge">必选</span>
            </span>
          </span>
        </template>
      </el-tree>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from "vue";
import { Search } from "@element-plus/icons-vue";
import type { PermNode } from "./types";
import { MenuTypeEnum } from "@/enums/system/menu.enum";

/**
 * 权限树组件属性
 */
interface Props {
  /** 菜单权限选项 */
  menuOptions: PermNode[];
  /** 已选中的权限ID列表 */
  selectedIds: string[];
  /** 必选菜单ID列表（这些菜单不能被取消选择） */
  requiredMenuIds?: string[];
}

/**
 * 权限树组件事件
 */
interface Emits {
  (e: "update:selectedIds", value: string[]): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 树组件引用
const treeRef = ref();

// 树组件key，用于强制重新渲染
const treeKey = ref(0);

// 搜索关键词
const treeSearchKeyword = ref("");

// 树组件配置
const treeProps = {
  children: "children",
  label: "menuName",
  disabled: "disabled", // 支持禁用节点
};

// 处理树形数据，确保每个节点都有唯一的ID，并为必选菜单添加禁用属性
const processedTreeData = computed(() => {
  function processNodes(nodes: PermNode[]): PermNode[] {
    return nodes.map((node, index) => {
      const processedNode = { ...node };

      // 确保每个节点都有唯一的ID
      if (!processedNode.id && !processedNode.ID) {
        processedNode.id = `temp_${Date.now()}_${index}`;
      }

      // 如果是必选菜单，添加 disabled 属性（禁用取消勾选）
      const nodeId = String(processedNode.id || processedNode.ID || "");
      if (props.requiredMenuIds && props.requiredMenuIds.includes(nodeId)) {
        (processedNode as any).disabled = true;
      }

      // 递归处理子节点
      if (processedNode.children && processedNode.children.length > 0) {
        processedNode.children = processNodes(processedNode.children);
      }

      return processedNode;
    });
  }

  return processNodes(props.menuOptions || []);
});

// 计算属性 - 树形数据
const treeData = computed(() => {
  return processedTreeData.value;
});

// 计算属性 - 选中的权限ID列表
const selectedMenuIds = computed({
  get: () => props.selectedIds,
  set: (value) => emit("update:selectedIds", value),
});

// 计算属性 - 默认选中的节点（必选菜单）
const defaultCheckedKeys = computed(() => {
  return props.requiredMenuIds || [];
});

/**
 * 判断节点是否禁用（必选菜单不能被取消选择）
 * @param data 节点数据
 * @returns 是否禁用
 */
function isNodeDisabled(data: PermNode): boolean {
  if (!props.requiredMenuIds || props.requiredMenuIds.length === 0) {
    return false;
  }
  const nodeId = String(data.id || data.ID || "");
  return props.requiredMenuIds.includes(nodeId);
}

/**
 * 处理树节点选择变化
 * @param data 选中的节点数据
 * @param checked 选中状态对象
 */
function handleTreeCheck(
  data: PermNode,
  checked: { checkedNodes: PermNode[]; halfCheckedNodes: PermNode[] }
) {
  console.log(data);

  // 如果尝试取消选择必选菜单，阻止并恢复选中状态
  const nodeId = String(data.id || data.ID || "");
  if (isNodeDisabled(data)) {
    // 必选菜单不能被取消选择，恢复选中状态
    nextTick(() => {
      if (treeRef.value) {
        const currentChecked = treeRef.value.getCheckedKeys() as string[];
        if (!currentChecked.includes(nodeId)) {
          // 如果必选菜单被取消，重新选中它
          treeRef.value.setCheckedKeys([...currentChecked, nodeId], true);
        }
      }
    });
    return;
  }

  // 使用组件 API 精确获取：叶子完整选中的 keys + 半选中的父节点 keys
  const checkedLeafKeys = checked.checkedNodes.map((item) => String(item.id));
  const halfKeys = checked.halfCheckedNodes.map((item) => String(item.id));

  // 确保必选菜单始终在选中列表中（即使被取消也会自动添加回来）
  const requiredKeys = props.requiredMenuIds || [];
  const allKeys = [...checkedLeafKeys, ...halfKeys, ...requiredKeys].filter(Boolean);
  const result = new Set<string>(allKeys);

  selectedMenuIds.value = Array.from(result);
  nextTick(() => {
    if (treeRef.value) {
      // 确保必选菜单始终被选中
      const finalCheckedKeys = [...new Set([...checkedLeafKeys, ...requiredKeys])];
      treeRef.value.setCheckedKeys(finalCheckedKeys as any, true);
    }
  });
}

/**
 * 设置选中的节点
 * @param selectedIds 要选中的节点ID列表
 */
function setCheckedKeys(selectedIds: string[]): void {
  if (treeRef.value) {
    // 确保必选菜单始终被包含
    const requiredKeys = props.requiredMenuIds || [];
    const allIds = [...new Set([...selectedIds, ...requiredKeys])];

    // 只勾选叶子节点，避免父节点在回填时把整棵子树都勾上，导致无法单独取消子节点
    const leafOnlyKeys: string[] = [];
    allIds.forEach((id) => {
      const node = treeRef.value.getNode?.(id);
      // 没拿到节点时，保守按叶子处理；拿到节点则依据 isLeaf 判断
      if (!node || node.isLeaf) {
        leafOnlyKeys.push(String(id));
      }
    });
    treeRef.value.setCheckedKeys(leafOnlyKeys, true);
  }
}

/**
 * 清空所有选中状态（但保留必选菜单）
 */
function clearAllStates(): void {
  const requiredKeys = props.requiredMenuIds || [];
  selectedMenuIds.value = [...requiredKeys];
  if (treeRef.value) {
    treeRef.value.setCheckedKeys(requiredKeys as any);
  }
}

/**
 * 全选所有节点
 */
function selectAllNodes(): void {
  if (treeRef.value) {
    const allKeys = getAllNodeKeys(processedTreeData.value);
    treeRef.value.setCheckedKeys(allKeys);

    // 手动触发选中状态更新
    const checkedNodes = treeRef.value.getCheckedNodes();
    const leafNodeIds: string[] = [];

    function collectLeafNodes(nodes: PermNode[]): void {
      nodes.forEach((node) => {
        // 收集当前节点（包括父节点和叶子节点）
        const nodeId = String(node.id);
        if (nodeId) {
          leafNodeIds.push(nodeId);
        }

        // 如果有子节点，递归收集
        if (node.children && node.children.length > 0) {
          collectLeafNodes(node.children);
        }
      });
    }

    collectLeafNodes(checkedNodes);
    // 去重并更新选中ID列表
    selectedMenuIds.value = [...new Set(leafNodeIds)];
  }
}

/**
 * 获取所有节点的key
 * @param data 树形数据
 * @returns 所有节点的key数组
 */
function getAllNodeKeys(data: PermNode[]): (string | number)[] {
  const keys: (string | number)[] = [];

  function traverse(nodes: PermNode[]) {
    for (const node of nodes) {
      const nodeId = node.id || node.ID;
      if (nodeId) {
        keys.push(nodeId);
      }
      if (node.children && node.children.length > 0) {
        traverse(node.children);
      }
    }
  }

  traverse(data);
  return keys;
}

// 监听选中ID变化（外部更新）
watch(
  () => props.selectedIds,
  (newIds) => {
    nextTick(() => {
      setCheckedKeys(newIds);
    });
  },
  { deep: true }
);

// 监听菜单选项变化
watch(
  () => props.menuOptions,
  () => {
    // 强制重新渲染树组件
    treeKey.value++;
    nextTick(() => {
      setCheckedKeys(props.selectedIds);
    });
  },
  { immediate: true, deep: true }
);

/**
 * 树节点过滤方法
 * @param value 搜索关键词
 * @param data 节点数据
 * @returns 是否显示该节点
 */
function filterNode(value: string, data: PermNode): boolean {
  if (!value) return true;
  const keyword = value.toLowerCase().trim();
  if (!keyword) return true;

  // 搜索菜单名称
  const menuName = (data.menuName || "").toLowerCase();

  return menuName.includes(keyword);
}

// 监听搜索关键词变化，过滤树节点
watch(
  () => treeSearchKeyword.value,
  (val) => {
    if (treeRef.value) {
      treeRef.value.filter(val);
    }
  }
);

/**
 * 清空搜索框
 */
function clearSearchKeyword(): void {
  treeSearchKeyword.value = "";
}

// 暴露方法给父组件
defineExpose({
  clearAllStates,
  selectAllNodes,
  setCheckedKeys,
  clearSearchKeyword,
});
</script>

<style scoped lang="scss">
.permission-tree-container {
  display: flex;
  flex-direction: column;
  max-height: 400px;
  overflow: hidden;
  border-radius: 4px;

  .tree-search-wrapper {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    background-color: var(--el-bg-color);

    .tree-search-input {
      flex: 1;
    }

    .tree-action-buttons {
      display: flex;
      flex-shrink: 0;
      margin-left: 12px;
    }
  }

  .tree-wrapper {
    flex: 1;
    min-height: 0;
    padding: 0;
    overflow-y: auto;
  }
}

// 树节点样式
.tree-node {
  display: flex;
  align-items: center;

  .node-label-wrapper {
    display: inline-flex;
    gap: 6px;
    align-items: center;
  }

  .node-label {
    font-size: 14px;
    color: var(--el-text-color-primary);
  }

  .required-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 6px;
    margin-left: 6px;
    font-size: 10px;
    line-height: 1.2;
    color: #fff;
    white-space: nowrap;
    background-color: #f56c6c;
    border-radius: 4px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  }

  .node-type-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 6px;
    margin-right: 2px;
    font-size: 10px;
    line-height: 1.2;
    white-space: nowrap;
    border-radius: 4px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);

    // 目录样式（绿色）
    &.badge-catalog {
      color: #fff;
      background-color: #67c23a;
    }

    // 菜单样式（蓝色）
    &.badge-menu {
      color: #fff;
      background-color: #409eff;
    }

    // 按钮样式（黄色）
    &.badge-button {
      color: #fff;
      background-color: #e6a23c;
    }
  }
}

// 树组件样式调整
:deep(.el-tree) {
  .el-tree-node__content {
    height: 32px;
    line-height: 32px;
  }

  .el-tree-node__label {
    font-size: 14px;
  }

  .el-checkbox {
    margin-right: 8px;
  }
}

// 滚动条样式

::-webkit-scrollbar {
  width: 6px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;

  &:hover {
    background: #a8a8a8;
  }
}
</style>
