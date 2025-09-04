<template>
  <div>
    <h3 text-center m-0 mb-20px>{{ t("login.login") }}</h3>
    <el-form
      ref="loginFormRef"
      :model="loginFormData"
      :rules="loginRules"
      size="large"
      :validate-on-rule-change="false"
    >
      <!-- 用户名 -->
      <el-form-item prop="username">
        <el-input v-model.trim="loginFormData.username" :placeholder="t('login.username')">
          <template #prefix>
            <el-icon><User /></el-icon>
          </template>
        </el-input>
      </el-form-item>

      <!-- 密码 -->
      <el-tooltip :visible="isCapsLock" :content="t('login.capsLock')" placement="right">
        <el-form-item prop="password">
          <el-input
            v-model.trim="loginFormData.password"
            :placeholder="t('login.password')"
            type="password"
            show-password
            @keyup="checkCapsLock"
            @keyup.enter="handleLoginSubmit"
          >
            <template #prefix>
              <el-icon><Lock /></el-icon>
            </template>
          </el-input>
        </el-form-item>
      </el-tooltip>

      <!-- 验证码 -->
      <el-form-item prop="captchaCode">
        <div flex>
          <el-input
            v-model.trim="loginFormData.captchaCode"
            :placeholder="t('login.captchaCode')"
            @keyup.enter="handleLoginSubmit"
          >
            <template #prefix>
              <div class="i-svg:captcha" />
            </template>
          </el-input>
          <div cursor-pointer h="[40px]" w="[120px]" flex-center ml-10px @click="getCaptcha">
            <el-icon v-if="codeLoading" class="is-loading"><Loading /></el-icon>
            <img
              v-else
              object-cover
              border-rd-4px
              p-1px
              shadow="[0_0_0_1px_var(--el-border-color)_inset]"
              :src="captchaBase64"
              alt="code"
            />
          </div>
        </div>
      </el-form-item>

      <!-- 手机或邮箱验证码 -->
      <el-form-item v-if="showVerificationCode" prop="authCode">
        <div flex>
          <el-input
            v-model.trim="loginFormData.authCode"
            :placeholder="
              verificationCodeType === 'mobile' ? '请输入手机验证码' : '请输入邮箱验证码'
            "
            @keyup.enter="handleLoginSubmit"
          >
            <template #prefix>
              <el-icon><Message /></el-icon>
            </template>
          </el-input>
          <div
            cursor-pointer
            h="[40px]"
            w="[120px]"
            flex-center
            ml-10px
            class="sendCode"
            @click="sendVerificationCode"
          >
            <el-button
              :disabled="!canSendCode || countdown > 0"
              :loading="sendCodeLoading"
              type="primary"
              class="w-full h-full"
            >
              {{ countdown > 0 ? `${countdown}s后重发` : `发送验证码` }}
            </el-button>
          </div>
        </div>
      </el-form-item>

      <div class="flex-x-between w-full">
        <el-checkbox v-model="loginFormData.rememberMe">{{ t("login.rememberMe") }}</el-checkbox>
        <el-link type="primary" underline="never" @click="toOtherForm('resetPwd')">
          {{ t("login.forgetPassword") }}
        </el-link>
      </div>

      <!-- 登录按钮 -->
      <el-form-item>
        <el-button :loading="loading" type="primary" class="w-full" @click="handleLoginSubmit">
          {{ t("login.login") }}
        </el-button>
      </el-form-item>
      <div class="third-party-login">
        <div class="divider-container">
          <div class="divider-line"></div>
          <span class="divider-text">双因素认证方式</span>
          <div class="divider-line"></div>
        </div>
        <div class="flex-center gap-x-5 w-full text-[var(--el-text-color-secondary)]">
          <CommonWrapper
            :class="{ active: verificationCodeType === 'mobile' }"
            @click="switchToMobile"
          >
            <el-icon><PhoneFilled /></el-icon>
          </CommonWrapper>
          <CommonWrapper
            :class="{ active: verificationCodeType === 'email' }"
            @click="switchToEmail"
          >
            <div text-20px class="i-svg:email" />
          </CommonWrapper>
        </div>
      </div>
    </el-form>
  </div>
