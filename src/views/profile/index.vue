<template>
  <div class="profile-container">
    <!-- 基本信息 -->
    <el-card class="basic-info-card">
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
            <img
              class="user-profile__avatar"
              :src="userStore.userInfo.headerImg ? userStore.userInfo.headerImg : userIcon"
            />
            <input ref="fileInput" type="file" style="display: none" @change="handleFileChange" />
          </div>
          <el-button type="default" @click="triggerFileUpload">更换头像</el-button>
        </div>

        <!-- 右侧用户信息 -->
        <div class="user-info-section">
          <div class="info-grid">
            <div class="info-item">
              <div class="info-label">姓名</div>
              <div class="info-value">{{ userProfile.userName || "XXX" }}</div>
            </div>
            <div class="info-item">
              <div class="info-label">邮箱</div>
              <div class="info-value">{{ userProfile.email || "xxx123456@sieyuan.com" }}</div>
            </div>
            <div class="info-item">
              <div class="info-label">手机号</div>
              <div class="info-value">{{ userProfile.phone || "+86 1234567890" }}</div>
            </div>
            <div class="info-item">
              <div class="info-label">角色</div>
              <div class="info-value">{{ userProfile.roleName || "管理员" }}</div>
            </div>
            <div class="info-item">
              <div class="info-label">所属租户</div>
              <div class="info-value">{{ userProfile.tenantName || "AAAAA" }}</div>
            </div>
            <div class="info-item">
              <div class="info-label">状态</div>
              <div class="info-value">
                <el-tag type="success" size="small">启用</el-tag>
              </div>
            </div>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 安全设置 -->
    <el-card class="security-card">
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
          <el-button type="default" @click="() => handleOpenDialog(DialogType.PASSWORD)">
            <div class="i-svg:modify_password mr-5px"></div>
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
          <el-button type="default" @click="() => handleOpenDialog(DialogType.MOBILE)">
            <div class="i-svg:common-phone mr-5px"></div>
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
          <el-button type="default" @click="() => handleOpenDialog(DialogType.EMAIL)">
            <div class="i-svg:email mr-5px"></div>
            {{ userProfile.email ? "更换邮箱" : "绑定邮箱" }}
          </el-button>
        </div>

        <!-- 双因素认证 -->
        <div class="security-item">
          <div class="security-info">
            <div class="security-title">双因素认证</div>
            <div class="security-desc">启用双因素认证提高账户安全性</div>
          </div>
          <el-switch v-model="twoFactorEnabled" />
        </div>
      </div>
    </el-card>

    <!-- 弹窗 -->
    <el-dialog v-model="dialog.visible" :title="dialog.title" :width="500" draggable>
      <!-- 账号资料 -->
      <el-form
        v-if="dialog.type === DialogType.ACCOUNT"
        ref="userProfileFormRef"
        :model="userProfileForm"
        :rules="userProfileRules"
        :label-width="100"
      >
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="userProfileForm.email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="手机号" prop="mobile">
          <el-input v-model="userProfileForm.mobile" placeholder="请输入手机号" />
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
      >
        <el-form-item label="原密码" prop="oldPassword">
          <el-input v-model="passwordChangeForm.oldPassword" type="password" show-password />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input v-model="passwordChangeForm.newPassword" type="password" show-password />
        </el-form-item>
        <!--        <el-form-item label="确认密码" prop="confirmPassword">-->
        <!--          <el-input v-model="passwordChangeForm.confirmPassword" type="password" show-password />-->
        <!--        </el-form-item>-->
      </el-form>

      <!-- 绑定手机 -->
      <el-form
        v-else-if="dialog.type === DialogType.MOBILE"
        ref="mobileBindingFormRef"
        :model="mobileUpdateForm"
        :rules="mobileBindingRules"
        :label-width="100"
      >
        <el-form-item label="手机号码" prop="mobile">
          <el-input v-model="mobileUpdateForm.mobile" style="width: 250px" />
        </el-form-item>
        <!--        <el-form-item label="验证码" prop="code">-->
        <!--          <el-input v-model="mobileUpdateForm.code" style="width: 250px">-->
        <!--            <template #append>-->
        <!--              <el-button :disabled="mobileCountdown > 0" @click="handleSendMobileCode">-->
        <!--                {{ mobileCountdown > 0 ? `${mobileCountdown}s后重新发送` : "发送验证码" }}-->
        <!--              </el-button>-->
        <!--            </template>-->
        <!--          </el-input>-->
        <!--        </el-form-item>-->
      </el-form>

      <!-- 绑定邮箱 -->
      <el-form
        v-else-if="dialog.type === DialogType.EMAIL"
        ref="emailBindingFormRef"
        :model="emailUpdateForm"
        :rules="emailBindingRules"
        :label-width="100"
      >
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="emailUpdateForm.email" style="width: 250px" />
        </el-form-item>
        <!--        <el-form-item label="验证码" prop="code">-->
        <!--          <el-input v-model="emailUpdateForm.code" style="width: 250px">-->
        <!--            <template #append>-->
        <!--              <el-button :disabled="emailCountdown > 0" @click="handleSendEmailCode">-->
        <!--                {{ emailCountdown > 0 ? `${emailCountdown}s后重新发送` : "发送验证码" }}-->
        <!--              </el-button>-->
        <!--            </template>-->
        <!--          </el-input>-->
        <!--        </el-form-item>-->
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="handleCancel">取消</el-button>
          <el-button type="primary" @click="handleSubmit">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted } from "vue";
