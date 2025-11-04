<template>
  <div class="app-container">
    <el-card shadow="hover" class="data-table">
      <div class="data-table__toolbar">
        <div class="flex-y-center">产品列表</div>
        <div class="data-table__toolbar--actions">
          <el-input
            v-model="queryParams.keywords"
            placeholder="产品描述"
            clearable
            class="mr-12px"
            @keyup.enter="handleQuery"
          />
          <el-button icon="search" @click="handleQuery">搜索</el-button>
          <el-button v-hasPerm="'deviceManage:product:add'" icon="plus" @click="handleOpenDialog()">
            新增
          </el-button>
          <el-button
            v-hasPerm="'deviceManage:device:delete'"
            :disabled="!ids.length"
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
        <el-table-column label="产品名称" prop="productKey" />
        <el-table-column label="产品别名" prop="productAlias" />
        <el-table-column label="产品描述" prop="productDesc" />
        <el-table-column fixed="right" label="操作" align="center" width="150">
          <template #default="{ row }">
            <el-button
              v-hasPerm="'deviceManage:product:edit'"
              type="primary"
              size="small"
              link
              icon="edit"
              @click="handleOpenDialog(row)"
            >
              编辑
            </el-button>
            <!--            <el-button-->
            <!--              type="primary"-->
            <!--              size="small"-->
            <!--              link-->
            <!--              icon="search"-->
            <!--              @click="handleJumpToDevice(scope.row)"-->
            <!--            >-->
            <!--              查看设备-->
            <!--            </el-button>-->
            <el-button
              v-hasPerm="'deviceManage:device:delete'"
              type="danger"
              size="small"
              link
              icon="delete"
              @click="handleDelete(row.id)"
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
      @closed="resetForm"
    >
      <el-form ref="productFormRef" :model="formData" :rules="rules" label-width="100px">
        <el-form-item label="产品名称" prop="productKey">
          <el-input v-model="formData.productKey" placeholder="请输入产品名称" clearable />
        </el-form-item>
        <el-form-item label="产品别名" prop="productAlias">
          <el-input v-model="formData.productAlias" placeholder="请输入产品别名" clearable />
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
// import router from "@/router";
defineOptions({
  name: "Product",
  inheritAttrs: false,
});

const productFormRef = ref();
const loading = ref(false);
const ids = ref<(number | string)[]>([]);
const total = ref(0);
// 产品表单
const formData = reactive<ProductForm>({
  id: undefined,
  productKey: "",
  productAlias: "",
  productDesc: "",
});
const queryParams = reactive<ProductPageQuery>({
  page: 1,
  pageSize: 10,
  keywords: "",
});
// 弹窗
const dialog = reactive({
  title: "",
  visible: false,
  isEdit: false,
});
const rules = reactive({
  productKey: [{ required: true, message: "产品名称不能为空", trigger: "blur" }],
  productDesc: [{ required: true, message: "产品描述不能为空", trigger: "blur" }],
});
// 角色表格数据
const productList = ref<[]>();
// 获取数据
const fetchData = async () => {
  loading.value = true;
  try {
    const res = await productApi.get({
      page: queryParams.page,
      pageSize: queryParams.pageSize,
      productDesc: queryParams.keywords,
    });
    productList.value = res.list || [];
    total.value = Number(res.total || 0);
  } finally {
    loading.value = false;
  }
};

// 查询（重置页码后获取数据）
const handleQuery = () => {
  queryParams.page = 1;
  fetchData();
};

// 行复选框选中
const handleSelectionChange = (selection: ProductForm[]) => {
  ids.value = selection.map((item) => item.id as number | string);
};
//
// function handleJumpToDevice(row?: ProductForm) {
//   if (row && row.id) {
//     router.push({ path: "/allDevice" });
//   }
// }
// 打开弹窗
const handleOpenDialog = (row?: ProductForm) => {
  dialog.visible = true;
  dialog.isEdit = !!row;
  dialog.title = row ? "修改产品" : "新建产品";
  Object.assign(
    formData,
    row || { id: undefined, productKey: "", productAlias: "", productDesc: "" }
  );
};

const handleSubmit = () => {
  productFormRef.value.validate(async (valid: boolean) => {
    if (!valid) return;
    loading.value = true;
    try {
      if (dialog.isEdit && formData.id) {
        await productApi.update(formData);
        ElMessage.success("修改成功");
      } else {
        await productApi.create(formData);
        ElMessage.success("新增成功");
      }
      handleCloseDialog();
      fetchData();
    } finally {
      loading.value = false;
    }
  });
};
const handleDelete = (id?: number | string) => {
  ElMessageBox.confirm("确认删除已选中的数据项?", "警告", {
    // confirmButtonText: "确定",
    // cancelButtonText: "取消",
    type: "warning",
  }).then(async () => {
    loading.value = true;
    try {
      const deleteIds = id ? [id] : ids.value;
      await productApi.delete({ ids: deleteIds });
      ElMessage.success("删除成功");
      fetchData();
    } finally {
      loading.value = false;
    }
  });
};
// 关闭弹窗
const handleCloseDialog = () => {
  dialog.visible = false;
};
function resetForm() {
  productFormRef.value?.resetFields();
  // productFormRef.value.clearValidate();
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
