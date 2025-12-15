<!-- 用户管理 -->
<template>
  <div class="app-container">
    <div class="tenant-page">
      <el-card shadow="hover" class="data-table">
        <div class="data-table__toolbar">
          <div class="data-table__toolbar--actions">租户列表</div>
          <div class="data-table__toolbar--tools">
            <!-- 操作按钮区域 -->
            <div class="action-buttons">
              <el-input
                v-model="queryParams.keyWord"
                suffix-icon="search"
                placeholder="请输入关键字进行查询"
                clearable
                class="search-input mr-12px"
                size="small"
                maxlength="20"
                @keyup.enter="handleQuery"
              />
              <el-button type="primary" plain icon="search" size="small" @click="handleQuery">
                搜索
              </el-button>
              <el-button
                v-hasPerm="'security:tenant:add'"
                size="small"
                icon="plus"
                type="primary"
                plain
                @click="() => handleOpenDialog()"
              >
                新建
              </el-button>
              <el-button
                v-hasPerm="'security:tenant:delete'"
                size="small"
                :disabled="selectIds.length === 0"
                icon="delete"
                type="danger"
                plain
                @click="handleDelete()"
              >
                删除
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
          :max-height="tableMaxHeight"
          @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="50" align="center" />
          <el-table-column label="租户名" prop="tenantName" width="auto" />
          <el-table-column label="联系人" prop="contactName" width="auto" />
          <el-table-column label="手机号码" align="center" prop="contactPhone" width="auto" />
          <el-table-column label="邮箱" align="center" prop="contactEmail" min-width="170" />
          <el-table-column label="绑定设备数量" align="center" width="120">
            <template #default="scope">
              <span>{{ tenantDeviceCountMap[scope.row.id] || 0 }}</span>
            </template>
          </el-table-column>
          <el-table-column label="租户标识" align="center" prop="tenantType" width="auto" />
          <!--          <el-table-column label="状态" align="center" prop="enable" width="100">-->
          <!--            <template #default="scope">-->
          <!--              <el-tag :type="scope.row.enable == 1 ? 'success' : 'info'">-->
          <!--                {{ scope.row.enable == 1 ? "开启" : "关闭" }}-->
          <!--              </el-tag>-->
          <!--            </template>-->
          <!--          </el-table-column>-->
          <el-table-column label="创建时间" align="center" prop="createdAt" min-width="140" />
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
              <el-button
                icon="switch"
                type="primary"
                link
                size="small"
                @click="handleOpenBindDeviceDialog(scope.row)"
              >
                管理边端设备
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <Pagination
          v-model:total="total"
          v-model:page="queryParams.page"
          v-model:limit="queryParams.pageSize"
          @pagination="fetchData"
        />
      </el-card>

      <!-- 租户表单对话框 -->
      <TenantFormDialog
        v-model:visible="dialog.visible"
        v-model:form-data="formData"
        :title="dialog.title"
        @submit="handleSubmitTenant"
      />

      <!-- 绑定设备对话框 -->
      <BindDeviceDialog
        v-model:visible="bindDeviceDialog.visible"
        :tenant-id="bindDeviceDialog.currentTenant?.id"
        :tenant-name="bindDeviceDialog.currentTenant?.tenantName"
        @success="handleBindDeviceSuccess"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import TenantAPI, { TenantForm, TenantPageQuery, TenantPageVO } from "@/api/system/tenant.api";
import TenantFormDialog from "./components/TenantFormDialog.vue";
import BindDeviceDialog from "./components/BindDeviceDialog.vue";
import Pagination from "@/components/Pagination/index.vue";
import { useI18n } from "vue-i18n";
const { t } = useI18n();

defineOptions({
  name: "Tenant",
  inheritAttrs: false,
});
import { ElMessageBox } from "element-plus";
import { showNotification } from "@/utils/notification";
import DeviceAPI from "@/api/device/device.api";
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
// 表格最大高度（根据屏幕大小动态计算）
const tableMaxHeight = ref<number>(600);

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
  tenantType: "",
});

// 选中的用户ID
const selectIds = ref<number[]>([]);

// 租户设备绑定状态映射（租户ID -> 设备数量）
const tenantDeviceCountMap = ref<Record<number, number>>({});

// 绑定设备对话框
const bindDeviceDialog = reactive({
  visible: false,
  currentTenant: null as TenantPageVO | null,
});

