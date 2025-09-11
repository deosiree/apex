<!-- 用户管理 -->
<template>
  <div class="app-container">
    <div class="flex flex-col h-full">
      <!--      <div class="search-container">-->
      <!--        <el-form ref="queryFormRef" :model="queryParams" :inline="true" label-width="auto">-->
      <!--          <el-form-item label="联系人" prop="contactName">-->
      <!--            <el-input-->
      <!--              v-model="queryParams.contactName"-->
      <!--              placeholder="联系人"-->
      <!--              clearable-->
      <!--              @keyup.enter="handleQuery"-->
      <!--            />-->
      <!--          </el-form-item>-->
      <!--          <el-form-item label="邮箱" prop="contactEmail">-->
      <!--            <el-input-->
      <!--              v-model="queryParams.contactEmail"-->
      <!--              placeholder="请输入邮箱"-->
      <!--              clearable-->
      <!--              @keyup.enter="handleQuery"-->
      <!--            />-->
      <!--          </el-form-item>-->
      <!--          <el-form-item label="手机号" prop="contactPhone">-->
      <!--            <el-input-->
      <!--              v-model="queryParams.contactPhone"-->
      <!--              placeholder="请输入手机号"-->
      <!--              clearable-->
      <!--              @keyup.enter="handleQuery"-->
      <!--            />-->
      <!--          </el-form-item>-->

      <!--          <el-form-item class="search-buttons">-->
      <!--            <el-button type="default" icon="search" @click="handleQuery">搜索</el-button>-->
      <!--            <el-button icon="refresh" @click="handleResetQuery">重置</el-button>-->
      <!--          </el-form-item>-->
      <!--        </el-form>-->
      <!--      </div>-->
      <div class="flex flex-col">
        <div class="top-content flex gap-16px mb-16px">
          <div class="color-[#a5a5a5] text-12px flex-1 flex item">
            <div class="icon-wrapper flex-center p-12px">
              <div class="i-svg:common-office-building w-full h-full"></div>
            </div>
            <div class="flex-col ml-32px">
              <span class="text-color">租户总数</span>
              <div class="text-32px font-700 color-[#3a3636] text-color">11</div>
            </div>
          </div>
          <div class="color-[#a5a5a5] text-12px flex-1 flex item">
            <div class="icon-wrapper flex-center p-12px">
              <div class="i-svg:common-unlock w-full h-full"></div>
            </div>

            <div class="flex-col ml-32px">
              <span class="text-color">激活用户</span>
              <div class="text-32px font-700 color-[#3a3636] text-color">223</div>
            </div>
          </div>
          <div class="color-[#a5a5a5] text-12px flex-1 flex item">
            <div class="icon-wrapper flex-center p-12px">
              <div class="i-svg:common-user-1 w-full h-full"></div>
            </div>

            <div class="flex-col ml-32px">
              <span class="text-color">用户总数</span>
              <div class="text-32px font-700 color-[#3a3636] text-color">334</div>
            </div>
          </div>
          <div class="color-[#a5a5a5] text-12px flex-1 flex item">
            <div class="icon-wrapper flex-center p-12px">
              <div class="i-svg:common-device-org w-full h-full"></div>
            </div>
            <div class="flex-col ml-32px">
              <span class="text-color">租户总数</span>
              <div class="text-32px font-700 color-[#3a3636] text-color">11</div>
            </div>
          </div>
        </div>
      </div>

      <el-card shadow="hover" class="data-table">
        <div class="data-table__toolbar">
          <div class="data-table__toolbar--actions">租户列表</div>
          <div class="data-table__toolbar--tools">
            <!-- 搜索区域 -->
            <div class="search-section">
              <el-input
                v-model="queryParams.keyWord"
                suffix-icon="search"
                placeholder="请输入关键字进行查询"
                clearable
                class="search-input"
                @keyup.enter="handleQuery"
              />
              <el-button type="default" icon="search" @click="handleQuery">搜索</el-button>
            </div>
            <!-- 操作按钮区域 -->
            <div class="action-buttons">
              <el-button
                v-hasPerm="'security:tenant:add'"
                type="default"
                icon="plus"
                @click="() => handleOpenDialog()"
              >
                新建
              </el-button>
              <el-button
                v-hasPerm="'security:tenant:delete'"
                type="default"
                :disabled="selectIds.length === 0"
                icon="delete"
                @click="handleDelete()"
              >
                删除
              </el-button>
              <el-button @click="handleImportTenant">
                <div class="i-svg:common-import" style="margin-right: 4px"></div>
                导入
              </el-button>
              <el-button @click="handleExportTenant">
                <div class="i-svg:common-export" style="margin-right: 4px"></div>
                导出
              </el-button>
            </div>
          </div>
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
          <el-table-column label="邮箱" align="center" prop="contactEmail" min-width="170" />
          <el-table-column label="状态" align="center" prop="enable" width="100">
            <template #default="scope">
              <el-tag :type="scope.row.enable == 1 ? 'success' : 'info'">
                {{ scope.row.enable == 1 ? "开启" : "关闭" }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" align="center" prop="createdAt" min-width="170" />
          <el-table-column label="操作" fixed="right" width="280">
            <template #default="scope">
              <el-button
                v-hasPerm="'security:tenant:edit'"
                type="primary"
                icon="edit"
                link
                size="small"
                @click="handleOpenDialog(scope.row)"
              >
                编辑
              </el-button>
              <el-button
                v-hasPerm="'security:tenant:delete'"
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

      <!-- 用户表单 -->
      <el-dialog
        v-model="dialog.visible"
        :title="dialog.title"
        append-to-body
        width="30%"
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
          <el-form-item v-if="formData.id" label="关系库">
            <el-tree-select
              v-model="formData.tableId"
              :data="treeDataFromRelation"
              multiple
              :props="relationProps"
              placeholder="选择绑定的表"
              :render-after-expand="false"
              check-strictly
            />
          </el-form-item>
          <el-form-item v-if="formData.id" label="时序库">
            <el-tree-select
              v-model="formData.histableId"
              :data="treeDataFromHis"
              multiple
              :props="hisProps"
              placeholder="选择绑定的表"
              :render-after-expand="false"
              check-strictly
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
  </div>
</template>

<script setup lang="ts">
import TenantAPI, { TenantForm, TenantPageQuery, TenantPageVO } from "@/api/system/tenant.api";
import { formRules } from "@/utils/formRules";

import { useI18n } from "vue-i18n";
const { t } = useI18n();

defineOptions({
  name: "Tenant",
  inheritAttrs: false,
});

// const props = {
//   label: "name",
//   children: "children",
//   value: "id",
// };

// 关系库配置：只允许选择 RDB 开头的节点
const relationProps = {
  label: "name",
  children: "children",
  value: "id",
  disabled: (data: any) => !data.id?.startsWith("RDB"),
};

// 时序库配置：只允许选择 HISTDB 开头的节点
const hisProps = {
  label: "name",
  children: "children",
  value: "id",
  disabled: (data: any) => !data.id?.startsWith("HISDB"),
};

import { ElMessage } from "element-plus";
import dataManageApi from "@/api/dataManage/dataManage.api";
import tenantApi from "@/api/system/tenant.api";
// import dataManageApi from "@/api/dataManage/dataManage.api";

const userFormRef = ref();

const queryParams = reactive<TenantPageQuery>({
  page: 1,
  pageSize: 10,
  contactName: "",
  tenantName: "",
  contactEmail: "",
  contactPhone: "",
});

const pageData = ref<TenantPageVO[]>();
const total = ref(0);
const loading = ref(false);

const dialog = reactive({
  visible: false,
  title: "新增租户",
});

const formData = reactive<TenantForm>({
  tenantName: "",
  contactName: "",
  contactPhone: "",
  contactEmail: "",
  enable: 1,
  tableId: "",
});
//树的数据
const treeDataFromRelation = ref();
const treeDataFromHis = ref();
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
    const res = await dataManageApi.getHisResourceTree();
    const res2 = await dataManageApi.getRelationResourceTree();
    if (res && res2 && Array.isArray(res.instances) && Array.isArray(res2.instances)) {
      // 更新连接数据
      treeDataFromHis.value = res.instances;
      treeDataFromRelation.value = res2.instances;
    }
  } finally {
    loading.value = false;
  }
}

