<template>
  <el-dialog
    :model-value="modelValue"
    title="选择接口"
    width="70%"
    append-to-body
    draggable
    :close-on-click-modal="false"
    @update:model-value="handleVisibleChange"
    @closed="handleClosed"
  >
    <div class="api-selector-content">
      <div class="api-selector-toolbar">
        <el-input
          v-model="searchPath"
          placeholder="搜索路径"
          clearable
          size="small"
          style="width: 200px; margin-right: 8px"
          @keyup.enter="handleSearch"
        />
        <el-button type="primary" size="small" icon="Search" @click="handleSearch">搜索</el-button>
      </div>
      <el-table
        ref="tableRef"
        v-loading="loading"
        :data="apiList"
        row-key="id"
        stripe
        border
        :max-height="400"
        class="api-selector-table"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" :reserve-selection="true" />
        <el-table-column label="路径" prop="path" min-width="200" />
        <el-table-column label="所属服务" prop="service" min-width="120" />
        <el-table-column label="描述" prop="description" min-width="180" show-overflow-tooltip />
        <el-table-column label="方法" prop="method" width="90" align="center">
          <template #default="scope">
            <el-tag :type="getMethodTagType(scope.row.method)" size="small">
              {{ scope.row.method }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
      <div class="api-selector-pagination">
        <el-pagination
          v-if="total > 0"
          v-model:current-page="queryParams.page"
          v-model:page-size="queryParams.pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @size-change="fetchData"
          @current-change="fetchData"
        />
      </div>
    </div>
    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="handleCancel">取 消</el-button>
        <el-button type="primary" size="small" @click="handleConfirm">确 定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
defineOptions({ name: "ApiSelectorDialog" });
import { nextTick } from "vue";
import ApiAPI from "@/api/system/api.api";
import type { ApiVO } from "@/api/system/api.api";

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    selectedUrls?: string[];
  }>(),
  {
    selectedUrls: () => [],
  }
);

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  confirm: [urls: string[]];
  close: [];
}>();

const loading = ref(false);
const apiList = ref<ApiVO[]>([]);
const selectedRows = ref<ApiVO[]>([]);
const searchPath = ref("");
const tableRef = ref();

const queryParams = reactive({
  page: 1,
  pageNum: 1,
  pageSize: 20,
  path: "",
});
const total = ref(0);

function getMethodTagType(method: string): "success" | "primary" | "warning" | "danger" | "info" {
  const typeMap: Record<string, "success" | "primary" | "warning" | "danger" | "info"> = {
    GET: "success",
    POST: "success",
    PUT: "success",
    DELETE: "danger",
    PATCH: "info",
  };
  return typeMap[method] || "info";
}

async function fetchData() {
  loading.value = true;
  try {
    const params = {
      ...queryParams,
      path: searchPath.value || undefined,
    };
    const response = await ApiAPI.getPage(params);
    if (response) {
      // request 拦截器返回 result，mock 返回 result: { list, totalCount }
      if (response && typeof response === "object" && Array.isArray((response as any).list)) {
        apiList.value = (response as any).list;
        total.value = (response as any).totalCount ?? apiList.value.length;
      } else if (Array.isArray(response)) {
        apiList.value = response;
        total.value = response.length;
      } else if (response && Array.isArray((response as any).records)) {
        apiList.value = (response as any).records;
        total.value = (response as any).total ?? apiList.value.length;
      } else {
        apiList.value = [];
        total.value = 0;
      }
    } else {
      apiList.value = [];
      total.value = 0;
    }
  } catch (error) {
    console.error("获取接口列表失败:", error);
    apiList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  queryParams.page = 1;
  queryParams.pageNum = 1;
  fetchData();
}

function handleSelectionChange(selection: ApiVO[]) {
  selectedRows.value = selection;
}

function handleVisibleChange(value: boolean) {
  emit("update:modelValue", value);
  if (!value) {
    emit("close");
  }
}

function handleCancel() {
  emit("update:modelValue", false);
  emit("close");
}

function handleConfirm() {
  const paths = selectedRows.value.map((row) => row.path).filter(Boolean);
  emit("confirm", paths);
  emit("update:modelValue", false);
  emit("close");
}

function handleClosed() {
  searchPath.value = "";
  selectedRows.value = [];
  apiList.value = [];
}

/** 打开时加载数据并回显已选 */
watch(
  () => props.modelValue,
  (visible) => {
    if (visible) {
      // 先清空选中状态
      selectedRows.value = [];
      if (tableRef.value) {
        tableRef.value.clearSelection();
      }

      fetchData().then(() => {
        nextTick(() => {
          if (props.selectedUrls?.length && tableRef.value) {
            const rows = apiList.value.filter((r) => props.selectedUrls!.includes(r.path));
            rows.forEach((row) => {
              tableRef.value?.toggleRowSelection(row, true);
            });
          }
        });
      });
    }
  }
);
</script>

<style lang="scss" scoped>
.api-selector-content {
  .api-selector-toolbar {
    display: flex;
    align-items: center;
    margin-bottom: 12px;
  }
  .api-selector-table {
    width: 100%;
  }
  .api-selector-pagination {
    display: flex;
    justify-content: flex-end;
    margin-top: 12px;
  }
}
</style>
