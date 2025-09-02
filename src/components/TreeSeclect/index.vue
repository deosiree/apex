<template>
  <div class="tree-select-container">
    <!-- 左侧选择区域 -->
    <div class="left-panel">
      <!-- 搜索框 -->
      <div class="search-section">
        <el-input v-model="searchText" placeholder="搜索" clearable @input="handleSearch">
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
      </div>

      <!-- 控制按钮 -->
      <div class="control-buttons">
        <el-checkbox v-model="expandAll" @change="handleExpandAll">展开全部</el-checkbox>
        <el-button size="small" @click="handleSelectAll">全选</el-button>
        <el-button size="small" @click="handleDeselectAll">全不选</el-button>
      </div>

      <!-- 树形结构 -->
      <div class="tree-section">
        <el-tree
          ref="treeRef"
          :data="treeData"
          :props="treeProps"
          :default-expand-all="expandAll"
          :filter-node-method="filterNode"
          show-checkbox
          node-key="id"
          :check-strictly="false"
          @check="handleTreeCheck"
        >
          <template #default="{ data }">
            <span class="tree-node">
              <span class="node-label">{{ data.label }}</span>
              <span v-if="data.type === 'person'" class="node-type">[{{ data.department }}]</span>
            </span>
          </template>
        </el-tree>
      </div>
    </div>

    <!-- 右侧已选区域 -->
    <div class="right-panel">
      <!-- 已选项目头部 -->
      <div class="selected-header">
        <span class="selected-count">已选: {{ selectedItems.length }}</span>
        <el-button size="small" @click="handleClear">清空</el-button>
      </div>

      <!-- 已选项目列表 -->
      <div class="selected-list">
        <div v-for="item in selectedItems" :key="item.id" class="selected-item">
          <span class="item-name">{{ item.label }}</span>
          <span class="item-department">[{{ item.department }}]</span>
          <el-icon class="remove-icon" @click="handleRemoveItem(item)">
            <Close />
          </el-icon>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from "vue";
import { Search, Close } from "@element-plus/icons-vue";

/**
 * 树形选择组件的接口定义
 */
interface TreeNode {
  id: string | number;
  label: string;
  type: "department" | "person";
  department?: string;
  children?: TreeNode[];
}

interface Props {
  /** 树形数据 */
  data?: TreeNode[];
  /** 是否多选 */
  multiple?: boolean;
  /** 默认选中的节点 */
  defaultChecked?: (string | number)[];
  /** 是否显示搜索框 */
  showSearch?: boolean;
  /** 是否显示控制按钮 */
  showControls?: boolean;
}

interface Emits {
  (e: "change", selectedItems: TreeNode[]): void;
  (e: "save-group", selectedItems: TreeNode[]): void;
}

const props = withDefaults(defineProps<Props>(), {
  data: () => [],
  multiple: true,
  defaultChecked: () => [],
  showSearch: true,
  showControls: true,
});

const emit = defineEmits<Emits>();

// 响应式数据
const searchText = ref("");
const expandAll = ref(true);
const treeRef = ref<InstanceType<typeof ElTree>>();
const selectedItems = ref<TreeNode[]>([]);

// 树形组件配置
const treeProps = {
  children: "children",
  label: "label",
};

// 计算属性 - 过滤后的树形数据
const treeData = computed(() => {
  if (!searchText.value) {
    return props.data;
  }
  return filterTreeData(props.data, searchText.value);
});

/**
 * 过滤树形数据
 * @param data 原始数据
 * @param keyword 搜索关键词
 * @returns 过滤后的数据
 */
function filterTreeData(data: TreeNode[], keyword: string): TreeNode[] {
  const result: TreeNode[] = [];

  for (const item of data) {
    const filteredItem = { ...item };

    // 如果当前节点匹配
    if (item.label.toLowerCase().includes(keyword.toLowerCase())) {
      result.push(filteredItem);
    } else if (item.children) {
      // 递归过滤子节点
      const filteredChildren = filterTreeData(item.children, keyword);
      if (filteredChildren.length > 0) {
        filteredItem.children = filteredChildren;
        result.push(filteredItem);
      }
    }
  }

  return result;
}

/**
 * 树节点过滤方法
 * @param value 搜索值
 * @param data 节点数据
 * @returns 是否匹配
 */
function filterNode(value: string, data: any): boolean {
  if (!value) return true;
  return data.label.toLowerCase().includes(value.toLowerCase());
}

/**
 * 处理搜索
 */
function handleSearch() {
  nextTick(() => {
    if (treeRef.value) {
      treeRef.value.filter(searchText.value);
    }
  });
}

/**
 * 处理展开全部
 */
