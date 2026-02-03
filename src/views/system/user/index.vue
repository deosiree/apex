<!-- 用户管理 -->
<template>
  <div class="app-container user-manage">
    <el-card shadow="hover" class="bg-white bottom-container data-table h-full">
      <div class="data-table__toolbar">
        <div class="data-table__toolbar--actions">用户列表</div>
        <div class="data-table__toolbar--tools">
          <div class="action-buttons">
            <div class="search-fields">
              <el-input
                v-model="queryParams.userName"
                placeholder="请输入用户名"
                clearable
                class="search-select"
                maxlength="20"
                @keyup.enter="handleQuery"
                @clear="handleQuery"
              />
              <el-select
                v-model="queryParams.roleId"
                placeholder="请选择角色"
                clearable
                class="search-select"
                @change="handleQuery"
                @clear="handleQuery"
              >
                <el-option
                  v-for="item in roleOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
              <el-select
                v-model="queryParams.enable"
                placeholder="请选择状态"
                clearable
                class="search-select"
                @change="handleQuery"
                @clear="handleQuery"
              >
                <el-option label="正常" :value="1" />
                <el-option label="禁用" :value="0" />
              </el-select>
            </div>
            <el-button type="primary" icon="search" size="small" plain @click="handleQuery">
              搜索
            </el-button>
            <el-button
              v-hasPerm="'sys:user:add'"
              type="primary"
              icon="plus"
              size="small"
              plain
              @click="handleOpenDialog()"
            >
              新增
            </el-button>
            <el-button
              v-hasPerm="'sys:user:delete'"
              type="danger"
              size="small"
              icon="delete"
              :disabled="selectIds.length === 0"
              plain
              @click="handleDelete()"
            >
              删除
            </el-button>
            <!--              <el-button v-hasPerm="'sys:user:batchImport'" @click="handleOpenImportDialog">-->
            <!--                <div class="i-svg:common-import" style="margin-right: 4px"></div>-->
            <!--                导入-->
            <!--              </el-button>-->

            <!--              <el-button v-hasPerm="'sys:user:batchExport'" @click="handleExport">-->
            <!--                <div class="i-svg:common-export" style="margin-right: 4px"></div>-->
            <!--                导出-->
            <!--              </el-button>-->
          </div>

          <div class="import-export-buttons"></div>
        </div>
      </div>
      <div class="table-wrapper">
        <el-table
          v-loading="loading"
          :data="pageData"
          border
          stripe
          highlight-current-row
          class="data-table__content"
          style="max-height: 100%"
          @selection-change="handleSelectionChange"
        >
          <el-table-column
            type="selection"
            width="50"
            align="center"
            :selectable="(row) => !isCurrentUser(row.id) && !isSuperAdmin(row)"
          />
          <el-table-column label="用户名" prop="userName" />
          <el-table-column label="角色" prop="roleName" />
          <!--          <el-table-column label="所属租户" prop="tenantName" />-->
          <el-table-column label="手机号码" align="center" prop="phone" width="120" />
          <el-table-column label="邮箱" align="center" prop="email" min-width="180" />

          <el-table-column label="创建时间" align="center" prop="createdAt" min-width="180" />
          <el-table-column label="二次认证方式" align="center" prop="authMethod">
            <template #default="scope">
              {{ getAuthMethodName(scope.row.authMethod) }}
            </template>
          </el-table-column>
          <el-table-column label="状态" align="center" prop="enable" width="80">
            <template #default="scope">
              <el-tag :type="scope.row.enable == 1 ? 'success' : 'info'">
                {{ scope.row.enable == 1 ? "正常" : "禁用" }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" fixed="right" min-width="220">
            <template #default="scope">
              <el-button
                v-if="
                  scope.row.enable === 1 && !isCurrentUser(scope.row.id) && !isSuperAdmin(scope.row)
                "
                v-hasPerm="'sys:user:lock'"
                type="primary"
                size="small"
                link
                @click="handleRockUser(scope.row)"
              >
                <div class="i-svg:unlock-user w-[14px] h-[14px] mr-[4px]" color="#369fff"></div>
                <span>禁用用户</span>
              </el-button>
              <el-button
                v-if="
                  scope.row.enable === 0 && !isCurrentUser(scope.row.id) && !isSuperAdmin(scope.row)
                "
                v-hasPerm="'sys:user:unlock'"
                type="primary"
                size="small"
                link
                @click="handleUnRockUser(scope.row)"
              >
                <div class="i-svg:lock-user w-[14px] h-[14px] mr-[4px]"></div>
                <span>启用用户</span>
              </el-button>
              <el-button
                v-if="!isSuperAdmin(scope.row) || isCurrentUser(scope.row.id)"
                v-hasPerm="'sys:user:edit'"
                type="primary"
                icon="edit"
                link
                size="small"
                @click="handleOpenDialog(scope.row)"
              >
                编辑
              </el-button>
              <el-button
                v-if="!isCurrentUser(scope.row.id)"
                type="primary"
                icon="bell"
                link
                size="small"
                @click="handleOpenSubscribe(scope.row)"
              >
                告警订阅
              </el-button>
              <el-button
                v-if="!isCurrentUser(scope.row.id)"
                type="primary"
                link
                size="small"
                @click="handleOpenResetDialog(scope.row)"
              >
                <div class="i-svg:reset-password w-[14px] h-[14px] mr-[4px]" color="#369fff"></div>
                重置密码
              </el-button>
              <el-button
                v-if="!isCurrentUser(scope.row.id) && !isSuperAdmin(scope.row)"
                v-hasPerm="'sys:user:delete'"
                type="danger"
                icon="delete"
                link
                size="small"
                @click="handleDelete(scope.row.id)"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <Pagination
        v-if="total > 0"
        v-model:total="total"
        v-model:page="queryParams.page"
        v-model:limit="queryParams.pageSize"
        @pagination="fetchData"
      />
    </el-card>

    <!-- 用户表单 -->
    <el-dialog
      v-model="dialog.visible"
      :title="dialog.title"
      append-to-body
      width="40%"
      draggable
      class="min-width-dialog-1"
      :close-on-click-modal="false"
      @close="handleCloseDialog"
      @closed="handleDialogClosed"
    >
      <el-form
        ref="userFormRef"
        :model="formData"
        :rules="rules"
        label-width="120px"
        :validate-on-rule-change="false"
      >
        <el-form-item label="用户名" prop="userName">
          <el-input
            v-model="formData.userName"
            placeholder="请输入用户名"
            maxlength="64"
            clearable
            :disabled="isEditingSuperAdminRecord"
            @input="handleUserNameInput"
          />
        </el-form-item>

        <el-form-item v-if="!formData.id" label="密码" prop="password">
          <el-input
            v-model="formData.password"
            :placeholder="formData.id ? '编辑时不可修改密码' : '请输入用户密码'"
            type="password"
            show-password
            maxlength="255"
            clearable
          />
        </el-form-item>

        <el-form-item v-if="!formData.id" label="确认密码" prop="confirmPassword">
          <el-input
            v-model="formData.confirmPassword"
            placeholder="请再次输入密码"
            type="password"
            show-password
            maxlength="255"
            clearable
          />
        </el-form-item>

        <!--        <el-form-item label="所属组织" prop="orgId">-->
        <!--          <el-cascader-->
        <!--            v-model="formData.orgId"-->
        <!--            :options="orgOptions"-->
        <!--            :props="cascaderProps"-->
        <!--            placeholder="请选择所属组织"-->
        <!--            clearable-->
        <!--            filterable-->
        <!--            style="width: 100%"-->
        <!--          />-->
        <!--        </el-form-item>-->

        <el-form-item label="角色" prop="roleId">
          <el-select
            v-model="formData.roleId"
            placeholder="请选择"
            clearable
            :disabled="isEditingSuperAdminRecord"
            @change="handleRoleChange"
          >
            <el-option
              v-for="item in roleOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item v-if="!isSpecialRole" label="所属租户" prop="tenantId">
          <el-select v-model="formData.tenantId" placeholder="请选择所属租户" clearable>
            <el-option
              v-for="item in tenantOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="手机号码" prop="phone">
          <el-input
            v-model="formData.phone"
            placeholder="请输入手机号码"
            maxlength="11"
            clearable
          />
        </el-form-item>

        <el-form-item label="邮箱" prop="email">
          <el-input v-model="formData.email" placeholder="请输入邮箱" maxlength="50" clearable />
        </el-form-item>

        <el-form-item label="状态" prop="enable">
          <el-switch
            v-model="formData.enable"
            inline-prompt
            active-text="正常"
            inactive-text="禁用"
            :active-value="1"
            :inactive-value="0"
          />
        </el-form-item>

        <el-form-item label="二次认证方式" prop="authMethod">
          <el-select v-model="formData.authMethod" placeholder="请选择二次认证方式" clearable>
            <el-option label="无" :value="0" />
            <el-option label="邮箱验证" :value="3" />
            <el-option label="短信验证" :value="4" />
          </el-select>
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button size="small" @click="handleCloseDialog">取 消</el-button>
          <el-button type="primary" size="small" @click="handleSubmit">确 定</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 重置密码弹窗 -->
    <el-dialog
      v-model="resetDialog.visible"
      :title="resetDialog.title"
      append-to-body
      width="30%"
      draggable
      :close-on-click-modal="false"
      @close="handleCloseResetDialog"
      @closed="handleResetDialogClosed"
    >
      <el-form ref="resetFormRef" :model="resetForm" :rules="resetRules" label-width="120px">
        <el-form-item label="新密码" prop="password">
          <el-input
            v-model="resetForm.password"
            type="password"
            placeholder="请输入新密码"
            show-password
            maxlength="255"
            clearable
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button size="small" @click="handleCloseResetDialog">取 消</el-button>
          <el-button type="primary" size="small" @click="handleResetSubmit">确 定</el-button>
        </div>
      </template>
    </el-dialog>
    <!-- 用户导入 -->
    <UserImport v-model="importDialogVisible" @import-success="handleQuery()" />
    <!-- 告警订阅 -->
    <AlarmSubscribeDialog ref="subscribeDialogRef" />
  </div>
</template>

<script setup lang="ts">
import UserAPI, { UserForm, UserPageQuery, UserPageVO, UserInfo } from "@/api/system/user.api";
import { formRules, requiredRule } from "@/utils/formRules";
import RoleAPI from "@/api/system/role.api";
import Pagination from "@/components/Pagination/index.vue";
import UserImport from "./components/UserImport.vue";
import { encryptPasswordOrThrow } from "@/utils/encrypt";

defineOptions({
  name: "User",
  inheritAttrs: false,
});
import userApi from "@/api/system/user.api";
import { showNotification } from "@/utils/notification";

import TenantApi from "@/api/system/tenant.api";

import { Storage } from "@/utils/storage";
import { computed } from "vue";
import { specialRoles } from "@/constants";

const userFormRef = ref();
const queryParams = reactive<UserPageQuery & { userName?: string; roleId?: string }>({
  page: 1,
  pageSize: 20,
});

const pageData = ref<UserPageVO[]>();
const total = ref(0);
const loading = ref(false);

const dialog = reactive({
  visible: false,
  title: "新增用户",
});

const formData = reactive<
  UserForm & { roleId?: string | number; orgId?: string[]; confirmPassword?: string }
>({
  enable: 1,
  tenantId: undefined,
  roleId: undefined,
  orgId: [],
  confirmPassword: "",
  authMethod: 0, // 默认不开启
});

// 重置密码相关状态与方法
const resetDialog = reactive({
  visible: false,
  title: "重置密码",
});
const resetFormRef = ref();
const resetForm = reactive<{ id?: string; password?: string }>({
  id: undefined,
  password: undefined,
});
const resetRules = {
  password: [
    { required: true, message: "请输入新密码", trigger: "blur" },
    { min: 6, message: "密码至少需要6位", trigger: ["blur", "change"] },
  ],
};

function handleOpenResetDialog(row: UserPageVO) {
  if (!row?.id) return;
  if (isCurrentUser(row.id)) {
    showNotification("不能重置自己的密码", { type: "warning" });
    return;
  }
  resetForm.id = row.id;
  resetForm.password = undefined;
  resetDialog.title = `【${row.userName}】重置密码`;
  resetDialog.visible = true;
  nextTick(() => {
    resetFormRef.value?.clearValidate();
  });
}

function handleCloseResetDialog() {
  resetDialog.visible = false;
}

const handleResetSubmit = useDebounceFn(async () => {
  const valid = await resetFormRef.value?.validate();
  if (!valid) return;
  if (!resetForm.id) return;

  if (!resetForm.password) {
    showNotification("密码不能为空", { type: "warning" });
    return;
  }

  const payload: any = { id: resetForm.id };
  try {
    payload.password = encryptPasswordOrThrow(resetForm.password);
  } catch (error) {
    console.log(error);
    return;
  }

  loading.value = true;
  try {
    await UserAPI.resetPassword(payload);
    showNotification("重置密码成功", { type: "success" });
    handleCloseResetDialog();
    await fetchData();
  } catch (error) {
    console.error("重置密码失败:", error);
  } finally {
    loading.value = false;
  }
}, 1000);

function handleResetDialogClosed() {
  resetFormRef.value?.resetFields();
  resetForm.id = undefined;
  resetForm.password = undefined;
}

// 判断当前选择的角色是否是特殊角色
const isSpecialRole = computed(() => {
  if (!formData.roleId || !roleOptions.value) return false;
  const selectedRole = roleOptions.value.find((item) => item.value === formData.roleId?.toString());
  if (!selectedRole) return false;
  const roleName = selectedRole.label;
  return specialRoles.includes(roleName);
});

// 是否正在编辑「用户名和角色都是超级管理员」的这条数据（此类数据不允许改用户名和角色）
const isEditingSuperAdminRecord = computed(() => {
  if (!formData.id) return false;
  if (formData.userName !== "超级管理员") return false;
  const selectedRole = roleOptions.value?.find(
    (item) => item.value === formData.roleId?.toString()
  );
  return selectedRole?.label === "超级管理员";
});

const rules = computed(() => ({
  userName: [
    ...formRules.userName,
    {
      pattern: /^[\u4e00-\u9fa5a-zA-Z0-9_]+$/,
      message: "用户名只能包含中文、字母、数字和下划线",
      trigger: ["blur", "change"],
    },
  ],
  roleIds: formRules.roleIds,
  // 编辑模式下密码不是必填的
  password: formData.id
    ? []
    : [
        ...formRules.password,
        {
          min: 6,
          message: "密码至少需要6位",
          trigger: ["blur", "change"],
        },
      ],
  // 确认密码验证：新增模式下必填，且必须与密码一致
  confirmPassword: formData.id
    ? []
    : [
        { required: true, message: "请再次输入密码", trigger: "blur" },
        {
          min: 6,
          message: "密码至少需要6位",
          trigger: ["blur", "change"],
        },
        {
          validator: (rule: any, value: string, callback: any) => {
            if (value !== formData.password) {
              callback(new Error("两次输入的密码不一致"));
            } else {
              callback();
            }
          },
          trigger: ["blur", "change"],
        },
      ],
  email: [...formRules.email, requiredRule("邮箱不能为空")],
  phone: [...formRules.phone, requiredRule("手机号不能为空")],
  roleId: requiredRule("角色必选"),
  // 特殊角色不需要选择租户
  tenantId: isSpecialRole.value ? [] : requiredRule("租户必选"),
  authMethod: requiredRule("认证方式必选"),
}));

// 选中的用户ID
const selectIds = ref<number[]>([]);
// 角色下拉数据源

const roleOptions = ref<{ label: string; value: string }[]>();

//租户下拉数据
const tenantOptions = ref<{ label: string; value: string }[]>();

// 导入弹窗显示状态
const importDialogVisible = ref(false);

// 当前登录用户ID
const currentUserId = ref<string | undefined>();

// 判断是否是当前用户
function isCurrentUser(userId: string | undefined): boolean {
  if (!userId) return false;
  const userInfo = Storage.get<UserInfo>("userInfo");
  if (!userInfo) return false;
  return userId === userInfo.id;
}

// 判断是否是超级管理员（根据用户名判断）
function isSuperAdmin(row: UserPageVO): boolean {
  return row.userName === "超级管理员";
}
// 获取认证方式名称
function getAuthMethodName(authMethod: number | undefined): string {
  if (authMethod === undefined || authMethod === null) {
    return "无";
  }
  const authMethodMap: Record<number, string> = {
    0: "无",
    3: "邮箱验证",
    4: "短信验证",
  };
  return authMethodMap[authMethod] || "无";
}

// 获取数据
async function fetchData() {
  loading.value = true;
  try {
    const data = await UserAPI.getPage(queryParams);
    pageData.value = data?.result;
    total.value = data?.totalCount ?? 0;
  } finally {
    loading.value = false;
  }
}

// 查询（重置页码后获取数据）
function handleQuery() {
  queryParams.page = 1;
  fetchData();
}

// 选中项发生变化
function handleSelectionChange(selection: any[]) {
  selectIds.value = selection.map((item) => item.id);
}

// 用户名输入处理：过滤特殊字符，只允许中文、字母、数字和下划线
function handleUserNameInput(value: string) {
  // 只保留中文、字母、数字和下划线
  const filteredValue = value.replace(/[^\u4e00-\u9fa5a-zA-Z0-9_]/g, "");
  if (filteredValue !== value) {
    formData.userName = filteredValue;
  }
}

// 角色变化处理
function handleRoleChange() {
  // 切换角色时，清空租户选择（让用户重新选择）
  formData.tenantId = undefined;
  // 清除租户字段的验证错误
  nextTick(() => {
    userFormRef.value?.clearValidate("tenantId");
  });
}

//锁定用户
function handleRockUser(row: UserPageVO) {
  if (isCurrentUser(row.id)) {
    showNotification("不能禁用自己的账户", { type: "warning" });
    return;
  }
  if (isSuperAdmin(row)) {
    showNotification("不能禁用超级管理员", { type: "warning" });
    return;
  }
  ElMessageBox.confirm("确认禁用该用户?禁用之后无法登录", "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
    buttonSize: "small",
    closeOnClickModal: false,
  }).then(() => {
    userApi.lockUser({ id: row.id }).then(() => {
      showNotification("禁用成功", { type: "success" });
      fetchData();
    });
  });
}
function handleUnRockUser(row: UserPageVO) {
  if (isCurrentUser(row.id)) {
    showNotification("不能启用自己的账户", { type: "warning" });
    return;
  }
  if (isSuperAdmin(row)) {
    showNotification("不能启用超级管理员", { type: "warning" });
    return;
  }
  userApi.unlockUser({ id: row.id }).then(() => {
    showNotification("启用成功", { type: "success" });
    fetchData();
  });
}

