<template>
  <el-dialog
    v-model="dialogVisible"
    title="新建数据库"
    width="35%"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    draggable
  >
    <div class="new-database-dialog-content">
      <el-form ref="formRef" :model="formModel" :rules="rules" label-width="120px">
        <el-form-item label="数据库名称" prop="databaseName">
          <el-input
            v-model="formModel.databaseName"
            placeholder="请输入数据库名称"
            maxlength="20"
            show-word-limit
            clearable
            @keyup.enter="handleConfirm"
          />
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
}
interface dataBaseForm {
  databaseName: string;
  description: string;
}
interface Emits {
  (e: "update:visible", value: boolean): void;
  (e: "confirm", data: dataBaseForm): void;
  (e: "cancel"): void;
}

const props = withDefaults(defineProps<Props>(), {});

const emit = defineEmits<Emits>();

// 表单数据与校验
const formRef = ref<FormInstance>();
const formModel = reactive({ databaseName: "", description: "" });
const rules = reactive<FormRules>({
  databaseName: [
    { required: true, message: "请输入数据库名称", trigger: "blur" },
    { min: 1, max: 20, message: "长度为 1-20 个字符", trigger: "blur" },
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
    formModel.databaseName = "";
    formModel.description = "";
    nextTick(() => formRef.value?.clearValidate());
  }
});

// 事件处理
const handleConfirm = () => {
  formRef.value?.validate((valid) => {
    if (!valid) return;
    if (!formModel.databaseName.trim()) {
      ElMessage.warning("请输入数据库名称");
      return;
    }
    emit("confirm", {
      databaseName: formModel.databaseName.trim(),
      description: formModel.description.trim(),
    });
    handleCancel();
  });
};

const handleCancel = () => {
  formModel.databaseName = "";
  formModel.description = "";
  emit("cancel");
  emit("update:visible", false);
};
</script>

<style scoped>
.form-item {
  margin-bottom: 16px;
}

.form-item label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: var(--el-text-color-primary);
}

.connection-info {
  padding: 8px 12px;
  background-color: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 4px;
}

.connection-name {
  font-size: 14px;
  color: var(--el-text-color-primary);
}

.dialog-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}
</style>
