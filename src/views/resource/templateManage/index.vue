<template>
  <div class="app-container">
    <div class="flex flex-col h-full">
      <!-- 表格卡片 -->
      <el-card shadow="hover" class="data-table">
        <div class="data-table__toolbar">
          <div class="data-table__toolbar--actions">模板列表</div>
          <div class="data-table__toolbar--tools">
            <div class="action-buttons">
              <el-button type="default" :icon="Plus" @click="handleCreate">新建</el-button>
              <el-button
                type="default"
                :icon="Delete"
                :disabled="selectIds.length === 0"
                @click="handleDelete()"
              >
                删除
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
          <el-table-column prop="name" label="模板名" width="auto" align="center" />
          <el-table-column
            prop="type"
            label="库类型"
            width="auto"
            :filters="libraryTypeFilters"
            :filter-method="filterHandler"
          >
            <template #default="{ row }">
              <span v-if="row.type == 1">模型库</span>
              <span v-if="row.type == 2">历史库</span>
              <span v-if="row.type == 3">实时库</span>
            </template>
          </el-table-column>

          <el-table-column prop="dbName" label="数据库名称" width="auto" />
          <el-table-column prop="schemaName" label="模式名" width="auto" />
          <el-table-column label="包含表" width="auto">
            <template #default="{ row }">
              <div v-if="row.tables.length > 0" class="business-tags">
                <el-tag
                  v-for="table in row.tables"
                  :key="table"
                  type="primary"
                  size="small"
                  class="business-tag"
                >
                  {{ table?.name }}
                </el-tag>
              </div>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" fixed="right" min-width="200">
            <template #default="{ row }">
              <el-button link type="primary" icon="edit" @click="handleEdit(row)">编辑</el-button>
              <el-button link type="danger" icon="delete" @click="handleDelete(row.id)">
                删除
              </el-button>
              <el-button v-if="row.type !== 3" link type="primary" @click="handleTableManage(row)">
                <div class="i-svg:table-manage" style="margin-right: 4px"></div>
                表管理
              </el-button>
              <el-button link type="primary" @click="handleViewData(row)">
                <div class="i-svg:share-database" style="margin-right: 4px"></div>
                分配数据资源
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
    </div>
    <!-- 模板表单弹窗 -->
    <TemplateDialog
      v-model:visible="dialog.visible"
      :title="dialog.title"
      :form-data="formData"
      @submit="handleDialogSubmit"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Plus, Delete } from "@element-plus/icons-vue";
import { useRouter } from "vue-router";
import type { TableColumnCtx } from "element-plus";
import TemplateDialog from "./components/TemplateDialog.vue";

import TemplateAPI from "@/api/resource/template.api";
// 路由实例
const router = useRouter();

// 模板数据类型
interface TemplateItem {
  id: string;
  name?: string;
  type: number;
  libraryType: string;
  dbName: string;
  schemaName: string;
  tableName: string;
  businessTables: string[];
  description: string;
}

// 表单数据类型
interface TemplateForm {
  id?: string;
  name?: string;
  type: string;
  dbName: string;
  schemaName: string;
  tableName: string;
  businessTables: string[];
  description: string;
}

// 查询参数
const queryParams = reactive({
  page: 1,
  pageSize: 10,
  type: 0,
  returnTotal: true,
});
const loading = ref(false);
const pageData = ref<TemplateItem[]>([]);
const total = ref(0);

// 选中的行
const selectIds = ref<string[]>([]);

// 库类型过滤选项
const libraryTypeFilters = ref([
  { text: "模型库", value: "1" },
  { text: "历史库", value: "2" },
  { text: "实时库", value: "3" },
]);

// 弹窗相关
const dialog = reactive({
  visible: false,
  title: "新建模板",
});

// 表单数据
const formData = reactive<TemplateForm>({
  name: "",
  type: "",
  dbName: "",
  schemaName: "",
  tableName: "",
  businessTables: [],
  description: "",
});

