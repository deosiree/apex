<template>
  <el-dialog
    v-model="dialogVisible"
    title="新建模式"
    width="35%"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    draggable
  >
    <div class="new-schema-dialog-content">
      <el-form ref="formRef" :model="formModel" :rules="rules" label-width="90px">
        <el-form-item label="模式名称" prop="schemaName">
          <el-input
            v-model="formModel.schemaName"
            placeholder="请输入模式名称"
            maxlength="30"
            show-word-limit
            clearable
            @keyup.enter="handleConfirm"
          />
        </el-form-item>
        <el-form-item label="所属数据库">
          <el-input :model-value="databaseName" disabled readonly />
        </el-form-item>
        <el-form-item label="描述:" prop="description">
          <el-input
            v-model="formModel.description"
            type="textarea"
            :rows="3"
            placeholder="请输入描述"
          />
        </el-form-item>
      </el-form>
    </div>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleCancel">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch, reactive, nextTick } from "vue";
import { ElMessage } from "element-plus";
import type { FormInstance, FormRules } from "element-plus";

interface Props {
  visible: boolean;
  databaseName?: string;
}
interface SchemaForm {
  name: string;
  description: string;
}
interface Emits {
  (e: "update:visible", value: boolean): void;
  (e: "confirm", data: SchemaForm): void;
  (e: "cancel"): void;
}

const props = withDefaults(defineProps<Props>(), {
  databaseName: "",
});

const emit = defineEmits<Emits>();

// 表单与校验
const formRef = ref<FormInstance>();
const formModel = reactive({ schemaName: "", description: "" });
const rules = reactive<FormRules>({
  schemaName: [
    { required: true, message: "请输入模式名称", trigger: ["blur", "change"] },
    { min: 1, max: 30, message: "长度为 1-30 个字符", trigger: ["blur", "change"] },
  ],
});

// 计算属性
const dialogVisible = computed({
  get: () => props.visible,
  set: (value) => emit("update:visible", value),
});

// 监听对话框显示状态，重置表单
watch(dialogVisible, (visible) => {
  if (visible) {
    formModel.schemaName = "";
    nextTick(() => formRef.value?.clearValidate());
  }
});

// 事件处理
const handleConfirm = () => {
  formRef.value?.validate((valid) => {
    if (!valid) return;
    if (!formModel.schemaName.trim()) {
      ElMessage.warning("请输入模式名称");
      return;
    }
    emit("confirm", {
      name: formModel.schemaName.trim(),
      description: formModel.description.trim(),
    });
    handleCancel();
  });
};

const handleCancel = () => {
  formModel.schemaName = "";
  emit("cancel");
  emit("update:visible", false);
};
</script>

<style scoped>
.new-schema-dialog-content {
  padding: 16px 0;
}

.form-item {
  margin-bottom: 16px;
}

.form-item label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: var(--el-text-color-primary);
}

.database-info {
  padding: 8px 12px;
  background-color: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 4px;
}

.database-name {
  font-size: 14px;
  color: var(--el-text-color-primary);
}

.dialog-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}
</style>
