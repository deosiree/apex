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
        <!--        <div class="filter-section">-->
        <!--          <el-form :model="batchQueryParams" :inline="true" label-width="auto">-->
        <!--            &lt;!&ndash;            <el-form-item label="状态">&ndash;&gt;-->
        <!--            &lt;!&ndash;              <el-select&ndash;&gt;-->
        <!--            &lt;!&ndash;                v-model="batchQueryParams.upgradeStatus"&ndash;&gt;-->
        <!--            &lt;!&ndash;                placeholder="请选择升级状态"&ndash;&gt;-->
        <!--            &lt;!&ndash;                clearable&ndash;&gt;-->
        <!--            &lt;!&ndash;                style="width: 150px"&ndash;&gt;-->
        <!--            &lt;!&ndash;              >&ndash;&gt;-->
        <!--            &lt;!&ndash;                <el-option label="全部" value="" />&ndash;&gt;-->
        <!--            &lt;!&ndash;                <el-option&ndash;&gt;-->
        <!--            &lt;!&ndash;                  v-for="(config, status) in UPGRADE_STATUS_CONFIG"&ndash;&gt;-->
        <!--            &lt;!&ndash;                  :key="status"&ndash;&gt;-->
        <!--            &lt;!&ndash;                  :label="config.label"&ndash;&gt;-->
        <!--            &lt;!&ndash;                  :value="status"&ndash;&gt;-->
        <!--            &lt;!&ndash;                />&ndash;&gt;-->
        <!--            &lt;!&ndash;              </el-select>&ndash;&gt;-->
        <!--            &lt;!&ndash;            </el-form-item>&ndash;&gt;-->

        <!--            &lt;!&ndash;            <el-form-item label="关键字查询">&ndash;&gt;-->
        <!--            &lt;!&ndash;              <el-input&ndash;&gt;-->
        <!--            &lt;!&ndash;                v-model="batchQueryParams.keyword"&ndash;&gt;-->
        <!--            &lt;!&ndash;                placeholder="请输入关键字查询"&ndash;&gt;-->
        <!--            &lt;!&ndash;                clearable&ndash;&gt;-->
        <!--            &lt;!&ndash;                style="width: 200px"&ndash;&gt;-->
        <!--            &lt;!&ndash;              >&ndash;&gt;-->
        <!--            &lt;!&ndash;                <template #prefix>&ndash;&gt;-->
        <!--            &lt;!&ndash;                  <el-icon><Search /></el-icon>&ndash;&gt;-->
        <!--            &lt;!&ndash;                </template>&ndash;&gt;-->
        <!--            &lt;!&ndash;              </el-input>&ndash;&gt;-->
        <!--            &lt;!&ndash;            </el-form-item>&ndash;&gt;-->

        <!--            &lt;!&ndash;            <el-form-item label="时间">&ndash;&gt;-->
        <!--            &lt;!&ndash;              <el-date-picker&ndash;&gt;-->
        <!--            &lt;!&ndash;                v-model="batchQueryParams.timeRange"&ndash;&gt;-->
        <!--            &lt;!&ndash;                type="datetimerange"&ndash;&gt;-->
        <!--            &lt;!&ndash;                range-separator="至"&ndash;&gt;-->
        <!--            &lt;!&ndash;                start-placeholder="开始时间"&ndash;&gt;-->
        <!--            &lt;!&ndash;                end-placeholder="结束时间"&ndash;&gt;-->
        <!--            &lt;!&ndash;                format="YYYY-MM-DD HH:mm:ss"&ndash;&gt;-->
        <!--            &lt;!&ndash;                value-format="YYYY-MM-DD HH:mm:ss"&ndash;&gt;-->
        <!--            &lt;!&ndash;                style="width: 350px"&ndash;&gt;-->
        <!--            &lt;!&ndash;              />&ndash;&gt;-->
        <!--            &lt;!&ndash;            </el-form-item>&ndash;&gt;-->

        <!--&lt;!&ndash;            <el-form-item>&ndash;&gt;-->
        <!--&lt;!&ndash;              <el-button type="primary" @click="handleBatchSearch">搜索</el-button>&ndash;&gt;-->
        <!--&lt;!&ndash;              &lt;!&ndash;              <el-button @click="handleBatchReset">重置</el-button>&ndash;&gt;&ndash;&gt;-->
        <!--&lt;!&ndash;            </el-form-item>&ndash;&gt;-->
        <!--          </el-form>-->
        <!--        </div>-->

        <!-- 批次数据表格 -->
        <el-table
          v-loading="batchLoading"
          :data="batchList"
          border
          stripe
          style="width: 100%"
          class="package-detail"
        >
          <el-table-column prop="id" label="批次ID" width="120" />

          <el-table-column
            prop="status"
            label="状态"
            width="100"
            :filters="batchStatusFilters"
            :filter-method="batchStatusFilterMethod"
          >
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
  upgradeStatus: "",
  keyword: "",
  timeRange: [],
});

// 批次列表数据
const batchList = ref([]);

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
    const res = await otaUpgradeApi.getUpgradeBatchList({
      packageId: props.detailData.id,
      ...batchQueryParams,
      upgradeStatus: Number(batchQueryParams.upgradeStatus),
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

/**
 * 处理批次搜索
 */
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

// 批次状态表头过滤配置
const batchStatusFilters = computed(() =>
  Object.entries(UPGRADE_STATUS_CONFIG).map(([value, cfg]) => ({ text: cfg.label, value }))
);

// 批次状态过滤方法（兼容数值/字符串）
const batchStatusFilterMethod = (value: string, row: any) => {
  const cell = row.status;
  if (typeof cell === "number") return cell === Number(value);
  return String(cell ?? "") === String(value);
};

/**
 * 升级状态配置
 */
const UPGRADE_STATUS_CONFIG = {
  1: { label: "待确认", tagType: "info" as const },
  2: { label: "待推送", tagType: "warning" as const },
  3: { label: "已推送", tagType: "primary" as const },
  4: { label: "升级中", tagType: "primary" as const },
  5: { label: "成功", tagType: "success" as const },
  6: { label: "失败", tagType: "danger" as const },
  7: { label: "已取消", tagType: "info" as const },
} as const;

/**
 * 获取状态标签类型
 * @param status 状态值
 * @returns 标签类型
 */
const getStatusTagType = (
  status: string
): "success" | "warning" | "primary" | "danger" | "info" => {
  const statusKey = Number(status) as keyof typeof UPGRADE_STATUS_CONFIG;
  return UPGRADE_STATUS_CONFIG[statusKey]?.tagType || "info";
};

/**
 * 获取状态文本
 * @param status 状态值
 * @returns 状态文本
 */
const getStatusText = (status: string) => {
  const statusKey = Number(status) as keyof typeof UPGRADE_STATUS_CONFIG;
  return UPGRADE_STATUS_CONFIG[statusKey]?.label || "未知";
};
</script>

<style lang="scss" scoped>
.filter-section {
  padding: 16px;
  border-radius: 8px;
}
:deep(.package-detail .el-table__column-filter-trigger .el-icon:before) {
  content: "\ea20";
}
</style>
