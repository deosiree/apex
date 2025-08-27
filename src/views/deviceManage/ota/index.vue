<template>
  <div class="app-container">
    <el-card shadow="hover" class="data-table">
      <div class="data-table__toolbar">
        <div class="data-table__toolbar--actions">升级包列表</div>
        <div class="data-table__toolbar--tools">
          <el-form ref="queryFormRef" :model="queryParams" :inline="true" label-width="auto">
            <el-form-item label="产品" prop="product">
              <el-select
                v-model="queryParams.productId"
                placeholder="请选择产品"
                clearable
                style="width: 200px"
              >
                <el-option label="全部" value="" />
                <el-option
                  v-for="product in productOptions"
                  :key="product.value"
                  :label="product.label"
                  :value="product.value"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="升级包名称" prop="packageName">
              <el-input
                v-model="queryParams.packageName"
                placeholder="请输入升级包名称"
                clearable
                @keyup.enter="handleQuery"
              />
            </el-form-item>
          </el-form>
          <el-button type="default" icon="search" @click="handleQuery">搜索</el-button>
          <el-button icon="refresh" @click="handleResetQuery">重置</el-button>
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
          <el-button @click="handleOpenImportDialog">
            <div class="i-svg:common-import" style="margin-right: 4px"></div>
            导入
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
        class="data-table__content"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="升级包名称" prop="packageName" width="auto" />
        <el-table-column label="版本号" prop="packageVersion" width="auto" />
        <el-table-column label="所属产品" prop="productDesc" width="auto" />
        <el-table-column label="描述" prop="packageDesc" width="auto" />
        <el-table-column label="创建时间" prop="createTime" width="auto" />
        <el-table-column fixed="right" label="操作" width="250">
          <template #default="scope">
            <el-button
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
    />

    <!-- 批量升级弹窗 -->
    <BatchUpgradeDialog
      :visible="batchUpgradeDialog.visible"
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
//导入弹窗
const importDialogVisible = ref(false);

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

// 批量升级表单
const batchUpgradeForm = reactive({
  upgradeScope: "",
  userConfirmation: true,
  retryInterval: 1.0,
  maxRetries: 1,
  overwritePrevious: true,
  upgradeStrategy: "grayscale",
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
const detailData = ref<any>({
  packageName: "111111",
  packageVersion: "111111",
  status: "online",
  signature: "111111",
  packageSize: "1111",
  productName: "111111",
  targetVersion: "111111",
  description: "111111",
  signatureAlgorithm: "111111",
  createTime: "2025/08/18 10:00:22",
});

// 批次加载状态
const batchLoading = ref(false);

// 批次详情弹窗
const batchDetailDialog = reactive({
  visible: false,
  activeTab: "deviceList",
  activeStatusFilter: "pending",
});

// 批次详情数据
const batchDetailData = ref<any>({
  batchId: "111111",
  startTime: "2025/08/18 10:00:22",
  completionTime: "2025/08/18 10:00:22",
  upgradeScope: "111111",
  upgradeMethod: "111111",
  userConfirmation: true,
  overwritePrevious: true,
  maxRetries: 5,
  retryInterval: 10,
  upgradeStrategy: "1111",
});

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

// 版本选项
const versionOptions = ref([
  { label: "v1.0.0", value: "1.0.0" },
  { label: "v1.1.0", value: "1.1.0" },
  { label: "v1.2.0", value: "1.2.0" },
  { label: "v2.0.0", value: "2.0.0" },
]);

// 文件列表
const fileList = ref([]);

function handleOpenImportDialog() {
  importDialogVisible.value = true;
}

// 获取数据
async function fetchData() {
  loading.value = true;
  const res = await otaUpgradeApi.get(queryParams);
  console.log(res, "res");
  if (res.list && Array.isArray(res.list)) {
    otaPackageList.value = res.list;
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
  batchUpgradeDialog.visible = true;
  // 可以在这里设置一些默认值，比如基于选中的升级包
  console.log("批量升级:", row);
}

// 确认批量升级
async function handleBatchUpgradeConfirm() {
  try {
    await batchUpgradeFormRef.value.validate();
    batchUpgradeSubmitting.value = true;

    // 调用批量升级API
    // await batchUpgradeApi.create({
    //   ...batchUpgradeForm,
    //   packageId: currentPackage.value?.id
    // });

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
    userConfirmation: true,
    retryInterval: 1.0,
    maxRetries: 1,
    overwritePrevious: true,
    upgradeStrategy: "grayscale",
    grayscaleRatio: 10,
    grayscaleThreshold: 90,
  });
  batchUpgradeFormRef.value?.clearValidate();
}

// 新增升级包确认
function handleNewPackageConfirm(data: any) {
  console.log("新增升级包数据:", data);
  // 这里可以调用API创建升级包
  ElMessage.success("升级包创建成功");
  dialog.visible = false;
  // 重新加载数据
  handleQuery();
}

// 查看详情
function handleViewDetails(row: any) {
  // 合并行数据到详情数据，保留默认值作为后备
  detailData.value = {
    packageName: row.packageName || "111111",
    packageVersion: row.packageVersion || "111111",
    status: row.status || "online",
    signature: row.signature || "111111",
    packageSize: row.packageSize || "1111",
    productName: row.productName || "111111",
    targetVersion: row.targetVersion || "111111",
    description: row.description || "111111",
    signatureAlgorithm: row.signatureAlgorithm || "111111",
    createTime: row.createTime || "2025/08/18 10:00:22",
  };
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
  console.log("查看批次详情:", row);
  // 设置批次详情数据
  batchDetailData.value = {
    batchId: row.batchId || "111111",
    startTime: row.startTime || "2025/08/18 10:00:22",
    completionTime: row.completionTime || "2025/08/18 10:00:22",
    upgradeScope: "111111",
    upgradeMethod: "111111",
    userConfirmation: true,
    overwritePrevious: true,
    maxRetries: 5,
    retryInterval: 10,
    upgradeStrategy: "1111",
  };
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
      productApi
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
</style>
