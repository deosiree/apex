<template>
  <el-dialog
    v-model="dialogVisible"
    :title="title"
    append-to-body
    width="60%"
    draggable
    class="min-width-dialog-1"
    :close-on-click-modal="false"
    @close="handleClose"
    @closed="handleClosed"
    >
      <!-- 四步向导：1 基本信息 2 关联项目 3 角色配置 4 所有者账号 -->
    <div class="custom-steps mb-4">
      <div
        v-for="(step, index) in stepConfig"
        :key="index"
        class="custom-step cursor-pointer"
        :class="{ 'is-active': activeStep === index, 'is-completed': activeStep > index }"
        @click="handleStepClick(index)"
      >
        <div
          v-if="index > 0"
          class="custom-step-line"
          :class="{
            'is-completed': activeStep >= index,
            'bg-[#e4e7ed]': activeStep < index,
            'bg-[#67c23a]': activeStep >= index,
          }"
        />
        <div
          class="custom-step-node bg-white border-2 transition-all"
          :class="{
            [`status-${stepStatus[index]}`]: true,
            'border-[#e4e7ed] bg-white': stepStatus[index] === 'idle' && activeStep !== index,
            'border-[#409eff] bg-[#ecf5ff]': stepStatus[index] === 'pending' || activeStep === index,
            'border-[#67c23a] bg-[#f0f9ff]': stepStatus[index] === 'valid' && activeStep !== index,
            'border-[#f56c6c] bg-[#fef0f0]': stepStatus[index] === 'invalid' && activeStep !== index,
            'border-[#e6a23c] bg-[#fdf6ec]': stepStatus[index] === 'warning' && activeStep !== index,
          }"
        >
          <!-- 状态图标 -->
          <template v-if="stepStatus[index] === 'idle'">
            <div class="step-icon step-icon-idle w-2 h-2 rounded-full bg-[#c0c4cc]"></div>
          </template>
          <template v-else-if="stepStatus[index] === 'pending'">
            <el-icon class="step-icon step-icon-pending is-loading text-[#409eff]">
              <Loading />
            </el-icon>
          </template>
          <template v-else-if="stepStatus[index] === 'valid'">
            <el-icon
              class="step-icon step-icon-valid"
              :style="activeStep === index ? 'color: #409eff' : 'color: #67c23a'"
            >
              <Check />
            </el-icon>
          </template>
          <template v-else-if="stepStatus[index] === 'invalid'">
            <el-icon
              class="step-icon step-icon-invalid"
              :style="activeStep === index ? 'color: #409eff' : 'color: #f56c6c'"
            >
              <Close />
            </el-icon>
          </template>
          <template v-else-if="stepStatus[index] === 'warning'">
            <el-icon
              class="step-icon step-icon-warning"
              :style="activeStep === index ? 'color: #409eff' : 'color: #e6a23c'"
            >
              <Warning />
            </el-icon>
          </template>
        </div>
        <div class="custom-step-content">
          <div
            class="custom-step-title"
            :class="{
              'text-[#409eff] font-semibold': activeStep === index,
              'text-[#67c23a]': activeStep > index,
            }"
          >
            {{ step.title }}
          </div>
          <div class="custom-step-description">{{ step.description }}</div>
        </div>
      </div>
    </div>

    <!-- Step1：新增租户（基础信息） -->
    <el-form
      v-if="activeStep === 0"
      ref="formRef"
      :model="localFormData"
      :rules="rules"
      label-width="120px"
    >
      <el-form-item prop="tenantName">
        <template #label>
          <div class="inline-flex items-center gap-1">
            <span>租户名</span>
            <el-tooltip
              placement="top"
              content="必填，1-64 个字符，仅支持中文、字母、数字和下划线"
            >
              <el-icon class="form-label-warning-icon align-middle">
                <Warning />
              </el-icon>
            </el-tooltip>
          </div>
        </template>
        <el-input
          v-model="localFormData.tenantName"
          placeholder="请输入租户名"
          maxlength="64"
          clearable
          @input="handleTenantNameInput"
        />
      </el-form-item>
      <el-form-item prop="tenantType">
        <template #label>
          <div class="inline-flex items-center gap-1">
            <span>租户标识</span>
            <el-tooltip
              placement="top"
              content="必填，仅允许 1-4 位英文字母或数字，不能包含中文"
            >
              <el-icon class="form-label-warning-icon align-middle">
                <Warning />
              </el-icon>
            </el-tooltip>
          </div>
        </template>
        <el-input
          v-model="localFormData.tenantType"
          placeholder="请输入租户标识"
          maxlength="32"
          clearable
          :disabled="!!localFormData.id"
        />
      </el-form-item>
      <!-- 联系人 / 手机 / 邮箱 改到所有者账号中填写，这里不再重复 -->
      <el-form-item label="图标" prop="icon">
        <el-input
          v-model="localFormData.icon"
          placeholder="请输入图标名称或上传图标（预留字段）"
          maxlength="64"
          clearable
        />
      </el-form-item>
      <el-form-item label="到期时间" prop="expireTime">
        <el-date-picker
          v-model="localFormData.expireTime"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="请选择到期时间，留空表示永不过期"
          style="width: 100%"
        />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input
          v-model="localFormData.remark"
          type="textarea"
          :rows="3"
          placeholder="请输入备注信息"
          maxlength="255"
          show-word-limit
        />
      </el-form-item>
    </el-form>

    <!-- Step2：关联项目（卡片式项目列表） -->
    <el-form v-else-if="activeStep === 1" :model="projectForm" label-width="120px">
      <el-form-item label="可选项目">
        <div class="project-card-list">
          <div
            v-for="item in projectForm.productOptions"
            :key="item.id"
            class="project-card border bg-white"
            :class="{
              'is-selected': isProjectSelected(item.id),
              'is-default': item.isPlatform,
              'bg-gradient-to-br from-[#fdf6ec] to-white': item.isPlatform,
            }"
            :style="{
              borderColor: isProjectSelected(item.id)
                ? '#409eff'
                : item.isPlatform
                  ? '#e4e7ed'
                  : '#c0c4cc',
            }"
            @click="toggleProject(item)"
          >
            <div class="project-card-header">
              <span class="project-card-title">{{ item.productDesc }}</span>
              <el-tag v-if="item.isPlatform" size="small" type="warning" effect="light">默认</el-tag>
            </div>
            <div class="project-card-body">
              <span class="project-card-code">ID：{{ item.id }}</span>
            </div>
            <div class="project-card-footer">
              <el-icon v-if="isProjectSelected(item.id)" class="project-card-check-icon">
                <Check />
              </el-icon>
              <span v-else class="project-card-placeholder"></span>
              <span class="project-card-tip">
                {{ item.isPlatform ? "系统默认项目，始终启用" : "点击卡片切换选中状态" }}
              </span>
            </div>
          </div>
        </div>
      </el-form-item>
      <el-form-item>
        <span class="text-xs text-gray-500">
          系统项目为必选项，已默认勾选且不可取消；可根据实际购买情况勾选其它业务项目。
        </span>
      </el-form-item>
    </el-form>

    <!-- Step3：角色配置（只读默认角色卡片） -->
    <div v-else-if="activeStep === 2">
      <div class="role-cards-wrapper">
        <div
          v-for="role in defaultRoles"
          :key="role.name"
          class="role-card border border-[#e4e7ed] bg-white"
        >
          <div class="role-card-header">
            <span class="role-card-icon">{{ role.icon }}</span>
            <div class="role-card-title-wrapper">
              <span class="role-card-title">{{ role.name }}</span>
              <span class="role-card-tag text-[#e6a23c] bg-[#fdf6ec]">{{ role.tag }}</span>
            </div>
          </div>
          <div class="role-card-body">
            <p class="role-card-desc">{{ role.description }}</p>
            <p class="role-card-line">
              <span class="role-card-label">菜单权限：</span>
              <span class="role-card-value text-[#409eff]">{{ role.menuSummary }}</span>
            </p>
            <p class="role-card-line">
              <span class="role-card-label">设备权限：</span>
              <span class="role-card-value text-[#409eff]">{{ role.deviceSummary }}</span>
            </p>
          </div>
        </div>
      </div>
      <div class="role-cards-tip">
        角色为系统默认配置，租户创建完成后，可在「系统管理 &gt; 角色管理」中自定义新角色或调整权限。
      </div>
    </div>

    <!-- Step4：所有者账号（复用通用用户表单组件） -->
    <UserFormFields
      v-else-if="activeStep === 3"
      ref="ownerFormRef"
      :model="ownerForm"
      :rules="ownerRules"
      :show-role="false"
      :show-tenant="false"
      :show-status="false"
      :show-auth-method="true"
    >
      <el-form-item>
        <span class="text-xs text-gray-500">
          密码需满足至少 8 位且包含大小写字母和数字的复杂度要求（当前为原型校验，可根据安全策略调整）。
        </span>
      </el-form-item>
    </UserFormFields>

    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="handleClose">取 消</el-button>
        <el-button v-if="activeStep > 0" size="small" @click="handlePrevStep">上一步</el-button>
        <el-button type="primary" size="small" @click="handleNextOrSubmit">
          {{ activeStep < stepConfig.length - 1 ? "下一步" : "完成创建" }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import type { Tenant } from "@/api/system/tenant.api";
import { formRules } from "@/utils/formRules";
import { useDebounceFn } from "@vueuse/core";
import { Check, Close, Warning, Loading } from "@element-plus/icons-vue";
import { ElMessage } from "element-plus";
import { watch } from "vue";
// Vetur/TS 对 .vue 默认导出类型推断不完善，这里使用默认导入以便在模板中直接复用组件
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import UserFormFields from "../../system/user/components/UserFormFields.vue";

// 租户表单数据类型（扩展 Tenant，包含表单相关字段）
interface TenantForm extends Tenant {
  // 基本信息
  tenantType?: string;
  icon?: string;
  expireTime?: string | null;
  remark?: string;
  // 其它配置
  verifyMethod?: "phone" | "email" | "third";
  verifyCode?: string;
  thirdPartyId?: string;
  selectedProductIds?: number[];
  // 所有者账号（占位）
  ownerUserName?: string;
  ownerPassword?: string;
  ownerEmail?: string;
  ownerPhone?: string;
}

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
const ownerFormRef = ref();

const dialogVisible = computed({
  get: () => props.visible,
  set: (val) => emit("update:visible", val),
});

const localFormData = computed({
  get: () => props.formData,
  set: (val) => emit("update:formData", val),
});

// 四步向导状态：1 基本信息 2 关联项目 3 角色配置 4 所有者账号
const activeStep = ref(0);

// 步骤配置
const stepConfig = [
  { title: "基本信息", description: "填写租户基本信息" },
  { title: "关联项目", description: "选择关联的项目" },
  { title: "角色配置", description: "查看默认角色" },
  { title: "所有者账号", description: "设置租户所有者账号" },
];

// 步骤状态模型
type StepStatus = "idle" | "pending" | "valid" | "invalid" | "warning";

const stepStatus = reactive<Record<number, StepStatus>>({
  0: "idle",
  1: "idle",
  2: "idle",
  3: "idle",
});

function resetStepStatus() {
  stepStatus[0] = "idle";
  stepStatus[1] = "idle";
  stepStatus[2] = "idle";
  stepStatus[3] = "idle";
}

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
    { id: 1, productDesc: "通用菜单", isPlatform: true },
    { id: 2, productDesc: "系统项目 SYSTEM", isPlatform: false },
    { id: 3, productDesc: "EMS储能 EMS-ENERGY", isPlatform: false },
    { id: 4, productDesc: "云网合储 CLOUD-STORAGE", isPlatform: false },
    { id: 5, productDesc: "监控变电 MONITOR-SUBSTATION", isPlatform: false },
  ],
});