/**
 * 获取角色下拉数据源
 */
async function fetchRoleOptions() {
  try {
    // 加载角色下拉数据源（分页加载）
    const pageSize = 30;
    const res = await RoleAPI.getPage({ page: 1, pageSize });
    if (res && res.result) {
      // 初始化第一页数据
      roleOptions.value = res.result.map((item) => ({
        label: item.roleName ?? "",
        value: item.id?.toString() ?? "",
      }));

      // 如果总数大于10，继续加载剩余数据
      const totalCount = res.totalCount || res.total || 0;
      if (totalCount > pageSize) {
        // 计算需要加载的页数
        const totalPages = Math.ceil(totalCount / pageSize);
        const promises: Promise<any>[] = [];

        // 从第2页开始加载
        for (let page = 2; page <= totalPages; page++) {
          promises.push(
            RoleAPI.getPage({ page, pageSize })
              .then((pageRes) => {
                if (pageRes && pageRes.result) {
                  return pageRes.result.map((item) => ({
                    label: item.roleName ?? "",
                    value: item.id?.toString() ?? "",
                  }));
                }
                return [];
              })
              .catch((error) => {
                console.error(`加载角色数据第${page}页失败:`, error);
                return [];
              })
          );
        }

        // 等待所有请求完成，并拼接数据
        const allResults = await Promise.all(promises);
        const additionalOptions = allResults.flat();
        roleOptions.value = [...(roleOptions.value || []), ...additionalOptions];
      }
    }
  } catch (error) {
    console.error("获取角色数据失败:", error);
  }
}

