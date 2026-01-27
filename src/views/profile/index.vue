<template>
  <div class="profile-container app-container">
    <div class="flex flex-col h-full">
      <!-- 基本信息 -->
      <el-card class="basic-info-card" shadow="hover">
        <template #header>
          <div class="card-header">
            <span>基本信息</span>
            <!--          <el-button type="primary" link @click="handleOpenDialog(DialogType.ACCOUNT)">-->
            <!--            <el-icon><Edit /></el-icon>-->
            <!--            编辑-->
            <!--          </el-button>-->
          </div>
        </template>

        <div class="basic-info-content">
          <!-- 左侧头像 -->
          <div class="avatar-section">
            <div class="avatar-wrapper">
              <img class="user-profile__avatar" :src="userIcon" />
              <input ref="fileInput" type="file" style="display: none" @change="handleFileChange" />
            </div>
            <!--            <el-button type="default" @click="triggerFileUpload">更换头像</el-button>-->
          </div>

          <!-- 右侧用户信息 -->
          <div class="user-info-section">
            <el-descriptions :column="2" border>
              <el-descriptions-item label="姓名">
                {{ userProfile.userName || "XXX" }}
              </el-descriptions-item>
              <el-descriptions-item label="邮箱">
                {{ userProfile.email || "xxx123456@sieyuan.com" }}
              </el-descriptions-item>
              <el-descriptions-item label="手机号">
                {{ userProfile.phone || "+86 1234567890" }}
              </el-descriptions-item>
              <el-descriptions-item label="角色">
                {{ userProfile.roleName || "管理员" }}
              </el-descriptions-item>
              <!--              <el-descriptions-item label="所属租户">-->
              <!--                {{ userProfile.tenantName || "AAAAA" }}-->
              <!--              </el-descriptions-item>-->
              <el-descriptions-item label="状态">
                <el-tag type="success" size="small">启用</el-tag>
              </el-descriptions-item>
            </el-descriptions>
          </div>
        </div>
      </el-card>

      <!-- 安全设置 -->
      <el-card class="security-card data-table h-full" shadow="hover">
        <template #header>
          <div class="card-header">
            <span>安全设置</span>
          </div>
        </template>

        <div class="security-content">
          <!-- 登录密码 -->
          <div class="security-item">
            <div class="security-info">
              <div class="security-title">登录密码</div>
              <div class="security-desc">定期更换密码可以保护账户安全</div>
            </div>
            <el-button type="primary" plain @click="() => handleOpenDialog(DialogType.PASSWORD)">
              修改密码
            </el-button>
          </div>

          <!-- 手机号绑定 -->
          <div class="security-item">
            <div class="security-info">
              <div class="security-title">手机号绑定</div>
              <div class="security-desc">
                {{ userProfile.phone ? `已绑定手机号: ${userProfile.phone}` : "未绑定手机号" }}
              </div>
            </div>
            <el-button type="primary" plain @click="() => handleOpenDialog(DialogType.MOBILE)">
              {{ userProfile.mobile ? "更换手机" : "绑定手机" }}
            </el-button>
          </div>

          <!-- 邮箱绑定 -->
          <div class="security-item">
            <div class="security-info">
              <div class="security-title">邮箱绑定</div>
              <div class="security-desc">
                {{ userProfile.email ? `已绑定邮箱: ${userProfile.email}` : "未绑定邮箱" }}
              </div>
            </div>
            <el-button type="primary" plain @click="() => handleOpenDialog(DialogType.EMAIL)">
              {{ userProfile.email ? "更换邮箱" : "绑定邮箱" }}
            </el-button>
          </div>

          <!-- 双因素认证 -->
          <!--          <div class="security-item">-->
          <!--            <div class="security-info">-->
          <!--              <div class="security-title">双因素认证</div>-->
          <!--              <div class="security-desc">启用双因素认证提高账户安全性</div>-->
          <!--            </div>-->
          <!--            <el-switch v-model="twoFactorEnabled" />-->
          <!--          </div>-->
        </div>
      </el-card>
    </div>
    <!-- 弹窗 -->
    <el-dialog
      v-model="dialog.visible"
      :title="dialog.title"
      :width="500"
      draggable
      :close-on-click-modal="false"
      @close="handleDialogClose"
    >
      <!-- 账号资料 -->
      <el-form
        v-if="dialog.type === DialogType.ACCOUNT"
        ref="userProfileFormRef"
        :model="userProfileForm"
        :rules="userProfileRules"
        :label-width="100"
        @submit.prevent
      >
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="userProfileForm.email" placeholder="请输入邮箱" maxlength="64" />
        </el-form-item>
        <el-form-item label="手机号" prop="mobile">
          <el-input v-model="userProfileForm.mobile" placeholder="请输入手机号" maxlength="11" />
        </el-form-item>
        <el-form-item label="角色" prop="roleIds">
          <el-select
            v-model="userProfileForm.roleIds"
            multiple
            placeholder="请选择角色"
            style="width: 100%"
          >
            <el-option
              v-for="role in roleOptions"
              :key="role.id"
              :label="role.name"
              :value="role.id"
            />
          </el-select>
        </el-form-item>
      </el-form>

      <!-- 修改密码 -->
      <el-form
        v-if="dialog.type === DialogType.PASSWORD"
        ref="passwordChangeFormRef"
        :model="passwordChangeForm"
        :rules="passwordChangeRules"
        :label-width="100"
        @submit.prevent
      >
        <el-form-item label="原密码" prop="oldPassword">
          <el-input
            v-model="passwordChangeForm.oldPassword"
            type="password"
            show-password
            maxlength="64"
          />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input
            v-model="passwordChangeForm.newPassword"
            type="password"
            show-password
            maxlength="64"
          />
        </el-form-item>
        <el-form-item label="确认新密码" prop="confirmPassword">
          <el-input
            v-model="passwordChangeForm.confirmPassword"
            type="password"
            show-password
            maxlength="64"
          />
        </el-form-item>
      </el-form>

      <!-- 绑定手机 -->
      <el-form
        v-else-if="dialog.type === DialogType.MOBILE"
        ref="mobileBindingFormRef"
        :model="mobileUpdateForm"
        :rules="mobileBindingRules"
        :label-width="100"
        @submit.prevent
      >
        <el-form-item label="手机号码" prop="mobile">
          <el-input v-model="mobileUpdateForm.mobile" maxlength="11" />
        </el-form-item>
      </el-form>

      <!-- 绑定邮箱 -->
      <el-form
        v-else-if="dialog.type === DialogType.EMAIL"
        ref="emailBindingFormRef"
        :model="emailUpdateForm"
        :rules="emailBindingRules"
        :label-width="100"
        @submit.prevent
      >
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="emailUpdateForm.email" maxlength="64" />
        </el-form-item>
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button size="small" @click="handleCancel">取消</el-button>
          <el-button type="primary" size="small" @click="handleSubmit">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted } from "vue";
