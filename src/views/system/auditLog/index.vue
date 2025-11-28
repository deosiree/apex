<template>
  <div class="app-container">
    <div class="tenant-page">
      <el-card shadow="hover" class="data-table">
        <div class="data-table__toolbar">
          <div class="data-table__toolbar--actions">审计日志</div>
          <div class="data-table__toolbar--tools">
            <!-- 操作按钮区域 - 完整的查询表单 -->
            <div class="action-buttons">
              <div class="search-fields">
                <!-- 事件下拉框 -->
                <el-select
                  v-model="queryParams.eventId"
                  filterable
                  placeholder="请选择审计事件"
                  clearable
                  class="search-select"
                  size="small"
                >
                  <el-option
                    v-for="item in eventOptions"
                    :key="item.id"
                    :label="item.eventName"
                    :value="item.id"
                  />
                </el-select>
                <!-- 级别下拉框 -->
                <el-select
                  v-model="queryParams.levelId"
                  filterable
                  collapse-tags
                  multiple
                  placeholder="请选择审计级别"
                  clearable
                  class="search-select"
                  size="small"
                >
                  <el-option
                    v-for="item in levelOptions"
                    :key="item.id"
                    :label="item.levelName"
                    :value="item.id"
                  />
                </el-select>
                <!-- 时间范围选择器 -->
                <el-date-picker
                  v-model="queryParams.dateRange"
                  type="datetimerange"
                  range-separator="至"
                  start-placeholder="开始时间"
                  end-placeholder="结束时间"
                  size="small"
                />
                <!-- 关键字输入框 -->
                <el-input
                  v-model="queryParams.keyWord"
                  placeholder="请输入关键字进行查询"
                  clearable
                  class="search-select"
                  size="small"
                  @keyup.enter="handleQuery"
                />
              </div>
              <!-- 搜索和重置按钮 -->
              <el-button type="primary" plain icon="Search" size="small" @click="handleQuery">
                搜索
              </el-button>
            </div>
          </div>
        </div>

        <el-table
          v-loading="loading"
          :data="formattedTableData"
          border
          stripe
          highlight-current-row
          class="data-table__content w-full"
        >
          <el-table-column label="序号" width="60" align="center">
            <template #default="{ $index }">
              {{ $index + 1 + (queryParams.page - 1) * queryParams.pageSize }}
            </template>
          </el-table-column>
          <!-- <el-table-column label="租户ID" prop="tenantId" align="center" />
          <el-table-column label="主体类型" prop="subjectType" align="center" />
          <el-table-column label="主体Id" prop="subjectId" align="center" /> -->
          <el-table-column label="主体名称" prop="subjectName" align="center" />
          <el-table-column label="IP地址" prop="formattedIp" align="center" />
          <el-table-column label="事件id" prop="eventId" align="center" />
          <el-table-column label="事件名称" prop="eventName" />
          <!-- <el-table-column label="资源类型" prop="resourceType" /> -->
          <el-table-column label="资源名称" prop="resourceName" />
          <el-table-column label="操作结果" prop="result" align="center">
            <template #default="{ row }">
              <el-tag :type="row.result ? 'success' : 'danger'">
                {{ row.result ? "成功" : "失败" }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="事件信息" prop="detail" min-width="250" show-overflow-tooltip />
        </el-table>

        <!-- 分页组件 -->
        <Pagination
          v-model:total="total"
          v-model:page="queryParams.page"
          v-model:limit="queryParams.pageSize"
          @pagination="fetchData"
        />
      </el-card>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import AuditAPI, { AudEvent, AudLog, AudLevel, QueryParams } from "@/api/system/audit.api";

// --- 状态定义 ---

const loading = ref(false);
const pageData = ref<AudLog[]>([]);
const total = ref(0);
const queryParams = reactive<QueryParams>({
  page: 1,
  pageSize: 10,
  keyWord: "",
  eventId: "",
  levelId: "",
  dateRange: [],
  startTime: "",
  endTime: "",
});
// ✅ 方案A：computed - 只计算一次
const formattedTableData = computed(() => {
  return pageData.value.map((item) => {
    const ipNumber = Number(item.sourceIp ?? 0);
    return {
      ...item,
      formattedIp: [
        (ipNumber >> 24) & 0xff,
        (ipNumber >> 16) & 0xff,
        (ipNumber >> 8) & 0xff,
        ipNumber & 0xff,
      ].join("."),
    };
  });
});
// 下拉框选项
const eventOptions = ref<AudEvent[]>([]);
const levelOptions = ref<AudLevel[]>([]);

// 获取查询条件数据
async function fetchConditions() {
  try {
    const data = await AuditAPI.getCondition();
    eventOptions.value = data.audEvents || [];
    // 忽略 audCategories, 因为查询接口不支持
    levelOptions.value = data.audLevels || [];
  } catch {
    return;
  }
}

// 获取日志列表数据
async function fetchData() {
  loading.value = true;
  pageData.value = [];
  try {
    // 动态构造请求体，根据 queryParams 中的字段是否有值来选择是否传递
    const payload: any = {
      keyword: queryParams.keyWord,
      page: queryParams.page,
      numPrePage: queryParams.pageSize,
    };

    if (queryParams.dateRange && queryParams.dateRange.length == 2) {
      payload.startTime = queryParams.dateRange[0];
      payload.endTime = queryParams.dateRange[1];
    }

    if (queryParams.eventId) {
      payload.eventId = queryParams.eventId;
    }
    if (queryParams.levelId) {
      payload.levels = queryParams.levelId; // 如果 levelId 不为空，传递为数组
    }
    const data = await AuditAPI.query(payload);
    pageData.value = data.audLogs || [];
    if (queryParams.page == 1) {
      total.value = data.total || 0; // 假设响应中包含 total 字段
    }
  } catch {
    return;
  } finally {
    loading.value = false;
  }
}

// 查询按钮事件
const handleQuery = () => {
  queryParams.page = 1; // 重置到第一页
  fetchData();
};

onMounted(() => {
  // 获取当前时间和一小时前的时间
  const endDate = new Date(); // 当前时间
  const startDate = new Date(endDate.getTime() - 60 * 60 * 1000); // 当前时间减去一小时
  // 设置日期范围
  queryParams.dateRange = [startDate, endDate];
  fetchConditions();
  fetchData();
});
</script>
<style scoped>
.search-container {
  padding-bottom: 16px;
  margin-bottom: 16px;
}
.action-buttons {
  display: flex;
  align-items: center;
}
.search-fields {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: flex-end;
  margin-right: 12px;
}
.search-select {
  width: 160px;
}
.search-input {
  width: 200px;
  min-width: 150px;
}
</style>
