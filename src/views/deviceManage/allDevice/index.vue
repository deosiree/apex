<template>
  <div class="app-container">
    <div class="device-overview">
      <div class="overview-cards">
        <div class="overview-card">
          <div class="overview-card__icon">
            <div class="icon-svg i-svg:common-monitor-blue" color="#369FFF"></div>
          </div>
          <div class="flex-col ml-32px">
            <el-statistic
              title="设备总数"
              :value="deviceOverView.total"
              :value-style="{
                fontSize: '32px',
                fontWeight: 'bold',
              }"
            />
          </div>
        </div>
        <div class="overview-card">
          <div class="overview-card__icon">
            <div class="icon-svg i-svg:common-unlock" color="#67C23A"></div>
          </div>

          <div class="flex-col ml-32px">
            <el-statistic
              title="激活设备"
              :value="deviceOverView.activated"
              :value-style="{
                fontSize: '32px',
                fontWeight: 'bold',
              }"
            />
          </div>
        </div>
        <div class="overview-card">
          <div class="overview-card__icon">
            <div class="icon-svg i-svg:common-circle-check" color="#67C23A"></div>
          </div>

          <div class="flex-col ml-32px">
            <el-statistic
              title="当前在线"
              :value="deviceOverView.online"
              :value-style="{
                fontSize: '32px',
                fontWeight: 'bold',
              }"
            />
          </div>
        </div>
      </div>
    </div>
    <el-card class="bg-white bottom-container data-table" shadow="hover">
      <div class="data-table__toolbar">
        <div class="data-table__toolbar--actions">
          <div class="deviceList">设备列表</div>
        </div>
        <div class="data-table__toolbar--tools">
          <div class="search-fields">
            <div class="device-status">
              <b>设备状态：</b>
              <el-checkbox-group v-model="checkList" @change="handleDeviceStatus">
                <el-checkbox label="已激活" value="1" />
                <el-checkbox label="未激活" value="0" />
              </el-checkbox-group>
            </div>
            <el-input
              v-model="queryParams.deviceDesc"
              placeholder="请输入搜索关键字"
              class="search-input mr-12px"
              clearable
              size="small"
              @keyup.enter="handleQuery"
            />
          </div>
          <div class="action-buttons">
            <el-button type="primary" icon="search" size="small" @click="handleQuery">
              搜索
            </el-button>
            <el-button
              type="primary"
              icon="plus"
              size="small"
              @click="handleOpenDialog(undefined, false)"
            >
              新建
            </el-button>
            <el-button
              type="primary"
              :disabled="!ids.length"
              icon="delete"
              size="small"
              @click="handleDelete()"
            >
              删除
            </el-button>
            <el-button type="primary" size="small" @click="handleOpenImportDialog">
              <div class="i-svg:common-import mr-6px"></div>
              导入
            </el-button>
            <el-button
              type="primary"
              size="small"
              :loading="exportLoading"
              @click="handleOpenExportDialog"
            >
              <div class="i-svg:common-export mr-6px"></div>
              {{ exportLoading ? "导出中..." : "导出" }}
            </el-button>
          </div>
        </div>
      </div>
      <el-table
        ref="dataTableRef"
        v-loading="loading"
        :data="deviceList"
        highlight-current-row
        stripe
        border
        class="data-table__content deviceManage"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="机器码" prop="machineCode" />
        <el-table-column label="设备描述" prop="deviceDesc" />
        <el-table-column label="产品类型" prop="productDesc" min-width="200">
          <template #default="{ row }">
            {{ row.productDesc + (row.version ? `（版本:${row.version}）` : "") }}
          </template>
        </el-table-column>
        <el-table-column label="租户名" prop="tenantName" />
        <el-table-column label="设备状态" prop="status" width="100">
          <template #default="{ row }">
            <el-tag
              v-if="DEVICE_STATUS_CONFIG[row.status]"
              :type="DEVICE_STATUS_CONFIG[row.status].type"
              size="small"
            >
              {{ DEVICE_STATUS_CONFIG[row.status].label }}
            </el-tag>
            <el-tag v-else type="info" size="small">未知状态</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="在线时间" prop="lastOnlineTime" sortable width="160" />
        <el-table-column fixed="right" label="操作" min-width="180">
          <template #default="{ row }">
            <el-button
              v-hasPerm="'deviceManage:device:detail'"
              type="primary"
              size="small"
              link
              @click="handleOpenDeviceDetail(row)"
            >
              <div class="i-svg:look-detail" style="margin-right: 4px"></div>
              查看
            </el-button>
            <el-button
              v-hasPerm="'deviceManage:product:edit'"
              type="primary"
              size="small"
              link
              icon="edit"
              @click="handleOpenDialog(row, true)"
            >
              编辑
            </el-button>
            <el-button
              v-if="row.status !== DEVICE_STATUS.OFFLINE && row.status !== DEVICE_STATUS.DISABLED"
              v-hasPerm="'deviceManage:product:edit'"
              type="primary"
              size="small"
              link
              icon="switch"
              @click="handleToggleActivate(row)"
            >
              {{ row.status === DEVICE_STATUS.UNACTIVATED ? "绑定" : "解绑" }}
            </el-button>
            <el-button
              v-if="row.status !== DEVICE_STATUS.OFFLINE"
              type="warning"
              size="small"
              link
              icon="removeFilled"
              @click="handleForbidden(row.id, row.status !== DEVICE_STATUS.DISABLED)"
            >
              {{ row.status === DEVICE_STATUS.DISABLED ? "启用" : "禁用" }}
            </el-button>
            <el-button
              v-hasPerm="'deviceManage:device:delete'"
              type="danger"
              size="small"
              link
              icon="delete"
              @click="handleDelete(row.id)"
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
  <!-- 新增/编辑弹窗 -->
  <DeviceDialog
    v-model:visible="dialog.visible"
    :is-edit="isEditTag"
    :form-data="formData"
    :product-list="productList"
    @submit-success="handleSubmitSuccess"
  />
  <!-- 用户导入 -->
  <DeviceImport
    v-model="importDialogVisible"
    :product-list="productList"
    :product-id="queryParams.productId"
    @import-success="handleQuery()"
  />

  <!-- 设备详情弹窗 -->
  <DeviceDetail v-model:visible="deviceDetailVisible" :device-info="currentDeviceInfo" />
  <!-- 激活弹窗 -->
  <ActivateDialog
    :visible="activateDialogVisible"
    :device-info="currentDeviceInfo"
    @update:visible="(val) => (activateDialogVisible = val)"
    @confirm="fetchData"
  />
