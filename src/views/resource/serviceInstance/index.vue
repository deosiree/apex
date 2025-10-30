<template>
  <div class="app-container">
    <div class="flex flex-col h-full">
      <!-- 表格卡片 -->
      <el-card shadow="hover" class="data-table">
        <div class="data-table__toolbar">
          <div class="data-table__toolbar--actions">服务实例列表</div>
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
          <el-table-column prop="name" label="实例名称" width="auto" align="center" />
          <el-table-column prop="host" label="服务名" width="auto" align="center" />
          <el-table-column
            prop="type"
            label="类型"
            width="120"
            :filters="libraryTypeFilters"
            :filter-method="filterHandler"
          >
            <template #default="{ row }">
              <span v-if="row.type == 1">模型库</span>
              <span v-if="row.type == 2">历史库</span>
              <span v-if="row.type == 3">实时库</span>
            </template>
          </el-table-column>
          <el-table-column prop="id" label="服务实例ID" width="auto" align="center" />
          <el-table-column
            prop="mode"
            label="部署模式"
            width="120"
            :filters="modeFilters"
            :filter-method="filterHandler"
          >
            <template #default="{ row }">
              <span v-if="row.mode == 1">集群</span>
              <span v-if="row.mode == 2">单机</span>
            </template>
          </el-table-column>
          <el-table-column prop="port" label="访问端口" width="auto" />
          <el-table-column prop="testAddress" label="测试用访问地址" width="auto" />

          <el-table-column prop="description" label="描述" width="auto" />
          <el-table-column label="操作" fixed="right" width="auto">
            <template #default="{ row }">
              <el-button link type="primary" @click="handleEdit(row)">
                <div class="i-svg:refresh mr-5px w-[14px]"></div>
                更新
              </el-button>
              <el-button link type="danger" icon="delete" @click="handleDelete(row.id)">
                删除
              </el-button>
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

    <!-- 服务实例弹窗 -->
    <ServiceInstanceDialog
      :visible="dialog.visible"
      :title="dialog.title"
      :form-data="formData"
      @update:visible="(v: boolean) => (dialog.visible = v)"
      @submit="handleDialogSubmit"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Plus, Delete } from "@element-plus/icons-vue";
import type { TableColumnCtx } from "element-plus";
import ServiceAPI from "@/api/resource/service.api";
import ServiceInstanceDialog from "./components/ServiceInstanceDialog.vue";
// 路由实例

// 查询参数
const queryParams = reactive({
  page: 1,
  pageSize: 10,
  type: 0,
  returnTotal: true,
  ids: [],
});

// 响应式数据
const loading = ref(false);
const pageData = ref<ServiceItem[]>([]);
const total = ref(0);

// 选中的行
const selectIds = ref<string[]>([]);

// 库类型过滤选项
const libraryTypeFilters = ref([
  { text: "模型库", value: "1" },
  { text: "历史库", value: "2" },
  { text: "实时库", value: "3" },
]);

// 部署模式过滤选项
const modeFilters = ref([
  { text: "集群", value: "1" },
  { text: "单机", value: "2" },
]);

// 弹窗相关
const dialog = reactive({
  visible: false,
  title: "新建服务实例",
});

// 服务实例数据类型
interface ServiceItem {
  id: string;
  name: string;
  host: string;
  type: number | string;
  mode: number | string;
  port: number | string;
  testAddress: string;
  description: string;
}

// 表单数据
const formData = reactive<ServiceItem>({
  id: "",
  name: "",
  host: "",
  type: "",
  mode: "",
  port: "",
  testAddress: "",
  description: "",
});

// 获取数据
async function fetchData() {
  loading.value = true;
  try {
    const res = await ServiceAPI.getServiceList(queryParams);
    if (res?.services) {
      pageData.value = res?.services;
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

// 新建服务实例
const handleCreate = () => {
  dialog.title = "新建服务实例";
  dialog.visible = true;
  resetForm();
};

// 编辑服务实例
const handleEdit = (row: ServiceItem) => {
  dialog.title = "更新服务实例";
  dialog.visible = true;
  // 回填数据
  Object.assign(formData, {
    id: row.id,
    name: row.name,
    host: row.host,
    type: row.type,
    mode: row.mode,
    port: row.port,
    testAddress: row.testAddress,
    description: row.description,
  });
};

// 重置表单
const resetForm = () => {
  Object.assign(formData, {
    id: "",
    name: "",
    host: "",
    type: "",
    mode: "",
    port: "",
    testAddress: "",
    description: "",
  });
};

// 关闭弹窗
const handleCloseDialog = () => {
  dialog.visible = false;
  resetForm();
};

// 处理弹窗提交
const handleDialogSubmit = async (data: ServiceItem) => {
  try {
    if (data.id) {
      // 编辑模式 - 只能修改name和description
      const res = await ServiceAPI.updateServiceList({
        id: data.id,
        name: data.name,
        description: data.description,
      });
      if (res) {
        ElMessage.success("更新服务实例成功");
      }
    } else {
      // 新建模式
      const res = await ServiceAPI.createServiceList({
        name: data.name,
        host: data.host,
        type: Number(data.type),
        mode: Number(data.mode),
        port: Number(data.port),
        testAddress: data.testAddress,
        description: data.description,
      });
      if (res) {
        ElMessage.success("新建服务实例成功");
      }
    }
    handleCloseDialog();
    await fetchData();
  } catch (error) {
    console.error("操作失败:", error);
    ElMessage.error("操作失败");
  }
};

// 删除服务实例
const handleDelete = async (id?: string) => {
  const serviceIds = id !== undefined ? [id] : selectIds.value;
  if (!serviceIds || serviceIds.length === 0) {
    ElMessage.warning("请先选择要删除的服务实例");
    return;
  }

  try {
    await ElMessageBox.confirm(`确定删除选中的 ${serviceIds.length} 个服务实例吗？`, "删除确认", {
      confirmButtonText: "删除",
      cancelButtonText: "取消",
      type: "warning",
    });

    await ServiceAPI.deleteServices({ ids: serviceIds });

    ElMessage.success("删除成功");
    handleQuery();
  } catch {
    // 用户取消删除
  }
};
/**
 * 列过滤方法
 * @param value 选中的筛选值
 * @param row 当前行数据
 * @param column 列定义
 */
const filterHandler = (value: string, row: ServiceItem, column: TableColumnCtx<ServiceItem>) => {
  const property = column.property as keyof ServiceItem | undefined;
  if (!property) return true;

  // 对于库类型过滤，比较 row.type 和过滤值
  if (property === "type") {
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
