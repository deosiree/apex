<template>
  <el-dialog
    v-model="dialogVisible"
    :title="title"
    append-to-body
    width="30%"
    draggable
    class="min-width-dialog-1"
    :close-on-click-modal="false"
    @close="handleClose"
    @closed="handleClosed"
  >
    <el-form ref="formRef" :model="localFormData" :rules="rules as any" label-width="120px">
      <el-form-item label="租户名" prop="tenantName">
        <el-input
          v-model="localFormData.tenantName"
          placeholder="请输入租户名"
          maxlength="64"
          clearable
          @input="handleTenantNameInput"
        />
      </el-form-item>
      <el-form-item label="租户标识" prop="tenantType">
        <el-input
          v-model="localFormData.tenantType"
          placeholder="请输入租户标识"
          maxlength="32"
          clearable
          :disabled="!!localFormData.id"
        />
      </el-form-item>
      <el-form-item label="联系人" prop="contactName">
        <el-input
          v-model="localFormData.contactName"
          placeholder="请输入联系人姓名"
          maxlength="255"
          clearable
        />
      </el-form-item>

      <el-form-item label="手机号码" prop="contactPhone">
        <el-input
          v-model="localFormData.contactPhone"
          placeholder="请输入手机号码"
          maxlength="11"
          clearable
        />
      </el-form-item>

      <el-form-item label="邮箱" prop="contactEmail">
        <el-input
          v-model="localFormData.contactEmail"
          placeholder="请输入邮箱"
          maxlength="50"
          clearable
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="handleClose">取 消</el-button>
        <el-button type="primary" size="small" @click="handleSubmit">确 定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { TenantForm } from "@/api/system/tenant.api";
import { formRules } from "@/utils/formRules";
import { useDebounceFn } from "@vueuse/core";

interface Props {
  visible: boolean;
  title: string;
  formData: TenantForm;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  "update:visible": [value: boolean];
  "update:formData": [value: TenantForm];
  submit: [data: TenantForm];
}>();

const formRef = ref();

const dialogVisible = computed({
  get: () => props.visible,
  set: (val) => emit("update:visible", val),
});

const localFormData = computed({
  get: () => props.formData,
  set: (val) => emit("update:formData", val),
});

const rules = reactive({
  tenantName: [
    { required: true, message: "租户名不能为空", trigger: "blur" },
    {
      pattern: /^[\u4e00-\u9fa5a-zA-Z0-9_]+$/,
      message: "租户名只能包含中文、字母、数字和下划线",
      trigger: ["blur", "change"],
    },
  ],
  contactName: [
    { required: true, message: "联系人不能为空", trigger: "blur" },
    { min: 2, max: 30, message: "长度在 2 到 30 个字符", trigger: "blur" },
  ],
  contactPhone: [
    { required: true, message: "手机号码不能为空", trigger: "blur" },
    ...formRules.phone,
  ],
  tenantType: [
    { required: true, message: "租户标识不能为空", trigger: "blur" },
    { min: 1, max: 4, message: "租户标识长度为1-4位", trigger: "blur" },
    {
      pattern: /^[a-zA-Z0-9]{1,4}$/,
      message: "租户标识必须是1-4位英文字母或数字",
      trigger: "blur",
    },
    {
      pattern: /^[^\u4e00-\u9fa5]+$/,
      message: "租户标识不能包含中文",
      trigger: ["blur", "change"],
    },
  ],
  contactEmail: [{ required: true, message: "邮箱不能为空", trigger: "blur" }, ...formRules.email],
});

// 租户名输入处理：过滤特殊字符，只允许中文、字母、数字和下划线
function handleTenantNameInput(value: string) {
  // 只保留中文、字母、数字和下划线
  const filteredValue = value.replace(/[^\u4e00-\u9fa5a-zA-Z0-9_]/g, "");
  if (filteredValue !== value) {
    emit("update:formData", {
      ...localFormData.value,
      tenantName: filteredValue,
    });
  }
}

function handleClose() {
  dialogVisible.value = false;
}

function handleClosed() {
  formRef.value?.resetFields();
  formRef.value?.clearValidate();
}

const handleSubmit = useDebounceFn(() => {
  formRef.value?.validate((valid: boolean) => {
    if (valid) {
      emit("submit", { ...localFormData.value });
    }
  });
}, 1000);
</script>
