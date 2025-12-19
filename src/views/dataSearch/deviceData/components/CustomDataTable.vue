<template>
  <div
    :ref="(el) => handleBodyRef(el as HTMLElement | null)"
    class="custom-table-body-wrapper"
    @scroll="handleScroll"
    @contextmenu.prevent
  >
    <!-- 空数据提示 -->
    <div v-if="!tableData || tableData.length === 0" class="empty-state">
      <el-empty description="暂无数据" :image-size="100" />
    </div>
    <!-- 表格数据 -->
    <table v-else class="custom-table" :data-tab-id="tabId">
      <tbody>
        <tr
          v-for="(row, rowIndex) in tableData"
          :key="rowIndex"
          @dblclick="handleRowDoubleClick(row, rowIndex)"
        >
          <td
            v-for="(column, colIndex) in columns"
            :key="column.prop"
            :class="{
              'selected-cell': isCellSelected?.(rowIndex, colIndex) || false,
              'row-selected': isRowSelected?.(rowIndex) || false,
            }"
            :data-row-index="rowIndex"
            :data-col-index="colIndex"
            @contextmenu.prevent="(e) => handleCellContextMenu(e, row, rowIndex, column)"
          >
            <div class="cell-content" @click.stop="handleCellClick(row, rowIndex, column.prop)">
              <div class="cell-text">
                {{ row[column.prop] || "" }}
              </div>
            </div>
          </td>
        </tr>
      </tbody>
    </table>

    <!-- 右键菜单 -->
    <div
      v-if="contextMenuVisible"
      ref="contextMenuRef"
      class="context-menu"
      :style="{ left: contextMenuPosition.x + 'px', top: contextMenuPosition.y + 'px' }"
      @click.stop
    >
      <div v-if="showHis" class="context-menu-item" @click="handleViewHistoryData">
        <span>查看历史数据</span>
      </div>
      <div
        v-if="showReal"
        class="context-menu-item border-context-menu"
        @click="handleViewRealtimeData"
      >
        <span>查看实时数据</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick, onMounted, onUnmounted } from "vue";

interface Column {
  prop: string;
  name?: string;
  type?: string;
  [key: string]: any;
}

interface Props {
  tabId: string;
  tableData: any[];
  columns: Column[];
  isCellSelected?: (rowIndex: number, colIndex: number) => boolean;
  isRowSelected?: (rowIndex: number) => boolean;
}

defineProps<Props>();

const emit = defineEmits<{
  cellClick: [row: any, rowIndex: number, colKey: string];
  rowDoubleClick: [row: any, rowIndex: number];
  bodyRef: [el: HTMLElement | null];
  scroll: [event: Event];
  viewRealtimeData: [row: any, rowIndex: number, column: Column];
  viewHistoryData: [row: any, rowIndex: number, column: Column];
}>();

// 右键菜单相关
const contextMenuVisible = ref(false);
const showHis = ref(false);
const showReal = ref(false);
const contextMenuPosition = ref({ x: 0, y: 0 });
const contextMenuRef = ref<HTMLElement | null>(null);
const currentContextData = ref<{
  row: any;
  rowIndex: number;
  column: Column;
} | null>(null);

const handleCellClick = (row: any, rowIndex: number, colKey: string) => {
  // 点击时关闭右键菜单
  contextMenuVisible.value = false;
  emit("cellClick", row, rowIndex, colKey);
};

const handleRowDoubleClick = (row: any, rowIndex: number) => {
  contextMenuVisible.value = false;
  emit("rowDoubleClick", row, rowIndex);
};

const handleBodyRef = (el: HTMLElement | null) => {
  emit("bodyRef", el);
};

const handleScroll = (event: Event) => {
  // 滚动时关闭右键菜单
  contextMenuVisible.value = false;
  emit("scroll", event);
};

