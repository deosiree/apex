<!-- 用户管理 -->
<template>
  <div class="app-container">
    <div class="flex flex-col h-full">
      <div class="search-container">
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" label-width="auto">
          <el-form-item label="联系人" prop="contactName">
            <el-input
              v-model="queryParams.contactName"
              placeholder="联系人"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item label="邮箱" prop="contantEmail">
            <el-input
              v-model="queryParams.contantEmail"
              placeholder="请输入邮箱"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item label="手机号" prop="contactPhone">
            <el-input
              v-model="queryParams.contactPhone"
              placeholder="请输入手机号"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>

          <el-form-item class="search-buttons">
            <el-button type="default" icon="search" @click="handleQuery">搜索</el-button>
            <el-button icon="refresh" @click="handleResetQuery">重置</el-button>
          </el-form-item>
        </el-form>
      </div>

      <el-card shadow="hover" class="data-table">
        <div class="data-table__toolbar">
          <div class="data-table__toolbar--actions">
            <el-button
              v-hasPerm="['sys:user:add']"
              type="default"
              icon="plus"
              @click="handleOpenDialog()"
            >
              新增
            </el-button>
            <el-button
              v-hasPerm="'sys:user:delete'"
              type="default"
              icon="delete"
              :disabled="selectIds.length === 0"
              @click="handleDelete()"
            >
              删除
            </el-button>
          </div>
          <!--          <div class="data-table__toolbar&#45;&#45;tools">-->
          <!--            <el-button v-hasPerm="'sys:user:import'" icon="upload" @click="handleOpenImportDialog">-->
          <!--              导入-->
          <!--            </el-button>-->

          <!--            <el-button v-hasPerm="'sys:user:export'" icon="download" @click="handleExport">-->
          <!--              导出-->
          <!--            </el-button>-->
          <!--          </div>-->
        </div>
        <el-table
          v-loading="loading"
          :data="pageData"
          border
          stripe
          highlight-current-row
          class="data-table__content"
          @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="50" align="center" />
          <el-table-column label="租户名" prop="tenantName" />
          <el-table-column label="联系人" prop="contactName" />
          <el-table-column label="手机号码" align="center" prop="contactPhone" />
          <el-table-column label="邮箱" align="center" prop="contactEmail" />
          <el-table-column label="状态" align="center" prop="enable">
            <template #default="scope">
              <el-tag :type="scope.row.enable == 1 ? 'success' : 'info'">
                {{ scope.row.enable == 1 ? "开启" : "关闭" }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" align="center" prop="createdAt" />
          <el-table-column label="操作" fixed="right" width="220">
            <template #default="scope">
              <el-button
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

        <pagination
          v-if="total > 0"
          v-model:total="total"
          v-model:page="queryParams.page"
          v-model:limit="queryParams.pageSize"
          @pagination="fetchData"
        />
      </el-card>
    </div>

    <!-- 用户表单 -->
    <el-dialog
      v-model="dialog.visible"
      :title="dialog.title"
      append-to-body
      :size="drawerSize"
      draggable
      @close="handleCloseDialog"
      @closed="handleDialogClosed"
    >
      <el-form ref="userFormRef" :model="formData" :rules="rules as any" label-width="80px">
        <el-form-item label="租户名" prop="tenantName">
          <el-input v-model="formData.tenantName" placeholder="请输入租户名" />
        </el-form-item>
        <el-form-item label="联系人" prop="contactName">
          <el-input v-model="formData.contactName" placeholder="请输入联系人姓名" />
        </el-form-item>

        <el-form-item label="手机号码" prop="contactPhone">
          <el-input v-model="formData.contactPhone" placeholder="请输入手机号码" maxlength="11" />
        </el-form-item>

        <el-form-item label="邮箱" prop="contactEmail">
          <el-input v-model="formData.contactEmail" placeholder="请输入邮箱" maxlength="50" />
        </el-form-item>
        <el-form-item label="设备密钥" prop="contactEmail">
          <el-input v-model="formData.contactEmail" placeholder="请输入设备密钥" maxlength="50" />
        </el-form-item>

        <el-form-item label="状态" prop="enable">
          <el-switch
            v-model="formData.enable"
            inline-prompt
            active-text="开启"
            inactive-text="关闭"
            :active-value="1"
            :inactive-value="0"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="handleCloseDialog">取 消</el-button>
          <el-button type="primary" @click="handleSubmit">确 定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { useAppStore } from "@/store/modules/app.store";
import { DeviceEnum } from "@/enums/settings/device.enum";

import TenantAPI, { TenantForm, TenantPageQuery, TenantPageVO } from "@/api/system/tenant.api";
import { formRules } from "@/utils/formRules";

import { useI18n } from "vue-i18n";
const { t } = useI18n();

defineOptions({
  name: "Tenant",
  inheritAttrs: false,
});

import { ElMessage } from "element-plus";

const appStore = useAppStore();

const queryFormRef = ref();
const userFormRef = ref();

const queryParams = reactive<TenantPageQuery>({
  page: 1,
  pageSize: 10,
  contactName: "",
  tenantName: "",
  contantEmail: "",
  contactPhone: "",
});

const pageData = ref<TenantPageVO[]>();
const total = ref(0);
const loading = ref(false);

const dialog = reactive({
  visible: false,
  title: "新增租户",
});
const drawerSize = computed(() => (appStore.device === DeviceEnum.DESKTOP ? "600px" : "90%"));

const formData = reactive<TenantForm>({
  tenantName: "",
  contactName: "",
  contactPhone: "",
  contactEmail: "",
  enable: 1,
});

const rules = reactive({
  tenantName: [
    { required: true, message: "租户名不能为空", trigger: "blur" },
    { min: 2, max: 30, message: "长度在 2 到 30 个字符", trigger: "blur" },
  ],
  contactName: [
    { required: true, message: "联系人不能为空", trigger: "blur" },
    { min: 2, max: 30, message: "长度在 2 到 30 个字符", trigger: "blur" },
  ],
  contactPhone: [
    { required: true, message: "手机号码不能为空", trigger: "blur" },
    ...formRules.phone,
  ],
  contactEmail: [{ required: true, message: "邮箱不能为空", trigger: "blur" }, ...formRules.email],
  enable: formRules.enable,
});

// 选中的用户ID
const selectIds = ref<number[]>([]);

// 获取数据
async function fetchData() {
  loading.value = true;
  try {
    const data = await TenantAPI.getPage(queryParams);
    pageData.value = data.result;
    total.value = data.totalCount ?? 0;
  } finally {
    loading.value = false;
  }
}

// 查询（重置页码后获取数据）
function handleQuery() {
  queryParams.page = 1;
  fetchData();
}

// 重置查询
function handleResetQuery() {
  queryFormRef.value.resetFields();
  queryParams.page = 1;
  fetchData();
}

// 选中项发生变化
function handleSelectionChange(selection: any[]) {
  selectIds.value = selection.map((item) => item.id);
}

/**
 * 打开弹窗
 *
 * @param row
 */
async function handleOpenDialog(row?: TenantForm) {
  dialog.visible = true;
  if (row?.id) {
    dialog.title = t("tenant.editTenant");
    // 回填数据
    Object.assign(formData, row);
    // 如果有需要异步获取的字段（如角色等），可在此补充
  } else {
    dialog.title = t("tenant.addTenant");
    // 清空表单
    Object.keys(formData).forEach((key) => {
      // @ts-ignore
      formData[key] = undefined;
    });
  }
}

// 关闭弹窗
function handleCloseDialog() {
  dialog.visible = false;
}

// 弹窗完全关闭后的回调
function handleDialogClosed() {
  userFormRef.value.resetFields();
  userFormRef.value.clearValidate();

  formData.id = undefined;
}

// 提交用户表单（防抖）
const handleSubmit = useDebounceFn(() => {
  userFormRef.value.validate((valid: boolean) => {
    if (valid) {
      const userId = formData.id;
      loading.value = true;
      if (userId) {
        TenantAPI.update(formData)
          .then(() => {
            ElMessage.success("修改租户成功");
            handleCloseDialog();
            handleResetQuery();
          })
          .finally(() => (loading.value = false));
      } else {
        TenantAPI.create(formData)
          .then(() => {
            ElMessage.success("新增租户成功");
            handleCloseDialog();
            handleResetQuery();
          })
          .finally(() => (loading.value = false));
      }
    }
  });
}, 1000);

/**
 * 删除用户
 *
 * @param id  用户ID
 */
function handleDelete(id?: number) {
  const userIds = id !== undefined ? [id] : selectIds.value;
  if (!userIds) {
    ElMessage.warning("请勾选删除项");
    return;
  }

  ElMessageBox.confirm("确认删除用户?", "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  }).then(
    function () {
      loading.value = true;
      TenantAPI.deleteByIds({ ids: userIds })
        .then(() => {
          ElMessage.success("删除成功");
          handleResetQuery();
        })
        .finally(() => (loading.value = false));
    },
    function () {
      ElMessage.info("已取消删除");
    }
  );
}

onMounted(() => {
  handleQuery();
});
</script>