// 默认选中所有平台项目
projectForm.selectedProductIds = projectForm.productOptions
  .filter((item) => item.isPlatform)
  .map((item) => item.id);

// 默认角色只读信息（可视为常量配置，后续可改为接口返回）
const defaultRoles = [
  {
    name: "管理员",
    tag: "默认最高权限角色",
    icon: "👑",
    description: "拥有该租户下所有菜单和所有设备的管理权限。",
    menuSummary: "所有页面",
    deviceSummary: "所有设备",
  },
  {
    name: "审计员",
    tag: "审计只读角色",
    icon: "📋",
    description: "仅用于查看审计日志、操作记录等信息，不具备设备控制权限。",
    menuSummary: "审计页面",
    deviceSummary: "无",
  },
];

// 所有者账号表单
const ownerForm = reactive({
  userName: "",
  password: "",
  confirmPassword: "",
  email: "",
  phone: "",
  captcha: "",
});

const ownerRules = reactive({
  userName: [{ required: true, message: "用户名不能为空", trigger: "blur" }],
  password: [
    { required: true, message: "密码不能为空", trigger: "blur" },
    {
      pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[A-Za-z\d\S]{8,}$/,
      message: "至少8位，需包含大写字母、小写字母和数字",
      trigger: "blur",
    },
  ],
  confirmPassword: [
    { required: true, message: "请再次输入密码", trigger: "blur" },
    {
      validator: (_: any, value: string, callback: (error?: Error) => void) => {
        if (!value) {
          callback(new Error("请再次输入密码"));
        } else if (value !== ownerForm.password) {
          callback(new Error("两次输入的密码不一致"));
        } else {
          callback();
        }
      },
      trigger: "blur",
    },
  ],
  email: [...formRules.email],
  phone: [...formRules.phone],
  captcha: [
    { required: true, message: "验证码不能为空", trigger: "blur" },
    {
      pattern: /^\d{4,6}$/,
      message: "验证码格式不正确",
      trigger: ["blur", "change"],
    },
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
  // 图标、到期时间、备注暂不做强校验
});

// 判断第 1 步（基础信息）是否完全未填写：用于 idle → warning 的场景
function isBasicInfoStepEmpty() {
  const data = localFormData.value || {};
  return (
    !data.tenantName &&
    !data.tenantType &&
    !data.icon &&
    !data.expireTime &&
    !data.remark
  );
}

// 判断第 1 步（基础信息）的必填项是否都已填写
function isBasicInfoRequiredFilled() {
  const data = localFormData.value || {};
  return !!data.tenantName && !!data.tenantType;
}

// 判断第 4 步（所有者账号）是否完全未填写：用于 idle → warning 的场景
function isOwnerStepEmpty() {
  return (
    !ownerForm.userName &&
    !ownerForm.password &&
    !ownerForm.confirmPassword &&
    !ownerForm.email &&
    !ownerForm.phone &&
    !ownerForm.captcha
  );
}

// 当基础信息或所有者账号被修改时，如果该步骤之前已经有校验结果，则将其状态重置为 idle，
// 以便下次跳转时重新触发自动校验，而不是继续沿用旧的“√ / ×”结果。
watch(
  () => ({ ...localFormData.value }),
  () => {
    if (stepStatus[0] !== "idle") {
      stepStatus[0] = "idle";
    }
  }
);

watch(
  () => ({ ...ownerForm }),
  () => {
    if (stepStatus[3] !== "idle") {
      stepStatus[3] = "idle";
    }
  }
);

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
  ownerFormRef.value?.resetFields?.();
  ownerFormRef.value?.clearValidate?.();
  // 重置向导状态
  activeStep.value = 0;
  resetStepStatus();
  projectForm.selectedProductIds = [];
  ownerForm.userName = "";
  ownerForm.password = "";
  ownerForm.confirmPassword = "";
  ownerForm.email = "";
  ownerForm.phone = "";
  ownerForm.captcha = "";
}