import { showNotification } from "@/utils/notification";
import type { FormInstance, FormRules } from "element-plus";
import router from "@/router";
import { useUserStoreHook } from "@/store/modules/user.store";

import UserAPI, {
  UserProfileVO,
  PasswordChangeForm,
  MobileUpdateForm,
  EmailUpdateForm,
  UserProfileForm,
  UserInfo,
} from "@/api/system/user.api";

import FileAPI from "@/api/file.api";
import userIcon from "@/assets/icons/user.png";
import { encryptPasswordOrThrow } from "@/utils/encrypt";
import { Storage } from "@/utils/storage";
// 类型定义
interface RoleOption {
  id: number;
  name: string;
}

const userProfile = ref<UserProfileVO>({ result: {} } as UserProfileVO);
// const twoFactorEnabled = ref<boolean>(true);
const roleOptions = ref<RoleOption[]>([]);
// const userStore = useUserStoreHook();
const enum DialogType {
  ACCOUNT = "account",
  PASSWORD = "password",
  MOBILE = "mobile",
  EMAIL = "email",
}

const dialog = reactive({
  visible: false,
  title: "",
  type: "" as DialogType,
});

const userProfileFormRef = ref<FormInstance>();
const passwordChangeFormRef = ref<FormInstance>();
const mobileBindingFormRef = ref<FormInstance>();
const emailBindingFormRef = ref<FormInstance>();

