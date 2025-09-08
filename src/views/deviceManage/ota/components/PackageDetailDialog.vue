<template>
  <el-dialog
    :model-value="visible"
    title="升级包详情"
    width="1200px"
    :close-on-click-modal="false"
    draggable
    @update:model-value="emit('update:visible', $event)"
  >
    <el-tabs v-model="activeTab" type="border-card">
      <!-- 批次管理标签页 -->
      <el-tab-pane label="批次管理" name="batch">
        <!-- 筛选/搜索区域 -->
        <div class="filter-section">
          <el-form :model="batchQueryParams" :inline="true" label-width="auto">
            <el-form-item label="状态">
              <el-select
                v-model="batchQueryParams.status"
                placeholder="请选择状态"
                clearable
                style="width: 150px"
              >
                <el-option label="全部" value="" />
                <el-option label="启用" value="enabled" />
                <el-option label="禁用" value="disabled" />
                <el-option label="进行中" value="running" />
                <el-option label="已完成" value="completed" />
                <el-option label="失败" value="failed" />
              </el-select>
            </el-form-item>

            <el-form-item label="关键字查询">
              <el-input
                v-model="batchQueryParams.keyword"
                placeholder="请输入关键字查询"
                clearable
                style="width: 200px"
              >
                <template #prefix>
                  <el-icon><Search /></el-icon>
                </template>
              </el-input>
            </el-form-item>

            <el-form-item label="时间">
              <el-date-picker
                v-model="batchQueryParams.timeRange"
                type="datetimerange"
                range-separator="至"
                start-placeholder="开始时间"
                end-placeholder="结束时间"
                format="YYYY-MM-DD HH:mm:ss"
                value-format="YYYY-MM-DD HH:mm:ss"
                style="width: 350px"
              />
            </el-form-item>

            <!--            <el-form-item>-->
            <!--              <el-button type="primary" @click="handleBatchSearch">搜索</el-button>-->
            <!--              <el-button @click="handleBatchReset">重置</el-button>-->
            <!--            </el-form-item>-->
          </el-form>
        </div>

        <!-- 批次数据表格 -->
        <el-table v-loading="batchLoading" :data="batchList" border stripe style="width: 100%">
          <el-table-column prop="id" label="批次ID" width="120" />

          <el-table-column prop="status" label="状态" width="100">
            <template #default="{ row }">
              <el-tag :type="getStatusTagType(row.status)" size="small">
                {{ getStatusText(row.status) }}
              </el-tag>
            </template>
          </el-table-column>

          <el-table-column prop="totalDevices" label="总设备数" width="100" align="center" />
          <el-table-column prop="successDevices" label="成功设备数" width="120" align="center" />
          <el-table-column prop="failureDevices" label="失败设备数" width="120" align="center" />
          <el-table-column prop="pendingDevices" label="待处理设备数" width="120" align="center" />
          <el-table-column prop="startTime" label="开始时间" width="180" />
          <el-table-column prop="completeTime" label="完成时间" width="180" />

          <el-table-column label="操作" width="100" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="handleViewBatch(row)">查看</el-button>
            </template>
          </el-table-column>
        </el-table>

        <!-- 分页 -->
        <pagination
          v-if="batchPagination.total > 0"
          v-model:total="batchPagination.total"
          v-model:page="batchPagination.currentPage"
          v-model:limit="batchPagination.pageSize"
          @pagination="handleBatchPagination"
        />
      </el-tab-pane>

      <!-- 升级包信息标签页 -->
      <el-tab-pane label="升级包信息" name="info">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="升级包名称">
            {{ detailData.packageName }}
          </el-descriptions-item>
          <el-descriptions-item label="升级包版本">
            {{ detailData.packageVersion }}
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag type="success" size="small">在线</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="签名">
            {{ detailData.signature }}
          </el-descriptions-item>
          <el-descriptions-item label="升级包大小">
            {{ detailData.packageSize }}
          </el-descriptions-item>
          <el-descriptions-item label="所属产品">
            {{ detailData.productDesc }}
          </el-descriptions-item>
          <el-descriptions-item label="待升级版本">
            <el-tag
              v-for="version in detailData.availableVersions"
              :key="version"
              type="primary"
              size="small"
              style="margin-right: 8px; margin-bottom: 4px"
            >
              {{ version }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="描述">
            {{ detailData.packageDesc }}
          </el-descriptions-item>
          <el-descriptions-item label="签名算法">
            {{ detailData.signAlgorithm }}
          </el-descriptions-item>
          <el-descriptions-item label="创建时间">
            {{ detailData.createTime }}
          </el-descriptions-item>
        </el-descriptions>
      </el-tab-pane>
    </el-tabs>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from "vue";
import { ElMessage } from "element-plus";
import { Search } from "@element-plus/icons-vue";
import otaUpgradeApi from "@/api/device/otaUpgrade.api";

// 定义组件属性
interface Props {
  visible: boolean;
  detailData: any;
}

// 定义组件事件
interface Emits {
  (e: "update:visible", value: boolean): void;
  (e: "viewBatch", row: any): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 响应式数据
const activeTab = ref("batch");
const batchLoading = ref(false);

// 批次查询参数
const batchQueryParams = reactive({
  status: "",
  keyword: "",
  timeRange: [],
});

// 批次列表数据
const batchList = ref([
  {
    batchId: "1",
    status: "disabled",
    totalDevices: 111,
    successDevices: 1,
    failedDevices: 1,
    pendingDevices: 1,
    startTime: "2025-08-05 00:00:00",
    completionTime: "2025-08-05 00:00:00",
  },
  {
    batchId: "1",
    status: "enabled",
    totalDevices: 111,
    successDevices: 2,
    failedDevices: 2,
    pendingDevices: 2,
    startTime: "2025-08-05 00:00:00",
    completionTime: "2025-08-05 00:00:00",
  },
  {
    batchId: "1",
    status: "disabled",
    totalDevices: 111,
    successDevices: 3,
    failedDevices: 3,
    pendingDevices: 3,
    startTime: "2025-08-05 00:00:00",
    completionTime: "2025-08-05 00:00:00",
  },
]);

// 批次分页
const batchPagination = reactive({
  currentPage: 1,
  pageSize: 10,
  total: 3,
});

// 监听弹窗显示状态
watch(
  () => props.visible,
  (newVisible) => {
    if (newVisible) {
      loadBatchData();
    }
  }
);

// 方法
const loadBatchData = async () => {
  batchLoading.value = true;
  try {
    console.log(props.detailData, "props.detailData.id");
    const res = await otaUpgradeApi.getUpgradeBatchList({
      packageId: props.detailData.id,
      ...batchQueryParams,
    });
    batchList.value = res.list;
    batchPagination.total = res.total;

    // 模拟API调用延迟
    await new Promise((resolve) => setTimeout(resolve, 500));
  } catch (error) {
    console.error("加载批次数据失败:", error);
    ElMessage.error("加载批次数据失败");
  } finally {
    batchLoading.value = false;
  }
};

// const handleBatchSearch = () => {
//   batchPagination.currentPage = 1;
//   loadBatchData();
// };

// const handleBatchReset = () => {
//   Object.assign(batchQueryParams, {
//     status: "",
//     keyword: "",
//     timeRange: [],
//   });
//   batchPagination.currentPage = 1;
//   loadBatchData();
// };

const handleBatchPagination = (pagination: { page: number; limit: number }) => {
  batchPagination.currentPage = pagination.page;
  batchPagination.pageSize = pagination.limit;
  loadBatchData();
};

const handleViewBatch = (row: any) => {
  emit("viewBatch", row);
};

const getStatusTagType = (
  status: string
): "success" | "warning" | "primary" | "danger" | "info" => {
  const statusMap: Record<string, "success" | "warning" | "primary" | "danger" | "info"> = {
    enabled: "success",
    disabled: "warning",
    running: "primary",
    completed: "success",
    failed: "danger",
  };
  return statusMap[status] || "info";
};

const getStatusText = (status: string) => {
  const statusMap: Record<string, string> = {
    enabled: "启用",
    disabled: "禁用",
    running: "进行中",
    completed: "已完成",
    failed: "失败",
  };
  return statusMap[status] || "未知";
};
</script>

<style lang="scss" scoped>
.filter-section {
  padding: 16px;
  border-radius: 8px;
}
</style>
