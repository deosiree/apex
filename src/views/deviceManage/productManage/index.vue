<template>
  <div class="app-container">
    <!-- 搜索区域 -->
    <div class="search-container">
      <el-form ref="queryFormRef" :model="queryParams" :inline="true">
        <el-form-item prop="keywords" label="关键字">
          <el-input
            v-model="queryParams.keywords"
            placeholder="产品描述"
            clearable
            @keyup.enter="handleQuery"
          />
        </el-form-item>

        <el-form-item class="search-buttons">
          <el-button type="default" icon="search" @click="handleQuery">搜索</el-button>
          <el-button icon="refresh" @click="handleResetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-card shadow="hover" class="data-table">
      <div class="data-table__toolbar">
        <div class="data-table__toolbar--actions">
          <el-button
            v-hasPerm="'deviceManage:product:add'"
            type="default"
            icon="plus"
            @click="handleOpenDialog(undefined, false)"
          >
            新增
          </el-button>
          <el-button
            v-hasPerm="'deviceManage:device:delete'"
            type="default"
            :disabled="ids.length === 0"
            icon="delete"
            @click="handleDelete()"
          >
            删除
          </el-button>
        </div>
      </div>

      <el-table
        ref="dataTableRef"
        v-loading="loading"
        :data="productList"
        highlight-current-row
        stripe
        border
        class="data-table__content"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="产品描述" prop="productDesc" width="auto" />
        <el-table-column label="产品标识" prop="productKey" width="auto" />
        <el-table-column fixed="right" label="操作" width="auto">
          <template #default="scope">
            <el-button
              v-hasPerm="'deviceManage:product:edit'"
              type="primary"
              size="small"
              link
              icon="edit"
              @click="handleOpenDialog(scope.row, true)"
            >
              编辑
            </el-button>
            <el-button
              type="primary"
              size="small"
              link
              icon="search"
              @click="handleJumpToDevice(scope.row)"
            >
              查看设备
            </el-button>
            <el-button
              v-hasPerm="'deviceManage:device:delete'"
              type="danger"
              size="small"
              link
              icon="delete"
              @click="handleDelete(scope.row.id)"
            >
              删除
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

    <!-- 新增弹窗 -->
    <el-dialog
      v-model="dialog.visible"
      :title="dialog.title"
      width="500px"
      draggable
      @close="handleCloseDialog"
      @closed="handleDialogClosed"
    >
      <el-form ref="productFormRef" :model="formData" :rules="rules" label-width="100px">
        <el-form-item label="产品标识" prop="productKey">
          <el-input v-model="formData.productKey" placeholder="请输入产品标识" clearable />
        </el-form-item>

        <el-form-item label="产品描述" prop="productDesc">
          <el-input v-model="formData.productDesc" placeholder="请输入产品描述" clearable />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="handleCloseDialog">取 消</el-button>
          <el-button type="primary" @click="handleSubmit">确 定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>
<script setup lang="ts">
import productApi, { ProductForm, ProductPageQuery } from "@/api/device/product.api";

import router from "@/router";

defineOptions({
  name: "Product",
  inheritAttrs: false,
});

const queryFormRef = ref();
const productFormRef = ref();

const loading = ref(false);
const ids = ref<number[]>([]);
const total = ref(0);

const queryParams = reactive<ProductPageQuery>({
  page: 1,
  pageSize: 10,
});

// 角色表格数据
const productList = ref<[]>();

// 弹窗
const dialog = reactive({
  title: "",
  visible: false,
});

// 产品表单
const formData = reactive<ProductForm>({});

const rules = reactive({
  productKey: [{ required: true, message: "产品标识不能为空", trigger: "blur" }],
  productDesc: [{ required: true, message: "产品描述不能为空", trigger: "blur" }],
});
// 获取数据
function fetchData() {
  loading.value = true;
  productApi
    .get({
      page: queryParams.page,
      pageSize: queryParams.pageSize,
      productDesc: queryParams.keywords,
    })
    .then((res) => {
      loading.value = false;
      productList.value = res.list;
      total.value = Number(res.total);
    });
}

// 查询（重置页码后获取数据）
function handleQuery() {
  queryParams.page = 1;
  fetchData();
}

// 重置查询
function handleResetQuery() {
  queryFormRef.value.resetFields();
  queryParams.page = 1;
  fetchData();
}

// 行复选框选中
function handleSelectionChange(selection: any) {
  ids.value = selection.map((item: any) => item.id);
}

function handleJumpToDevice(row?: ProductForm) {
  if (row && row.id) {
    router.push({ path: "/deviceManage/device", query: { productId: row.id } });
  }
}
// 打开弹窗
function handleOpenDialog(row?: ProductForm, isEdit?: boolean) {
  dialog.visible = true;
  if (isEdit) {
    dialog.title = "修改产品";
    Object.assign(formData, row);
  } else {
    dialog.title = "新建产品";
    formData.id = undefined;
    formData.productDesc = "";
    formData.productKey = "";
  }
}

function handleSubmit() {
  productFormRef.value.validate((valid: any) => {
    if (valid) {
      loading.value = true;
      if (dialog.title.includes("修改")) {
        productApi
          .update({
            id: formData.id,
            productKey: formData.productKey,
            productDesc: formData.productDesc,
          })
          .then(() => {
            ElMessage.success("修改成功");
            handleCloseDialog();
            handleResetQuery();
          })
          .finally(() => (loading.value = false));
      } else {
        productApi
          .create({ productKey: formData.productKey, productDesc: formData.productDesc })
          .then(() => {
            ElMessage.success({ type: "success", message: "新增成功" });
            handleCloseDialog();
            handleResetQuery();
          })
          .finally(() => (loading.value = false));
      }
    }
  });
}

// 关闭弹窗
function handleCloseDialog() {
  dialog.visible = false;
}
function handleDialogClosed() {
  productFormRef.value.resetFields();
  productFormRef.value.clearValidate();
}

function handleDelete(id?: string) {
  ElMessageBox.confirm("确认删除已选中的数据项?", "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  }).then(
    () => {
      loading.value = true;
      const deleteIds = id !== undefined ? [id] : ids.value;
      productApi
        .delete({
          ids: deleteIds,
        })
        .then(() => {
          ElMessage.success("删除成功");
          handleResetQuery();
        })
        .finally(() => (loading.value = false));
    },
    () => {
      ElMessage.info("已取消删除");
    }
  );
}

onMounted(() => {
  handleQuery();
});
</script>

<style scoped lang="scss">
.app-container {
  display: flex;
  flex-direction: column;
}
</style>
