<template>
  <div class="app-container">
    <div class="flex flex-col h-full">
      <!-- 表格卡片 -->
      <el-card shadow="hover" class="data-table">
        <div class="data-table__toolbar">
          <div class="data-table__toolbar--actions">资源列表</div>
          <div class="data-table__toolbar--tools">
            <div class="filter-section">
              <span class="filter-label">所属模板</span>
              <el-select
                v-model="queryParams.templateId"
                placeholder="请选择模板"
                clearable
                class="template-select"
                @change="handleQuery"
              >
                <el-option
                  v-for="item in templateOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </div>
            <div class="action-buttons">
              <el-button type="default" :icon="Plus" @click="handleCreate">新增</el-button>
              <el-button
                type="default"
                :icon="Delete"
                :disabled="selectIds.length === 0"
                @click="handleDelete()"
              >
                批量删除
              </el-button>
            </div>
          </div>
        </div>

        <el-table
          v-loading="loading"
          :data="pageData"
          border
          stripe
          highlight-current-row
          class="data-table__content"
          @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="50" align="center" />
          <el-table-column prop="id" label="资源ID" width="120" />
          <el-table-column prop="templateId" label="模板ID" width="120" />
          <el-table-column prop="serviceInstance" label="服务实例号" width="120" align="center" />
          <el-table-column prop="schemaInstance" label="模式实例号" width="120" align="center" />
          <el-table-column
            prop="databaseInstance"
            label="数据库实例号"
            width="140"
            align="center"
          />
          <el-table-column prop="tableInstance" label="表实例号" width="120" align="center" />
          <el-table-column label="操作" fixed="right" width="auto">
            <template #default="{ row }">
              <el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
              <el-button link type="danger" @click="handleDelete(row.id)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>

        <!-- 分页组件 -->
        <pagination
          v-if="total > 0"
          v-model:total="total"
          v-model:page="queryParams.page"
          v-model:limit="queryParams.pageSize"
          @pagination="fetchData"
        />
      </el-card>
    </div>

    <!-- 资源弹窗 -->
    <ResourceDialog
      v-model:visible="resourceDialog"
      :edit-data="editResourceData"
      @submit="handleResourceSubmit"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Plus, Delete } from "@element-plus/icons-vue";
import { useRoute } from "vue-router";
import ResourceDialog from "./components/ResourceDialog.vue";
import type { ResourceForm } from "./components/ResourceDialog.vue";

// 路由实例
const route = useRoute();

// 资源数据类型
interface ResourceItem {
  id: string;
  templateId: string;
  serviceInstance: number;
  schemaInstance: number;
  databaseInstance: number;
  tableInstance: number;
}

// 查询参数
const queryParams = reactive({
  page: 1,
  pageSize: 10,
  templateId: "",
});

// 响应式数据
const loading = ref(false);
const pageData = ref<ResourceItem[]>([]);
const total = ref(0);

// 选中的行
const selectIds = ref<string[]>([]);

// 弹窗状态
const resourceDialog = ref(false);
const editResourceData = ref<ResourceForm | undefined>();

// 模板选项
const templateOptions = ref([
  { label: "TEMPLE--1", value: "TEMPLE--1" },
  { label: "TEMPLE--2", value: "TEMPLE--2" },
  { label: "TEMPLE--3", value: "TEMPLE--3" },
]);

// 获取数据
async function fetchData() {
  loading.value = true;
  try {
    // 模拟数据
    const mockData = [
      {
        id: "source--1",
        templateId: "TEMPLE--1",
        serviceInstance: 0,
        schemaInstance: 5,
        databaseInstance: 6,
        tableInstance: 6,
      },
      {
        id: "source--2",
        templateId: "TEMPLE--2",
        serviceInstance: 1,
        schemaInstance: 5,
        databaseInstance: 6,
        tableInstance: 6,
      },
    ];

    // 模拟分页
    const start = (queryParams.page - 1) * queryParams.pageSize;
    const end = start + queryParams.pageSize;
    pageData.value = mockData.slice(start, end);
    total.value = 2; // 模拟总数据量
  } finally {
    loading.value = false;
  }
}

// 查询（重置页码后获取数据）
function handleQuery() {
  queryParams.page = 1;
  fetchData();
}

// 选中项发生变化
function handleSelectionChange(selection: any[]) {
  selectIds.value = selection.map((item) => item.id);
}

// 新增资源
const handleCreate = () => {
  editResourceData.value = undefined;
  resourceDialog.value = true;
};

// 删除资源
const handleDelete = async (id?: string) => {
  const resourceIds = id !== undefined ? [id] : selectIds.value;
  if (!resourceIds || resourceIds.length === 0) {
    ElMessage.warning("请先选择要删除的资源");
    return;
  }

  try {
    await ElMessageBox.confirm(`确定删除选中的 ${resourceIds.length} 个资源吗？`, "删除确认", {
      confirmButtonText: "删除",
      cancelButtonText: "取消",
      type: "warning",
    });
    ElMessage.success("删除成功");
    handleQuery();
  } catch {
    // 用户取消删除
  }
};

// 编辑资源
const handleEdit = (row: ResourceItem) => {
  // 模拟编辑数据
  editResourceData.value = {
    serviceId: "hisdbinfo",
    serviceInstance: row.serviceInstance,
    databaseInstance: row.databaseInstance,
    tableInstance: row.tableInstance,
    description: `资源 ${row.id} 的描述信息`,
  };
  resourceDialog.value = true;
};

// 处理弹窗提交
const handleResourceSubmit = (data: ResourceForm) => {
  console.log("提交的资源数据:", data);
  // 这里可以调用API保存数据
  ElMessage.success(editResourceData.value ? "编辑成功" : "新增成功");
  fetchData(); // 刷新数据
};

onMounted(() => {
  // 检查URL参数中是否有templateId
  const templateId = route.query.templateId as string;
  if (templateId) {
    queryParams.templateId = templateId;
  }

  fetchData();
});
</script>

<style lang="scss" scoped>
/* 搜索区域响应式布局 */
.search-container {
  padding-bottom: 16px;
  margin-bottom: 16px;
}

.search-fields {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: flex-end;
}

.search-select {
  width: 200px;
  min-width: 150px;
}

/* 工具栏响应式布局 */
.data-table__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.data-table__toolbar--tools {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
}

.filter-section {
  display: flex;
  align-items: center;
  .filter-label {
    margin-right: 5px;
  }
}

.template-select {
  width: 200px;
  min-width: 150px;
}

.action-buttons {
  display: flex;
  gap: 8px;
  align-items: center;
}

/* 响应式断点 */
@media (max-width: 1200px) {
  .search-fields {
    justify-content: flex-start;
  }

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
    gap: 12px;
    align-items: stretch;
  }

  .filter-section {
    justify-content: center;
  }

  .template-select {
    width: 100%;
    min-width: auto;
  }

  .action-buttons {
    justify-content: center;
  }
}

@media (max-width: 480px) {
  .action-buttons {
    flex-direction: column;
    width: 100%;
  }

  .action-buttons .el-button {
    width: 100%;
  }
}
</style>