const userProfileForm = reactive<UserProfileForm>({
  nickname: "",
  gender: 1,
  email: "",
  mobile: "",
  roleIds: [],
});

const passwordChangeForm = reactive<PasswordChangeForm>({});
const mobileUpdateForm = reactive<MobileUpdateForm>({});
const emailUpdateForm = reactive<EmailUpdateForm>({});

const mobileTimer = ref<NodeJS.Timeout>();

const emailTimer = ref<NodeJS.Timeout>();

// 基本信息表单验证规则
const userProfileRules: FormRules = {
  email: [
    { required: true, message: "请输入邮箱", trigger: "blur" },
    {
      pattern: /\w[-\w.+]*@([A-Za-z0-9][-A-Za-z0-9]+\.)+[A-Za-z]{2,14}/,
      message: "请输入正确的邮箱地址",
      trigger: "blur",
    },
  ],
  mobile: [
    { required: true, message: "请输入手机号", trigger: "blur" },
    {
      pattern: /^1[3|4|5|6|7|8|9][0-9]\d{8}$/,
      message: "请输入正确的手机号码",
      trigger: "blur",
    },
  ],
  roleIds: [{ required: true, message: "请选择角色", trigger: "change" }],
};

// 修改密码校验规则
const passwordChangeRules: FormRules = {
  oldPassword: [
    { required: true, message: "请输入原密码", trigger: "blur" },
    {
      min: 6,
      message: "密码不能少于6位",
      trigger: "blur",
    },
  ],
  newPassword: [
    { required: true, message: "请输入新密码", trigger: "blur" },
    {
      min: 6,
      message: "密码不能少于6位",
      trigger: "blur",
    },
  ],
  confirmPassword: [
    { required: true, message: "请确认新密码", trigger: "blur" },
    {
      validator: (rule, value, callback) => {
        if (value !== passwordChangeForm.newPassword) {
          callback(new Error("两次输入的密码不一致"));
        } else {
          callback();
        }
      },
      trigger: "blur",
    },
  ],
};

// 手机号校验规则
const mobileBindingRules: FormRules = {
  mobile: [
    { required: true, message: "请输入手机号", trigger: "blur" },
    {
      pattern: /^1[3|4|5|6|7|8|9][0-9]\d{8}$/,
      message: "请输入正确的手机号码",
      trigger: "blur",
    },
  ],
  code: [{ required: true, message: "请输入验证码", trigger: "blur" }],
};

// 邮箱校验规则
const emailBindingRules: FormRules = {
  email: [
    { required: true, message: "请输入邮箱", trigger: "blur" },
    {
      pattern: /\w[-\w.+]*@([A-Za-z0-9][-A-Za-z0-9]+\.)+[A-Za-z]{2,14}/,
      message: "请输入正确的邮箱地址",
      trigger: "blur",
    },
  ],
  code: [{ required: true, message: "请输入验证码", trigger: "blur" }],
};

/**
 * 打开弹窗
 */
