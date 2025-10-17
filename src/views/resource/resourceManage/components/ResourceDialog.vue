<template>
  <el-dialog
    :model-value="visible"
    title="新增数据资源"
    width="500px"
    :close-on-click-modal="false"
    draggable
    @update:model-value="(v) => emit('update:visible', v)"
    @close="handleClose"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="120px" label-position="right">
      <el-form-item label="绑定的服务" prop="serviceId">
        <el-select v-model="form.serviceId" placeholder="请选择服务" style="width: 100%">
          <el-option
            v-for="service in serviceOptions"
            :key="service.value"
            :label="service.label"
            :value="service.value"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="服务实例号" prop="serviceInstance">
        <el-select
          v-model="form.serviceInstance"
          placeholder="请选择服务实例号"
          style="width: 100%"
        >
          <el-option
            v-for="item in serviceInstanceOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="数据库实例号" prop="databaseInstance">
        <el-select
          v-model="form.databaseInstance"
          placeholder="请选择数据库实例号"
          style="width: 100%"
        >
          <el-option
            v-for="item in databaseInstanceOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="表实例号" prop="tableInstance">
        <el-select v-model="form.tableInstance" placeholder="请选择表实例号" style="width: 100%">
          <el-option
            v-for="item in tableInstanceOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="描述" prop="description">
        <el-input
          v-model="form.description"
          type="textarea"
          :rows="3"
          placeholder="请输入内容"
          maxlength="200"
          show-word-limit
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from "vue";
import { ElMessage, type FormInstance, type FormRules } from "element-plus";

// 表单数据类型
export interface ResourceForm {
  serviceId: string;
  serviceInstance: number;
  databaseInstance: number;
  tableInstance: number;
  description: string;
}

// Props 接口
interface Props {
  visible?: boolean;
  editData?: ResourceForm;
}

// Emits 接口
interface Emits {
  (e: "update:visible", visible: boolean): void;
  (e: "submit", data: ResourceForm): void;
}

// 定义 props 和 emits
const props = withDefaults(defineProps<Props>(), {
  visible: false,
  editData: undefined,
});

const emit = defineEmits<Emits>();

// 表单引用
const formRef = ref<FormInstance>();

// 表单数据
const form = reactive<ResourceForm>({
  serviceId: "",
  serviceInstance: 1,
  databaseInstance: 1,
  tableInstance: 1,
  description: "",
});

// 服务选项
const serviceOptions = [
  { label: "hisdbinfo", value: "hisdbinfo" },
  { label: "mysql_service", value: "mysql_service" },
  { label: "oracle_service", value: "oracle_service" },
  { label: "postgres_service", value: "postgres_service" },
];

// 服务实例号选项
const serviceInstanceOptions = [
  { label: "0", value: 0 },
  { label: "1", value: 1 },
  { label: "2", value: 2 },
  { label: "3", value: 3 },
  { label: "4", value: 4 },
  { label: "5", value: 5 },
];

// 数据库实例号选项
const databaseInstanceOptions = [
  { label: "1", value: 1 },
  { label: "2", value: 2 },
  { label: "3", value: 3 },
  { label: "4", value: 4 },
  { label: "5", value: 5 },
  { label: "6", value: 6 },
];

// 表实例号选项
const tableInstanceOptions = [
  { label: "1", value: 1 },
  { label: "2", value: 2 },
  { label: "3", value: 3 },
  { label: "4", value: 4 },
  { label: "5", value: 5 },
  { label: "6", value: 6 },
];

// 表单验证规则
const rules: FormRules = {
  serviceId: [{ required: true, message: "请选择绑定的服务", trigger: "change" }],
  serviceInstance: [{ required: true, message: "请选择服务实例号", trigger: "change" }],
  databaseInstance: [{ required: true, message: "请选择数据库实例号", trigger: "change" }],
  tableInstance: [{ required: true, message: "请选择表实例号", trigger: "change" }],
  description: [{ max: 200, message: "描述不能超过200个字符", trigger: "blur" }],
};

// 监听编辑数据变化
watch(
  () => props.editData,
  (newData) => {
    if (newData) {
      Object.assign(form, newData);
    }
  },
  { immediate: true }
);

// 监听弹窗显示状态
watch(
  () => props.visible,
  (newVisible) => {
    if (newVisible) {
      // 重置表单
      resetForm();
    }
  }
);

// 重置表单
const resetForm = () => {
  Object.assign(form, {
    serviceId: "",
    serviceInstance: 1,
    databaseInstance: 1,
    tableInstance: 1,
    description: "",
  });
  formRef.value?.clearValidate();
};

// 关闭弹窗
const handleClose = () => {
  emit("update:visible", false);
};

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value) return;

  try {
    await formRef.value.validate();
    emit("submit", { ...form });
    ElMessage.success("操作成功");
    handleClose();
  } catch (error) {
    console.error("表单验证失败:", error);
  }
};
</script>

<style lang="scss" scoped>
.dialog-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

:deep(.el-form-item__label) {
  font-weight: 500;
}

:deep(.el-textarea__inner) {
  resize: vertical;
}
</style>