/**
 * 打开弹窗
 *
 * @param id 用户ID
 */
async function handleOpenDialog(row?: UserForm) {
  // 如果是编辑模式且是超级管理员但不是当前用户，则不允许编辑
  if (row && row.id) {
    // 需要从 pageData 中找到对应的行数据来检查角色
    const rowData = pageData.value?.find((item) => item.id === row.id);
    if (rowData && isSuperAdmin(rowData) && !isCurrentUser(rowData.id)) {
      showNotification("不能编辑超级管理员", { type: "warning" });
      return;
    }
    // 当前用户可以编辑自己（包括超级管理员自己）
  }

  // 打开弹窗时获取最新的角色数据
  await fetchRoleOptions();

  dialog.visible = true;
  if (row && row.id) {
    dialog.title = `【${row.userName}】编辑用户`;
    // 编辑时回填数据
    // 处理 tenantId：如果是 "0" 或无效值，设置为 undefined
    const tenantId = row.tenantId && row.tenantId !== "0" ? row.tenantId : undefined;

    Object.assign(formData, {
      id: row.id,
      userName: row.userName,
      phone: row.phone,
      email: row.email,
      enable: row.enable,
      roleId: row.roleId?.toString(), // 转换为字符串以匹配下拉框的value类型
      tenantId, // 处理 0 值，避免显示 "0"
      authMethod: row.authMethod !== undefined ? row.authMethod : 0, // 回填认证方式，默认0
      // 编辑时不回填密码
      password: undefined,
      confirmPassword: undefined,
    });
  } else {
    dialog.title = "添加用户";
    // 新增时重置表单
    Object.assign(formData, {
      id: undefined,
      userName: undefined,
      phone: undefined,
      email: undefined,
      enable: 1,
      roleId: undefined,
      tenantId: undefined,
      authMethod: 0, // 新增时默认不开启
      password: undefined,
      confirmPassword: undefined,
    });
  }
}

