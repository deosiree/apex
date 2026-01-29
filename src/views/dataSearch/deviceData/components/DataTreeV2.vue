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
        <template #suffix>
          <el-tag v-if="searchTotal != null" size="small" effect="plain">
            共 {{ searchTotal }} 条
          </el-tag>
        </template>
      </el-input>
    </div>
    <!-- 树容器 - 可滚动（根节点固定，子节点虚拟滚动） -->
    <div ref="treeContainerRef" class="tree-container">
      <!-- 固定根节点，可展开/折叠子节点 -->
      <div v-if="rootNode" class="tree-root-node">
        <div class="tree-node root-node">
          <div class="node-content">
            <span
              class="root-toggle-icon"
              :class="{ expanded: rootExpanded }"
              @click.stop="toggleRootExpanded"
            />
            <div
              :class="`i-svg:${getNodeIcon(rootNode)} mr-5px`"
              style="width: 16px; height: 16px"
            />
            <span
              class="node-label"
              :title="
                rootNode.description
                  ? `${rootNode.name} (${rootNode.description})`
                  : rootNode.name || ''
              "
            >
              {{
                rootNode.description
                  ? `${rootNode.name} (${rootNode.description})`
                  : rootNode.name || ""
              }}
            </span>
          </div>
        </div>
      </div>
      <!-- 子节点虚拟滚动区域（受根节点展开状态控制） -->
      <div v-show="rootExpanded" class="tree-scroll">
        <el-tree-v2
          ref="treeRef"
          :data="virtualTreeData"
          :props="treeProps"
          :height="treeHeight"
          :item-height="itemHeight"
          node-key="id"
          :expand-on-click-node="false"
          :default-expand-all="true"
          :filter-node-method="filterNode"
          @node-click="(data: any) => handleNodeClick(data)"
        >
          <template #default="{ data }">
            <div
              class="tree-node"
              :class="{ active: selectedNode?.id === data.id }"
              @contextmenu.prevent="handleContextMenu($event, data)"
            >
              <div class="node-content">
                <div
                  :class="`i-svg:${getNodeIcon(data)} mr-5px`"
                  style="width: 16px; height: 16px"
                />
                <span
                  class="node-label"
                  :title="data.description ? `${data.name} (${data.description})` : data.name || ''"
                >
                  {{ data.description ? `${data.name} (${data.description})` : data.name || "" }}
                </span>
              </div>
            </div>
          </template>
        </el-tree-v2>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed, onMounted, onUnmounted, nextTick } from "vue";
import { Search } from "@element-plus/icons-vue";
import type { TreeNode } from "../types";

interface Props {
  treeData?: TreeNode[];
  selectedNode?: TreeNode | null;
  treeProps?: {
    children: string;
    label: string;
  };
  searchPlaceholder?: string;
  /** 缓存库搜索总数，用于展示在搜索框后缀 Tag 上 */
  searchTotal?: number | null;
  getNodeIcon?: (data: TreeNode) => string;
  getDisplayName?: (data: TreeNode) => string;
  filterNode?: (value: string, data: any) => boolean;
}

