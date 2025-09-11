<template>
  <div class="app-container">
    <el-card shadow="hover" class="data-table">
      <div class="data-table__toolbar">
        <div class="data-table__toolbar--actions">升级包列表</div>
        <div class="data-table__toolbar--tools">
          <!--          <el-select-->
          <!--            v-model="queryParams.productId"-->
          <!--            placeholder="请选择产品"-->
          <!--            clearable-->
          <!--            style="width: 200px"-->
          <!--          >-->
          <!--            <el-option label="全部" value="" />-->
          <!--            <el-option-->
          <!--              v-for="product in productOptions"-->
          <!--              :key="product.value"-->
          <!--              :label="product.label"-->
          <!--              :value="product.value"-->
          <!--            />-->
          <!--          </el-select>-->
          <el-input
            v-model="queryParams.packageName"
            placeholder="请输入升级包名称"
            clearable
            class="search-input"
            @keyup.enter="handleQuery"
          />
          <el-button type="default" icon="search" @click="handleQuery">搜索</el-button>
          <!--          <el-button icon="refresh" @click="handleResetQuery">重置</el-button>-->
          <el-button type="default" icon="plus" @click="handleOpenDialog(undefined, false)">
            新增
          </el-button>
          <el-button
            type="default"
            :disabled="ids.length === 0"
            icon="delete"
            @click="handleDelete()"
          >
            删除
          </el-button>
        </div>
      </div>

      <el-table
        ref="dataTableRef"
        v-loading="loading"
        :data="otaPackageList"
        highlight-current-row
        stripe
        border
        class="data-table__content ota"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="升级包名称" prop="packageName" width="auto" />
        <el-table-column label="版本号" prop="packageVersion" width="auto" />
        <el-table-column
          label="所属产品"
          prop="productDesc"
          width="auto"
          :filters="productFilters"
          :filter-method="tableFilterHandler"
        />
        <el-table-column label="描述" prop="packageDesc" width="auto" />
        <el-table-column label="创建时间" prop="createTime" width="auto" sortable />
        <el-table-column fixed="right" label="操作" width="250">
          <template #default="scope">
            <el-button
              v-hasPerm="'deviceManage:ota:upgrade'"
              type="primary"
              size="small"
              link
              icon="edit"
              @click="handleBatchUpgrade(scope.row)"
            >
              批量升级
            </el-button>
            <el-button
              type="primary"
              size="small"
              link
              icon="search"
              @click="handleViewDetails(scope.row)"
            >
              查看详情
            </el-button>
            <el-button
              type="danger"
              size="small"
              link
              icon="delete"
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

    <!-- 新增升级包弹窗 -->
    <NewPackageDialog
      :visible="dialog.visible"
      :edit-data="formData"
      :product-options="productOptions"
      :version-options="versionOptions"
      @update:visible="dialog.visible = $event"
      @confirm="handleNewPackageConfirm"
      @cancel="handleCloseDialog"
      @product-change="handleProductChange"
    />

    <!-- 批量升级弹窗 -->
    <BatchUpgradeDialog
      ref="batchUpgradeFormRef"
      :visible="batchUpgradeDialog.visible"
      :selected-package="selectedPackage"
      @update:visible="batchUpgradeDialog.visible = $event"
      @confirm="handleBatchUpgradeConfirm"
      @cancel="batchUpgradeDialog.visible = false"
    />

    <!-- 查看详情弹窗 -->
    <PackageDetailDialog
      :visible="detailDialog.visible"
      :detail-data="detailData"
      @update:visible="detailDialog.visible = $event"
      @view-batch="handleViewBatch"
    />

    <!-- 批次详情弹窗 -->
    <BatchDetailDialog
      :visible="batchDetailDialog.visible"
      :batch-data="batchDetailData"
      @update:visible="batchDetailDialog.visible = $event"
    />
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import productApi from "@/api/device/product.api";

