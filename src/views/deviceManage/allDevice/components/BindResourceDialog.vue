<template>
  <el-dialog
    :model-value="visible"
    title="绑定数据资源"
    width="500px"
    :close-on-click-modal="false"
    draggable
    @update:model-value="(v) => emit('update:visible', v)"
    @close="handleClose"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="120px" label-position="left">
      <el-form-item label="资源唯一标识" prop="resourceId">
        <el-select
          v-model="form.resourceId"
          placeholder="请选择资源"
          style="width: 100%"
          filterable
          clearable
        >
          <el-option
            v-for="item in resourceOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="handleClose">取消</el-button>
        <el-button type="primary" size="small" @click="handleSubmit">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from "vue";
import { type FormInstance, type FormRules } from "element-plus";
import { showNotification } from "@/utils/notification";
// 表单数据类型
export interface BindResourceForm {
  resourceId: string;
}

// Props 接口
interface Props {
  visible?: boolean;
  deviceId?: string | number;
}

// Emits 接口
interface Emits {
  (e: "update:visible", visible: boolean): void;
  (e: "submit", data: BindResourceForm): void;
}

// 定义 props 和 emits
const props = withDefaults(defineProps<Props>(), {
  visible: false,
  deviceId: undefined,
});

const emit = defineEmits<Emits>();

// 表单引用
const formRef = ref<FormInstance>();

// 表单数据
const form = reactive<BindResourceForm>({
  resourceId: "",
});

// 资源选项数据
const resourceOptions = ref([
  { label: "source--1 (TEMPLE--1)", value: "source--1" },
  { label: "source--2 (TEMPLE--2)", value: "source--2" },
  { label: "source--3 (TEMPLE--1)", value: "source--3" },
  { label: "source--4 (TEMPLE--3)", value: "source--4" },
  { label: "source--5 (TEMPLE--2)", value: "source--5" },
  { label: "source--6 (TEMPLE--1)", value: "source--6" },
  { label: "source--7 (TEMPLE--3)", value: "source--7" },
  { label: "source--8 (TEMPLE--2)", value: "source--8" },
]);

// 表单验证规则
const rules: FormRules = {
  resourceId: [{ required: true, message: "请选择资源唯一标识", trigger: "change" }],
};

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
    resourceId: "",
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
    showNotification("绑定成功", { type: "success" });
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

:deep(.el-select) {
  width: 100%;
}

:deep(.el-dialog__header) {
  padding: 20px 24px 16px;
  border-bottom: 1px solid #e4e7ed;
}

:deep(.el-dialog__body) {
  padding: 24px;
}

:deep(.el-dialog__footer) {
  padding: 16px 24px 20px;
  border-top: 1px solid #e4e7ed;
}
</style>