// 处理单元格右键菜单
const handleCellContextMenu = (event: MouseEvent, row: any, rowIndex: number, column: Column) => {
  event.preventDefault();
  event.stopPropagation();

  // 保存当前右键的数据
  currentContextData.value = { row, rowIndex, column };

  // 设置菜单位置
  contextMenuPosition.value = {
    x: event.clientX,
    y: event.clientY,
  };
  console.log(currentContextData.value, "currentContextData", rowIndex, column);

  // 显示菜单
  if (column.hasMapping === true) {
    contextMenuVisible.value = true;
  } else {
    contextMenuVisible.value = false;
  }
  if (column.tsdbDataId) {
    showHis.value = true;
  }
  if (column.cdbDataId) {
    showReal.value = true;
  }

  // 确保菜单在视口内
  nextTick(() => {
    if (contextMenuRef.value) {
      const menuRect = contextMenuRef.value.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      // 如果菜单超出右边界，调整位置
      if (menuRect.right > viewportWidth) {
        contextMenuPosition.value.x = viewportWidth - menuRect.width - 10;
      }

      // 如果菜单超出下边界，调整位置
      if (menuRect.bottom > viewportHeight) {
        contextMenuPosition.value.y = viewportHeight - menuRect.height - 10;
      }
    }
  });
};

// 查看实时数据
const handleViewRealtimeData = () => {
  if (currentContextData.value) {
    emit(
      "viewRealtimeData",
      currentContextData.value.row,
      currentContextData.value.rowIndex,
      currentContextData.value.column
    );
  }
  contextMenuVisible.value = false;
};

// 查看历史数据
const handleViewHistoryData = () => {
  if (currentContextData.value) {
    emit(
      "viewHistoryData",
      currentContextData.value.row,
      currentContextData.value.rowIndex,
      currentContextData.value.column
    );
  }
  contextMenuVisible.value = false;
};

// 点击外部关闭菜单
const handleClickOutside = (event: MouseEvent) => {
  if (contextMenuRef.value && !contextMenuRef.value.contains(event.target as Node)) {
    contextMenuVisible.value = false;
  }
};

onMounted(() => {
  document.addEventListener("click", handleClickOutside);
});

onUnmounted(() => {
  document.removeEventListener("click", handleClickOutside);
});
</script>

<style lang="scss" scoped>
.custom-table-body-wrapper {
  flex: 1;
  min-height: 0;
  overflow: auto;

  &::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  &::-webkit-scrollbar-track {
    background: var(--el-fill-color-lighter);
  }

  &::-webkit-scrollbar-thumb {
    background: var(--el-border-color-darker);
    border-radius: 4px;

    &:hover {
      background: var(--el-border-color);
    }
  }
}

.custom-table {
  width: 100%;
  -webkit-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
  user-select: none;
  border-collapse: collapse;

  tbody {
    tr {
      &:hover {
        background-color: var(--el-fill-color-lighter);

        &.row-selected {
          background-color: var(--el-color-primary-light-9);
        }
      }

      td {
        padding: 0;
        vertical-align: middle;
        border: 1px solid var(--el-border-color);

        &.row-selected {
          background-color: var(--el-color-primary-light-9);
        }

        /* stylelint-disable-next-line no-descending-specificity */
        &.selected-cell {
          background-color: var(--el-color-primary-light-8);
        }
      }
    }
  }
}

.cell-content {
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 23px;
  padding: 0;
}

.cell-text {
  width: 100%;
  min-height: 23px;
  padding: 4px 8px;
  line-height: 1.5;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-height: 200px;
}

.context-menu {
  position: fixed;
  z-index: 9999;
  min-width: 160px;
  padding: 4px 0;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color);
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);

  .context-menu-item {
    display: flex;
    align-items: center;
    padding: 8px 16px;
    font-size: 14px;
    color: var(--el-text-color-primary);
    cursor: pointer;
    transition: background-color 0.2s;

    &:hover {
      background-color: var(--el-fill-color-light);
    }

    .el-icon {
      margin-right: 8px;
      font-size: 16px;
    }
  }
  .border-context-menu {
    border-bottom: 1px solid #dcdcdc;
  }
}
</style>
