<template>
  <el-dialog
    v-model="dialogVisible"
    :title="title"
    append-to-body
    width="30%"
    draggable
    @close="handleClose"
    @closed="handleClosed"
  >
    <el-form ref="formRef" :model="localFormData" :rules="rules as any" label-width="120px">
      <el-form-item label="租户名" prop="tenantName">
        <el-input
          v-model="localFormData.tenantName"
          placeholder="请输入租户名"
          :disabled="!!localFormData.id"
        />
      </el-form-item>
      <el-form-item label="设备型号标识" prop="productKey">
        <el-input
          v-model="localFormData.productKey"
          placeholder="请输入设备型号标识"
          maxlength="32"
          clearable
          :disabled="!!localFormData.id"
        />
      </el-form-item>
      <el-form-item label="联系人" prop="contactName">
        <el-input v-model="localFormData.contactName" placeholder="请输入联系人姓名" />
      </el-form-item>

      <el-form-item label="手机号码" prop="contactPhone">
        <el-input
          v-model="localFormData.contactPhone"
          placeholder="请输入手机号码"
          maxlength="11"
        />
      </el-form-item>

      <el-form-item label="邮箱" prop="contactEmail">
        <el-input v-model="localFormData.contactEmail" placeholder="请输入邮箱" maxlength="50" />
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
    { min: 1, max: 8, message: "长度在 1 到 8 个字符", trigger: "blur" },
    {
      pattern: /^[^\u4e00-\u9fa5]+$/,
      message: "租户名不能包含中文",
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
  productKey: [
    { required: true, message: "设备型号标识不能为空", trigger: "blur" },
    { min: 1, max: 4, message: "设备型号标识长度为1-4位", trigger: "blur" },
    {
      pattern: /^[a-zA-Z0-9]{1,4}$/,
      message: "设备型号标识必须是1-4位英文字母或数字",
      trigger: "blur",
    },
  ],
  contactEmail: [{ required: true, message: "邮箱不能为空", trigger: "blur" }, ...formRules.email],
});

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
