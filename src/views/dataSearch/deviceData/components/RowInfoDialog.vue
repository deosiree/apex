<template>
  <el-dialog
    v-model="visible"
    title="行信息详情"
    width="55%"
    :close-on-click-modal="false"
    draggable
    class="min-width-dialog"
    @update:model-value="handleVisibleChange"
  >
    <div class="row-info-grid">
      <div v-for="(value, key) in rowData" :key="key" class="row-info-item">
        <div class="row-info-label">
          <span>{{ key }}</span>
          <div
            v-if="primaryKeys.has(key)"
            class="i-svg:table-key w-[15px] h-[15px]"
            color="#606266"
          ></div>
        </div>
        <div class="row-info-value">
          {{ value !== null && value !== undefined ? String(value) : "-" }}
        </div>
      </div>
    </div>
    <template #footer>
      <span class="dialog-footer mt-10px">
        <el-button type="primary" size="small" @click="handleClose">关闭</el-button>
      </span>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from "vue";

interface Props {
  modelValue: boolean;
  rowData: Record<string, any>;
  primaryKeys: Set<string>;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
}>();

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit("update:modelValue", value),
});

const handleVisibleChange = (value: boolean) => {
  emit("update:modelValue", value);
};

const handleClose = () => {
  emit("update:modelValue", false);
};
</script>

<style lang="scss" scoped>
// 行信息弹窗 grid 布局
.row-info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
  max-height: 60vh;
  overflow-y: auto;

  .row-info-item {
    display: flex;
    flex-direction: column;
    background-color: var(--el-bg-color);
    border: 1px solid #dcdcdc;
    border-radius: 4px;
    transition: all 0.2s;
    &:hover {
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
    }

    .row-info-label {
      display: flex;
      gap: 4px;
      align-items: center;
      min-height: 32px;
      padding: 8px 12px;
      font-size: 12px;
      font-weight: 600;
      color: var(--el-text-color-primary);
      background-color: var(--el-fill-color-lighter);
      border-bottom: 1px solid var(--el-border-color-lighter);
    }

    .row-info-value {
      display: flex;
      align-items: center;
      min-height: 32px;
      padding: 8px 12px;
      font-size: 13px;
      line-height: 1.5;
      color: var(--el-text-color-regular);
      word-break: break-all;
    }
  }
}

// 响应式调整
@media (max-width: 1200px) {
  .row-info-grid {
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  }
}

@media (max-width: 768px) {
  .row-info-grid {
    grid-template-columns: 1fr;
  }
}
</style>
