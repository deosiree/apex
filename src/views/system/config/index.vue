<!-- 系统配置 -->
<template>
  <div class="app-container-1">
    <el-card shadow="hover" class="h-full">
      <el-tabs v-model="activeName" class="security-tabs" @tab-click="handleTabClick">
        <el-tab-pane label="登录策略" name="LoginMethod">
          <el-form
            ref="loginFormRef"
            :model="loginForm"
            :rules="loginRules"
            label-width="140px"
            class="login-form"
          >
            <el-form-item label="登录方式" prop="loginMethod" required>
              <el-select
                v-model="loginForm.loginMethod"
                placeholder="请选择登录方式"
                style="width: 100%"
              >
                <el-option label="同时登录" value="simultaneous" />
                <el-option label="单点登录" value="single" />
                <el-option label="限制登录" value="limited" />
              </el-select>
            </el-form-item>

            <el-form-item label="超时登出(min)" prop="timeoutLogout" required>
              <el-input-number
                v-model="loginForm.timeoutLogout"
                :min="1"
                :max="1440"
                controls-position="right"
                style="width: 100%"
              />
            </el-form-item>

            <el-form-item label="密码错误次数" prop="passwordErrorCount" required>
              <el-input-number
                v-model="loginForm.passwordErrorCount"
                :min="1"
                :max="10"
                controls-position="right"
                style="width: 100%"
              />
            </el-form-item>

            <el-form-item label="验证码" prop="enableCaptcha">
              <el-switch
                v-model="loginForm.enableCaptcha"
                active-text="启用"
                inactive-text="禁用"
              />
            </el-form-item>

            <el-form-item
              v-if="loginForm.enableCaptcha"
              label="验证码位数"
              prop="captchaDigits"
              required
            >
              <el-input-number
                v-model="loginForm.captchaDigits"
                :min="4"
                :max="8"
                controls-position="right"
                style="width: 100%"
              />
            </el-form-item>

            <el-form-item label="登录提示" prop="enableLoginPrompt">
              <el-switch
                v-model="loginForm.enableLoginPrompt"
                active-text="启用"
                inactive-text="禁用"
              />
            </el-form-item>

            <el-form-item label="双因子校验" prop="enableTwoFactor">
              <el-switch
                v-model="loginForm.enableTwoFactor"
                active-text="启用"
                inactive-text="禁用"
              />
            </el-form-item>

            <el-form-item
              v-if="loginForm.enableTwoFactor"
              label="双因子校验方式"
              prop="twoFactorMethod"
              required
            >
              <el-radio-group v-model="loginForm.twoFactorMethod">
                <el-radio label="email">邮箱验证</el-radio>
                <el-radio label="sms">短信验证</el-radio>
              </el-radio-group>
            </el-form-item>

            <el-form-item>
              <el-button type="primary" @click="saveLoginConfig">保存配置</el-button>
              <el-button @click="resetLoginForm">重置</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>
        <el-tab-pane label="密码策略" name="PasswordMethod">
          <el-form
            ref="passwordFormRef"
            :model="passwordForm"
            :rules="passwordRules"
            label-width="140px"
            class="password-form"
          >
            <el-form-item label="定期更新" prop="enableRegularUpdate">
              <el-switch
                v-model="passwordForm.enableRegularUpdate"
                active-text="启用"
                inactive-text="禁用"
              />
            </el-form-item>

            <el-form-item
              v-if="passwordForm.enableRegularUpdate"
              label="更新周期(day)"
              prop="updatePeriod"
              required
            >
              <el-input-number
                v-model="passwordForm.updatePeriod"
                :min="1"
                :max="365"
                controls-position="right"
                style="width: 100%"
              />
            </el-form-item>

            <el-form-item
              v-if="passwordForm.enableRegularUpdate"
              label="提前提醒(day)"
              prop="advanceReminder"
              required
            >
              <el-input-number
                v-model="passwordForm.advanceReminder"
                :min="1"
                :max="30"
                controls-position="right"
                style="width: 100%"
              />
            </el-form-item>

            <el-form-item label="密码强度" prop="enablePasswordStrength">
              <el-switch
                v-model="passwordForm.enablePasswordStrength"
                active-text="启用"
                inactive-text="禁用"
              />
            </el-form-item>

            <el-form-item
              v-if="passwordForm.enablePasswordStrength"
              label="包含字符"
              prop="includeCharacters"
            >
              <el-checkbox-group v-model="passwordForm.includeCharacters">
                <el-checkbox value="uppercase">大写字母</el-checkbox>
                <el-checkbox value="lowercase">小写字母</el-checkbox>
                <el-checkbox value="numbers">数字</el-checkbox>
                <el-checkbox value="special">特殊字符</el-checkbox>
              </el-checkbox-group>
            </el-form-item>

            <el-form-item
              v-if="passwordForm.enablePasswordStrength"
              label="最小长度"
              prop="minLength"
              required
            >
              <el-input-number
                v-model="passwordForm.minLength"
                :min="6"
                :max="20"
                controls-position="right"
                style="width: 100%"
              />
            </el-form-item>

            <el-form-item label="禁用旧密码" prop="disableOldPasswords">
              <el-switch
                v-model="passwordForm.disableOldPasswords"
                active-text="启用"
                inactive-text="禁用"
              />
            </el-form-item>

            <el-form-item label="新用户默认密码" prop="defaultPassword" required>
              <el-input
                v-model="passwordForm.defaultPassword"
                placeholder="请输入新用户默认密码"
                show-password
                style="width: 100%"
              />
            </el-form-item>

            <el-form-item>
              <el-button type="primary" @click="savePasswordConfig">保存配置</el-button>
              <el-button @click="resetPasswordForm">重置</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import { ElMessage } from "element-plus";