// 上一步
function handlePrevStep() {
  if (activeStep.value > 0) {
    activeStep.value -= 1;
  }
}

// 点击步骤条圆圈跳转到指定步骤（允许自由跳转）
// 规则：跳转后，前面的步骤若仍为 idle，则自动提交一次“异步校验”：
// 1）先将该步骤标记为 pending；2）校验完成后，根据结果更新为 warning / valid / invalid
// 其中：角色配置（第 3 步）为只读查看，直接标记为 valid
async function handleStepClick(targetIndex: number) {
  if (targetIndex === activeStep.value) return;

  const currentIndex = activeStep.value;

  // 先切换当前激活步骤，保证界面立即响应
  activeStep.value = targetIndex;

  // 仅在“向前跳转”时，对之前的步骤做自动校验（无论当前状态是否为 idle，都重新评估）
  if (targetIndex > currentIndex) {
    const needCheck: number[] = [];
    for (let i = 0; i < targetIndex; i++) {
      needCheck.push(i);
    }

    // 异步逐个补充校验（不阻塞 UI）
    needCheck.forEach((idx) => {
      autoValidateStep(idx);
    });
  }
}

// 项目选中判断
function isProjectSelected(id: number) {
  return projectForm.selectedProductIds.includes(id);
}

// 切换项目选中状态（平台项目默认选中且不可取消）
function toggleProject(item: ProductOption) {
  if (item.isPlatform) return;
  const index = projectForm.selectedProductIds.indexOf(item.id);
  if (index === -1) {
    projectForm.selectedProductIds.push(item.id);
  } else {
    projectForm.selectedProductIds.splice(index, 1);
  }
}