import NewPackageDialog from "./components/NewPackageDialog.vue";
import BatchUpgradeDialog from "./components/BatchUpgradeDialog.vue";
import PackageDetailDialog from "./components/PackageDetailDialog.vue";
import BatchDetailDialog from "./components/BatchDetailDialog.vue";
import otaUpgradeApi, { OTAPageQuery } from "@/api/device/otaUpgrade.api";
import deviceApi from "@/api/device/device.api";
import fileApi from "@/api/file.api";
defineOptions({
  name: "OtaUpgrade",
  inheritAttrs: false,
});

const queryFormRef = ref();
const productFormRef = ref();
const batchUpgradeFormRef = ref();

const loading = ref(false);
const ids = ref<number[]>([]);
const total = ref(0);

const queryParams = reactive<OTAPageQuery>({
  page: 1,
  pageSize: 10,
  productId: undefined,
  packageName: "",
  packageDesc: "",
  packageVersion: "",
});

const otaPackageList = ref<[]>();

// 弹窗
const dialog = reactive({
  title: "",
  visible: false,
});

// 批量升级弹窗
const batchUpgradeDialog = reactive({
  visible: false,
});

// 选中的升级包
const selectedPackage = ref<any>(null);

// 批量升级表单
const batchUpgradeForm = reactive({
  upgradeScope: "all",
  userConfirmation: false,
  retryInterval: 1.0,
  maxRetries: 1,
  overwritePrevious: false,
  upgradeStrategy: "grayscale",
  upgradeMode: "static",
  grayscaleRatio: 10,
  grayscaleThreshold: 90,
});

// 批量升级提交状态
const batchUpgradeSubmitting = ref(false);

// 查看详情弹窗
const detailDialog = reactive({
  visible: false,
  activeTab: "batch",
});

// 详情数据
const detailData = ref<any>({});

// 批次加载状态
const batchLoading = ref(false);

// 批次详情弹窗
const batchDetailDialog = reactive({
  visible: false,
  activeTab: "deviceList",
  activeStatusFilter: "pending",
});

// 批次详情数据
const batchDetailData = ref<any>({});

// 设备加载状态
const deviceLoading = ref(false);

// 升级包表单
const formData = reactive({
  id: "",
  packageName: "",
  productId: "",
  packageVersion: "",
  targetVersion: "",
  description: "",
  packageFile: "",
});

// 产品选项
const productOptions = ref<Array<{ label: string; value: string }>>([]);
const productFilters = computed(() =>
  (productOptions.value || []).map((p) => ({ text: p.label, value: p.label }))
);

// 获取产品列表
const loadProductOptions = async () => {
  try {
    const res = await productApi.get({
      page: 1,
      pageSize: 1000, // 获取所有产品
    });

    if (res.list && Array.isArray(res.list)) {
      productOptions.value = res.list.map((product: any) => ({
        label: product.productDesc || product.productKey,
        value: product.id,
      }));
    }
  } catch (error) {
    console.error("获取产品列表失败:", error);
    ElMessage.error("获取产品列表失败");
  }
};

// 获取版本列表
const getVersionList = async (productId: string) => {
  if (!productId) {
    versionOptions.value = [];
    return;
  }

  try {
    const res = await deviceApi.getDeviceVersionList({ productId });
    if (res.list && Array.isArray(res.list)) {
      versionOptions.value = res.list.map((item: any) => ({
        label: item,
        value: item,
      }));
    } else {
      versionOptions.value = [];
    }
  } catch (error) {
    console.error("获取版本列表失败:", error);
    ElMessage.error("获取版本列表失败");
    versionOptions.value = [];
  }
};

// 处理产品选择变化
const handleProductChange = (productId: string) => {
  getVersionList(productId);
};

// 版本选项
const versionOptions = ref<Array<{ label: string; value: string }>>([]);

// 文件列表
const fileList = ref([]);

// 获取数据
async function fetchData() {
  loading.value = true;
  const res = await otaUpgradeApi.get(queryParams);
  if (res.list && Array.isArray(res.list)) {
    otaPackageList.value = res.list;
    loading.value = false;
    total.value = Number(res.total);
  }
}

