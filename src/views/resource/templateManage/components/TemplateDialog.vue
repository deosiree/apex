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
    @closed="handleClosed"
  >
    <el-form
      ref="formRef"
      :model="localFormData"
      :rules="rules"
      label-width="100px"
      label-position="right"
    >
      <el-form-item label="模板名" prop="name">
        <el-input v-model="localFormData.name" placeholder="请输入模板名" clearable />
      </el-form-item>

      <el-form-item label="库类型" prop="type">
        <el-select v-model="localFormData.type" placeholder="请选择库类型" style="width: 100%">
          <el-option
            v-for="item in libraryTypeOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="数据库名" prop="dbName">
        <el-input v-model="localFormData.dbName" placeholder="请输入内容" clearable />
      </el-form-item>

      <el-form-item v-if="localFormData.type == '1'" label="模式名" prop="schemaName">
        <el-input v-model="localFormData.schemaName" placeholder="请输入内容" clearable />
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
import { ref, watch, reactive } from "vue";
import type { FormRules } from "element-plus";

// 模板表单数据类型
interface TemplateForm {
  id?: string;
  name?: string;
  type: string;
  dbName: string;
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

//表单数据
const localFormData = ref<TemplateForm>({
  name: "",
  type: "",
  dbName: "",
  schemaName: "",
  tableName: "",
  businessTables: [],
  description: "",
});

// 库类型选项
const libraryTypeOptions = [
  { label: "关系库", value: "1" },
  { label: "时序库", value: "2" },
  { label: "缓存库", value: "3" },
];

const rules = reactive<FormRules<TemplateForm>>({
  name: [{ required: true, message: "请输入模板名", trigger: "blur" }],
  type: [{ required: true, message: "请选择库类型", trigger: "blur" }],
  dbName: [{ required: true, message: "请输入数据库名", trigger: "blur" }],
  schemaName: [{ required: true, message: "请输入模式名", trigger: "blur" }],
});
// 关闭弹窗
const handleClose = () => {
  emit("update:visible", false);
};

// 对话框完全关闭后清空表单
const handleClosed = () => {
  // 清除所有校验状态
  formRef.value?.clearValidate();
  // 重置表单数据
  localFormData.value = {
    name: "",
    type: "",
    dbName: "",
    schemaName: "",
    tableName: "",
    businessTables: [],
    description: "",
  };
};

// 提交表单
const handleSubmit = () => {
  // 根据当前库类型动态更新校验规则
  if (localFormData.value.type === "1") {
    // 模型库：需要校验模式名
    rules.schemaName = [{ required: true, message: "请输入模式名", trigger: [] }];
  } else {
    // 时序库和实时库：不需要校验模式名
    rules.schemaName = [];
  }

  // 执行校验
  formRef.value?.validate((valid: boolean) => {
    if (valid) {
      emit("submit", localFormData.value);
    }
  });
};

// 监听弹窗关闭，清除验证
watch(
  () => props.visible,
  (newVal) => {
    if (!newVal) {
      // 弹窗关闭时清除校验状态
      formRef.value?.clearValidate();
    }
  }
);

// 监听 props.formData 变化，同步到本地数据（用于编辑模式）
watch(
  () => props.formData,
  (newData) => {
    if (newData && Object.keys(newData).length > 0) {
      localFormData.value = { ...newData };
    } else {
      // 重置为初始值（新建模式）
      localFormData.value = {
        name: "",
        type: "",
        dbName: "",
        schemaName: "",
        tableName: "",
        businessTables: [],
        description: "",
      };
    }
  },
  { immediate: true, deep: true }
);
</script>

<style lang="scss" scoped>
.dialog-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}
</style>
