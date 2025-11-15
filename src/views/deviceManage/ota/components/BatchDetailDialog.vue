<template>
  <el-dialog
    :model-value="visible"
    title="批次详情"
    width="1400px"
    :close-on-click-modal="false"
    draggable
    @update:model-value="emit('update:visible', $event)"
  >
    <el-tabs v-model="activeTab" type="border-card">
      <!-- 设备列表标签页 -->
      <el-tab-pane label="设备列表" name="deviceList">
        <!-- 状态筛选：改为 Tabs -->
        <el-tabs
          v-model="activeStatusFilter"
          class="mb-12px"
          @tab-change="(name) => handleStatusFilterChange(Number(name))"
        >
          <el-tab-pane
            v-for="filter in statusFilters"
            :key="filter.status"
            :label="`${filter.label} (${filter.count})`"
            :name="filter.status"
          >
            <!-- 标签页内容为空，仅用于筛选 -->
          </el-tab-pane>
        </el-tabs>

        <!-- 搜索和筛选区域 -->
        <div class="filter-section">
          <el-form :model="deviceQueryParams" :inline="true" label-width="auto">
            <el-form-item v-if="[1, 2, 3, 4].includes(activeStatusFilter)">
              <el-button
                type="default"
                size="small"
                :disabled="selectedDevices.length === 0"
                @click.prevent="handleCancelBatchUpgrade"
              >
                <div class="i-svg:common-remove mr-2px"></div>
                取消升级
              </el-button>
            </el-form-item>
            <el-form-item v-if="[6, 7].includes(activeStatusFilter)">
              <el-button
                type="default"
                size="small"
                :disabled="selectedDevices.length === 0"
                @click.prevent="handleRetryBatchUpgrade"
              >
                <el-icon class="mr-3px"><RefreshRight /></el-icon>
                重新升级
              </el-button>
            </el-form-item>
          </el-form>
        </div>

        <!-- 设备列表表格 -->
        <el-table
          v-loading="deviceLoading"
          :data="deviceList"
          border
          stripe
          style="width: 100%"
          class="batch-detail-table"
          @selection-change="handleDeviceSelectionChange"
        >
          <el-table-column
            v-if="[1, 2, 3, 4, 6, 7].includes(activeStatusFilter)"
            type="selection"
            width="55"
          />
          <el-table-column prop="deviceKey" label="设备标识" width="120" />
          <el-table-column prop="deviceDesc" label="设备描述" width="150" />

          <el-table-column
            prop="deviceStatus"
            label="设备状态"
            width="100"
            :filters="deviceStatusFilters"
            :filter-method="deviceStatusFilterMethod"
            filter-placement="bottom-end"
          >
            <template #default="{ row }">
              <el-tag :type="getDeviceStatusTagType(row.deviceStatus)" size="small">
                {{ getDeviceStatusText(row.deviceStatus) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column
            prop="upgradeStatus"
            label="升级状态"
            width="100"
            :filters="upgradeStatusFilters"
            :filter-method="upgradeStatusFilterMethod"
            filter-placement="bottom-end"
          >
            <template #default="{ row }">
              <el-tag :type="getDeviceUpgradeStatusTagType(row.upgradeStatus)" size="small">
                {{ getDeviceUpgradeStatusText(row.upgradeStatus) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="version" label="当前版本" width="120" />
          <el-table-column prop="retryTimes" label="重试次数" width="100" align="center" />
          <el-table-column prop="startTime" label="开始时间" width="auto" />
          <!--          <el-table-column prop="duration" label="升级耗时" width="120" align="center" />-->

          <el-table-column label="操作" width="200" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" size="small" @click.prevent="handleViewDeviceLog(row)">
                查看日志
              </el-button>
              <el-button
                v-if="[1, 2, 3, 4].includes(Number(row.upgradeStatus))"
                link
                type="danger"
                size="small"
                @click.prevent="handleCancelBatchUpgrade(row)"
              >
                取消升级
              </el-button>
              <el-button
                v-if="[6, 7].includes(Number(row.upgradeStatus))"
                link
                size="small"
                type="danger"
                @click.prevent="handleRetryBatchUpgrade(row)"
              >
                重新升级
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <pagination
          v-if="devicePagination.total > 0"
          v-model:total="devicePagination.total"
          v-model:page="devicePagination.currentPage"
          v-model:limit="devicePagination.pageSize"
          @pagination="handlePaginationChange"
        />
        <!-- 设备日志表格 -->
        <div v-if="showLogTable" class="log-section mt-20px">
          <div class="log-header">
            <h4>日志</h4>
            <el-button type="text" size="small" @click="showLogTable = false">
              <el-icon><Close /></el-icon>
            </el-button>
          </div>
          <el-table
            v-loading="logLoading"
            :data="logData"
            border
            stripe
            style="width: 100%"
            max-height="400"
          >
            <el-table-column
              prop="content"
              label="日志内容"
              min-width="300"
              show-overflow-tooltip
            />
            <el-table-column prop="createTime" label="时间" width="180" />
          </el-table>

          <!-- 日志分页 -->
          <pagination
            v-if="logPagination.total > 0"
            v-model:total="logPagination.total"
            v-model:page="logPagination.currentPage"
            v-model:limit="logPagination.pageSize"
            class="mt-12px"
            @pagination="handleLogPaginationChange"
          />
        </div>
      </el-tab-pane>

      <!-- 批次信息标签页 -->
      <el-tab-pane label="批次信息" name="batchInfo">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="批次ID">
            {{ batchDetailData.batchId }}
            <el-button
              v-if="batchDetailData.batchId"
              link
              size="small"
              type="primary"
              @click.prevent="handleCopyBatchId"
            >
              复制
            </el-button>
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag v-if="batchDetailData.status === 1" type="success" size="small">执行中</el-tag>
            <el-tag v-if="batchDetailData.status === 2" type="success" size="small">完成</el-tag>
            <el-tag v-if="batchDetailData.status === 3" type="success" size="small">失败</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="开始时间">
            {{ batchDetailData.startTime }}
          </el-descriptions-item>
          <el-descriptions-item label="完成时间">
            {{ batchDetailData.completeTime }}
          </el-descriptions-item>
          <el-descriptions-item label="升级范围">
            {{ batchDetailData.scopeType === 1 ? "手动勾选设备" : "全选" }}
          </el-descriptions-item>
          <el-descriptions-item label="升级方式">
            {{ batchDetailData.upgradeMode === 1 ? "静态升级" : "动态升级" }}
          </el-descriptions-item>
          <el-descriptions-item label="用户确认升级">
            {{ batchDetailData.userConfirmation ? "是" : "否" }}
          </el-descriptions-item>
          <el-descriptions-item label="覆盖之前任务">
            {{ batchDetailData.overwritePrevious ? "是" : "否" }}
          </el-descriptions-item>
          <el-descriptions-item label="升级重试上限次数">
            {{ batchDetailData.maxRetries }}
          </el-descriptions-item>
          <el-descriptions-item label="升级失败重试间隔(min)">
            {{ batchDetailData.retryInterval }}
          </el-descriptions-item>
          <el-descriptions-item label="升级策略">
            {{ batchDetailData.upgradeStrategy }}
          </el-descriptions-item>
        </el-descriptions>
      </el-tab-pane>
    </el-tabs>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { RefreshRight, Close } from "@element-plus/icons-vue";
import otaUpgradeApi from "@/api/device/otaUpgrade.api";
import { STATUS_MAP } from "@/constants";

// 定义组件属性
interface Props {
  visible: boolean;
  batchData: any;
}

// 定义组件事件
interface Emits {
  (e: "update:visible", value: boolean): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 响应式数据
const activeTab = ref("deviceList");
const activeStatusFilter = ref(0);
const deviceLoading = ref(false);

// 批次详情数据
const batchDetailData = ref<any>({});

// 状态筛选器
const statusFilters = ref<Array<{ status: number; label: string; count: number }>>([]);

// 设备查询参数
const deviceQueryParams = reactive({
  deviceType: "",
  keyword: "",
  updateTimeRange: [],
});

// 筛选器数据
const deviceStatusFilters = ref([
  { text: "未激活", value: "1" },
  { text: "离线", value: "2" },
  { text: "在线", value: "3" },
]);

const upgradeStatusFilters = ref([
  { text: "待确认", value: "1" },
  { text: "待推送", value: "2" },
  { text: "已推送", value: "3" },
  { text: "升级中", value: "4" },
  { text: "升级成功", value: "5" },
  { text: "升级失败", value: "6" },
  { text: "已取消", value: "7" },
]);

// 设备列表数据
const deviceList = ref([]);

// 设备分页
const devicePagination = reactive({
  currentPage: 1,
  pageSize: 10,
  total: 3,
});

// 选中的设备
const selectedDevices = ref<any[]>([]);

// 日志相关数据
const logData = ref<any[]>([]);
const showLogTable = ref(false);
const currentDeviceId = ref("");
const currentRecordId = ref<number | null>(null);
const logLoading = ref(false);
const logPagination = reactive({
  currentPage: 1,
  pageSize: 10,
  total: 0,
});

// 监听批次数据变化
watch(
  () => props.batchData,
  (newData) => {
    if (newData) {
      batchDetailData.value = { ...newData };
    }
  },
  { immediate: true, deep: true }
);

// 监听弹窗显示状态
watch(
  () => props.visible,
  (newVisible) => {
    if (newVisible) {
      loadDetailOverView();
      if (batchDetailData.value.id) {
        loadDeviceData();
      }
    } else {
      // 关闭时清空数据
      resetDialogData();
    }
  }
);
// 重置弹窗数据
const resetDialogData = () => {
  // 重置标签页
  activeTab.value = "deviceList";
  activeStatusFilter.value = 0;

  // 清空设备数据
  deviceList.value = [];
  selectedDevices.value = [];
  devicePagination.currentPage = 1;
  devicePagination.pageSize = 10;
  devicePagination.total = 0;

  // 清空日志数据
  logData.value = [];
  showLogTable.value = false;
  currentDeviceId.value = "";
  currentRecordId.value = null;
  logPagination.currentPage = 1;
  logPagination.pageSize = 10;
  logPagination.total = 0;

  // 重置状态筛选器
  statusFilters.value = [];

  // 重置查询参数
  deviceQueryParams.deviceType = "";
  deviceQueryParams.keyword = "";
  deviceQueryParams.updateTimeRange = [];
};

// 更新状态筛选器数据
const updateStatusFilters = (data: any[]) => {
  if (!data || !Array.isArray(data)) return;

  statusFilters.value = data
    .sort((a: any, b: any) => a.status - b.status)
    .map((filter: any) => ({
      ...filter,
      label: STATUS_MAP[String(filter?.status) as keyof typeof STATUS_MAP] || "未知",
    }));
};

const loadDetailOverView = async () => {
  try {
    const result = await otaUpgradeApi.upgradeDetailOverview({
      batchId: Number(batchDetailData.value.id),
    });
    // 更新状态筛选器的计数
    if (result && result.list) {
      updateStatusFilters(result.list);
    }
  } catch (error) {
    console.error("加载批次概览失败:", error);
  }
};
// 方法
const loadDeviceData = async () => {
  deviceLoading.value = true;
  try {
    const res = await otaUpgradeApi.searchUpgradeRecord({
      batchId: Number(batchDetailData.value.id),
      upgradeStatus: activeStatusFilter.value,
      page: devicePagination.currentPage,
      pageSize: devicePagination.pageSize,
    });
    deviceList.value = res.list;
    devicePagination.total = res.total;
  } catch (error) {
    console.error("加载设备数据失败:", error);
  } finally {
    deviceLoading.value = false;
  }
};

const handleStatusFilterChange = (status: number) => {
  activeStatusFilter.value = status;
  loadDeviceData();
  showLogTable.value = false;
};

const handleDeviceSelectionChange = (selection: any[]) => {
  selectedDevices.value = selection;
};

// 设备状态筛选方法
const deviceStatusFilterMethod = (value: any, row: any) => {
  return String(row.deviceStatus) === value;
};

// 升级状态筛选方法
const upgradeStatusFilterMethod = (value: any, row: any) => {
  return String(row.upgradeStatus) === value;
};

const handleViewDeviceLog = async (row: any) => {
  try {
    logLoading.value = true;
    currentDeviceId.value = row.deviceId;
    currentRecordId.value = row.id;
    logPagination.currentPage = 1; // 重置到第一页
    await loadLogData(row.id);
    showLogTable.value = true;
  } catch (error) {
    console.error("获取设备日志失败:", error);
    ElMessage.error("获取设备日志失败");
  } finally {
    logLoading.value = false;
  }
};

// 加载日志数据
const loadLogData = async (recordId: number) => {
  try {
    logLoading.value = true;
    const response = await otaUpgradeApi.deviceUpgradeLog({
      recordId,
      page: logPagination.currentPage,
      pageSize: logPagination.pageSize,
    });

    if (response && response.list) {
      logData.value = response.list;
      logPagination.total = response.total || 0;
    } else {
      logData.value = [];
      logPagination.total = 0;
      ElMessage.warning("暂无日志数据");
    }
  } catch (error) {
    console.error("加载日志数据失败:", error);
    ElMessage.error("加载日志数据失败");
  } finally {
    logLoading.value = false;
  }
};

const handleRetryBatchUpgrade = async (row?: any) => {
  let recordIds: any[] = [];

  if (row) {
    // 单个设备重新升级
    recordIds = [row.id];
  } else {
    // 批量重新升级
    if (selectedDevices.value.length === 0) {
      ElMessage.warning("请选择要重新升级的设备");
      return;
    }
    recordIds = selectedDevices.value.map((item) => item.id);
  }

  try {
    await otaUpgradeApi.deviceRetryUpgrade({ recordIds });
    ElMessage.success("设备重新升级成功");
    // 重新加载设备数据
    await loadDeviceData();
    await loadDetailOverView();
  } catch (error) {
    console.error("重新升级失败:", error);
    ElMessage.error("重新升级失败");
  }
};

const handleCancelBatchUpgrade = (row?: any) => {
  let recordIds: any[] = [];
  let confirmMessage = "";
  if (row) {
    // 单个设备取消升级
    recordIds = [row.id];
    confirmMessage = `确定要取消设备的升级吗？`;
  } else {
    // 批量取消升级
    if (selectedDevices.value.length === 0) {
      ElMessage.warning("请选择要取消升级的设备");
      return;
    }
    recordIds = selectedDevices.value.map((item) => item.id);
    confirmMessage = `确定要取消选中的 ${selectedDevices.value.length} 个设备的升级吗？`;
  }

  ElMessageBox.confirm(confirmMessage, "确认取消", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  })
    .then(async () => {
      await otaUpgradeApi.deviceCancelUpgrade({ recordIds });
      ElMessage.success("取消升级成功");
      // 重新加载设备数据
      await loadDeviceData();
      await loadDetailOverView();
    })
    .catch(() => {
      // 用户取消操作
    });
};

// 分页处理
const handlePaginationChange = (pagination: { page: number; limit: number }) => {
  devicePagination.currentPage = pagination.page;
  devicePagination.pageSize = pagination.limit;
  loadDeviceData();
};

// 日志分页处理
const handleLogPaginationChange = (pagination: { page: number; limit: number }) => {
  logPagination.currentPage = pagination.page;
  logPagination.pageSize = pagination.limit;
  // 重新获取当前设备的日志数据
  if (currentRecordId.value) {
    loadLogData(currentRecordId.value);
  }
};

const handleDevicePagination = (pagination: { page: number; limit: number }) => {
  devicePagination.currentPage = pagination.page;
  devicePagination.pageSize = pagination.limit;
  loadDeviceData();
};

const handleCopyBatchId = () => {
  navigator.clipboard
    .writeText(batchDetailData.value.batchId)
    .then(() => {
      ElMessage.success("批次ID已复制到剪贴板");
    })
    .catch(() => {
      ElMessage.error("复制失败");
    });
};

const getDeviceStatusTagType = (
  status: string
): "success" | "warning" | "primary" | "danger" | "info" => {
  const statusMap: Record<string, "success" | "warning" | "primary" | "danger" | "info"> = {
    enabled: "success",
    disabled: "warning",
    upgrading: "primary",
    success: "success",
    failed: "danger",
  };
  return statusMap[status] || "info";
};

const getDeviceStatusText = (status: number) => {
  const statusMap: Record<number, string> = {
    1: "未激活",
    2: "离线",
    3: "在线",
  };
  return statusMap[status] || "未知";
};
const getDeviceUpgradeStatusText = (status: number) => {
  return STATUS_MAP[String(status) as keyof typeof STATUS_MAP] || "未知";
};
const getDeviceUpgradeStatusTagType = (
  status: number
): "success" | "warning" | "primary" | "danger" | "info" => {
  const statusMap: Record<string, "success" | "warning" | "primary" | "danger" | "info"> = {
    1: "primary",
    2: "primary",
    4: "info",
    7: "warning",
    3: "primary",
    5: "success",
    6: "danger",
  };
  return statusMap[status] || "info";
};

// 暴露方法给父组件
defineExpose({
  handleDevicePagination,
  loadDeviceData,
  handleStatusFilterChange,
  handleDeviceSelectionChange,
  handleViewDeviceLog,
  handleCancelBatchUpgrade,
  handleCopyBatchId,
});
</script>

<style lang="scss" scoped>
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

.filter-section {
  display: flex;
  justify-content: flex-end;
  border-radius: 8px;
}

.log-section {
  padding: 16px;

  .log-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;

    h4 {
      margin: 0;
      font-size: 16px;
      font-weight: 500;
      color: var(--el-text-color-primary);
    }
  }
}
:deep(.batch-detail-table .el-table__column-filter-trigger .el-icon:before) {
  font-family: "iconfont", sans-serif;
  content: "\ea20";
}
</style>