function handleImportTenant() {
  ElMessage.info("功能开发中...");
}
function handleExportTenant() {
  ElMessage.info("功能开发中...");
}
// 查询（重置页码后获取数据）
function handleQuery() {
  queryParams.page = 1;
  fetchData();
}

// 重置查询
function handleResetQuery() {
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
    formData.id = row.id;
    // 回填数据
    Object.keys(formData).forEach((key) => {
      if (row) {
        // @ts-ignore
        formData[key] = row[key];
      }
    });
    const res = await tenantApi.getTenantBindInfo({ tenantId: row.id });
    if (
      (res as any)?.bindings &&
      Array.isArray((res as any)?.bindings) &&
      (res as any)?.bindings.length > 0
    ) {
      const hisTableIds: any[] = [];
      const tableIds: any[] = [];

      (res as any)?.bindings[0].tableIds.forEach((item: any) => {
        if (item.startsWith("RDB")) {
          tableIds.push(item);
        } else {
          hisTableIds.push(item);
        }
      });
      formData.tableId = tableIds;
      formData.histableId = hisTableIds;
    }
  } else {
    dialog.title = t("tenant.addTenant");
    // 清空表单
    formData.tenantName = "";
    formData.contactName = "";
    formData.contactPhone = "";
    formData.contactEmail = "";
    formData.enable = 1; // 默认启用
    formData.id = undefined; // 确保ID为undefined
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
  formData.histableId = undefined;
  formData.tableId = undefined;
}