// 关闭弹窗（只关闭，不清空表单）
function handleCloseDialog() {
  dialog.visible = false;
}

// 对话框完全关闭后清空表单（用户看不到清空过程）
function handleDialogClosed() {
  userFormRef.value?.resetFields();
  userFormRef.value?.clearValidate();
  formData.id = undefined;
  formData.enable = 1;
  formData.orgId = [];
  formData.authMethod = 0;
}

// 提交用户表单（防抖）
const handleSubmit = useDebounceFn(async () => {
  const isValid = await userFormRef.value?.validate();
  if (!isValid) return;

  const isEditMode = !!formData.id;
  const submitData = { ...formData };

  // 删除确认密码字段，不传给后端
  delete submitData.confirmPassword;

  // 加密密码（如果存在）
  if (submitData.password) {
    try {
      submitData.password = encryptPasswordOrThrow(submitData.password);
    } catch (error) {
      showNotification(error instanceof Error ? error.message : "密码加密失败，请重试", {
        type: "error",
      });
      return;
    }
  }

  // 新增模式下，密码为空则提示错误
  if (!isEditMode && !submitData.password) {
    showNotification("新增用户时密码不能为空", { type: "warning" });
    return;
  }

  loading.value = true;
  try {
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    isEditMode ? await UserAPI.update(submitData) : await UserAPI.create(submitData);

    showNotification(isEditMode ? "修改用户成功" : "新增用户成功", { type: "success" });
    handleCloseDialog();
    await fetchData();
  } catch (error) {
    console.error("提交用户失败:", error);
  } finally {
    loading.value = false;
  }
}, 1000);