const handleOpenDialog = (type: DialogType) => {
  dialog.type = type;
  dialog.visible = true;
  switch (type) {
    case DialogType.ACCOUNT:
      dialog.title = "编辑基本信息";
      // 回填表单数据
      userProfileForm.id = userProfile.value.id;
      userProfileForm.gender = userProfile.value.gender || 1;
      userProfileForm.email = userProfile.value.email || "";
      userProfileForm.mobile = userProfile.value.mobile || "";
      userProfileForm.roleIds = userProfile.value.roleIds || [];
      break;
    case DialogType.PASSWORD:
      dialog.title = "修改密码";
      break;
    case DialogType.MOBILE:
      dialog.title = userProfile.value.mobile ? "更换手机" : "绑定手机";
      break;
    case DialogType.EMAIL:
      dialog.title = userProfile.value.email ? "更换邮箱" : "绑定邮箱";
      break;
  }
};
/**
 * 提交表单
 */
const handleSubmit = async () => {
  const userInfo = Storage.get<UserInfo>("userInfo") as any;

  // 检查用户信息是否存在且 id 不为 undefined
  if (!userInfo || userInfo.id === undefined) {
    showNotification("用户信息过期，请重新登录", { type: "error", title: "提示" });
    // 重置用户状态
    await useUserStoreHook().resetAllState();
    // 跳转到登录页，保留当前路由用于登录后跳转
    const currentPath = router.currentRoute.value.fullPath;
    await router.push(`/login?redirect=${encodeURIComponent(currentPath)}`);
    return;
  }

  if (dialog.type === DialogType.ACCOUNT) {
    try {
      await userProfileFormRef.value?.validate();
      await UserAPI.updateProfile(userProfileForm);
      showNotification("基本信息修改成功", { type: "success" });
      dialog.visible = false;
      await loadUserProfile();
    } catch (error) {
      console.error("表单验证失败:", error);
    }
  } else if (dialog.type === DialogType.PASSWORD) {
    await passwordChangeFormRef.value?.validate();
    if (passwordChangeForm.newPassword && passwordChangeForm.oldPassword) {
      const data = {
        id: String(userInfo.id),
        newPassword: encryptPasswordOrThrow(passwordChangeForm.newPassword),
        oldPassword: encryptPasswordOrThrow(passwordChangeForm.oldPassword),
      };
      UserAPI.changePassword(data).then(() => {
        showNotification("密码修改成功", { type: "success" });
        dialog.visible = false;
      });
    }
  } else if (dialog.type === DialogType.MOBILE) {
    try {
      await mobileBindingFormRef.value?.validate();
      await UserAPI.bindOrChangeMobile({
        phone: mobileUpdateForm.mobile?.trim(),
        id: String(userInfo.id),
      });
      showNotification("手机号更新成功", { type: "success" });
      dialog.visible = false;
      await loadUserProfile();
    } catch (error) {
      console.error("表单验证失败:", error);
    }
  } else if (dialog.type === DialogType.EMAIL) {
    try {
      await emailBindingFormRef.value?.validate();
      await UserAPI.bindOrChangeEmail({
        email: emailUpdateForm.email?.trim(),
        id: String(userInfo.id),
      });
      showNotification("邮箱更新成功", { type: "success" });
      dialog.visible = false;
      await loadUserProfile();
    } catch (error) {
      console.error("表单验证失败:", error);
    }
  }
};

/**
 * 清空表单数据
 */