// 提交用户表单（防抖）
const handleSubmit = useDebounceFn(() => {
  userFormRef.value.validate(async (valid: boolean) => {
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

        // 处理 histableId 和 tableId 的不同数据类型
        const histableIds = Array.isArray(formData.histableId)
          ? formData.histableId
          : formData.histableId
            ? [formData.histableId]
            : [];
        const relationTableIds = Array.isArray(formData.tableId)
          ? formData.tableId
          : formData.tableId
            ? [formData.tableId]
            : [];

        const tableIds = [...histableIds, ...relationTableIds];
        if (tableIds.length > 0) {
          await TenantAPI.createTenantWithRes({
            tenant_id: formData.id,
            table_ids: tableIds,
          });
          ElMessage.success("租户绑定库成功");
        }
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
<style lang="scss">
.top-content {
  .item {
    display: flex;
    align-items: center;
    height: 94px;
    padding-left: 16px;
    background-color: var(--menu-background);
  }
}
.icon-wrapper {
  width: 56px;
  height: 56px;
  background-color: var(--el-color-primary-light-9);
  border-radius: 4px;
}
.icon-wrapper-2 {
  background-color: var(--el-color-success-light-9);
}
.text-color {
  color: var(--el-text-color-primary);
}

/* 工具栏响应式布局 */
.data-table__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
}

.data-table__toolbar--tools {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

.search-section {
  display: flex;
  gap: 8px;
  align-items: center;
  min-width: 280px;
}

.search-input {
  flex-shrink: 0;
  width: 220px;
  min-width: 200px;
}

.action-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

/* 响应式断点 */
@media (max-width: 1200px) {
  .data-table__toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .data-table__toolbar--tools {
    justify-content: space-between;
  }

  .search-section {
    flex: 1;
    min-width: auto;
  }

  .search-input {
    flex: 1;
    min-width: 150px;
  }
}

@media (max-width: 768px) {
  .data-table__toolbar--tools {
    flex-direction: column;
    align-items: stretch;
  }

  .search-section {
    min-width: auto;
  }

  .action-buttons {
    justify-content: center;
  }
}
</style>