/**
 * 删除用户
 *
 * @param id  用户ID
 */
function handleDelete(id?: number) {
  const userIds = id !== undefined ? [id] : selectIds.value;
  if (!userIds) {
    showNotification("请勾选删除项", { type: "warning" });
    return;
  }

  // 检查是否包含当前用户
  const hasCurrentUser = userIds.some((userId) => isCurrentUser(userId?.toString()));
  if (hasCurrentUser) {
    showNotification("不能删除自己的账户", { type: "warning" });
    return;
  }

  // 检查是否包含超级管理员
  const hasSuperAdmin = userIds.some((userId) => {
    const row = pageData.value?.find((item) => item.id === userId?.toString());
    return row && isSuperAdmin(row);
  });
  if (hasSuperAdmin) {
    showNotification("不能删除超级管理员", { type: "warning" });
    return;
  }

  ElMessageBox.confirm("确认删除用户?", "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
    buttonSize: "small",
    closeOnClickModal: false,
  }).then(function () {
    loading.value = true;
    UserAPI.deleteByIds({ ids: userIds })
      .then(() => {
        showNotification("删除成功", { type: "success" });
        fetchData();
      })
      .finally(() => (loading.value = false));
  });
}

// // 打开导入弹窗
// function handleOpenImportDialog() {
//   importDialogVisible.value = true;
// }
//
// // 导出用户
// function handleExport() {
//   UserAPI.export(queryParams).then((response: any) => {
//     const fileData = response.data;
//     const fileName = decodeURI(response.headers["content-disposition"].split(";")[1].split("=")[1]);
//     const fileType =
//       "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=utf-8";
//
//     const blob = new Blob([fileData], { type: fileType });
//     const downloadUrl = window.URL.createObjectURL(blob);
//
//     const downloadLink = document.createElement("a");
//     downloadLink.href = downloadUrl;
//     downloadLink.download = fileName;
//
//     document.body.appendChild(downloadLink);
//     downloadLink.click();
//
//     document.body.removeChild(downloadLink);
//     window.URL.revokeObjectURL(downloadUrl);
//   });
// }
/*************************** 告警订阅 start ***************************/
const subscribeDialogRef = ref();
const handleOpenSubscribe = (row: any) => {
  subscribeDialogRef.value.open("user", row);
};
/*************************** 告警订阅 end ***************************/
onMounted(async () => {
  // 获取当前用户信息
  try {
    currentUserId.value = Storage.get<UserInfo>("userInfo")?.id;
  } catch (error) {
    console.error("获取当前用户信息失败:", error);
  }

  // 加载角色下拉数据源
  await fetchRoleOptions();

  // 加载租户下拉数据源
  const { result } = await TenantApi.getPage({ page: 1, pageSize: 200 });
  if (Array.isArray(result)) {
    tenantOptions.value = Array.isArray(result)
      ? result.map((item) => ({
          label: item.tenantName ?? "",
          value: item.id?.toString() ?? "",
        }))
      : [];
  }

  // 加载组织下拉数据源
  // try {
  //   const res = await OrgAPI.getOptions();
  //   console.log(res);
  //   // 将组织数据转换为级联选择器需要的树形结构
  //   orgOptions.value =
  //     res?.map((item: any) => ({
  //       label: item.label ?? "",
  //       value: item.value?.toString() ?? "",
  //       children: item.children || [],
  //     })) || [];
  // } catch (error) {
  //   console.error("获取组织选项失败:", error);
  // }

  handleQuery();
});
</script>