import type { FormInstance, FormRules } from "element-plus";

defineOptions({
  name: "安全配置",
  inheritAttrs: false,
});

// 类型定义
interface LoginForm {
  loginMethod: string;
  timeoutLogout: number;
  passwordErrorCount: number;
  enableCaptcha: boolean;
  captchaDigits: number;
  enableLoginPrompt: boolean;
  enableTwoFactor: boolean;
  twoFactorMethod: string;
  enableWhitelist: boolean;
  whitelistSettings: string;
}

interface PasswordForm {
  enableRegularUpdate: boolean;
  updatePeriod: number;
  advanceReminder: number;
  enablePasswordStrength: boolean;
  includeCharacters: string[];
  minLength: number;
  disableOldPasswords: boolean;
  defaultPassword: string;
}

const activeName = ref<string>("LoginMethod");
const loginFormRef = ref<FormInstance>();
const passwordFormRef = ref<FormInstance>();

// 登录策略表单数据
const loginForm = ref<LoginForm>({
  loginMethod: "simultaneous", // 登录方式
  timeoutLogout: 10, // 超时登出时间
  passwordErrorCount: 3, // 密码错误次数
  enableCaptcha: true, // 是否启用验证码
  captchaDigits: 6, // 验证码位数
  enableLoginPrompt: true, // 是否启用登录提示
  enableTwoFactor: false, // 是否启用双因子校验
  twoFactorMethod: "email", // 双因子校验方式
  enableWhitelist: true, // 是否启用白名单验证
  whitelistSettings: "111111111", // 白名单设置
});

// 表单验证规则
const loginRules: FormRules = {
  loginMethod: [{ required: true, message: "请选择登录方式", trigger: "change" }],
  timeoutLogout: [
    { required: true, message: "请输入超时登出时间", trigger: "blur" },
    { type: "number", min: 1, max: 1440, message: "超时时间必须在1-1440分钟之间", trigger: "blur" },
  ],
  passwordErrorCount: [
    { required: true, message: "请输入密码错误次数", trigger: "blur" },
    { type: "number", min: 1, max: 10, message: "密码错误次数必须在1-10次之间", trigger: "blur" },
  ],
  captchaDigits: [
    { required: true, message: "请输入验证码位数", trigger: "blur" },
    { type: "number", min: 4, max: 8, message: "验证码位数必须在4-8位之间", trigger: "blur" },
  ],
  twoFactorMethod: [{ required: true, message: "请选择双因子校验方式", trigger: "change" }],
};