</template>
<script setup lang="ts">
import { type CheckboxValueType } from "element-plus";
import DeviceImport from "@/views/deviceManage/allDevice/components/DeviceImportDialog.vue";
import DeviceDetail from "@/views/deviceManage/allDevice/components/DeviceDetailDialog.vue";
import ActivateDialog from "@/views/deviceManage/allDevice/components/ActivateDialog.vue";
import DeviceDialog from "@/views/deviceManage/allDevice/components/DeviceDialog.vue";
import DeviceAPI, {
  DEVICE_STATUS,
  DeviceForm,
  DevicePageQuery,
  DEVICE_STATUS_CONFIG,
} from "@/api/device/device.api";
import productApi from "@/api/device/product.api";
import { downloadFile } from "@/utils/file";
defineOptions({
  name: "Device",
  inheritAttrs: false,
});

const route = useRoute();
const loading = ref(false);
const ids = ref<number[]>([]);
const total = ref(0);
// 导入弹窗显示状态
const importDialogVisible = ref(false);
const deviceDetailVisible = ref(false);
const currentDeviceInfo = ref<DeviceForm>({});
const deviceList = ref<Array<DeviceForm>>();
const productList = ref<any[]>([]);
/**
 * 新建/编辑设备弹窗状态
 */
const dialog = reactive({
  visible: false,
});
const isEditTag = ref(false);
const deviceOverView = reactive({
  online: 0,
  total: 0,
  activated: 0,
});
const checkList = ref(["1", "0"]);
/**
 * 设备表单模型
 */
