<template>
  <el-dialog
    v-model="visible"
    title="表头信息详情"
    width="50%"
    :close-on-click-modal="false"
    draggable
    class="min-width-dialog-1"
    @update:model-value="handleVisibleChange"
  >
    <el-descriptions :column="2" border>
      <el-descriptions-item label="字段名">
        {{ headerData.name || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="数据类型">
        {{ headerData.type || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="字段描述">
        {{ headerData.description || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="是否主键">
        <el-tag :type="headerData.isKey ? 'success' : 'info'">
          {{ headerData.isKey ? "是" : "否" }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="是否可为空">
        <el-tag :type="headerData.isNullable ? 'warning' : 'danger'">
          {{ headerData.isNullable ? "是" : "否" }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item v-if="headerData.isTag !== undefined" label="是否标签">
        <el-tag :type="headerData.isTag ? 'success' : 'info'">
          {{ headerData.isTag ? "是" : "否" }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item
        v-if="headerData.length !== undefined && headerData.length !== null"
        label="长度"
      >
        {{ headerData.length }}
      </el-descriptions-item>
    </el-descriptions>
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
  headerData: Record<string, any>;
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
.dialog-footer {
  display: flex;
  justify-content: flex-end;
}
</style>