// 校验结果类型
interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

// 通用异步校验函数
async function goNextWithAsyncValidate(
  stepIndex: number,
  validateFn: () => Promise<ValidationResult> | ValidationResult
) {
  // 1. 立即将当前步骤状态置为 pending，同时进入下一步（不阻塞）
  stepStatus[stepIndex] = "pending";
  if (stepIndex < stepConfig.length - 1) {
    activeStep.value = stepIndex + 1;
  }

  // 2. 异步执行校验
  try {
    const result = await Promise.resolve(validateFn());

    // 3. 根据校验结果回写状态
    if (result.valid) {
      stepStatus[stepIndex] = "valid";
    } else if (result.errors.length > 0) {
      stepStatus[stepIndex] = "invalid";
    } else if (result.warnings.length > 0) {
      stepStatus[stepIndex] = "warning";
    } else {
      stepStatus[stepIndex] = "idle";
    }
  } catch (error) {
    // 校验异常时设为 invalid
    stepStatus[stepIndex] = "invalid";
    console.error(`步骤 ${stepIndex + 1} 校验异常:`, error);
  }
}

// 跳转后对前置步骤做自动补充校验：idle / warning / valid / invalid 均会重新评估
async function autoValidateStep(stepIndex: number) {
  // 角色配置（第 3 步）是只读查看，直接视为通过
  if (stepIndex === 2) {
    stepStatus[stepIndex] = "valid";
    return;
  }

  // 先置为 pending
  stepStatus[stepIndex] = "pending";

  try {
    let result: ValidationResult = { valid: true, errors: [], warnings: [] };

    if (stepIndex === 0) {
      // 第 1 步：基础信息
      if (isBasicInfoStepEmpty()) {
        // 什么信息都没填 → warning
        result = { valid: false, errors: [], warnings: ["未填写任何基础信息"] };
      } else {
        // 填了信息 → 按正常规则校验决定 valid / invalid
        result = await new Promise<ValidationResult>((resolve) => {
          formRef.value?.validate((valid: boolean) => {
            // 兜底校验：如果必填项未填，即使表单返回 valid 也视为失败
            const requiredFilled = isBasicInfoRequiredFilled();
            if (valid && requiredFilled) {
              resolve({ valid: true, errors: [], warnings: [] });
            } else {
              resolve({ valid: false, errors: ["表单校验失败"], warnings: [] });
            }
          });
        });
      }
    } else if (stepIndex === 1) {
      // 第 2 步：关联项目（当前逻辑认为一定通过）
      result = { valid: true, errors: [], warnings: [] };
    } else if (stepIndex === 3) {
      // 第 4 步：所有者账号
      if (isOwnerStepEmpty()) {
        result = {
          valid: false,
          errors: [],
          warnings: ["未填写任何所有者账号信息"],
        };
      } else {
        // ownerFormRef 指向的是子组件 UserFormFields（非 el-form 实例），其 expose 的 validate() 返回 Promise
        let valid = false;
        try {
          valid = !!(await ownerFormRef.value?.validate?.());
        } catch {
          valid = false;
        }
        result = valid
          ? { valid: true, errors: [], warnings: [] }
          : { valid: false, errors: ["所有者账号信息校验失败"], warnings: [] };
      }
    }

    if (result.valid) {
      stepStatus[stepIndex] = "valid";
    } else if (result.errors.length > 0) {
      stepStatus[stepIndex] = "invalid";
    } else if (result.warnings.length > 0) {
      stepStatus[stepIndex] = "warning";
    } else {
      stepStatus[stepIndex] = "idle";
    }
  } catch (error) {
    stepStatus[stepIndex] = "invalid";
    console.error(`步骤 ${stepIndex + 1} 自动校验异常:`, error);
  }
}