const resetFormData = () => {
  if (dialog.type === DialogType.ACCOUNT) {
    userProfileFormRef.value?.resetFields();
    userProfileFormRef.value?.clearValidate();
    // 重置表单数据
    Object.assign(userProfileForm, {
      nickname: "",
      gender: 1,
      email: "",
      mobile: "",
      roleIds: [],
      status: 1,
    });
  } else if (dialog.type === DialogType.PASSWORD) {
    passwordChangeFormRef.value?.resetFields();
    passwordChangeFormRef.value?.clearValidate();
    Object.assign(passwordChangeForm, {
      oldPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
  } else if (dialog.type === DialogType.MOBILE) {
    mobileBindingFormRef.value?.resetFields();
    mobileBindingFormRef.value?.clearValidate();
    Object.assign(mobileUpdateForm, {
      mobile: "",
      code: "",
    });
  } else if (dialog.type === DialogType.EMAIL) {
    emailBindingFormRef.value?.resetFields();
    emailBindingFormRef.value?.clearValidate();
    Object.assign(emailUpdateForm, {
      email: "",
      code: "",
    });
  }
};

/**
 * 对话框关闭事件
 */
const handleDialogClose = () => {
  resetFormData();
};

/**
 * 取消
 */
const handleCancel = () => {
  dialog.visible = false;
  resetFormData();
};

const fileInput = ref<HTMLInputElement | null>(null);

// const triggerFileUpload = () => {
//   fileInput.value?.click();
// };

const handleFileChange = async (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files ? target.files[0] : null;
  if (file) {
    try {
      const data = await FileAPI.uploadFile(file);
      userProfile.value.avatar = data.url;
      await UserAPI.updateProfile({
        avatar: data.url,
      });
      showNotification("头像更新成功", { type: "success" });
    } catch (error) {
      console.error("头像上传失败：" + error);
      showNotification("头像上传失败", { type: "error" });
    }
  }
};

/** 加载角色选项 */
// const loadRoleOptions = async () => {
//   try {
//     // const response = await RoleAPI.getRoleList();
//     // roleOptions.value = response.data;
//   } catch (error) {
//     console.error("加载角色选项失败:", error);
//   }
// };

/** 加载用户信息 */
const loadUserProfile = async () => {
  //有用户信息菜拿详情
  const userInfo = Storage.get<UserInfo>("userInfo") as any;
  if (userInfo?.id) {
    const res = await UserAPI.getProfile({ id: Number(userInfo.id) });
    userProfile.value = res.result;
  }
};

onMounted(async () => {
  if (mobileTimer.value) {
    clearInterval(mobileTimer.value);
  }
  if (emailTimer.value) {
    clearInterval(emailTimer.value);
  }
  await loadUserProfile();
  // await loadRoleOptions();
});
</script>

<style lang="scss" scoped>
.basic-info-card {
  margin-bottom: 13px;
}
.basic-info-card,
.security-card {
  border-radius: 8px;

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 16px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }
}

.basic-info-content {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

.avatar-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
  align-items: center;
  min-width: 150px;

  .avatar-wrapper {
    position: relative;
  }

  .el-button {
    width: 120px;
  }
}

/* 基本信息 - 描述列表样式 */
.user-info-section {
  flex: 1;
  margin: auto;
  :deep(.el-descriptions) {
    .el-descriptions__label {
      width: 120px;
      font-weight: 600;
      color: var(--el-text-color-regular);
      background-color: var(--profile-item);
    }

    .el-descriptions__content {
      color: var(--el-text-color-primary);
    }
  }
}

.security-content {
  .security-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px;
    margin-bottom: 16px;
    background-color: var(--profile-item);

    &:last-child {
      border-bottom: none;
    }

    .security-info {
      flex: 1;

      .security-title {
        margin-bottom: 4px;
        font-size: 16px;
        font-weight: 500;
        color: var(--el-text-color-primary);
      }

      .security-desc {
        font-size: 14px;
        color: var(--el-text-color-secondary);
      }
    }

    .el-button {
      display: flex;
      gap: 4px;
      align-items: center;
    }
  }
}

.el-dialog {
  .el-dialog__header {
    padding: 20px;
    margin: 0;
  }

  .el-dialog__body {
    padding: 30px 20px;
  }

  .el-dialog__footer {
    padding: 0 20px 20px 0;
  }
}

// 响应式适配
@media (max-width: 768px) {
  .profile-container {
    padding: 10px;
  }

  .basic-info-content {
    flex-direction: column;
    gap: 16px;
  }

  .user-info-section .info-grid {
    flex: 1;
    grid-template-columns: 1fr;
    width: 100%;
  }

  .security-item {
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
  }
}
</style>