<style lang="scss" scoped>
.h-full {
  width: 100%;
  height: 100%;
}

/* 搜索区域响应式布局 */
.search-container {
  padding-bottom: 16px;
  margin-bottom: 16px;
}

.search-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.search-fields {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: flex-end;
  margin-right: 12px;
}

.search-input {
  width: 200px;
  min-width: 150px;
}

.search-select {
  width: 150px;
}

.status-select {
  width: 100px;
  min-width: 80px;
}

.search-buttons {
  display: flex;
  gap: 8px;
  align-items: center;
}

/* 工具栏响应式布局 */
.data-table__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.data-table__toolbar--tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}

.action-buttons {
  display: flex;
  align-items: center;
}

.import-export-buttons {
  display: flex;
  gap: 8px;
  align-items: center;
}

/* 响应式断点 */
@media (max-width: 1200px) {
  .search-form {
    flex-direction: column;
  }

  .search-fields {
    justify-content: flex-start;
  }

  .search-buttons {
    justify-content: flex-start;
  }

  .data-table__toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .data-table__toolbar--tools {
    justify-content: space-between;
  }
}

@media (max-width: 768px) {
  .search-fields {
    flex-direction: column;
    align-items: stretch;
  }

  .search-input,
  .search-select,
  .status-select {
    width: 100%;
    min-width: auto;
  }

  .data-table__toolbar--tools {
    flex-direction: column;
    align-items: stretch;
  }

  .action-buttons,
  .import-export-buttons {
    justify-content: center;
  }
}

@media (max-width: 480px) {
  .action-buttons,
  .import-export-buttons {
    flex-direction: column;
    width: 100%;
  }

  .action-buttons .el-button,
  .import-export-buttons .el-button {
    width: 100%;
  }
}

.app-container {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.user-manage {
  :deep(.el-card__body) {
    display: flex;
    flex-direction: column;
    height: 100% !important;
    overflow: hidden;
  }
}

.bottom-container {
  display: flex;
  flex: 1;
  flex-direction: column;
  height: 100%;
}

.table-wrapper {
  display: flex;
  flex: 1;
  flex-direction: column;
  height: calc(100% - 106px);
}
</style>