function handleExpandAll() {
  if (treeRef.value) {
    const allKeys = getAllNodeKeys(treeData.value);
    allKeys.forEach((key) => {
      (treeRef.value as any)?.setExpanded(key, expandAll.value);
    });
  }
}

/**
 * 获取所有节点的key
 * @param data 树形数据
 * @returns 所有节点的key数组
 */
function getAllNodeKeys(data: TreeNode[]): (string | number)[] {
  const keys: (string | number)[] = [];

  function traverse(nodes: TreeNode[]) {
    for (const node of nodes) {
      keys.push(node.id);
      if (node.children) {
        traverse(node.children);
      }
    }
  }

  traverse(data);
  return keys;
}

/**
 * 处理全选
 */
function handleSelectAll() {
  if (treeRef.value) {
    const allKeys = getAllNodeKeys(treeData.value);
    treeRef.value.setCheckedKeys(allKeys);
  }
}

/**
 * 处理全不选
 */
function handleDeselectAll() {
  if (treeRef.value) {
    treeRef.value.setCheckedKeys([]);
  }
}

/**
 * 处理树节点选择
 * @param data 选中的节点数据
 * @param checked 选中状态
 */
function handleTreeCheck(data: TreeNode, checked: { checkedNodes: TreeNode[] }) {
  // 只保留人员类型的节点
  const personNodes = checked.checkedNodes.filter((node) => node.type === "person");
  selectedItems.value = personNodes;
  emit("change", personNodes);
}

/**
 * 移除已选项目
 * @param item 要移除的项目
 */
function handleRemoveItem(item: TreeNode) {
  const index = selectedItems.value.findIndex((selected) => selected.id === item.id);
  if (index > -1) {
    selectedItems.value.splice(index, 1);

    // 同步更新树的选中状态
    if (treeRef.value) {
      const checkedKeys = selectedItems.value.map((item) => item.id);
      treeRef.value.setCheckedKeys(checkedKeys);
    }

    emit("change", selectedItems.value);
  }
}

/**
 * 处理清空
 */
function handleClear() {
  selectedItems.value = [];
  if (treeRef.value) {
    treeRef.value.setCheckedKeys([]);
  }
  emit("change", []);
}

// 监听默认选中项
watch(
  () => props.defaultChecked,
  (newVal) => {
    if (newVal && newVal.length > 0 && treeRef.value) {
      nextTick(() => {
        treeRef.value?.setCheckedKeys(newVal);
      });
    }
  },
  { immediate: true }
);

// 暴露方法给父组件
defineExpose({
  getSelectedItems: () => selectedItems.value,
  setSelectedItems: (items: TreeNode[]) => {
    selectedItems.value = items;
    if (treeRef.value) {
      const checkedKeys = items.map((item) => item.id);
      treeRef.value.setCheckedKeys(checkedKeys);
    }
  },
  clear: handleClear,
});
</script>

<style scoped lang="scss">
.tree-select-container {
  display: flex;
  height: 500px;
  overflow: hidden;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
}

.left-panel {
  display: flex;
  flex: 1;
  flex-direction: column;
  background: #fff;
  border-right: 1px solid #dcdfe6;
}

.right-panel {
  display: flex;
  flex: 1;
  flex-direction: column;
  background: #fafafa;
}

.search-section {
  padding: 12px;
  border-bottom: 1px solid #e4e7ed;
}

.control-buttons {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 8px 12px;
  border-bottom: 1px solid #e4e7ed;

  .el-checkbox {
    margin-right: 12px;
  }
}

.tree-section {
  flex: 1;
  padding: 12px;
  overflow-y: auto;

  :deep(.el-tree) {
    .el-tree-node__content {
      height: 32px;
      line-height: 32px;
    }

    .tree-node {
      display: flex;
      align-items: center;

      .node-label {
        margin-right: 4px;
      }

      .node-type {
        font-size: 12px;
        color: #909399;
      }
    }
  }
}

.selected-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px;
  border-bottom: 1px solid #e4e7ed;

  .selected-count {
    font-weight: 500;
    color: #303133;
  }
}

.selected-list {
  flex: 1;
  padding: 12px;
  overflow-y: auto;
}

.selected-item {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  margin-bottom: 4px;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  transition: all 0.2s;

  &:hover {
    border-color: #409eff;
    box-shadow: 0 2px 4px rgba(64, 158, 255, 0.1);
  }

  .item-name {
    margin-right: 4px;
    color: #303133;
  }

  .item-department {
    margin-right: auto;
    font-size: 12px;
    color: #909399;
  }

  .remove-icon {
    font-size: 14px;
    color: #f56c6c;
    cursor: pointer;

    &:hover {
      color: #f78989;
    }
  }
}
</style>
