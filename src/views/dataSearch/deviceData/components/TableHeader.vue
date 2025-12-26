<template>
  <div
    id="custom-table-header-wrapper"
    ref="headerWrapperRef"
    class="custom-table-header-wrapper"
    :class="{
      'has-data': hasData,
      'no-data': !hasData,
    }"
  >
    <table class="custom-table" :data-tab-id="tabId">
      <thead>
        <tr>
          <th v-for="(column, colIndex) in columns" :key="column.prop" :data-col-index="colIndex">
            <div
              class="table-header-cell"
              style="cursor: pointer"
              @dblclick.stop="handleHeaderDoubleClick(column, colIndex)"
            >
              <div class="header-name">
                <div class="header-tag flex">
                  <div>{{ column.name }}</div>
                  <div
                    v-if="column.isTag"
                    class="i-svg:tagName w-[15px] h-[15px] ml-[5px]"
                    color="#606266"
                  ></div>
                  <div
                    v-if="column.isKey"
                    class="i-svg:table-key w-[15px] h-[15px] ml-[5px]"
                    color="#606266"
                  ></div>
                  <el-icon v-if="column.hasMapping" class="ml-[5px]"><Connection /></el-icon>
                </div>
                <div class="header-type">
                  {{ column.length ? `${column.type}(${column.length})` : column.type }}
                </div>
              </div>
            </div>
          </th>
        </tr>
      </thead>
    </table>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";

interface Column {
  prop: string;
  name: string;
  type?: string;
  description?: string;
  isKey?: boolean;
  isNullable?: boolean;
  isTag?: boolean;
  hasMapping?: boolean;
  length?: number;
}

interface Props {
  columns: Column[];
  tabId: string;
  hasData: boolean;
  tableType?: "open" | "query";
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const props = withDefaults(defineProps<Props>(), {
  tableType: "open",
});

const emit = defineEmits<{
  "header-double-click": [column: Column, colIndex: number];
  "header-ref": [el: HTMLElement | null];
}>();

const headerWrapperRef = ref<HTMLElement | null>(null);

// 监听 ref 变化，通知父组件
watch(
  () => headerWrapperRef.value,
  (el) => {
    emit("header-ref", el);
  },
  { immediate: true }
);

// 处理表头双击
function handleHeaderDoubleClick(column: Column, colIndex: number) {
  emit("header-double-click", column, colIndex);
}

// 暴露 ref 供父组件使用
defineExpose({
  headerWrapperRef,
});
</script>

<style lang="scss" scoped>
@use "../index" as *;

.custom-table-header-wrapper {
  .custom-table {
    box-sizing: border-box;
    width: 100%;
    table-layout: auto;
  }
}
</style>
