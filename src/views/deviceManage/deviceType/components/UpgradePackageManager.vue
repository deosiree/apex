<template>
  <div class="data-table__toolbar">
    <div class="data-table__toolbar--tools">
      <el-input
        v-model="queryParams.packageName"
        placeholder="请输入升级包名称进行查询"
        maxlength="256"
        clearable
        class="search-input mr-12px"
        size="small"
        @keyup.enter.prevent="fetchData"
        @clear="handleQuery"
      />

      <el-button type="default" icon="search" size="small" @click="fetchData">搜索</el-button>
      <el-button type="default" icon="plus" size="small" @click="handleOpenDialog()">
        新增
      </el-button>
    </div>
  </div>

  <el-table
    ref="dataTableRef"
    v-loading="loading"
    :data="upgradePackageList"
    highlight-current-row
    stripe
    :border="true"
    class="data-table__content"
    max-height="500"
  >
    <el-table-column label="升级包名称" prop="packageName" />
    <el-table-column label="设备型号标识" prop="deviceTypeMark" />
    <el-table-column label="版本号" prop="packageVersion" />
    <el-table-column label="状态">
      <template #default="{ row }">
        <el-tag :type="OTA_PACKAGE_STATUS_CONFIG[row.packageStatus].type" size="small">
          {{ OTA_PACKAGE_STATUS_CONFIG[row.packageStatus].label }}
        </el-tag>
      </template>
    </el-table-column>
    <el-table-column label="打包时间" prop="createTime" />
    <el-table-column label="上传时间" prop="updateTime" />
    <el-table-column fixed="right" label="操作">
      <template #default="{ row }">
        <el-button type="primary" size="small" link icon="search" @click="handleViewDetails(row)">
          详情
        </el-button>
        <el-button
          v-if="
            [
              OTAPACKAGESTATUS.PENDING,
              OTAPACKAGESTATUS.RELEASE,
              OTAPACKAGESTATUS.UPLOADED,
              OTAPACKAGESTATUS.CANCELED,
            ].includes(row.packageStatus)
          "
          :type="
            row.packageStatus === OTAPACKAGESTATUS.UPLOADED ||
            row.packageStatus === OTAPACKAGESTATUS.CANCELED
              ? 'primary'
              : 'danger'
          "
          size="small"
          link
          :icon="
            row.packageStatus === OTAPACKAGESTATUS.UPLOADED ||
            row.packageStatus === OTAPACKAGESTATUS.CANCELED
              ? 'checked'
              : 'failed'
          "
          @click="
            handleAbandon(
              row.id,
              row.packageStatus === OTAPACKAGESTATUS.UPLOADED ||
                row.packageStatus === OTAPACKAGESTATUS.CANCELED,
              row.packageStatus
            )
          "
        >
          {{
            row.packageStatus === OTAPACKAGESTATUS.UPLOADED
              ? "启用"
              : row.packageStatus === OTAPACKAGESTATUS.CANCELED
                ? "恢复"
                : "废弃"
          }}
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
  <!-- 新增升级包弹窗 -->
  <NewPackageDialog
    :device-type="deviceType"
    :visible="dialog.visible"
    :title="'新建升级包'"
    :edit-data="formData"
    @update:visible="dialog.visible = $event"
    @confirm="handleNewPackageConfirm"
    @cancel="handleCloseDialog"
  />

  <!-- 查看详情弹窗 -->
  <PkgDetailDialog
    :visible="detailDialog.visible"
    :detail-data="detailData"
    @update:visible="detailDialog.visible = $event"
  />
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import NewPackageDialog from "./components/NewPackageDrawer.vue";
import PkgDetailDialog from "./components/PkgDetailDialog.vue";
import { DeviceTypeForm } from "@/api/device/type.api";
import { UploadProgressInstance, showUploadProgress } from "@/components/UploadProgress/index";
import OtaAPI, {
  UpgradeFormData,
  UpgradePageQuery,
  DialogModel,
  OTAPACKAGESTATUS,
  OTA_PACKAGE_STATUS_CONFIG,
} from "@/api/device/ota.api";
import fileApi from "@/api/file.api";
import { showNotification } from "@/utils/notification";
defineOptions({
  name: "UpgradePackageManager",
  inheritAttrs: false,
});
const props = defineProps<{ deviceType: DeviceTypeForm | null }>();
const deviceTypeFormRef = ref();
const loading = ref(false);
const total = ref(0);

const uploadProgress = ref(0);
const isUploading = ref(false);
let uploadController: AbortController | null = null;
let progressInstance: UploadProgressInstance | null = null;

const queryParams = reactive<UpgradePageQuery>({
  page: 1,
  pageSize: 10,
  deviceTypeId: undefined,
  packageName: "",
});

const upgradePackageList = ref<[]>();

// 弹窗
const dialog = reactive<DialogModel>({
  title: "",
  visible: false,
});

// 查看详情弹窗
const detailDialog = reactive<DialogModel>({
  visible: false,
});

// 详情数据
const detailData = ref<DeviceTypeForm>();