// 表头过滤方法（兼容数值/字符串）
function tableFilterHandler(value: string, row: any, column: any) {
  const prop = column.property as string | undefined;
  if (!prop) return true;
  const cell = row[prop];
  if (typeof cell === "number") return cell === Number(value);
  return String(cell ?? "") === String(value);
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

// 行复选框选中
function handleSelectionChange(selection: any) {
  ids.value = selection.map((item: any) => item.id);
}

// 打开弹窗
function handleOpenDialog(row?: any, isEdit?: boolean) {
  dialog.visible = true;
  if (isEdit) {
    dialog.title = "修改升级包";
    Object.assign(formData, row);
  } else {
    dialog.title = "新建升级包";
    resetForm();
  }
}

// 重置表单
function resetForm() {
  Object.assign(formData, {
    id: "",
    packageName: "",
    productId: "",
    packageVersion: "",
    targetVersion: "",
    description: "",
    packageFile: "",
  });
  fileList.value = [];
  productFormRef.value?.clearValidate();
}

// 打开批量升级弹窗
function handleBatchUpgrade(row: any) {
  selectedPackage.value = row;
  batchUpgradeDialog.visible = true;
}

// 确认批量升级
async function handleBatchUpgradeConfirm(data: any) {
  try {
    // batchUpgradeSubmitting.value = true;

    // 调用批量升级API
    const req: any = {
      packageId: selectedPackage.value?.id,
      scopeType: data.upgradeScope === "all" ? 2 : 1,
      userConfirm: data.userConfirmation,
      retryInterval: data.retryInterval,
      maxRetryCount: data.maxRetries,
      overrideTask: data.overwritePrevious,
      upgradeMode: data.upgradeMode === "static" ? 1 : 2,
      strategyType: data.upgradeStrategy === "grayscale" ? 1 : 2,
      grayPercentage: data.grayscaleRatio,
      graySuccessThreshold: data.grayscaleThreshold,
    };

    // 只有选择设备升级时才添加 scopeDevices 参数
    if (data.upgradeScope === "device") {
      req.scopeDevices = data.selectedDevices;
    }
    await otaUpgradeApi.createUpgradeBatchList(req);

    ElMessage.success("批量升级任务已创建");
    batchUpgradeDialog.visible = false;
    // 重置表单
    resetBatchUpgradeForm();
  } catch (error) {
    console.error("批量升级失败:", error);
    ElMessage.error("批量升级失败，请重试");
  } finally {
    batchUpgradeSubmitting.value = false;
  }
}

// 重置批量升级表单
function resetBatchUpgradeForm() {
  Object.assign(batchUpgradeForm, {
    upgradeScope: "",
    userConfirmation: false,
    retryInterval: 1.0,
    maxRetries: 1,
    overwritePrevious: false,
    upgradeStrategy: "grayscale",
    grayscaleRatio: 10,
    grayscaleThreshold: 90,
  });
  batchUpgradeFormRef.value?.resetForm();
}

// 新增升级包确认
async function handleNewPackageConfirm(data: any) {
  const dataReq = {
    productId: data.productId,
    packageVersion: "v" + data.packageVersion,
    packageName: data.packageName,
    packageDesc: data.description,
    packageFileName: data.packageFileName,
    supportAllVersions: data.supportAllVersions,
    availableVersions: data.targetVersion,
  };
  const res = await otaUpgradeApi.create(dataReq);

  if (res.fields) {
    const resFileUpload = await fileApi.upload({
      url: res.url,
      payload: Object.assign(res.fields, { file: data.uploadFile }),
      md5: data.packageFileMd5,
    });
    console.log(resFileUpload, "resFileUpload文件上传的返回值");
    ElMessage.success("升级包创建成功");
  }
  // dialog.visible = false;
  // 重新加载数据
  handleQuery();
}

// 查看详情
function handleViewDetails(row: any) {
  // 合并行数据到详情数据，保留默认值作为后备
  detailData.value = row;
  detailDialog.visible = true;
  // 加载批次数据
  loadBatchData();
}

// 加载批次数据
const loadBatchData = async () => {
  batchLoading.value = true;
  try {
    // 这里可以调用API获取批次数据
    // const res = await batchApi.getList({
    //   packageId: detailData.value.id,
    //   ...batchQueryParams
    // });
    // batchList.value = res.list;
    // batchPagination.total = res.total;

    // 模拟API调用延迟
    await new Promise((resolve) => setTimeout(resolve, 500));
  } catch (error) {
    console.error("加载批次数据失败:", error);
    ElMessage.error("加载批次数据失败");
  } finally {
    batchLoading.value = false;
  }
};

// 查看批次详情
function handleViewBatch(row: any) {
  // 设置批次详情数据
  batchDetailData.value = row;
  batchDetailDialog.visible = true;
  // 加载设备数据
  loadDeviceData();
}

// 加载设备数据
const loadDeviceData = async () => {
  deviceLoading.value = true;
  try {
    // 这里可以调用API获取设备数据
    // const res = await deviceApi.getList({
    //   batchId: batchDetailData.value.batchId,
    //   status: batchDetailDialog.activeStatusFilter,
    //   ...deviceQueryParams
    // });
    // deviceList.value = res.list;
    // devicePagination.total = res.total;

    // 模拟API调用延迟
    await new Promise((resolve) => setTimeout(resolve, 500));
  } catch (error) {
    console.error("加载设备数据失败:", error);
    ElMessage.error("加载设备数据失败");
  } finally {
    deviceLoading.value = false;
  }
};

// 关闭弹窗
function handleCloseDialog() {
  dialog.visible = false;
}

function handleDelete(id?: string) {
  ElMessageBox.confirm("确认删除已选中的数据项?", "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  }).then(
    () => {
      loading.value = true;
      const deleteIds = id !== undefined ? [id] : ids.value;
      otaUpgradeApi
        .delete({
          ids: deleteIds,
        })
        .then(() => {
          ElMessage.success("删除成功");
          handleResetQuery();
        })
        .finally(() => (loading.value = false));
    },
    () => {
      ElMessage.info("已取消删除");
    }
  );
}

onMounted(() => {
  loadProductOptions(); // 加载产品选项
  handleQuery();
});
</script>

<style scoped lang="scss">
.app-container {
  display: flex;
  flex-direction: column;
}

/* 工具栏响应式，避免拥挤时变形 */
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

.search-input {
  width: 360px;
  min-width: 200px;
}

@media (max-width: 1200px) {
  .data-table__toolbar {
    flex-direction: column;
    align-items: stretch;
  }
  .data-table__toolbar--tools {
    justify-content: space-between;
  }
}

@media (max-width: 768px) {
  .data-table__toolbar--tools {
    flex-direction: column;
    align-items: stretch;
  }
  .search-input {
    width: 100%;
    min-width: auto;
  }
}

.upload-area {
  :deep(.el-upload-dragger) {
    width: 100%;
    height: 200px;
    background-color: var(--el-fill-color-light);
    border: 2px dashed var(--el-border-color);
    border-radius: 8px;
    transition: all 0.3s;

    &:hover {
      background-color: var(--el-fill-color);
      border-color: var(--el-color-primary);
    }
  }

  :deep(.el-icon--upload) {
    margin-bottom: 16px;
    font-size: 48px;
    color: var(--el-text-color-placeholder);
  }

  :deep(.el-upload__text) {
    font-size: 14px;
    color: var(--el-text-color-regular);

    em {
      font-style: normal;
      font-weight: 600;
      color: var(--el-color-primary);
    }
  }

  :deep(.el-upload__tip) {
    margin-top: 8px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}

.dialog-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.filter-section {
  //margin-bottom: 20px;
  padding: 16px;
  //background-color: var(--el-fill-color-light);
  border-radius: 8px;
  //border: 1px solid var(--el-border-color-light);
}

.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

.status-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 20px;

  .el-button {
    padding: 8px 16px;
    border-radius: 20px;

    &.el-button--primary {
      background-color: var(--el-color-primary);
      border-color: var(--el-color-primary);
    }
  }
}
:deep(.ota .el-table__column-filter-trigger .el-icon:before) {
  font-family: "iconfont", sans-serif;
  content: "\ea20";
}
</style>
