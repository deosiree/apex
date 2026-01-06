<template>
  <div class="app-container">
    <el-card shadow="hover" class="data-table h-full bottom-container">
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
                @change="handleQuery"
                @clear="handleQuery"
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
                @change="handleQuery"
                @clear="handleQuery"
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
                @change="handleQuery"
                @clear="handleQuery"
              />
              <!-- 关键字输入框 -->
              <el-input
                v-model="queryParams.keyWord"
                placeholder="请输入关键字查询"
                maxlength="256"
                clearable
                class="search-select"
                @keyup.enter="handleQuery"
                @clear="handleQuery"
              />
            </div>
            <!-- 搜索和重置按钮 -->
            <el-button type="primary" plain icon="Search" size="small" @click="handleQuery">
              搜索
            </el-button>
          </div>
        </div>
      </div>
      <div class="table-wrapper">
        <el-table
          v-loading="loading"
          :data="pageData"
          :border="true"
          stripe
          highlight-current-row
          style="max-height: 100%"
          class="data-table__content w-full"
        >
          <el-table-column label="序号" width="60" :align="'center'">
            <template #default="{ $index }">
              {{ $index + 1 + (queryParams.page - 1) * queryParams.pageSize }}
            </template>
          </el-table-column>
          <el-table-column label="事件名称" prop="eventName" :align="'center'" />
          <el-table-column label="事件等级" prop="level" :align="'center'" width="100">
            <template #default="{ row }">
              <el-tag :type="getLevelTagType(row.level)" size="small">
                {{ getLevelName(row.level) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="主体名称" prop="subjectName" :align="'center'" />
          <el-table-column label="资源名称" prop="resourceName" />
          <el-table-column label="操作结果" prop="result" :align="'center'">
            <template #default="{ row }">
              <el-tag :type="row.result ? 'success' : 'danger'">
                {{ row.result ? "成功" : "失败" }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="事件信息" prop="detail" min-width="250" show-overflow-tooltip />
          <el-table-column label="事件时间" prop="logTime" width="180">
            <template #default="{ row }">
              {{ formatTime(row.logTime) }}
            </template>
          </el-table-column>
        </el-table>
      </div>
      <!-- 分页组件 -->
      <Pagination
        v-model:total="total"
        v-model:page="queryParams.page"
        v-model:limit="queryParams.pageSize"
        @pagination="fetchData"
      />
    </el-card>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import AuditAPI, { AudEvent, AudLog, AudLevel, QueryParams } from "@/api/system/audit.api";
const loading = ref(false);
const pageData = ref<AudLog[]>([]);
const total = ref(0);
const queryParams = reactive<QueryParams>({
  page: 1,
  pageSize: 20,
  keyWord: "",
  eventId: "",
  levelId: "",
  dateRange: [],
  startTime: "",
  endTime: "",
});
// 下拉框选项
const eventOptions = ref<AudEvent[]>([]);
const levelOptions = ref<AudLevel[]>([]);
// 创建 levelId 到 levelName 的映射
const levelNameMapping = computed(() => {
  const mapping: Record<number | string, string> = {};
  levelOptions.value.forEach((level) => {
    mapping[level.id] = level.levelName;
  });
  return mapping;
});

// 获取等级名称的方法
const getLevelName = (levelId: number | string) => {
  return levelNameMapping.value[levelId] || levelId || "-";
};
// 获取等级对应的标签类型
const getLevelTagType = (levelId: number | string) => {
  switch (levelId) {
    case "1":
      return "danger";
    case "2":
      return "warning";
    case "3":
      return "info";
    case "4":
      return "success";
    case "5":
      return "primary";
  }
};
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
// 时间格式化函数 - 原生方式
function formatTime(time: string) {
  if (!time) return "-";

  try {
    // 处理 ISO 8601 格式（包含Z时区）
    const date = new Date(time);

    // 检查是否为有效日期
    if (isNaN(date.getTime())) {
      return time;
    }

    // 格式化为本地时间
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");

    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  } catch {
    return time;
  }
}
onMounted(() => {
  // 获取当前时间和一小时前的时间
  const endDate = new Date(); // 当前时间
  endDate.setDate(endDate.getDate() + 1);
  endDate.setHours(0, 0, 0, 0);
  const startDate = new Date(new Date().getTime() - 60 * 60 * 1000); // 当前时间减去一小时
  // 设置日期范围
  queryParams.dateRange = [startDate, endDate];
  fetchConditions();
  fetchData();
});
</script>
<style scoped lang="scss">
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
.app-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  .bottom-container {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    :deep(.el-card__body) {
      display: flex;
      flex-direction: column;
      height: 100%;
      overflow: hidden;
    }
  }
  .table-wrapper {
    display: flex;
    flex: 1;
    flex-direction: column;
    height: calc(100% - 86px);
  }
}
</style>