// 获取数据
async function fetchData() {
  loading.value = true;
  try {
    const data = await TenantAPI.getPage(queryParams);
    pageData.value = data.result;
    total.value = data.totalCount || 0;
    // 查询每个租户的设备绑定状态
    if (data.result && Array.isArray(data.result)) {
      const deviceCheckPromises = data.result.map(async (item) => {
        try {
          const res = await DeviceAPI.get({
            page: queryParams.page,
            pageSize: queryParams.pageSize,
            productId: 0,
            status: [],
            tenantId: Number(item.id),
          });
          // 存储设备数量，如果返回的list长度大于0，表示绑定过设备
          const deviceCount = res.total;
          tenantDeviceCountMap.value[item.id] = deviceCount;
        } catch (error) {
          console.error(`查询租户 ${item.id} 的设备绑定状态失败:`, error);
          tenantDeviceCountMap.value[item.id] = 0;
        }
      });

      await Promise.all(deviceCheckPromises);
    }
  } finally {
    loading.value = false;
  }
}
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
    // 编辑模式下，标题加上租户名称
    const tenantName = row.tenantName || "";
    dialog.title = tenantName
      ? `【${tenantName}】${t("tenant.editTenant")}`
      : t("tenant.editTenant");
    formData.id = row.id;
    // 回填数据
    Object.keys(formData).forEach((key) => {
      if (row) {
        // @ts-ignore
        formData[key] = row[key];
      }
    });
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

/**
 * 提交租户表单
 */
async function handleSubmitTenant(data: TenantForm) {
  const userId = data.id;
  loading.value = true;
  try {
    if (userId) {
      await TenantAPI.update(data);
      showNotification("修改租户成功", { type: "success" });
      handleCloseDialog();
      handleResetQuery();
    } else {
      await TenantAPI.create(data);
      showNotification("新增租户成功", { type: "success" });
      handleCloseDialog();
      handleResetQuery();
    }
  } finally {
    loading.value = false;
  }
}

/**
 * 删除用户
 *
 * @param id  用户ID
 */
async function handleDelete(id?: number) {
  const userIds = id !== undefined ? [id] : selectIds.value;
  if (!userIds || userIds.length === 0) {
    showNotification("请勾选删除项", { type: "warning" });
    return;
  }

  // 检查是否有租户绑定了设备
  const tenantsWithDevices: number[] = [];
  for (const tenantId of userIds) {
    const deviceCount = tenantDeviceCountMap.value[tenantId] || 0;
    if (deviceCount > 0) {
      tenantsWithDevices.push(tenantId);
    }
  }

  // 如果有租户绑定了设备，提示不能删除
  if (tenantsWithDevices.length > 0) {
    const tenantNames =
      pageData.value
        ?.filter((item) => tenantsWithDevices.includes(item.id))
        .map((item) => item.tenantName)
        .join("、") || "";
    showNotification("租户" + tenantNames + "已绑定设备，请先解绑设备后再删除", {
      type: "warning",
    });
    return;
  }

  ElMessageBox.confirm("确认删除租户?", "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  }).then(
    function () {
      loading.value = true;
      TenantAPI.deleteByIds({ ids: userIds })
        .then(() => {
          showNotification("删除成功", { type: "success" });
          // 清理已删除租户的设备绑定状态
          userIds.forEach((tenantId) => {
            delete tenantDeviceCountMap.value[tenantId];
          });
          handleResetQuery();
        })
        .finally(() => (loading.value = false));
    },
    function () {
      showNotification("已取消删除", { type: "info" });
    }
  );
}

// 打开绑定设备对话框
function handleOpenBindDeviceDialog(row: TenantPageVO) {
  bindDeviceDialog.visible = true;
  bindDeviceDialog.currentTenant = row;
}

// 绑定设备成功回调
async function handleBindDeviceSuccess() {
  // 刷新数据
  await fetchData();
}

// 计算表格最大高度
function calculateTableMaxHeight() {
  // 视口高度
  const viewportHeight = window.innerHeight;
  // 顶部导航栏高度（50px）
  const navbarHeight = 50;
  // 预留一些边距（20px）
  const margin = 20;

  // 计算可用高度
  const availableHeight = viewportHeight - navbarHeight - margin;
  // 设置最小高度为 400px，最大高度不超过计算值
  tableMaxHeight.value = Math.max(400, availableHeight);
}

onMounted(() => {
  // 初始化计算表格高度
  calculateTableMaxHeight();

  // 监听窗口大小变化
  window.addEventListener("resize", calculateTableMaxHeight);

  handleQuery();
});

onUnmounted(() => {
  // 移除窗口大小变化监听
  window.removeEventListener("resize", calculateTableMaxHeight);
});
</script>
<style lang="scss" scoped>
.tenant-page {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.tenant-header {
  display: flex;
  flex-direction: column;
}

.top-content {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 16px;
}

.top-content__item {
  display: flex;
  flex: 1 1 220px;
  align-items: center;
  min-width: 200px;
  height: 94px;
  padding-left: 16px;
  font-size: 12px;
  color: #a5a5a5;
  background-color: var(--menu-background);
}

.icon-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  padding: 12px;
  background-color: var(--el-color-primary-light-9);
  border-radius: 4px;
}

.icon-svg {
  width: 100%;
  height: 100%;
}

.stat-info {
  display: flex;
  flex-direction: column;
  margin-left: 32px;
}

.stat-title {
  color: var(--el-text-color-primary);
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: #3a3636;
}

/* 工具栏响应式布局 */
.data-table__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.data-table__toolbar--tools {
  display: flex;
  flex-wrap: wrap;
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
  width: 150px;
  min-width: 200px;
}

.action-buttons {
  display: flex;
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
