<template>
  <div class="app-container h-full">
    <el-card shadow="hover" class="data-table h-full">
      <!-- 搜索和筛选区域 -->
      <div class="data-table__toolbar">
        <div class="data-table__toolbar--actions">接口列表</div>
        <div class="data-table__toolbar--tools">
          <el-input
            v-model="searchPath"
            placeholder="搜索路径"
            clearable
            size="small"
            style="width: 200px; margin-right: 8px"
            @keyup.enter="handleSearchPath"
          />
          <el-button type="primary" size="small" plain icon="search" @click="handleSearchPath">
            搜索
          </el-button>
          <el-button
            type="primary"
            size="small"
            plain
            icon="plus"
            @click="() => handleOpenDialog()"
          >
            添加接口
          </el-button>
          <el-button
            type="danger"
            size="small"
            plain
            icon="delete"
            :disabled="selectedRows.length === 0"
            @click="handleBatchDelete"
          >
            删除
          </el-button>
        </div>
      </div>

      <!-- 数据表格 -->
      <el-table
        ref="dataTableRef"
        v-loading="loading"
        :data="apiList"
        row-key="id"
        stripe
        border
        :max-height="tableMaxHeight"
        class="data-table__content"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="路径" prop="path" min-width="200" />
        <el-table-column label="分组" prop="" min-width="120" />
        <el-table-column label="所属服务" prop="service" min-width="120" />
        <el-table-column label="描述" prop="description" min-width="200" show-overflow-tooltip />
        <el-table-column label="方法" prop="method" width="100" align="center">
          <template #default="scope">
            <el-tag :type="getMethodTagType(scope.row.method)" size="small">
              {{ scope.row.method }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="必须" prop="required" width="80" align="center">
          <template #default="scope">
            <el-tag :type="scope.row.required ? 'success' : 'info'" size="small">
              {{ scope.row.required ? "是" : "否" }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" prop="createTime" width="180" align="center" />
        <el-table-column fixed="right" label="操作" width="150" align="center">
          <template #default="scope">
            <el-button
              type="primary"
              link
              size="small"
              icon="edit"
              @click="() => handleOpenDialog(scope.row.id)"
            >
              编辑
            </el-button>
            <el-button
              type="danger"
              link
              size="small"
              icon="delete"
              @click="() => handleDelete(scope.row.id)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <Pagination
        v-if="total > 0"
        v-model:total="total"
        v-model:page="queryParams.page"
        v-model:limit="queryParams.pageSize"
        @pagination="fetchData"
      />
    </el-card>

    <!-- 添加/编辑对话框 -->
    <el-dialog
      v-model="dialog.visible"
      :title="dialog.title"
      width="50%"
      draggable
      @close="handleCloseDialog"
      @closed="handleDialogClosed"
    >
      <ElForm
        ref="apiFormRef"
        :model="formData"
        :rules="rules"
        label-width="120px"
        class="api-dialog-form"
      >
        <el-form-item label="路径" prop="path">
          <el-input v-model="formData.path" placeholder="请输入路径，如：/api/v1/user" />
        </el-form-item>
        <el-form-item label="分组" prop="apiGroup">
          <el-input v-model="formData.apiGroup" placeholder="请输入分组，如：user" />
        </el-form-item>
        <el-form-item label="所属服务" prop="service">
          <el-input v-model="formData.service" placeholder="请输入所属服务，如：History" />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input
            v-model="formData.description"
            type="textarea"
            :rows="3"
            placeholder="请输入接口描述"
          />
        </el-form-item>
        <el-form-item label="方法" prop="method">
          <el-select v-model="formData.method" placeholder="请选择HTTP方法" style="width: 100%">
            <el-option label="GET" value="GET" />
            <el-option label="POST" value="POST" />
            <el-option label="PUT" value="PUT" />
            <el-option label="DELETE" value="DELETE" />
            <el-option label="PATCH" value="PATCH" />
          </el-select>
        </el-form-item>
        <el-form-item label="必须" prop="required">
          <el-radio-group v-model="formData.required">
            <el-radio :value="true">是</el-radio>
            <el-radio :value="false">否</el-radio>
          </el-radio-group>
        </el-form-item>
      </ElForm>

      <template #footer>
        <div class="dialog-footer">
          <el-button size="small" @click="handleCloseDialog">取 消</el-button>
          <el-button type="primary" size="small" @click="handleSubmit">确 定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
defineOptions({
  name: "Api",
  inheritAttrs: false,
});

import { ElMessageBox, ElForm } from "element-plus";
import { showNotification } from "@/utils/notification";
import ApiAPI, { ApiPageQuery, ApiForm, ApiVO } from "@/api/system/api.api";
import { useWindowSize } from "@vueuse/core";
import Pagination from "@/components/Pagination/index.vue";

const { height: windowHeight } = useWindowSize();

// 加载状态
const loading = ref(false);
// 表格数据
const apiList = ref<ApiVO[]>([]);
// 选中的行
const selectedRows = ref<ApiVO[]>([]);
// 表格引用
const dataTableRef = ref();
// 表单引用
const apiFormRef = ref<InstanceType<typeof ElForm>>();

// 查询参数
const queryParams = reactive<ApiPageQuery & { page: number; pageSize: number }>({
  page: 1,
  pageNum: 1,
  pageSize: 20,
  path: "",
  description: "",
  service: "",
  method: "",
  apiGroup: "",
});

// 总数
const total = ref(0);
// 搜索路径
const searchPath = ref("");

// 对话框状态
const dialog = reactive({
  visible: false,
  title: "添加接口",
});

// 表单数据
const formData = ref<ApiForm>({
  path: "",
  apiGroup: "",
  service: "",
  description: "",
  method: "POST",
  required: false,
});

// 表单验证规则
const rules = reactive({
  path: [
    { required: true, message: "请输入路径", trigger: "blur" },
    {
      validator: (rule: any, value: string, callback: any) => {
        if (!value) {
          callback();
          return;
        }
        if (!value.startsWith("/")) {
          callback(new Error("路径必须以 / 开头"));
          return;
        }
        callback();
      },
      trigger: "blur",
    },
  ],
  group: [{ required: true, message: "请输入分组", trigger: "blur" }],
  service: [{ required: true, message: "请输入所属服务", trigger: "blur" }],
  description: [],
  method: [{ required: true, message: "请选择方法", trigger: "change" }],
});

// 计算表格最大高度
const tableMaxHeight = computed(() => {
  return Math.max(windowHeight.value - 400, 400);
});

/**
 * 获取方法标签类型
 */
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

/**
 * 搜索路径
 */
function handleSearchPath() {
  queryParams.path = searchPath.value;
  queryParams.page = 1;
  queryParams.pageNum = 1;
  fetchData();
}

/**
 * 获取数据
 */
async function fetchData() {
  loading.value = true;
  try {
    const response = await ApiAPI.getPage(queryParams);
    if (response && response.result) {
      apiList.value = response.result || [];
      total.value = response.totalCount;
      queryParams.page = response.result.pageNum || queryParams.page || 1;
      queryParams.pageSize = response.result.pageSize || queryParams.pageSize || 20;
    }
  } catch (error) {
    console.error("获取API列表失败:", error);
    showNotification("获取API列表失败", { type: "error" });
  } finally {
    loading.value = false;
  }
}

/**
 * 选择改变
 */
function handleSelectionChange(selection: ApiVO[]) {
  selectedRows.value = selection;
}

/**
 * 打开对话框
 */
async function handleOpenDialog(id?: string) {
  dialog.visible = true;
  if (id) {
    dialog.title = "编辑接口";
    try {
      // 从列表中找到对应的数据
      const apiItem = apiList.value.find((item) => item.id === id);
      if (apiItem) {
        formData.value = {
          id: apiItem.id,
          path: apiItem.path || "",
          apiGroup: apiItem.apiGroup || "",
          service: apiItem.service || "",
          description: apiItem.description || "",
          method: apiItem.method || "POST",
          required: apiItem.required || false,
        };
      } else {
        showNotification("未找到该接口信息", { type: "warning" });
        resetForm();
      }
    } catch (error) {
      console.error("获取API详情失败:", error);
      showNotification("获取API详情失败", { type: "error" });
      resetForm();
    }
  } else {
    dialog.title = "添加接口";
    resetForm();
  }
}

/**
 * 重置表单
 */
function resetForm() {
  apiFormRef.value?.resetFields();
  formData.value = {
    path: "",
    apiGroup: "",
    service: "",
    description: "",
    method: "POST",
    required: false,
  };
}

/**
 * 提交表单
 */
function handleSubmit() {
  apiFormRef.value?.validate((isValid: boolean) => {
    if (isValid) {
      const submitData = { ...formData.value };
      if (submitData.id) {
        // 编辑
        ApiAPI.update(submitData)
          .then(() => {
            showNotification("修改成功", { type: "success" });
            handleCloseDialog();
            fetchData();
          })
          .catch((error) => {
            console.error("修改失败:", error);
            showNotification("修改失败", { type: "error" });
          });
      } else {
        // 新增
        ApiAPI.create(submitData)
          .then(() => {
            showNotification("新增成功", { type: "success" });
            handleCloseDialog();
            fetchData();
          })
          .catch((error) => {
            console.error("新增失败:", error);
            showNotification("新增失败", { type: "error" });
          });
      }
    }
  });
}

/**
 * 关闭对话框
 */
function handleCloseDialog() {
  dialog.visible = false;
}

function handleDialogClosed() {
  resetForm();
}

/**
 * 删除单个接口
 */
function handleDelete(id: string) {
  if (!id) {
    showNotification("请选择要删除的项", { type: "warning" });
    return;
  }

  ElMessageBox.confirm("确认删除该接口?", "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
    buttonSize: "small",
    closeOnClickModal: false,
  })
    .then(() => {
      loading.value = true;
      ApiAPI.deleteByIds([Number(id)])
        .then(() => {
          showNotification("删除成功", { type: "success" });
          fetchData();
        })
        .catch((error) => {
          console.error("删除失败:", error);
          showNotification("删除失败", { type: "error" });
        })
        .finally(() => {
          loading.value = false;
        });
    })
    .catch(() => {
      showNotification("已取消删除", { type: "info" });
    });
}

/**
 * 批量删除
 */
function handleBatchDelete() {
  if (selectedRows.value.length === 0) {
    showNotification("请选择要删除的项", { type: "warning" });
    return;
  }

  const ids = selectedRows.value.map((row) => Number(row.id));
  ElMessageBox.confirm(`确认删除选中的 ${ids.length} 个接口?`, "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
    buttonSize: "small",
    closeOnClickModal: false,
  })
    .then(() => {
      loading.value = true;
      ApiAPI.deleteByIds(ids)
        .then(() => {
          showNotification("删除成功", { type: "success" });
          selectedRows.value = [];
          fetchData();
        })
        .catch((error) => {
          console.error("删除失败:", error);
          showNotification("删除失败", { type: "error" });
        })
        .finally(() => {
          loading.value = false;
        });
    })
    .catch(() => {
      showNotification("已取消删除", { type: "info" });
    });
}

// 组件挂载时加载数据
onMounted(() => {
  fetchData();
});
</script>

<style lang="scss" scoped>
.data-table {
  .data-table__toolbar {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 16px;

    .data-table__toolbar--actions {
      flex: 1;
    }

    .data-table__toolbar--tools {
      display: flex;
    }
  }

  .data-table__content {
    margin-bottom: 16px;
  }

  .pagination-container {
    display: flex;
    justify-content: flex-end;
    margin-top: 16px;
  }
}
</style>
