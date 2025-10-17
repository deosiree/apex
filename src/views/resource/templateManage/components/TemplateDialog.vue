<template>
  <el-dialog
    :model-value="visible"
    :title="title"
    width="600px"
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
      label-width="100px"
      label-position="right"
    >
      <el-form-item label="库类型" prop="libraryType">
        <el-select v-model="formData.libraryType" placeholder="请选择库类型" style="width: 100%">
          <el-option
            v-for="item in libraryTypeOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="数据库名" prop="databaseName">
        <el-input v-model="formData.databaseName" placeholder="请输入内容" clearable />
      </el-form-item>

      <el-form-item label="模式名" prop="schemaName">
        <el-input v-model="formData.schemaName" placeholder="请输入内容" clearable />
      </el-form-item>

      <el-form-item label="表名" prop="tableName">
        <el-input v-model="formData.tableName" placeholder="请输入内容" clearable />
      </el-form-item>

      <el-form-item label="包含业务表">
        <el-select
          v-model="formData.businessTables"
          placeholder="请选择业务表"
          multiple
          filterable
          style="width: 100%"
        >
          <el-option
            v-for="item in businessTableOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="描述">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入描述"
        />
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

// 模板表单数据类型
interface TemplateForm {
  id?: string;
  libraryType: string;
  databaseName: string;
  schemaName: string;
  tableName: string;
  businessTables: string[];
  description: string;
}

// Props
interface Props {
  visible: boolean;
  title: string;
  formData: TemplateForm;
}

// Emits
interface Emits {
  (e: "update:visible", value: boolean): void;
  (e: "submit", data: TemplateForm): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 表单引用
const formRef = ref();

// 库类型选项
const libraryTypeOptions = [
  { label: "时序库", value: "时序库" },
  { label: "模型库", value: "模型库" },
  { label: "实时库", value: "实时库" },
];

// 业务表选项（模拟数据）
const businessTableOptions = [
  { label: "user", value: "user" },
  { label: "audit", value: "audit" },
  { label: "alarm", value: "alarm" },
  { label: "device", value: "device" },
  { label: "log", value: "log" },
  { label: "config", value: "config" },
];

// 表单验证规则
const formRules = {
  libraryType: [{ required: true, message: "请选择库类型", trigger: "change" }],
  databaseName: [{ required: true, message: "请输入数据库名", trigger: "blur" }],
  schemaName: [{ required: true, message: "请输入模式名", trigger: "blur" }],
  tableName: [{ required: true, message: "请输入表名", trigger: "blur" }],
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
</style>
