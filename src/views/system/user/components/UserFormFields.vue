<template>
  <el-form
    ref="innerFormRef"
    :model="model"
    :rules="rules"
    label-width="120px"
    :validate-on-rule-change="false"
  >
    <el-form-item label="用户名" prop="userName">
      <el-input
        v-model="model.userName"
        placeholder="请输入用户名"
        maxlength="64"
        clearable
        :disabled="disableUserName"
        @input="handleUserNameInput"
      />
    </el-form-item>

    <el-form-item v-if="!model.id" label="密码" prop="password">
      <el-input
        v-model="model.password"
        :placeholder="model.id ? '编辑时不可修改密码' : '请输入用户密码'"
        type="password"
        show-password
        maxlength="255"
        clearable
      />
    </el-form-item>

    <el-form-item v-if="!model.id" label="确认密码" prop="confirmPassword">
      <el-input
        v-model="model.confirmPassword"
        placeholder="请再次输入密码"
        type="password"
        show-password
        maxlength="255"
        clearable
      />
    </el-form-item>

    <!-- 角色 -->
    <el-form-item v-if="showRole" label="角色" prop="roleId">
      <el-select
        v-model="model.roleId"
        placeholder="请选择"
        clearable
        :disabled="disableRole"
        @change="$emit('role-change')"
      >
        <el-option
          v-for="item in roleOptions"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </el-select>
    </el-form-item>

    <!-- 所属租户 -->
    <el-form-item v-if="showTenant" label="所属租户" prop="tenantId">
      <el-select v-model="model.tenantId" placeholder="请选择所属租户" clearable>
        <el-option
          v-for="item in tenantOptions"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </el-select>
    </el-form-item>

    <!-- 手机 / 邮箱 -->
    <el-form-item label="手机号码" prop="phone">
      <el-input v-model="model.phone" placeholder="请输入手机号码" maxlength="11" clearable />
    </el-form-item>

    <el-form-item label="邮箱" prop="email">
      <el-input v-model="model.email" placeholder="请输入邮箱" maxlength="50" clearable />
    </el-form-item>

    <!-- 状态 -->
    <el-form-item v-if="showStatus" label="状态" prop="enable">
      <el-switch
        v-model="model.enable"
        inline-prompt
        active-text="正常"
        inactive-text="禁用"
        :active-value="1"
        :inactive-value="0"
      />
    </el-form-item>

    <!-- 二次认证方式 -->
    <el-form-item v-if="showAuthMethod" label="二次认证方式" prop="authMethod">
      <el-select
        v-model="model.authMethod"
        placeholder="请选择二次认证方式"
        clearable
        @change="handleAuthMethodChange"
      >
        <el-option label="暂不激活" :value="0" />
        <el-option label="邮箱验证" :value="3" />
        <el-option label="短信验证" :value="4" />
        <el-option label="第三方验证" :value="5" />
      </el-select>
    </el-form-item>

    <!-- 验证码（当选择邮箱/短信验证时显示） -->
    <el-form-item
      v-if="showAuthMethod && (model.authMethod === 3 || model.authMethod === 4)"
      label="验证码"
      prop="captcha"
    >
      <div class="flex items-center gap-2 w-full">
        <el-input
          v-model="model.captcha"
          placeholder="请输入 6 位验证码"
          maxlength="6"
          clearable
          inputmode="numeric"
          class="flex-1"
        />
        <el-button
          type="primary"
          plain
          size="small"
          :loading="sendCodeLoading"
          :disabled="sendCodeDisabled"
          @click="handleSendCaptcha"
        >
          {{ sendCodeText }}
        </el-button>
      </div>
      <template #extra>
        <span class="text-xs text-gray-500">
          将发送到{{ model.authMethod === 3 ? "邮箱" : "手机" }}：
          <span class="text-[#409eff]">
            {{ maskedContact }}
          </span>
        </span>
      </template>
    </el-form-item>

    <el-form-item v-if="showAuthMethod && model.authMethod === 5" label="验证码" prop="captcha">
      <el-link type="primary" :underline="false" @click="handleThirdPartyAuth">
        前往第三方验证
      </el-link>
    </el-form-item>

    <!-- 预留插槽：用于补充说明等额外内容 -->
    <slot />
  </el-form>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref } from "vue";