const props = withDefaults(defineProps<Props>(), {
  selectedNode: null,
  treeProps: () => ({
    children: "children",
    label: "name",
  }),
  searchPlaceholder: "请输入关键字搜索",
  searchTotal: undefined,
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
  treeData: () => [],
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
  /** 缓存库搜索关键字变化（由父组件调用接口） */
  search: [keyword: string];
}>();

const searchKeyword = ref("");
const treeRef = ref<InstanceType<typeof import("element-plus").ElTreeV2>>();
const treeContainerRef = ref<HTMLElement>();
// 搜索防抖定时器
const searchDebounceTimer = ref<ReturnType<typeof setTimeout> | null>(null);

// 计算属性：确保 treeData 始终是数组，并转换为普通对象（避免 Proxy 问题）
const treeDataComputed = computed(() => {
  const data = props.treeData || [];
  // el-tree-v2 需要普通对象，而不是响应式 Proxy
  // 使用 JSON 序列化/反序列化来创建普通对象
  try {
    return JSON.parse(JSON.stringify(data));
  } catch (e) {
    console.error("Failed to convert treeData:", e);
    return data;
  }
});

// 根节点展开状态
const rootExpanded = ref(true);

// 根节点（固定显示）
const rootNode = computed<TreeNode | null>(() => {
  const data = treeDataComputed.value as TreeNode[];
  if (data && data.length > 0) {
    return data[0];
  }
  return null;
});

// 虚拟树数据：只渲染根节点的子节点（保持根节点固定）
const virtualTreeData = computed<TreeNode[]>(() => {
  if (rootNode.value && Array.isArray(rootNode.value.children)) {
    return rootNode.value.children as TreeNode[];
  }
  // 兜底：如果没有根节点或没有 children，就直接渲染整个数据
  return treeDataComputed.value as TreeNode[];
});

// 切换根节点展开/折叠
const toggleRootExpanded = () => {
  rootExpanded.value = !rootExpanded.value;
  // 根节点展开状态变化时需要重新计算树高度
  updateTreeHeight();
};

// 调试：监听 treeData 变化，并在数据加载后手动展开所有节点
watch(
  () => props.treeData,
  (newData) => {
    // 等待 DOM 更新后，手动展开所有节点
    nextTick(() => {
      if (treeRef.value && newData && newData.length > 0) {
        try {
          // 递归获取所有节点的 key（只收集有效的节点）
          const getAllNodeKeys = (nodes: TreeNode[]): string[] => {
            const keys: string[] = [];
            if (!Array.isArray(nodes)) {
              return keys;
            }
            nodes.forEach((node) => {
              // 确保节点存在且有 id
              if (node && node.id != null) {
                keys.push(String(node.id));
              }
              // 递归处理子节点
              if (node && Array.isArray(node.children) && node.children.length > 0) {
                keys.push(...getAllNodeKeys(node.children));
              }
            });
            return keys;
          };
          // 使用 virtualTreeData 而不是 newData，因为实际渲染的是 virtualTreeData
          const dataToProcess =
            virtualTreeData.value.length > 0
              ? virtualTreeData.value
              : (treeDataComputed.value as TreeNode[]);

          if (dataToProcess && dataToProcess.length > 0) {
            const allKeys = getAllNodeKeys(dataToProcess);
            // 过滤掉无效的 key，确保所有 key 都是字符串且非空
            const validKeys = allKeys.filter((key) => key && String(key).trim() !== "");

            if (validKeys.length > 0 && treeRef.value) {
              // 使用 setExpandedKeys 展开所有节点
              (treeRef.value as any).setExpandedKeys(validKeys);
            }
          }
        } catch (error) {
          console.warn("Failed to expand tree nodes:", error);
        }
      }
    });
  },
  { immediate: true, deep: true }
);

// 监听搜索关键字变化，将关键字交给父组件处理（调用后端接口）
watch(
  () => searchKeyword.value,
  (val) => {
    const trimmed = val.trim();
    // 同步回输入框，去除前后空格
    if (trimmed !== val) {
      searchKeyword.value = trimmed;
    }

    // 防抖：避免每输入一个字符就触发一次搜索
    if (searchDebounceTimer.value) {
      clearTimeout(searchDebounceTimer.value);
    }
    searchDebounceTimer.value = setTimeout(() => {
      emit("search", trimmed);
    }, 500);
  }
);

// 每个节点的高度（单位：px）
const itemHeight = 32;

// 计算树的高度（根据容器高度动态计算，根节点展开时减去根节点高度）
const treeHeight = ref(400);
/** 根节点大致高度（与 itemHeight 保持一致） */
const ROOT_NODE_HEIGHT = 32;

// 更新树的高度
function updateTreeHeight() {
  if (treeContainerRef.value) {
    const containerHeight = treeContainerRef.value.clientHeight;
    // 如果存在根节点且处于展开状态，需要预留出根节点的高度
    const availableHeight =
      containerHeight - (rootNode.value && rootExpanded.value ? ROOT_NODE_HEIGHT : 0);
    treeHeight.value = availableHeight > 0 ? availableHeight : ROOT_NODE_HEIGHT;
  }
}

// 监听容器大小变化
let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  updateTreeHeight();
  // 使用 ResizeObserver 监听容器大小变化
  if (treeContainerRef.value) {
    resizeObserver = new ResizeObserver(() => {
      updateTreeHeight();
    });
    resizeObserver.observe(treeContainerRef.value);
  }
});

onUnmounted(() => {
  if (resizeObserver) {
    resizeObserver.disconnect();
  }
  if (searchDebounceTimer.value) {
    clearTimeout(searchDebounceTimer.value);
  }
});

// 监听搜索关键词变化
watch(
  () => searchKeyword.value,
  (val) => {
    if (treeRef.value) {
      treeRef.value.filter(val);
    }
  }
);

const handleNodeClick = (data: any) => {
  // el-tree-v2 的 node-click 事件传递的是节点数据
  emit("node-click", data as TreeNode);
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
  // el-tree-v2 的样式类名
  :deep(.el-tree-v2__node) {
    background-color: transparent;
  }
  :deep(.el-tree-v2__node__content) {
    background-color: transparent;
    &:hover {
      background-color: transparent;
    }
  }
  :deep(.el-tree-v2__node:focus) > .el-tree-v2__node__content {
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
    min-width: 320px;
    min-height: 0;
    padding: 5px 10px 0 0;
    overflow: hidden;

    .tree-root-node {
      flex-shrink: 0;
      .root-node {
        padding-left: 4px;
      }
    }

    .tree-scroll {
      flex: 1;
      height: calc(100% - 16px);
      min-height: 0;
      padding-left: 16px;
    }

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

    .root-toggle-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 16px;
      height: 16px;
      margin-right: 4px;
      cursor: pointer;

      &::before {
        display: inline-block;
        width: 0;
        height: 0;
        content: "";
        border-color: transparent transparent transparent #909399;
        border-style: solid;
        border-width: 4px 0 4px 6px;
        transition: transform 0.15s ease;
      }

      &.expanded::before {
        transform: rotate(90deg);
      }
    }
  }
}
</style>