// 获取数据
async function fetchData() {
  loading.value = true;
  try {
    const res = await TemplateAPI.getTemplateList(queryParams);
    if (res?.templates) {
      pageData.value = res?.templates;
      total.value = res?.total;
    }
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

// 新建模板
const handleCreate = () => {
  dialog.title = "新建模板";
  dialog.visible = true;
  resetForm();
};

// 编辑模板
const handleEdit = (row: TemplateItem) => {
  dialog.title = "编辑模板";
  dialog.visible = true;
  // 回填数据
  Object.assign(formData, {
    id: row.id,
    name: row.name || "",
    type: String(row.type),
    dbName: row.dbName,
    schemaName: row.schemaName,
    tableName: row.tableName || "",
    businessTables: row.businessTables || [],
    description: row.description || "",
  });
};

// 重置表单
const resetForm = () => {
  Object.assign(formData, {
    id: undefined,
    name: "",
    type: "",
    dbName: "",
    schemaName: "",
    tableName: "",
    businessTables: [],
    description: "",
  });
};

// 关闭弹窗
const handleCloseDialog = () => {
  dialog.visible = false;
  resetForm();
};

// 处理弹窗提交
const handleDialogSubmit = async (data: TemplateForm) => {
  if (data.id) {
    const res = await TemplateAPI.updateTemplateInfo({
      type: Number(data.type),
      dbName: data.dbName,
      schemaName: data.schemaName,
      name: data.name,
      id: data.id,
    });
    if (res) {
      ElMessage.success("编辑模板成功");
    }
  } else {
    const res = await TemplateAPI.createOrTemplate({
      type: Number(data.type),
      dbName: data.dbName,
      schemaName: data.schemaName,
      name: data.name,
    });
    if (res) {
      ElMessage.success("新建模板成功");
    }
  }
  handleCloseDialog();
  await fetchData();
};

// 删除模板
const handleDelete = async (id?: string) => {
  const templateIds = id !== undefined ? [id] : selectIds.value;
  if (!templateIds || templateIds.length === 0) {
    ElMessage.warning("请先选择要删除的模板");
    return;
  }

  try {
    await ElMessageBox.confirm(`确定删除选中的 ${templateIds.length} 个模板吗？`, "删除确认", {
      confirmButtonText: "删除",
      cancelButtonText: "取消",
      type: "warning",
    });

    const res = await TemplateAPI.deleteTemplate({ ids: templateIds });
    if (res) {
      ElMessage.success("删除成功");
    }
    handleQuery();
  } catch {
    // 用户取消删除
  }
};

// 查看数据资源
const handleViewData = (row: TemplateItem) => {
  // 跳转到资源管理页面，并传递模板ID作为查询参数
  router.push({
    path: "/resource/resourceManage",
    query: {
      templateId: row.id,
    },
  });
};

// 表管理
const handleTableManage = (row: TemplateItem) => {
  // 跳转到表管理页面，并传递模板ID作为查询参数
  router.push({
    path: "/resource/tableManage",
    query: {
      templateId: row.id,
    },
  });
};

/**
 * 列过滤方法
 * @param value 选中的筛选值
 * @param row 当前行数据
 * @param column 列定义
 */
const filterHandler = (value: string, row: TemplateItem, column: TableColumnCtx<TemplateItem>) => {
  const property = column.property as keyof TemplateItem | undefined;
  if (!property) return true;

  // 对于库类型过滤，比较 row.type 和过滤值
  if (property === "libraryType") {
    return row.type === Number(value);
  }

  const cell = row[property];
  if (typeof cell === "number") return cell === Number(value);
  return String(cell ?? "") === String(value);
};

onMounted(() => {
  fetchData();
});
</script>

<style lang="scss" scoped>
:deep(.data-table__content .el-table__column-filter-trigger .el-icon:before) {
  font-family: "iconfont", sans-serif;
  content: "\ea20";
}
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

.search-input {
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
  align-items: center;
}

.action-buttons {
  display: flex;
  align-items: center;
}

.business-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;

  .business-tag {
    margin: 0;
  }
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
  .search-fields {
    flex-direction: column;
    align-items: stretch;
  }

  .search-input {
    width: 100%;
    min-width: auto;
  }

  .data-table__toolbar--tools {
    flex-direction: column;
    align-items: stretch;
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