// 升级包表单
const formData = reactive<UpgradeFormData>({
  id: "",
  packageName: "",
  deviceTypeId: undefined,
  deviceTypeMark: "",
  packageVersion: "",
  targetVersion: "",
  description: "",
  packageFile: "",
});
const handleQuery = () => {
  queryParams.page = 1;
  fetchData();
};
// 获取数据
const fetchData = async () => {
  loading.value = true;
  try {
    const res = await OtaAPI.list(queryParams);
    upgradePackageList.value = Array.isArray(res.list) ? res.list : [];
    total.value = Number(res.total) || 0;
    const maxPage = Math.ceil(total.value / queryParams.pageSize);
    // 如果总数大于 0 且当前请求的页码超过了最大可用页码
    if (total.value > 0 && queryParams.page > maxPage) {
      queryParams.page = 1; // 或者设置为 maxPage (跳到最后一页)
      // 重新发起请求，获取有效页码的数据
      await fetchData();
      return; // 结束当前函数，防止重复执行后续逻辑
    }
    if (total.value === 0) {
      queryParams.page = 1;
    }
  } catch {
    upgradePackageList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

// 打开弹窗
const handleOpenDialog = () => {
  dialog.visible = true;
  dialog.title = "新建升级包";
  resetForm();
  if (props.deviceType?.id) {
    formData.deviceTypeId = props.deviceType.id;
    formData.deviceTypeMark = props.deviceType.deviceTypeMark;
  }
};

// 重置表单
const resetForm = () => {
  Object.assign(formData, {
    id: "",
    packageName: "",
    deviceTypeId: undefined,
    deviceTypeMark: "",
    packageVersion: "",
    targetVersion: "",
    description: "",
    packageFile: "",
  });
  deviceTypeFormRef.value?.clearValidate();
};

// 新增升级包确认
const handleNewPackageConfirm = async (data: any, callback: () => void) => {
  try {
    const dataReq = {
      deviceTypeId: data.deviceTypeId,
      packageVersion: data.packageVersion,
      packageName: data.packageName,
      packageDesc: data.packageDesc,
      packageFileName: data.packageFileName,
      supportAllVersions: data.supportAllVersions,
      availableVersions: data.targetVersion,
      packageCreateTime: data.packageCreateTime ? data.packageCreateTime.getTime() : "",
    };
    const res = await OtaAPI.create(dataReq);

    if (res.fields && data.uploadFile) {
      uploadProgress.value = 0;
      isUploading.value = true;
      uploadController = new AbortController();
      progressInstance = showUploadProgress({
        fileName: data.packageFileName,
        fileSize: data.uploadFile.size,
        percentage: 0,
        container: "#newPackageDrawer",
        canCancel: true,
        onCancel: () => {
          uploadController?.abort();
          progressInstance?.destroy();
          progressInstance = null;
        },
      });
      try {
        await fileApi.uploadByPorgress({
          url: res.url,
          payload: Object.assign(res.fields, { file: data.uploadFile }),
          md5: data.packageFileMd5,
          signal: uploadController.signal,
          onProgress: (percent: number) => {
            const cappedPercent = Math.min(percent, 99);
            const loaded = Math.floor((cappedPercent / 100) * data.uploadFile.size);
            uploadProgress.value = cappedPercent;
            progressInstance?.update?.(cappedPercent, loaded);
          },
        });
        await OtaAPI.packageConfirm({
          deviceTypeId: data.deviceTypeId,
          packageVersion: data.packageVersion,
        });
        uploadProgress.value = 100;
        progressInstance?.update?.(100, data.uploadFile.size);
        await new Promise((resolve) => setTimeout(resolve, 500));
        showNotification("升级包创建成功", { type: "success" });
        dialog.visible = false;
        // 重新加载数据
        fetchData();
      } catch (err: any) {
        if (err.code === "ERR_CANCELED") {
          showNotification("已取消上传升级包", { type: "info" });
        }
      } finally {
        isUploading.value = false;
        uploadController = null;
        progressInstance?.destroy();
        progressInstance = null;
        callback();
      }
    }
  } catch {
    callback();
  }
};
// 查看详情
const handleViewDetails = (row: DeviceTypeForm) => {
  // 合并行数据到详情数据，保留默认值作为后备
  detailData.value = row;
  detailDialog.visible = true;
};

// 关闭弹窗
const handleCloseDialog = () => {
  dialog.visible = false;
};
const handleAbandon = (id: number, status: boolean, packageStatus: number) => {
  let actionText = "";
  if (status) {
    // 如果是启用/恢复操作
    if (packageStatus === OTAPACKAGESTATUS.CANCELED) {
      actionText = "恢复";
    } else {
      actionText = "启用";
    }
  } else {
    actionText = "废弃";
  }
  ElMessageBox.confirm(`确认${actionText}已选中的数据项?`, "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
    buttonSize: "small",
    closeOnClickModal: false,
  }).then(
    async () => {
      loading.value = true;
      try {
        await OtaAPI.enable({
          id,
          enable: status,
        });
        showNotification(`${actionText}成功`, { type: "success" });
        fetchData();
      } catch {
        return;
      } finally {
        loading.value = false;
      }
    },
    () => {
      return;
    }
  );
};
onMounted(() => {
  queryParams.deviceTypeId = props.deviceType?.id;
  fetchData();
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
  justify-content: end;
}

.data-table__toolbar--tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}

.search-input {
  width: 220px;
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
</style>
