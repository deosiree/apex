<template>
  <el-dialog
    :model-value="visible"
    title="设置服务实例"
    width="400px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    draggable
    @update:model-value="(v) => emit('update:visible', v)"
    @close="handleClose"
  >
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="80px"
      label-position="right"
    >
      <el-form-item label="时序库" prop="timeSeries">
        <el-input v-model="formData.timeSeries" placeholder="请输入数量" clearable>
          <template #append>个</template>
        </el-input>
      </el-form-item>

      <el-form-item label="模型库" prop="model">
        <el-input v-model="formData.model" placeholder="请输入数量" clearable>
          <template #append>个</template>
        </el-input>
      </el-form-item>

      <el-form-item label="实时库" prop="realtime">
        <el-input v-model="formData.realtime" placeholder="请输入数量" clearable>
          <template #append>个</template>
        </el-input>
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" @click="handleSubmit">确定</el-button>
        <el-button @click="handleClose">取消</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";

// 表单数据类型
interface ServiceInstanceForm {
  timeSeries: string;
  model: string;
  realtime: string;
}

// Props
interface Props {
  visible: boolean;
  formData: ServiceInstanceForm;
}

// Emits
interface Emits {
  (e: "update:visible", value: boolean): void;
  (e: "submit", data: ServiceInstanceForm): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 表单引用
const formRef = ref();

// 表单验证规则
const formRules = {
  timeSeries: [
    { required: true, message: "请输入时序库数量", trigger: "blur" },
    { pattern: /^\d+$/, message: "请输入有效的数字", trigger: "blur" },
  ],
  model: [
    { required: true, message: "请输入模型库数量", trigger: "blur" },
    { pattern: /^\d+$/, message: "请输入有效的数字", trigger: "blur" },
  ],
  realtime: [
    { required: true, message: "请输入实时库数量", trigger: "blur" },
    { pattern: /^\d+$/, message: "请输入有效的数字", trigger: "blur" },
  ],
};

// 关闭弹窗
const handleClose = () => {
  emit("update:visible", false);
  formRef.value?.clearValidate();
};

// 提交表单
const handleSubmit = () => {
  formRef.value?.validate((valid: boolean) => {
    if (valid) {
      emit("submit", props.formData);
    }
  });
};

// 监听弹窗关闭，清除验证
watch(
  () => props.visible,
  (newVal) => {
    if (!newVal) {
      formRef.value?.clearValidate();
    }
  }
);
</script>

<style lang="scss" scoped>
.dialog-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

:deep(.el-input-group__append) {
  color: var(--el-text-color-regular);
  background-color: var(--el-fill-color-light);
  border-color: var(--el-border-color);
}
</style>