</template>
<script setup lang="ts">
import type { FormInstance } from "element-plus";
import { LocationQuery, RouteLocationRaw, useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import AuthAPI, { type LoginFormData } from "@/api/auth.api";

import router from "@/router";
import { useUserStore } from "@/store";
import { Auth } from "@/utils/auth";
import { encryptPasswordOrThrow } from "@/utils/encrypt";
import CommonWrapper from "@/components/CommonWrapper/index.vue";

const { t } = useI18n();
const userStore = useUserStore();
const route = useRoute();

onMounted(() => getCaptcha());

const loginFormRef = ref<FormInstance>();
const loading = ref(false);
// 是否大写锁定
const isCapsLock = ref(false);
// 验证码图片Base64字符串
const captchaBase64 = ref();
// 记住我
const rememberMe = Auth.getRememberMe();
// 发送验证码相关
const sendCodeLoading = ref(false);
const countdown = ref(0);
const countdownTimer = ref<NodeJS.Timeout | null>(null);
// 验证码类型：mobile-手机，email-邮箱
const verificationCodeType = ref<"mobile" | "email" | "">("");
// 是否显示验证码输入框
const showVerificationCode = ref(false);

const loginFormData = ref<LoginFormData>({
  username: "",
  password: "123456",
  captchaKey: "",
  captchaCode: "",
  authCode: "",
  rememberMe,
  loginType: 0, // 登录类型 0是用户名，1是手机号，2是邮箱
});

const loginRules = computed(() => {
  const rules: any = {
    username: [
      {
        required: true,
        trigger: "blur",
        message: t("login.message.username.required"),
      },
    ],
    password: [
      {
        required: true,
        trigger: "blur",
        message: t("login.message.password.required"),
      },
      {
        min: 6,
        message: t("login.message.password.min"),
        trigger: "blur",
      },
    ],
    captchaCode: [
      {
        required: true,
        trigger: "blur",
        message: t("login.message.captchaCode.required"),
      },
    ],
  };

  // 验证码验证规则（只有在显示验证码输入框时才验证）
  if (showVerificationCode.value) {
    rules.authCode = [
      {
        required: true,
        trigger: "blur",
        message: verificationCodeType.value === "mobile" ? "请输入手机验证码" : "请输入邮箱验证码",
      },
    ];
  }

  return rules;
});

// 计算是否可以发送验证码
const canSendCode = computed(() => {
  const username = loginFormData.value.username?.trim();
  if (!username) return false;
  return true;
});

// 发送验证码
async function sendVerificationCode() {
  if (!canSendCode.value) {
    ElMessage.warning(`请输入正确的${verificationCodeType.value === "mobile" ? "手机号" : "邮箱"}`);
    return;
  }

  try {
    sendCodeLoading.value = true;
    const username = loginFormData.value.username.trim();
    if (verificationCodeType.value === "mobile") {
      // 发送手机验证码
      await AuthAPI.sendAuthCode({
        userName: username,
        type: detectLoginType(loginFormData.value.username),
      });
      ElMessage.success("手机验证码已发送");
    } else if (verificationCodeType.value === "email") {
      // 发送邮箱验证码
      await AuthAPI.sendAuthCode({
        userName: username,
        type: detectLoginType(loginFormData.value.username),
      });
      ElMessage.success("邮箱验证码已发送");
    }
    // 开始倒计时
    startCountdown();
  } catch (error) {
    console.error("发送验证码失败:", error);
    ElMessage.error("发送验证码失败，请重试");
  } finally {
    sendCodeLoading.value = false;
  }
}

// 开始倒计时
function startCountdown() {
  countdown.value = 60;
  countdownTimer.value = setInterval(() => {
    countdown.value--;
    if (countdown.value <= 0) {
      clearInterval(countdownTimer.value!);
      countdownTimer.value = null;
    }
  }, 1000);
}

// 清理倒计时
function clearCountdown() {
  if (countdownTimer.value) {
    clearInterval(countdownTimer.value);
    countdownTimer.value = null;
  }
  countdown.value = 0;
}

// 切换到手机验证码
function switchToMobile() {
  verificationCodeType.value = "mobile";
  showVerificationCode.value = true;
  // 切换类型时清空验证码和倒计时
  loginFormData.value.authCode = "";
  clearCountdown();
}

// 切换到邮箱验证码
function switchToEmail() {
  verificationCodeType.value = "email";
  showVerificationCode.value = true;
  // 切换类型时清空验证码和倒计时
  loginFormData.value.authCode = "";
  clearCountdown();
}

// 组件卸载时清理倒计时
onUnmounted(() => {
  clearCountdown();
});

// 获取验证码
const codeLoading = ref(false);
function getCaptcha() {
  codeLoading.value = true;
  AuthAPI.getCaptcha()
    .then((data) => {
      loginFormData.value.captchaKey = data.captchaKey;
      captchaBase64.value = data.captchaCode;
    })
    .finally(() => (codeLoading.value = false));
}

/**
 * 检测登录类型
 * @param username 用户名
 * @returns 登录类型：0-用户名，1-手机号，2-邮箱
 */
function detectLoginType(username: string): number {
  if (!username) return 0;

  // 手机号正则：1开头的11位数字
  const phoneRegex = /^1[3-9]\d{9}$/;
  if (phoneRegex.test(username)) {
    return 1; // 手机号
  }

  // 邮箱正则：包含@符号的标准邮箱格式
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (emailRegex.test(username)) {
    return 2; // 邮箱
  }

  return 0; // 用户名
}

/**
 * 监听用户名变化，自动检测登录类型
 */
watch(
  () => loginFormData.value.username,
  (newUsername) => {
    if (newUsername) {
      loginFormData.value.loginType = detectLoginType(newUsername);
    }
  },
  { immediate: true }
);

/**
 * 登录提交
 */
async function handleLoginSubmit() {
  try {
    // 1. 表单验证
    const valid = await loginFormRef.value?.validate();
    if (!valid) return;

    loading.value = true;

    let loginData: LoginFormData & { authCode?: string };
    let detectedLoginType: number;
    try {
      detectedLoginType = detectLoginType(loginFormData.value.username);
      loginData = {
        ...loginFormData.value,
        password: encryptPasswordOrThrow(loginFormData.value.password),
        loginType: detectedLoginType,
        authCode: "",
      };

      // 只有在显示验证码输入框时才需要验证码
      if (showVerificationCode.value) {
        if (!loginFormData.value.authCode?.trim()) {
          ElMessage.error(
            verificationCodeType.value === "mobile" ? "请输入手机验证码" : "请输入邮箱验证码"
          );
          loading.value = false;
          return;
        }
        loginData.authCode = loginFormData.value.authCode.trim();
        loginData.loginType = verificationCodeType.value === "mobile" ? 4 : 3;
      }
    } catch {
      ElMessage.error("密码加密失败，请重试");
      loading.value = false;
      return;
    }
    // 3. 执行登录
    await userStore.login(loginData);

    // 3. 获取用户信息（包含用户角色，用于路由生成）
    // await userStore.getUserInfo();

    // 4. 登录成功，让路由守卫处理跳转逻辑
    // 解析目标地址，但不直接跳转
    const redirect = resolveRedirectTarget(route.query);

    // 通过替换当前路由触发路由守卫，让守卫处理后续的路由生成和跳转
    await router.replace(redirect);

    // 5. 记住我功能已实现，根据用户选择决定token的存储方式:
    // - 选中"记住我": token存储在localStorage中，浏览器关闭后仍然有效
    // - 未选中"记住我": token存储在sessionStorage中，浏览器关闭后失效
  } catch (error) {
    // 6. 统一错误处理
    getCaptcha(); // 刷新验证码
    console.error("登录失败:", error);
  } finally {
    loading.value = false;
  }
}

/**
 * 解析重定向目标
 *
 * @param query 路由查询参数
 * @returns 标准化后的路由地址
 */
function resolveRedirectTarget(query: LocationQuery): RouteLocationRaw {
  // 默认跳转路径
  const defaultPath = "/";

  // 获取原始重定向路径
  const rawRedirect = (query.redirect as string) || defaultPath;

  try {
    // 6. 使用Vue Router解析路径
    const resolved = router.resolve(rawRedirect);
    return {
      path: resolved.path,
      query: resolved.query,
    };
  } catch {
    // 7. 异常处理：返回安全路径
    return { path: defaultPath };
  }
}

// 检查输入大小写
function checkCapsLock(event: KeyboardEvent) {
  // 防止浏览器密码自动填充时报错
  if (event instanceof KeyboardEvent) {
    isCapsLock.value = event.getModifierState("CapsLock");
  }
}

const emit = defineEmits(["update:modelValue"]);
function toOtherForm(type: "register" | "resetPwd") {
  emit("update:modelValue", type);
}
</script>

<style lang="scss" scoped>
.sendCode .el-button--large {
  padding: 12px 15px !important;
}

.third-party-login {
  .flex-center {
    .active {
      color: white;
      background-color: var(--el-color-primary);
      border-color: var(--el-color-primary);
    }
  }
  .divider-container {
    display: flex;
    align-items: center;
    margin: 20px 0;

    .divider-line {
      flex: 1;
      height: 1px;
      background: linear-gradient(to right, transparent, var(--el-border-color-light), transparent);
    }

    .divider-text {
      padding: 0 16px;
      font-size: 12px;
      color: var(--el-text-color-regular);
      white-space: nowrap;
    }
  }
}
</style>