import { ElMessage } from "element-plus";
import type { FormInstance, FormRules } from "element-plus";

import UserAPI, {
  UserProfileVO,
  PasswordChangeForm,
  MobileUpdateForm,
  EmailUpdateForm,
  UserProfileForm,
} from "@/api/system/user.api";

import FileAPI from "@/api/file.api";

// import { Edit } from "@element-plus/icons-vue";
import { useUserStoreHook } from "@/store";
import userIcon from "@/assets/icons/user.png";
import { encryptPasswordOrThrow } from "@/utils/encrypt";
// import AuthApi from "@/api/auth.api";
// 类型定义
interface RoleOption {
  id: number;
  name: string;
}

const userProfile = ref<UserProfileVO>({ result: {} } as UserProfileVO);
const twoFactorEnabled = ref<boolean>(true);
const roleOptions = ref<RoleOption[]>([]);
const userStore = useUserStoreHook();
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

// const mobileCountdown = ref<number>(0);
const mobileTimer = ref<NodeJS.Timeout>();

// const emailCountdown = ref<number>(0);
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
  oldPassword: [{ required: true, message: "请输入原密码", trigger: "blur" }],
  newPassword: [{ required: true, message: "请输入新密码", trigger: "blur" }],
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
 * 发送手机验证码
 */
// function handleSendMobileCode() {
//   if (!mobileUpdateForm.mobile) {
//     ElMessage.error("请输入手机号");
//     return;
//   }
//   const reg = /^1[3-9]\d{9}$/;
//   if (!reg.test(mobileUpdateForm.mobile)) {
//     ElMessage.error("手机号格式不正确");
//     return;
//   }
//
//   UserAPI.sendMobileCode(mobileUpdateForm.mobile).then(() => {
//     ElMessage.success("验证码发送成功");
//     mobileCountdown.value = 60;
//     mobileTimer.value = setInterval(() => {
//       if (mobileCountdown.value > 0) {
//         mobileCountdown.value -= 1;
//       } else {
//         clearInterval(mobileTimer.value!);
//       }
//     }, 1000);
//   });
// }

/**
 * 发送邮箱验证码
 */
// function handleSendEmailCode() {
//   if (!emailUpdateForm.email) {
//     ElMessage.error("请输入邮箱");
//     return;
//   }
//   const reg = /\w[-\w.+]*@([A-Za-z0-9][-A-Za-z0-9]+\.)+[A-Za-z]{2,14}/;
//   if (!reg.test(emailUpdateForm.email)) {
//     ElMessage.error("邮箱格式不正确");
//     return;
//   }
//   UserAPI.update({
//     id: useUserStoreHook().userInfo.id,
//     email: emailUpdateForm.email,
//   }).then((res) => {
//     console.log(res, "res");
//   });
//
//   AuthApi.sendAuthCode({ userName: userProfile.value.userName, type: 0 }).then(() => {
//     ElMessage.success("验证码发送成功");
//     emailCountdown.value = 60;
//     emailTimer.value = setInterval(() => {
//       if (emailCountdown.value > 0) {
//         emailCountdown.value -= 1;
//       } else {
//         clearInterval(emailTimer.value!);
//       }
//     }, 1000);
//   });
// }