const formData = reactive<DeviceForm>({
  id: undefined,
  deviceName: "",
  deviceDesc: "",
  deviceSecret: "",
  productId: undefined,
  productKey: "",
  productDesc: "",
  status: 0,
  lastOnlineTime: "",
});
const queryParams = reactive<DevicePageQuery>({
  page: 1,
  pageSize: 10,
  deviceDesc: "",
  status: [1, 2, 3, 4],
});
/**
 * 拉取设备列表与概览数据
 * - 根据 queryParams 组装查询条件
 * - 支持产品、状态、设备描述筛选
 */
const fetchData = async () => {
  loading.value = true;
  try {
    const deviceRes = await DeviceAPI.get(queryParams);
    deviceList.value = deviceRes.list;
    total.value = Number(deviceRes.total);
    const viewRes = await DeviceAPI.overview();
    Object.assign(deviceOverView, viewRes);
  } catch {
    return;
  } finally {
    loading.value = false;
  }
};

/**
 * 打开设备详情弹窗
 */
const handleOpenDeviceDetail = (row?: DeviceForm) => {
  deviceDetailVisible.value = true;
  currentDeviceInfo.value = row || {};
};

/**
 * 查询：重置页码后获取数据
 */
const handleQuery = () => {
  queryParams.page = 1;
  fetchData();
};

/**
 * 重置查询条件并刷新
 */
const handleResetQuery = () => {
  queryParams.page = 1;
  fetchData();
};
/**
 * 打开导入设备数据弹窗
 */
const handleOpenImportDialog = () => {
  fetchProductList();
  importDialogVisible.value = true;
};
const exportLoading = ref(false);
const handleOpenExportDialog = async () => {
  exportLoading.value = true;
  try {
    const params = {
      status: queryParams.status,
      key: queryParams.deviceDesc,
    };
    const response = await DeviceAPI.exportDeviceConfig(params);
    const { content, fileName } = response;
    // 使用公共方法下载文件
    downloadFile(content, fileName, {
      onSuccess: () => {
        ElMessage.success("导出成功");
      },
    });
  } catch {
    return;
  } finally {
    exportLoading.value = false;
  }
};
/**
 * 表格多选变化
 */
const handleSelectionChange = (selection: any) => {
  ids.value = selection.map((item: any) => item.id);
};
/**
 * 打开新建/编辑设备弹窗
 * @param row 当前行数据（编辑）
 * @param isEdit 是否编辑模式
 */
const handleOpenDialog = (row?: DeviceForm, isEdit?: boolean) => {
  fetchProductList();
  isEditTag.value = isEdit ?? false;
  dialog.visible = true;
  if (isEdit && row) {
    Object.assign(formData, row);
  } else {
    formData.id = undefined;
    formData.deviceName = "";
    formData.deviceDesc = "";
    formData.productId = undefined;
    formData.productKey = "";
    formData.productDesc = "";
    formData.status = 0;
    formData.lastOnlineTime = "";
    formData.deviceSecret = "";
    formData.machineCode = "";
  }
};
const handleSubmitSuccess = () => {
  dialog.visible = false;
  fetchData();
};
const handleForbidden = (id?: number, disable?: boolean) => {
  const forbiddenIds = id ? [id] : ids.value;
  if (!forbiddenIds.length) return;
  const action = disable ? "禁用" : "启用";
  ElMessageBox.confirm(`确认${action}已选中的数据项？`, "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  }).then(async () => {
    try {
      await DeviceAPI.forbidden({ ids: forbiddenIds, disabled: disable! });
      ElMessage.success(`${action}成功`);
      handleResetQuery();
    } catch {
      return;
    }
  });
};
const handleDelete = (id?: number) => {
  const deleteIds = id ? [id] : ids.value;
  if (!deleteIds.length) return;
  ElMessageBox.confirm("确认删除已选中的数据项?", "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  }).then(async () => {
    try {
      await DeviceAPI.delete({ ids: deleteIds });
      ElMessage.success("删除成功");
      handleResetQuery();
    } catch {
      return;
    }
  });
};
/**
 * 绑定/解绑
 */