// 下一步或完成
const handleNextOrSubmit = useDebounceFn(async () => {
  if (activeStep.value === 0) {
    // 步骤1：基本信息校验
    await goNextWithAsyncValidate(0, async () => {
      // 若完全未填写，则认为是“空白占位” → warning
      if (isBasicInfoStepEmpty()) {
        return { valid: false, errors: [], warnings: ["未填写任何基础信息"] };
      }

      // 若有填写内容，则按正常规则校验 → valid / invalid
      return new Promise<ValidationResult>((resolve) => {
        formRef.value?.validate((valid: boolean) => {
          const requiredFilled = isBasicInfoRequiredFilled();
          if (valid && requiredFilled) {
            resolve({ valid: true, errors: [], warnings: [] });
          } else {
            resolve({ valid: false, errors: ["表单校验失败"], warnings: [] });
          }
        });
      });
    });
  } else if (activeStep.value === 1) {
    // 步骤2：关联项目（当前逻辑认为一定通过）
    await goNextWithAsyncValidate(1, async () => {
      return { valid: true, errors: [], warnings: [] };
    });
  } else if (activeStep.value === 2) {
    // 步骤3：角色配置（只读，自动通过）
    await goNextWithAsyncValidate(2, async () => {
      return { valid: true, errors: [], warnings: [] };
    });
  } else if (activeStep.value === 3) {
    // 步骤4：所有者账号（校验用户名和密码，并完成提交）
    await goNextWithAsyncValidate(3, async () => {
      // 若完全未填写，则认为是“空白占位” → warning
      if (isOwnerStepEmpty()) {
        return {
          valid: false,
          errors: [],
          warnings: ["未填写任何所有者账号信息"],
        };
      }

      // 若有填写内容，则按正常规则校验 → valid / invalid
      let valid = false;
      try {
        valid = !!(await ownerFormRef.value?.validate?.());
      } catch {
        valid = false;
      }
      return valid
        ? { valid: true, errors: [], warnings: [] }
        : { valid: false, errors: ["所有者账号信息校验失败"], warnings: [] };
    });

    // 检查所有步骤是否都为 valid
    const allValid = Object.values(stepStatus).every((status) => status === "valid");
    if (!allValid) {
      const firstInvalidStep = Object.entries(stepStatus).find(
        ([, status]) => status !== "valid"
      )?.[0];
      if (firstInvalidStep) {
        activeStep.value = Number(firstInvalidStep);
        ElMessage.warning("请完成所有步骤的配置");
      }
      return;
    }

    // 所有步骤都通过，提交数据
    emit("submit", {
      ...localFormData.value,
      selectedProductIds: projectForm.selectedProductIds,
      ownerUserName: ownerForm.userName,
      ownerPassword: ownerForm.password,
      ownerEmail: ownerForm.email,
      ownerPhone: ownerForm.phone,
      ownerCaptcha: ownerForm.captcha,
    } as TenantForm);
  }
}, 300);
</script>

