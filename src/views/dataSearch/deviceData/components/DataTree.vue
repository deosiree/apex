<template>
  <div class="sidebar h-full">
    <!-- 搜索框 - 固定在顶部 -->
    <div class="tree-search-wrapper">
      <el-input
        v-model="searchKeyword"
        :placeholder="searchPlaceholder"
        clearable
        class="tree-search-input"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
    </div>
    <!-- 树容器 - 可滚动 -->
    <div class="tree-container">
      <el-tree
        ref="treeRef"
        :data="treeData"
        :props="treeProps"
        node-key="id"
        :expand-on-click-node="false"
        :default-expand-all="true"
        :filter-node-method="filterNode"
        @node-click="handleNodeClick"
      >
        <template #default="{ data }">
          <div
            class="tree-node"
            :class="{ active: selectedNode?.id === data.id }"
            @contextmenu.prevent="handleContextMenu($event, data)"
          >
            <div class="node-content">
              <div :class="`i-svg:${getNodeIcon(data)} mr-5px`" style="width: 16px; height: 16px" />
              <span
                class="node-label"
                :title="data.description ? `${data.name} (${data.description})` : data.name || ''"
              >
                {{ data.description ? `${data.name} (${data.description})` : data.name || "" }}
              </span>
            </div>
          </div>
        </template>
      </el-tree>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { Search } from "@element-plus/icons-vue";
import type { TreeNode } from "../types";

interface Props {
  treeData: TreeNode[];
  selectedNode?: TreeNode | null;
  treeProps?: {
    children: string;
    label: string;
  };
  searchPlaceholder?: string;
  getNodeIcon?: (data: TreeNode) => string;
  getDisplayName?: (data: TreeNode) => string;
  filterNode?: (value: string, data: any) => boolean;
}

withDefaults(defineProps<Props>(), {
  selectedNode: null,
  treeProps: () => ({
    children: "children",
    label: "name",
  }),
  searchPlaceholder: "请输入关键字搜索",
  getNodeIcon: (data: any) => {
    if ((data as any)?.isKey && (data as any)?.isKey === true) {
      return "table-key";
    }
    if ((data as any)?.isIndex && (data as any)?.isIndex === true) {
      return "isIndex";
    }
    if ((data as any)?.isTag && (data as any)?.isTag === true) {
      return "tagName";
    }
    const iconMap: Record<string, string> = {
      表: "table",
      数据库: "tenant-bind-source",
      模式: "schema",
      字段: "table-fields",
      缓存数据库: "redis",
      关系数据库: "postgres",
      时序数据库: "influxdb",
      string: "common-s-filled",
      zset: "common-z-filled",
      set: "common-e-filled",
      list: "common-l-filled",
      hash: "common-h-filled",
    };
    return iconMap[data.type] || "directory";
  },
  getDisplayName: undefined,
  filterNode: (value: string, data: any) => {
    if (!value) return true;
    const keyword = value.toLowerCase().trim();
    if (!keyword) return true;

    const nodeName = ((data as TreeNode).name || "").toLowerCase();
    const keyName = ((data as TreeNode).keyName || "").toLowerCase();
    const description = ((data as TreeNode).description || "").toLowerCase();
    const alias = ((data as TreeNode).alias || "").toLowerCase();

    return (
      nodeName.includes(keyword) ||
      keyName.includes(keyword) ||
      description.includes(keyword) ||
      alias.includes(keyword)
    );
  },
});

const emit = defineEmits<{
  "node-click": [data: TreeNode];
  "node-contextmenu": [event: MouseEvent, data: TreeNode];
}>();

const searchKeyword = ref("");
const treeRef = ref<InstanceType<typeof import("element-plus").ElTree>>();

// 监听搜索关键词变化
watch(
  () => searchKeyword.value,
  (val) => {
    if (treeRef.value) {
      treeRef.value.filter(val);
    }
  }
);

const handleNodeClick = (data: TreeNode) => {
  emit("node-click", data);
};

const handleContextMenu = (event: MouseEvent, data: TreeNode) => {
  emit("node-contextmenu", event, data);
};

// 清空搜索关键词
const clearSearch = () => {
  searchKeyword.value = "";
};

// 暴露 treeRef 和 clearSearch 供父组件使用
defineExpose({
  treeRef,
  clearSearch,
});
</script>

<style lang="scss" scoped>
@use "../index" as *;

.sidebar {
  display: flex;
  flex-direction: column;
  margin-right: 2px;
  background-color: var(--menu-background);
  :deep(.el-tree-node__content) {
    background-color: transparent;
    &:hover {
      background-color: transparent;
    }
  }
  :deep(.el-tree-node:focus) > .el-tree-node__content {
    background-color: transparent;
  }
  .tree-search-wrapper {
    flex-shrink: 0;
    padding: 10px 10px 0 0;
    background-color: var(--menu-background);

    .tree-search-input {
      width: 100%;
    }
  }

  .tree-container {
    flex: 1;
    width: 300px;
    min-height: 0;
    padding: 5px 10px 0 0;
    overflow-x: hidden;
    overflow-y: auto;

    .tree-node {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      cursor: pointer;
      transition: all 0.2s ease;

      &.active {
        background-color: #ecf5ff;
        //border-right: 2px solid #369fff;
      }

      .node-content {
        display: flex;
        flex: 1;
        align-items: center;
        justify-content: flex-start;
        .node-label {
          font-size: 14px;
        }
      }
    }
  }
}
</style>
