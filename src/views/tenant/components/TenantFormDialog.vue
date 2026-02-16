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
    <!-- 三步向导：1 新增租户 2 身份验证 3 项目绑定 -->
    <el-steps :active="activeStep" finish-status="success" align-center class="mb-4">
      <el-step title="新增租户" />
      <el-step title="身份验证" />
      <el-step title="项目绑定" />
    </el-steps>

    <!-- Step1：新增租户（基础信息） -->
    <el-form
      v-if="activeStep === 0"
      ref="formRef"
      :model="localFormData"
      :rules="rules as any"
      label-width="120px"
    >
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

    <!-- Step2：身份验证方式选择（手机 / 邮箱 / 第三方激活） -->
    <el-form v-else-if="activeStep === 1" :model="verifyForm" label-width="120px">
      <el-form-item label="验证方式">
        <el-radio-group v-model="verifyForm.method">
          <el-radio label="phone">手机校验</el-radio>
          <el-radio label="email">邮箱校验</el-radio>
          <el-radio label="third">第三方激活校验</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item v-if="verifyForm.method === 'phone'" label="预留手机号">
        <el-input :model-value="localFormData.contactPhone" disabled />
      </el-form-item>
      <el-form-item v-else-if="verifyForm.method === 'email'" label="预留邮箱">
        <el-input :model-value="localFormData.contactEmail" disabled />
      </el-form-item>
      <el-form-item v-else label="第三方标识">
        <el-input v-model="verifyForm.thirdPartyId" placeholder="例如统一账号/License 号（模拟）" />
      </el-form-item>
      <el-form-item label="说明">
        <span class="text-xs text-gray-500">
          此步骤为交互原型，实际验证码发送与校验流程由后端及独立页面实现。
        </span>
      </el-form-item>
    </el-form>

    <!-- Step3：项目绑定（仅展示可售卖项目，平台项目默认必选不展示） -->
    <el-form v-else :model="projectForm" label-width="120px">
      <el-form-item label="可选项目">
        <el-checkbox-group v-model="projectForm.selectedProductIds">
          <el-checkbox v-for="item in projectForm.productOptions" :key="item.id" :label="item.id">
            {{ item.productDesc }}
          </el-checkbox>
        </el-checkbox-group>
      </el-form-item>
      <el-form-item>
        <span class="text-xs text-gray-500">
          平台项目为必选项，已默认绑定并在此处隐藏；这里仅展示可售卖业务项目。
        </span>
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="handleClose">取 消</el-button>
        <el-button v-if="activeStep > 0" size="small" @click="handlePrevStep">上一步</el-button>
        <el-button type="primary" size="small" @click="handleNextOrSubmit">
          {{ activeStep < 2 ? "下一步" : "完 成" }}
        </el-button>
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

// 三步向导状态
const activeStep = ref(0);

// Step2：身份验证配置
const verifyForm = reactive({
  method: "phone" as "phone" | "email" | "third",
  thirdPartyId: "",
});

// Step3：项目绑定（简单使用静态选项，后续可接入 /gtw/product/list mock）
interface ProductOption {
  id: number;
  productDesc: string;
  isPlatform?: boolean;
}

const projectForm = reactive<{
  selectedProductIds: number[];
  productOptions: ProductOption[];
}>({
  selectedProductIds: [],
  productOptions: [
    { id: 3, productDesc: "测试产品2", isPlatform: false },
    { id: 4, productDesc: "测试产品bb", isPlatform: false },
  ],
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
  // 重置向导状态
  activeStep.value = 0;
  verifyForm.method = "phone";
  verifyForm.thirdPartyId = "";
  projectForm.selectedProductIds = [];
}

// 上一步
function handlePrevStep() {
  if (activeStep.value > 0) {
    activeStep.value -= 1;
  }
}

// 下一步或完成
const handleNextOrSubmit = useDebounceFn(() => {
  if (activeStep.value === 0) {
    // 校验基础信息表单
    formRef.value?.validate((valid: boolean) => {
      if (valid) {
        activeStep.value = 1;
      }
    });
  } else if (activeStep.value === 1) {
    // 身份验证步骤目前仅做方式选择，不做复杂校验
    activeStep.value = 2;
  } else {
    // 最后一步：提交（将步骤信息一并回传给上层，便于后续落地接口）
    emit("submit", {
      ...localFormData.value,
      verifyMethod: verifyForm.method,
      thirdPartyId: verifyForm.thirdPartyId,
      selectedProductIds: projectForm.selectedProductIds,
    } as any);
  }
}, 300);
</script>
