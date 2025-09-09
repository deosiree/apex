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
            <!--            <el-form-item label="设备标识">-->
            <!--              <el-select-->
            <!--                v-model="deviceQueryParams.deviceType"-->
            <!--                placeholder="请选择"-->
            <!--                clearable-->
            <!--                style="width: 150px"-->
            <!--              >-->
            <!--                <el-option label="设备ID" value="deviceId" />-->
            <!--                <el-option label="设备名称" value="deviceName" />-->
            <!--                <el-option label="设备类型" value="deviceType" />-->
            <!--              </el-select>-->
            <!--              <el-input-->
            <!--                v-model="deviceQueryParams.keyword"-->
            <!--                placeholder="请输入关键字查询"-->
            <!--                clearable-->
            <!--                style="width: 200px; margin-left: 8px"-->
            <!--              >-->
            <!--                <template #prefix>-->
            <!--                  <el-icon><Search /></el-icon>-->
            <!--                </template>-->
            <!--              </el-input>-->
            <!--            </el-form-item>-->

            <!--            <el-form-item label="更新时间:">-->
            <!--              <el-date-picker-->
            <!--                v-model="deviceQueryParams.updateTimeRange"-->
            <!--                type="datetimerange"-->
            <!--                range-separator="至"-->
            <!--                start-placeholder="开始时间"-->
            <!--                end-placeholder="结束时间"-->
            <!--                format="YYYY-MM-DD HH:mm:ss"-->
            <!--                value-format="YYYY-MM-DD HH:mm:ss"-->
            <!--                style="width: 350px"-->
            <!--              />-->
            <!--            </el-form-item>-->

            <el-form-item v-if="showCancelUpgrade">
              <el-button
                type="default"
                :disabled="selectedDevices.length === 0"
                @click.prevent="handleCancelBatchUpgrade"
              >
                <div class="i-svg:common-remove mr-2px"></div>
                取消升级
              </el-button>
            </el-form-item>
            <el-form-item v-else>
              <el-button
                type="default"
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
          @selection-change="handleDeviceSelectionChange"
        >
          <el-table-column type="selection" width="55" />
          <el-table-column prop="deviceKey" label="设备标识" width="120" />
          <el-table-column prop="deviceDesc" label="设备描述" width="150" />

          <el-table-column prop="deviceStatus" label="设备状态" width="100">
            <template #default="{ row }">
              <el-tag :type="getDeviceStatusTagType(row.deviceStatus)" size="small">
                {{ getDeviceStatusText(row.deviceStatus) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="upgradeStatus" label="升级状态" width="100">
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
              <el-button link type="primary" @click.prevent="handleViewDeviceLog(row)">
                查看日志
              </el-button>
              <el-button
                v-if="[5, 6, 7].includes(Number(row.upgradeStatus))"
                link
                type="danger"
                @click.prevent="handleCancelDeviceUpgrade(row)"
              >
                取消升级
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <pagination
          v-if="devicePagination.total > 0"
          v-model:total="devicePagination.total"
          v-model:page="devicePagination.currentPage"
          v-model:limit="devicePagination.pageSize"
          @pagination="
            (pagination) => {
              devicePagination.currentPage = pagination.page;
              devicePagination.pageSize = pagination.limit;
              loadDeviceData();
            }
          "
        />
      </el-tab-pane>

      <!-- 批次信息标签页 -->
      <el-tab-pane label="批次信息" name="batchInfo">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="批次ID">
            {{ batchDetailData.batchId }}
            <el-button link type="primary" @click.prevent="handleCopyBatchId">复制</el-button>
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
import { RefreshRight } from "@element-plus/icons-vue";
import otaUpgradeApi from "@/api/device/otaUpgrade.api";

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
const showCancelUpgrade = computed(() => {
  return ![5, 6, 7].includes(activeStatusFilter.value);
});
// 批次详情数据
const batchDetailData = ref<any>({
  batchId: "1",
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

// 状态筛选器
const statusFilters = ref([
  { status: 0, label: "全部", count: 3 },
  { status: 1, label: "待确认", count: 3 },
  { status: 2, label: "待推送", count: 0 },
  { status: 3, label: "已推送", count: 9 },
  { status: 4, label: "升级中", count: 0 },
  { status: 5, label: "升级成功", count: 9 },
  { status: 6, label: "升级失败", count: 3 },
  { status: 7, label: "已取消", count: 0 },
]);

// 设备查询参数
const deviceQueryParams = reactive({
  deviceType: "",
  keyword: "",
  updateTimeRange: [],
});

// 设备列表数据
const deviceList = ref([
  {
    deviceId: "111111",
    deviceDescription: "1111111",
    deviceStatus: "disabled",
    currentVersion: "V1.1.0",
    repeatCount: 1,
    startTime: "2025-08-05 00:00:00",
    upgradeDuration: 20,
  },
  {
    deviceId: "111111",
    deviceDescription: "1111111",
    deviceStatus: "enabled",
    currentVersion: "V1.2.0",
    repeatCount: 2,
    startTime: "2025-08-05 00:00:00",
    upgradeDuration: 15,
  },
  {
    deviceId: "11111",
    deviceDescription: "1111111",
    deviceStatus: "disabled",
    currentVersion: "V1.1.2",
    repeatCount: 99,
    startTime: "2025-08-05 00:00:00",
    upgradeDuration: 32,
  },
]);

// 设备分页
const devicePagination = reactive({
  currentPage: 1,
  pageSize: 10,
  total: 3,
});

// 选中的设备
const selectedDevices = ref<any[]>([]);

// 监听弹窗显示状态
watch(
  () => props.visible,
  (newVisible) => {
    if (newVisible) {
      loadDeviceData();
    }
  }
);

// 监听批次数据变化
watch(
  () => props.batchData,
  (newData) => {
    if (newData) {
      Object.assign(batchDetailData.value, newData);
    }
  },
  { immediate: true }
);

// 方法
const loadDeviceData = async () => {
  deviceLoading.value = true;
  try {
    // 这里可以调用API获取设备数据
    const res = await otaUpgradeApi.searchUpgradeRecord({
      batchId: Number(batchDetailData.value.batchId),
      upgradeStatus: activeStatusFilter.value,
      // ...deviceQueryParams,
    });
    deviceList.value = res.list;
    devicePagination.total = res.total;

    // 模拟API调用延迟
    await new Promise((resolve) => setTimeout(resolve, 500));
  } catch (error) {
    console.error("加载设备数据失败:", error);
    ElMessage.error("加载设备数据失败");
  } finally {
    deviceLoading.value = false;
  }
};

const handleStatusFilterChange = (status: number) => {
  activeStatusFilter.value = status;
  loadDeviceData();
};

const handleDeviceSelectionChange = (selection: any[]) => {
  selectedDevices.value = selection;
};

const handleViewDeviceLog = (row: any) => {
  console.log("查看设备日志:", row);
  ElMessage.info("查看设备日志功能开发中...");
};

const handleCancelDeviceUpgrade = (row: any) => {
  ElMessageBox.confirm(`确定要取消设备 ${row.deviceId} 的升级吗？`, "确认取消", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  })
    .then(() => {
      ElMessage.success("已取消设备升级");
      // 这里可以调用API取消升级
    })
    .catch(() => {
      // 用户取消操作
    });
};

const handleRetryBatchUpgrade = async () => {
  if (selectedDevices.value.length === 0) {
    ElMessage.warning("请选择要重新升级的设备的设备");
    return;
  }
  const recordIds = selectedDevices.value.map((item) => item.id);
  await otaUpgradeApi.deviceRetryUpgrade({ recordIds });
  ElMessage.success("设备重新升级成功");
};

const handleCancelBatchUpgrade = () => {
  if (selectedDevices.value.length === 0) {
    ElMessage.warning("请选择要取消升级的设备");
    return;
  }

  ElMessageBox.confirm(
    `确定要取消选中的 ${selectedDevices.value.length} 个设备的升级吗？`,
    "确认取消",
    {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
    }
  )
    .then(async () => {
      const recordIds = selectedDevices.value.map((item) => item.id);
      await otaUpgradeApi.deviceCancelUpgrade({ recordIds });
    })
    .catch(() => {
      // 用户取消操作
    });
};

// 分页处理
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
  const statusMap: Record<number, string> = {
    1: "待确认",
    2: "待推送",
    3: "已推送",
    4: "升级中",
    5: "成功",
    6: "失败",
    7: "已取消",
  };
  return statusMap[status] || "未知";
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
  handleCancelDeviceUpgrade,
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
</style>