/**
 * 提交表单
 */
const handleSubmit = async () => {
  if (dialog.type === DialogType.ACCOUNT) {
    try {
      await userProfileFormRef.value?.validate();
      await UserAPI.updateProfile(userProfileForm);
      ElMessage.success("基本信息修改成功");
      dialog.visible = false;
      await loadUserProfile();
    } catch (error) {
      console.error("表单验证失败:", error);
    }
  } else if (dialog.type === DialogType.PASSWORD) {
    await passwordChangeFormRef.value?.validate();
    if (passwordChangeForm.newPassword && passwordChangeForm.oldPassword) {
      const data = {
        id: String(useUserStoreHook().userInfo.id),
        newPassword: encryptPasswordOrThrow(passwordChangeForm.newPassword),
        oldPassword: encryptPasswordOrThrow(passwordChangeForm.oldPassword),
      };
      UserAPI.changePassword(data).then(() => {
        ElMessage.success("密码修改成功");
        dialog.visible = false;
      });
    }
  } else if (dialog.type === DialogType.MOBILE) {
    UserAPI.bindOrChangeMobile({
      phone: mobileUpdateForm.mobile,
      id: Number(useUserStoreHook().userInfo.id),
    }).then(() => {
      ElMessage.success("手机号更新成功");
      dialog.visible = false;
      loadUserProfile();
    });
  } else if (dialog.type === DialogType.EMAIL) {
    UserAPI.bindOrChangeEmail({
      ...emailUpdateForm,
      id: Number(useUserStoreHook().userInfo.id),
    }).then(() => {
      ElMessage.success("邮箱更新成功");
      dialog.visible = false;
      loadUserProfile();
    });
  }
};

/**
 * 取消
 */
const handleCancel = () => {
  dialog.visible = false;
  if (dialog.type === DialogType.ACCOUNT) {
    userProfileFormRef.value?.resetFields();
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
  } else if (dialog.type === DialogType.MOBILE) {
    mobileBindingFormRef.value?.resetFields();
  } else if (dialog.type === DialogType.EMAIL) {
    emailBindingFormRef.value?.resetFields();
  }
};

const fileInput = ref<HTMLInputElement | null>(null);

const triggerFileUpload = () => {
  fileInput.value?.click();
};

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
      ElMessage.success("头像更新成功");
    } catch (error) {
      console.error("头像上传失败：" + error);
      ElMessage.error("头像上传失败");
    }
  }
};

/** 加载角色选项 */
const loadRoleOptions = async () => {
  try {
    // 假设有获取角色列表的API
    // const response = await RoleAPI.getRoleList();
    // roleOptions.value = response.data;

    // 临时模拟数据
    roleOptions.value = [
      { id: 1, name: "管理员" },
      { id: 2, name: "普通用户" },
      { id: 3, name: "访客" },
    ];
  } catch (error) {
    console.error("加载角色选项失败:", error);
  }
};

/** 加载用户信息 */
const loadUserProfile = async () => {
  const res = await UserAPI.getProfile({ id: Number(userStore.userInfo.id) });
  userProfile.value = res.result;
};

onMounted(async () => {
  if (mobileTimer.value) {
    clearInterval(mobileTimer.value);
  }
  if (emailTimer.value) {
    clearInterval(emailTimer.value);
  }
  await loadUserProfile();
  await loadRoleOptions();
});
</script>

<style lang="scss" scoped>
.profile-container {
  min-height: calc(100vh - 84px);
  padding: 20px;
  background-color: #f5f5f5;
}

.basic-info-card,
.security-card {
  margin-bottom: 20px;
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

/* 基本信息 - 标签列样式 */
.user-info-section {
  flex: 1;
  .info-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;

    .info-item {
      display: flex;
      /* 保持现有的对齐和下边距 */
      align-items: center;
      border-right: 1px solid #e4e7ed;
      border-bottom: 1px solid #e4e7ed;
      .info-label {
        box-sizing: border-box;
        width: 144px;
        min-width: 100px; /* 统一标签宽度 */
        padding: 10px 10px;
        font-weight: 600;
        color: var(--el-text-color-regular);
        background-color: #f5f7fa; /* 设计需求的背景色 */
      }

      .info-value {
        margin-left: 12px; /* 与标签留出间距 */
        color: var(--el-text-color-primary);
      }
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
    background-color: #fafafa;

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