<style scoped lang="scss">
.custom-steps {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  position: relative;
  padding: 0 20px;
}

.custom-step {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;

  &:first-child {
    .custom-step-line {
      display: none;
    }
  }
}

.custom-step-line {
  position: absolute;
  top: 16px;
  left: -50%;
  width: 100%;
  height: 2px;
  z-index: 0;
}

.custom-step-node {
  position: relative;
  z-index: 1;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

// 当前步骤：蓝色主题
.custom-step.is-active {
  // 当前步骤尚未有明确校验结果时，显示蓝色实心圆圈（不强调图标）
  .step-icon-idle {
    width: 0;
    height: 0;
    background-color: transparent;
  }

  // 已校验通过/失败时，在蓝色圆圈中显示对勾或叉号（颜色已移到模板中的原子类）
}

.step-icon {
  font-size: 18px;
  transition: all 0.3s;


  &.step-icon-pending {
    animation: rotating 1s linear infinite;
  }
}

@keyframes rotating {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.custom-step-content {
  margin-top: 8px;
  text-align: center;
}

.custom-step-title {
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 4px;
}

.custom-step-description {
  font-size: 12px;
}


// 表单标签上的圆圈感叹号
.form-label-warning-icon {
  margin-left: 4px;
  font-size: 14px;
  cursor: pointer;
}

// 项目卡片列表样式
.project-card-list {
  display: grid;
  /* 自适应列数：容器足够宽时一行可排 2~3 个，窄时至少一行 1 个 */
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
  width: 90%;
  max-height: 360px;
  overflow-y: auto;
  box-sizing: border-box;
}

.project-card {
  border-radius: 6px;
  padding: 12px 14px;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  flex-direction: column;
  gap: 6px;

  &:hover {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  }
}

.project-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.project-card-title {
  font-size: 14px;
  font-weight: 500;
}

.project-card-body {
  font-size: 12px;
}

.project-card-code {
  font-family: Consolas, Monaco, Menlo, "Courier New", monospace;
}

.project-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 4px;
}

.project-card-placeholder {
  width: 18px;
  height: 18px;
}

.project-card-tip {
  font-size: 12px;
}

// 菜单树样式
.menu-tree-node-label {
  font-size: 13px;
}

.step-placeholder {
  padding: 12px 0;
}

.step-placeholder-title {
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 4px;
}

.step-placeholder-desc {
  font-size: 12px;
  margin-bottom: 4px;
}

.step-placeholder-content {
  font-size: 12px;
}

// 角色卡片样式
.role-cards-wrapper {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 16px;
  margin-top: 4px;
  justify-content: center;
  max-height: 260px;
  overflow-y: auto;
  padding: 4px 0;
}

.role-card {
  border-radius: 8px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.role-card-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.role-card-icon {
  font-size: 20px;
}

.role-card-title-wrapper {
  display: flex;
  align-items: center;
  gap: 6px;
}

.role-card-title {
  font-size: 14px;
  font-weight: 500;
}

.role-card-tag {
  font-size: 12px;
  border-radius: 10px;
  padding: 2px 6px;
}

.role-card-body {
  font-size: 12px;
}

.role-card-desc {
  margin-bottom: 4px;
}

.role-card-line {
  margin: 0;
}

.role-card-footer {
  font-size: 12px;
  margin-top: 2px;
}

.role-cards-tip {
  margin-top: 8px;
  font-size: 12px;
  text-align: left;
}
</style>