const activateDialogVisible = ref(false);
const handleToggleActivate = (row: DeviceForm) => {
  currentDeviceInfo.value = row;
  if (row.status === DEVICE_STATUS.UNACTIVATED) {
    // 未激活状态，绑定
    activateDialogVisible.value = true;
  } else {
    // 解绑
    handleUnbindConfirm(row);
  }
};
/**
 * 确认解绑
 */
const handleUnbindConfirm = async (row: DeviceForm) => {
  try {
    await ElMessageBox.confirm(
      `确定要解绑设备 "${row.deviceDesc || row.machineCode}" 吗？`,
      "解绑确认",
      {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
      }
    );

    // 调用解绑接口
    await DeviceAPI.deviceActivate({
      machineCode: row.machineCode,
      deviceSecret: row.deviceSecret,
      tenantId: row.tenantId,
      tenantName: row.tenantName,
      isDeactivate: true,
    });

    ElMessage.success("设备解绑成功");
    fetchData();
  } catch (error) {
    if (error !== "cancel") {
      ElMessage.error("解绑失败");
    }
  }
};
/**
 * 获取产品列表
 */
const fetchProductList = async () => {
  try {
    const res = await productApi.get({
      page: 1,
    });
    productList.value = res.list;
  } catch {
    productList.value = [];
  }
};
const handleDeviceStatus = (val: CheckboxValueType[]) => {
  const statusArray = val.map((item) => String(item));
  // 根据规则设置 queryParams.status
  if (!statusArray.length) {
    // 空数组 或 同时包含 '1' 和 '0'
    queryParams.status = [];
  } else if (statusArray.includes("0") && statusArray.length === 1) {
    // 只有 '0'
    queryParams.status = [1];
  } else if (statusArray.includes("1") && statusArray.length === 1) {
    // 只有 '1'
    queryParams.status = [2, 3, 4];
  } else {
    queryParams.status = [1, 2, 3, 4];
  }
  handleQuery();
};
/**
 * 路由入参监听：支持通过产品跳转带入 productId
 */
watch(
  () => route.query.productId,
  (newProductId) => {
    if (newProductId) {
      queryParams.productId = Number(newProductId);
    }
  },
  { immediate: true }
);
onMounted(() => {
  handleQuery();
  fetchProductList();
});
</script>

<style scoped lang="scss">
:deep(.deviceManage .el-table__column-filter-trigger .el-icon:before) {
  font-family: "iconfont", sans-serif;
  content: "\ea20";
}
.app-container {
  display: flex;
  flex-direction: column;
  .el-statistic {
    position: relative;
    top: 4px;
    &_head {
      margin-bottom: 0;
    }
  }
}
.device-overview {
  display: flex;
  flex-direction: column;
}
.overview-cards {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 16px;
}
.overview-card {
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
.overview-card__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  padding: 12px;
  background-color: var(--el-color-primary-light-9);
  border-radius: 4px;
}
.overview-card__icon--success {
  background-color: var(--el-color-success-light-9);
}
.icon-svg {
  width: 100%;
  height: 100%;
}
.overview-card__info {
  display: flex;
  flex-direction: column;
  margin-left: 32px;
}
.overview-card__title {
  color: var(--el-text-color-primary);
}
.overview-card__value {
  font-size: 32px;
  font-weight: 700;
  color: #3a3636;
}
.bottom-container {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}
/* 工具栏响应式布局，避免拥挤时变形 */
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
  align-items: center;
}

.search-fields {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  .device-status {
    b {
      margin-right: 5px;
      font-weight: 400;
    }
    display: flex;
    align-items: center;
    justify-content: center;
    width: 250px;
    font-size: 14px;
  }
}

.search-select {
  width: 220px;
  min-width: 160px;
}

.search-input {
  width: 220px;
  min-width: 160px;
}

.search-buttons {
  display: flex;
  gap: 8px;
  align-items: center;
}

.action-buttons {
  display: flex;
  align-items: center;
}
</style>
