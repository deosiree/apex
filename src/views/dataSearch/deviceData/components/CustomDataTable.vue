<template>
  <div
    :ref="(el) => handleBodyRef(el as HTMLElement | null)"
    class="custom-table-body-wrapper"
    @scroll="handleScroll"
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
  </div>
</template>

<script setup lang="ts">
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
}>();

const handleCellClick = (row: any, rowIndex: number, colKey: string) => {
  emit("cellClick", row, rowIndex, colKey);
};

const handleRowDoubleClick = (row: any, rowIndex: number) => {
  emit("rowDoubleClick", row, rowIndex);
};

const handleBodyRef = (el: HTMLElement | null) => {
  emit("bodyRef", el);
};

const handleScroll = (event: Event) => {
  emit("scroll", event);
};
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
</style>
