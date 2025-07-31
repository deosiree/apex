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
          <el-button type="primary" icon="search" @click="handleQuery">搜索</el-button>
          <el-button icon="refresh" @click="handleResetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-card shadow="hover" class="data-table">
      <div class="data-table__toolbar">
        <div class="data-table__toolbar--actions">
          <el-button type="success" icon="plus" @click="handleOpenDialog()">新增</el-button>
          <el-button
            type="danger"
            :disabled="ids.length === 0"
            icon="delete"
            @click="handleDelete()"
          >
            删除
          </el-button>
        </div>
        <div class="data-table__toolbar--tools">
          <el-button icon="upload" @click="handleOpenImportDialog">导入</el-button>

          <!--          <el-button v-hasPerm="'sys:user:export'" icon="download" @click="handleExport">-->
          <!--            导出-->
          <!--          </el-button>-->
        </div>
      </div>

      <el-table
        ref="dataTableRef"
        v-loading="loading"
        :data="productList"
        highlight-current-row
        border
        class="data-table__content"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="产品描述" prop="productDesc" min-width="120" />
        <!--        <el-table-column label="设备数量" prop="deviceCount" width="100" />-->
        <!--        <el-table-column label="接入方式" prop="accessType" width="100" />-->
        <!--        <el-table-column label="接入协议" prop="protocol" width="100" />-->
        <el-table-column label="产品标识" prop="productKey" width="150" />
        <!--        <el-table-column label="创建时间" prop="createTime" width="160" />-->
        <el-table-column fixed="right" label="操作" width="180">
          <template #default="scope">
            <el-button
              type="primary"
              size="small"
              link
              icon="edit"
              @click="handleOpenDialog(scope.row)"
            >
              编辑
            </el-button>
            <el-button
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
    >
      <el-form ref="productFormRef" :model="formData" :rules="rules" label-width="100px">
        <el-form-item label="产品标识" prop="productKey">
          <el-input v-model="formData.productKey" placeholder="请输入产品标识" />
        </el-form-item>

        <el-form-item label="描述" prop="productDesc">
          <el-input v-model="formData.productDesc" placeholder="请输入产品描述" />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="handleSubmit">确 定</el-button>
          <el-button @click="handleCloseDialog">取 消</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 用户导入 -->
    <ProductImport v-model="importDialogVisible" @import-success="handleQuery()" />
  </div>
</template>
<script setup lang="ts">
import productApi, { ProductForm, ProductPageQuery } from "@/api/device/product.api";
import ProductImport from "@/views/deviceManage/productManage/components/productImport.vue";

defineOptions({
  name: "Product",
  inheritAttrs: false,
});

const queryFormRef = ref();
const productFormRef = ref();

const loading = ref(false);
const ids = ref<number[]>([]);
const total = ref(0);
// 导入弹窗显示状态
const importDialogVisible = ref(false);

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
  roleName: [{ required: true, message: "请输入角色名称", trigger: "blur" }],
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
// 打开导入弹窗
function handleOpenImportDialog() {
  importDialogVisible.value = true;
}
// 行复选框选中
function handleSelectionChange(selection: any) {
  ids.value = selection.map((item: any) => item.id);
}

// 打开弹窗
function handleOpenDialog(row?: ProductForm) {
  dialog.visible = true;
  if (row && row.id) {
    dialog.title = "修改产品";
    formData.id = row.id;
    formData.productDesc = row.productDesc;
    formData.productKey = row.productKey;
  } else {
    dialog.title = "新建产品";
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
      productApi
        .delete({
          Ids: [id],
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

<style scoped lang="scss"></style>