import { ElMessage } from "element-plus";
interface OptionItem {
  label: string;
  value: string;
}

interface Props {
  model: any;
  rules: any;
  roleOptions?: OptionItem[];
  tenantOptions?: OptionItem[];
  showRole?: boolean;
  showTenant?: boolean;
  showStatus?: boolean;
  showAuthMethod?: boolean;
  disableUserName?: boolean;
  disableRole?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  roleOptions: () => [],
  tenantOptions: () => [],
  showRole: true,
  showTenant: true,
  showStatus: true,
  showAuthMethod: true,
  disableUserName: false,
  disableRole: false,
});

// 仅用于在模板中通过 $emit 触发事件
const emit = defineEmits<{
  "role-change": [];
}>();

// 避免 eslint 报未使用变量（模板中的 $emit 不会计入）
void emit;

const innerFormRef = ref();

const sendCodeLoading = ref(false);
const sendCodeDisabled = ref(false);
const sendCodeText = ref("发送验证码");
const countdown = ref(0);
let timer: number | null = null;

const maskedContact = computed(() => {
  const email = props.model?.email || "";
  const phone = props.model?.phone || "";
  if (props.model.authMethod === 3 && email) {
    const [name, domain] = email.split("@");
    if (!domain) return email;
    const short = name.slice(0, 2);
    return `${short}${name.length > 2 ? "***" : ""}@${domain}`;
  }
  if (props.model.authMethod === 4 && phone) {
    if (phone.length >= 7) {
      return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
    }
    return phone;
  }
  return "（请先填写联系方式）";
});

function handleUserNameInput(value: string) {
  const filteredValue = value.replace(/[^\u4e00-\u9fa5a-zA-Z0-9_]/g, "");
  if (filteredValue !== value) {
    props.model.userName = filteredValue;
  }
}

function handleThirdPartyAuth() {
  window.open("https://www.baidu.com", "_blank");
}

function handleAuthMethodChange(value: number) {
  if (value === 0) {
    ElMessage.info("该账户仍需激活才可使用");
  }
}

function startCountdown(seconds = 60) {
  countdown.value = seconds;
  sendCodeDisabled.value = true;
  sendCodeText.value = `${countdown.value}s 后可重发`;

  if (timer) {
    window.clearInterval(timer);
  }
  timer = window.setInterval(() => {
    countdown.value -= 1;
    if (countdown.value <= 0) {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
      sendCodeDisabled.value = false;
      sendCodeText.value = "重新发送";
    } else {
      sendCodeText.value = `${countdown.value}s 后可重发`;
    }
  }, 1000);
}

async function handleSendCaptcha() {
  if (props.model.authMethod === 3 && !props.model.email) {
    ElMessage.warning("请先填写邮箱地址");
    return;
  }
  if (props.model.authMethod === 4 && !props.model.phone) {
    ElMessage.warning("请先填写手机号码");
    return;
  }

  sendCodeLoading.value = true;
  try {
    // 这里预留真实发送验证码接口调用
    // await AuthAPI.sendCaptcha({
    //   scene: "TENANT_OWNER",
    //   method: props.model.authMethod,
    //   email: props.model.email,
    //   phone: props.model.phone,
    // });

    ElMessage.success("验证码已发送，请注意查收");
    startCountdown(60);
  } catch {
    ElMessage.error("验证码发送失败，请稍后重试");
  } finally {
    sendCodeLoading.value = false;
  }
}

onUnmounted(() => {
  if (timer) {
    window.clearInterval(timer);
  }
});

defineExpose({
  validate: () => innerFormRef.value?.validate(),
  resetFields: () => innerFormRef.value?.resetFields?.(),
  clearValidate: (props?: any) => innerFormRef.value?.clearValidate?.(props),
});
</script>