// 密码策略表单数据
const passwordForm = ref<PasswordForm>({
  enableRegularUpdate: true, // 是否启用定期更新
  updatePeriod: 30, // 更新周期(天)
  advanceReminder: 3, // 提前提醒(天)
  enablePasswordStrength: true, // 是否启用密码强度
  includeCharacters: ["uppercase", "lowercase", "numbers"], // 包含字符类型
  minLength: 8, // 最小长度
  disableOldPasswords: true, // 是否禁用旧密码
  defaultPassword: "111111111", // 新用户默认密码
});

// 密码策略表单验证规则
const passwordRules: FormRules = {
  updatePeriod: [
    { required: true, message: "请输入更新周期", trigger: "blur" },
    { type: "number", min: 1, max: 365, message: "更新周期必须在1-365天之间", trigger: "blur" },
  ],
  advanceReminder: [
    { required: true, message: "请输入提前提醒天数", trigger: "blur" },
    { type: "number", min: 1, max: 30, message: "提前提醒天数必须在1-30天之间", trigger: "blur" },
  ],
  minLength: [
    { required: true, message: "请输入最小长度", trigger: "blur" },
    { type: "number", min: 6, max: 20, message: "最小长度必须在6-20位之间", trigger: "blur" },
  ],
  defaultPassword: [
    { required: true, message: "请输入新用户默认密码", trigger: "blur" },
    { min: 6, max: 20, message: "密码长度必须在6-20位之间", trigger: "blur" },
  ],
  includeCharacters: [
    {
      validator: (rule: any, value: string[], callback: any) => {
        if (passwordForm.value.enablePasswordStrength && (!value || value.length === 0)) {
          callback(new Error("请至少选择一种字符类型"));
        } else {
          callback();
        }
      },
      trigger: "change",
    },
  ],
};

const handleTabClick = (tab: any) => {
  console.log(tab, "tab");
};

// 保存登录配置
const saveLoginConfig = async () => {
  try {
    await loginFormRef.value?.validate();
    // TODO: 调用API保存配置
    ElMessage.success("配置保存成功");
    console.log("登录配置:", loginForm.value);
  } catch (error) {
    console.error("表单验证失败:", error);
  }
};

// 重置表单
const resetLoginForm = () => {
  loginFormRef.value?.resetFields();
};

// 加载配置数据
const loadLoginConfig = async () => {
  try {
    // TODO: 调用API获取配置
    // const response = await getLoginConfig();
    // loginForm.value = response.data;
  } catch (error) {
    console.error("加载配置失败:", error);
  }
};

// 保存密码配置
const savePasswordConfig = async () => {
  try {
    await passwordFormRef.value?.validate();
    // TODO: 调用API保存配置
    ElMessage.success("密码策略配置保存成功");
    console.log("密码策略配置:", passwordForm.value);
  } catch (error) {
    console.error("表单验证失败:", error);
  }
};

// 重置密码表单
const resetPasswordForm = () => {
  passwordFormRef.value?.resetFields();
};

// 加载密码配置数据
const loadPasswordConfig = async () => {
  try {
    // TODO: 调用API获取配置
    // const response = await getPasswordConfig();
    // passwordForm.value = response.data;
  } catch (error) {
    console.error("加载密码配置失败:", error);
  }
};

onMounted(() => {
  loadLoginConfig();
  loadPasswordConfig();
});
</script>

<style scoped>
.app-container-1 {
  height: calc(100% - 16px);
  padding: 16px;
}
.login-form,
.password-form {
  max-width: 600px;
  margin-top: 20px;
}

.security-tabs {
  min-height: 400px;
}

:deep(.el-form-item__label) {
  font-weight: 500;
}

:deep(.el-switch) {
  margin-right: 8px;
}

:deep(.el-checkbox-group) {
  display: flex;
  gap: 8px;
}

:deep(.el-checkbox) {
  margin-right: 0;
}
</style>
