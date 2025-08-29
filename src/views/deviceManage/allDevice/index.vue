<template>
  <div class="app-container">
    <div class="flex flex-col">
      <!--      <div class="font-600 text-32px mb-4">设备</div>-->
      <div class="top-content flex gap-16px mb-16px">
        <!--        <div style="width: 300px; border-right: 1px solid #e4e7ed">-->
        <!--          <el-form ref="queryFormRef" :model="queryParams" :inline="true">-->
        <!--            <el-form-item prop="keywords">-->
        <!--              <el-select-->
        <!--                v-model="queryParams.productId"-->
        <!--                placeholder="全部产品"-->
        <!--                filterable-->
        <!--                clearable-->
        <!--                style="width: 220px"-->
        <!--                @change="handleQuery"-->
        <!--              >-->
        <!--                <el-option-->
        <!--                  v-for="item in productList"-->
        <!--                  :key="item.productKey"-->
        <!--                  :label="item.productDesc"-->
        <!--                  :value="item.id ?? ''"-->
        <!--                />-->
        <!--              </el-select>-->
        <!--            </el-form-item>-->
        <!--          </el-form>-->
        <!--        </div>-->

        <div class="color-[#a5a5a5] text-12px flex-1 flex item">
          <div class="icon-wrapper flex-center p-12px">
            <div class="i-svg:common-monitor w-full h-full"></div>
          </div>

          <div class="flex-col ml-32px">
            <span class="text-color">设备总数</span>
            <div class="text-32px font-700 color-[#3a3636] text-color">
              {{ deviceOverView.total }}
            </div>
          </div>
        </div>
        <div class="color-[#a5a5a5] text-12px flex-1 flex item">
          <div class="icon-wrapper flex-center p-12px">
            <div class="i-svg:common-unlock w-full h-full"></div>
          </div>

          <div class="flex-col ml-32px">
            <span class="text-color">激活设备</span>
            <div class="text-32px font-700 color-[#3a3636] text-color">
              {{ deviceOverView.activated }}
            </div>
          </div>
        </div>
        <div class="color-[#a5a5a5] text-12px flex-1 flex item">
          <div class="icon-wrapper icon-wrapper-2 flex-center p-12px">
            <div class="i-svg:common-circle-check w-full h-full"></div>
          </div>

          <div class="flex-col ml-32px">
            <span class="text-color">当前在线</span>
            <div class="text-32px font-700 color-[#3a3636] text-color">
              {{ deviceOverView.online }}
            </div>
          </div>
        </div>
      </div>
    </div>
    <!--底下的设备管理列表-->
    <!--    <div class="bottom-container bg-white">-->
    <!--      <el-tabs type="border-card">-->
    <!--        <el-tab-pane label="设备列表">-->
    <el-card class="bg-white bottom-container data-table">
      <div class="data-table__toolbar">
        <div class="data-table__toolbar--actions">
          <div class="deviceList">设备列表</div>
        </div>
        <div class="data-table__toolbar--tools">
          <el-form-item prop="searchField">
            <el-select
              v-model="queryParams.searchField"
              placeholder="选择字段"
              style="width: 220px"
              @change="handleFieldChange"
            >
              <el-option
                v-for="col in tableColumns"
                :key="col.prop"
                :label="col.label"
                :value="col.prop"
              />
            </el-select>
          </el-form-item>
          <el-form-item class="mr-10px">
            <el-select
              v-if="queryParams.searchField === 'productId'"
              v-model="queryParams.productId"
              placeholder="全部产品"
              filterable
              clearable
              style="width: 220px"
            >
              <el-option
                v-for="item in productList"
                :key="item.productKey"
                :label="item.productDesc"
                :value="item.id ?? ''"
              />
            </el-select>
            <el-input
              v-else
              v-model="queryParams.keywords"
              suffix-icon="search"
              :placeholder="`请输入${getFieldLabel(queryParams.searchField ?? '')}`"
              style="width: 220px"
              clearable
              @keyup.enter="handleQuery"
            />
          </el-form-item>

          <el-button type="default" icon="search" @click="handleQuery">搜索</el-button>
          <!--          <el-button icon="refresh" @click="handleResetQuery">重置</el-button>-->
          <el-button type="default" icon="plus" @click="handleOpenDialog(undefined, false)">
            新建
          </el-button>
          <el-button
            type="default"
            :disabled="ids.length === 0"
            icon="delete"
            @click="handleDelete()"
          >
            删除
          </el-button>
          <el-button @click="handleOpenImportDialog">
            <div class="i-svg:common-import" style="margin-right: 4px"></div>
            导入
          </el-button>

          <!--          <el-button icon="download" @click="handleOpenImportDialog">-->
          <!--            </el-button>-->
        </div>
      </div>

      <el-table
        ref="dataTableRef"
        v-loading="loading"
        :data="deviceList"
        highlight-current-row
        stripe
        border
        class="data-table__content"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" />
        <!--        <el-table-column label="设备名称" prop="deviceName" width="auto" />-->
        <el-table-column label="设备描述" prop="deviceDesc" width="auto" />
        <el-table-column label="设备密钥" prop="deviceSecret" width="auto">
          <template #default="scope">
            <div class="secret-container flex items-center">
              <div v-if="!showSecretKeys[scope.row.id]" class="mr4">
                {{ maskSecretKey(scope.row.deviceSecret) }}
              </div>
              <div v-else class="mr4">{{ scope.row.deviceSecret }}</div>
              <el-icon style="cursor: pointer" @click="toggleSecret(scope.row.id)">
                <component :is="showSecretKeys[scope.row.id] ? 'View' : 'Hide'" />
              </el-icon>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="设备所属产品" prop="productDesc" width="auto" />
        <el-table-column label="设备状态" prop="status" width="auto">
          <template #default="{ row }">
            <div
              v-if="row.status === 0"
              class="color-[#FEAE22] border border-solid border-1 border-[#FFDCA0] p-7px pt-0px pb-0px rounded-4px inline-block text-12px h-22px leading-22px"
            >
              <!--              <span class="inline-block w-2 h-2  rounded-full mr-1"></span>-->
              未激活
            </div>
            <div
              v-else-if="row.status === 1"
              class="color-[#909399] border border-solid border-1 border-[#E4E7ED] p-7px pt-0px pb-0px rounded-4px inline-block text-12px h-22px leading-22px"
            >
              <!--              <span class="inline-block w-2 h-2  rounded-full mr-1"></span>-->
              离线
            </div>
            <div
              v-else-if="row.status === 2"
              class="color-[#67C23A] border-[#B3E09C] border border-solid border-1 p-7px pt-0px pb-0px rounded-4px inline-block text-12px h-22px leading-22px"
            >
              <!--              <span class="inline-block w-2 h-2 rounded-full mr-1"></span>-->
              在线
            </div>
          </template>
        </el-table-column>
        <el-table-column label="最后上线时间" prop="lastOnlineTime" width="auto" sortable />
        <el-table-column fixed="right" label="操作" width="auto">
          <template #default="scope">
            <el-button
              type="primary"
              size="small"
              link
              icon="edit"
              @click="handleOpenDeviceDetail(scope.row)"
            >
              查看
            </el-button>
            <el-button
              type="primary"
              size="small"
              link
              icon="edit"
              @click="handleOpenDialog(scope.row, true)"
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
    <!--        </el-tab-pane>-->
    <!--      </el-tabs>-->
    <!--    </div>-->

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
        <!--        <el-form-item label="设备名称" prop="deviceName" label-width="120">-->
        <!--          <el-input v-model="formData.deviceName" placeholder="请输入设备名称" clearable />-->
        <!--        </el-form-item>-->

        <el-form-item label="设备描述" prop="deviceDesc" label-width="120">
          <el-input v-model="formData.deviceDesc" placeholder="请输入设备描述" clearable />
        </el-form-item>
        <el-form-item label="设备密钥" prop="deviceSecret" label-width="120">
          <el-input v-model="formData.deviceSecret" placeholder="请输入设备密钥" clearable />
        </el-form-item>
        <el-form-item label="机器码" prop="machineCode" label-width="120">
          <el-input v-model="formData.machineCode" placeholder="请输入设备机器码" clearable />
        </el-form-item>
        <el-form-item
          v-if="isEditTag === false"
          label="设备所属产品"
          prop="productId"
          label-width="120"
        >
          <el-select
            v-model="formData.productId"
            placeholder="请选择设备所属产品"
            filterable
            clearable
            style="width: 100%"
            @change="handleQuery"
          >
            <el-option
              v-for="item in productList"
              :key="item.productId"
              :label="item.productDesc"
              :value="item.id ?? ''"
            />
          </el-select>
        </el-form-item>
        <!--        <el-form-item v-if="isEditTag === false" label="设备状态" prop="status" label-width="120">-->
        <!--          <el-radio-group v-model="formData.status">-->
        <!--            <el-radio :value="0">未激活</el-radio>-->
        <!--            <el-radio :value="1">离线</el-radio>-->
        <!--            <el-radio :value="2">在线</el-radio>-->
        <!--          </el-radio-group>-->
        <!--        </el-form-item>-->
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="handleCloseDialog">取 消</el-button>
          <el-button type="primary" @click="handleSubmit">确 定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
  <!-- 用户导入 -->
  <DeviceImport
    v-model="importDialogVisible"
    :product-list="productList"
    :product-id="queryParams.productId"
    @import-success="handleQuery()"
  />

  <!-- 设备详情弹窗 -->
  <DeviceDetail v-model:visible="deviceDetailVisible" :device-info="currentDeviceInfo" />
</template>
<script setup lang="ts">
import DeviceImport from "@/views/deviceManage/allDevice/components/deviceImport.vue";
import DeviceDetail from "@/views/deviceManage/allDevice/components/deviceDetail.vue";
import deviceApi, { DeviceForm, DevicePageQuery } from "@/api/device/device.api";
import productApi from "@/api/device/product.api";
import { requiredRule } from "@/utils/formRules";

defineOptions({
  name: "Device",
  inheritAttrs: false,
});

// 密钥显示状态
const showSecretKeys = reactive<{ [key: number]: boolean }>({});

// 切换密钥显示
function toggleSecret(id: number) {
  showSecretKeys[id] = !showSecretKeys[id];
}

// 密钥脱敏
function maskSecretKey(secret: string) {
  if (!secret) return "";
  if (secret.length <= 4) return "****";
  return secret.slice(0, 2) + "****" + secret.slice(-2);
}

const route = useRoute();

const queryFormRef = ref();
const productFormRef = ref();

const loading = ref(false);
const ids = ref<number[]>([]);
const total = ref(0);
// 导入弹窗显示状态
const importDialogVisible = ref(false);
const deviceDetailVisible = ref(false);
const currentDeviceInfo = ref<DeviceForm>({});

const deviceList = ref<Array<DeviceForm>>();
const productList = ref();

// 弹窗
const dialog = reactive({
  title: "",
  visible: false,
});
const deviceOverView = reactive({
  online: 0,
  total: 0,
  activated: 0,
});

// 产品表单
const formData = reactive<DeviceForm>({
  id: undefined,
  deviceName: "",
  deviceDesc: "",
  deviceSecret: "",
  productId: undefined,
  productKey: "",
  productDesc: "",
  status: 0,
  lastOnlineTime: "",
});

const rules = reactive({
  // deviceName: [{ required: true, message: "请输入设备名称", trigger: "blur" }],
  productId: [{ required: true, message: "请选择所属产品", trigger: "blur" }],
  // status: [{ required: true, message: "请选择设备状态", trigger: "blur" }],
  deviceDesc: requiredRule("设备描述不能为空"),
  deviceSecret: requiredRule("设备密钥不能为空"),
  machineCode: requiredRule("机器码不能为空"),
});

const queryParams = reactive<DevicePageQuery & { searchField?: string }>({
  page: 1,
  pageSize: 10,
  searchField: "deviceDesc",
  keywords: "",
  productKeywords: undefined,
  productId: undefined,
});
const tableColumns = [
  // { prop: "deviceName", label: "设备名称" },
  { prop: "deviceDesc", label: "设备描述" },
  { prop: "status", label: "设备状态" },
  {
    prop: "productId",
    label: "所属产品",
  },
];

watch(
  () => route.query.productId,
  (newProductId) => {
    if (newProductId) {
      queryParams.productId = Number(newProductId);
    }
  },
  { immediate: true }
);
function getFieldLabel(field: string) {
  const col = tableColumns.find((c) => c.prop === field);
  return col ? col.label : "";
}
// 3. 字段切换事件
function handleFieldChange() {
  queryParams.keywords = "";
}
// 获取数据
function fetchData() {
  loading.value = true;
  const data: any = {
    page: queryParams.page,
    pageSize: queryParams.pageSize,
    productId: queryParams?.productId,
  };

  if (queryParams.searchField === "deviceName") {
    data.deviceName = queryParams.keywords?.trim() || "";
  } else if (queryParams.searchField === "status") {
    data.status = queryParams.keywords?.trim() || "";
  } else if (queryParams.searchField === "deviceDesc") {
    data.deviceDesc = queryParams.keywords?.trim() || "";
  }
  deviceApi.get(data).then((res) => {
    loading.value = false;
    deviceList.value = res.list;
    total.value = res.total;
  });
  deviceApi.overview().then((res) => {
    console.log(res, "res");
    Object.assign(deviceOverView, res);
  });
  productApi
    .get({
      page: 1,
    })
    .then((res) => {
      loading.value = false;
      productList.value = res.list;
    });
}

//查看设备详情弹窗
function handleOpenDeviceDetail(row?: DeviceForm) {
  deviceDetailVisible.value = true;
  currentDeviceInfo.value = row || {};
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
const isEditTag = ref<boolean>();
// 打开弹窗
function handleOpenDialog(row?: DeviceForm, isEdit?: boolean) {
  isEditTag.value = isEdit;
  if (isEdit) {
    dialog.title = "修改设备";
    Object.assign(formData, row);
  } else {
    dialog.title = "新建设备";
    formData.id = undefined;
    formData.deviceName = "";
    formData.deviceDesc = "";
    formData.productId = undefined;
    formData.productKey = "";
    formData.productDesc = "";
    formData.status = 0;
    formData.lastOnlineTime = "";
    formData.deviceSecret = "";
    formData.machineCode = "";
  }
  dialog.visible = true;
}

function handleSubmit() {
  productFormRef.value.validate((valid: any) => {
    if (valid) {
      loading.value = true;
      if (dialog.title.includes("修改")) {
        deviceApi
          .update(formData)
          .then(() => {
            ElMessage.success("修改成功");
            handleCloseDialog();
            handleResetQuery();
          })
          .finally(() => (loading.value = false));
      } else {
        deviceApi
          .create({
            // deviceName: formData.deviceName,
            deviceDesc: formData.deviceDesc,
            productId: formData.productId,
            // status: formData.status,
            deviceSecret: formData.deviceSecret,
            machineCode: formData.machineCode,
          })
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
function handleDelete(id?: any) {
  ElMessageBox.confirm("确认删除已选中的数据项?", "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  }).then(
    () => {
      loading.value = true;
      // 如果传入 id，则删除单个，否则删除多选
      const deleteIds = id !== undefined ? [id] : ids.value;
      deviceApi
        .delete({ ids: deleteIds })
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
.app-container,
.flex-col {
  display: flex;
  flex-direction: column;
}

.top-content {
  .item {
    display: flex;
    align-items: center;
    height: 94px;
    padding-left: 16px;
    background-color: var(--menu-background);
  }
}
.bottom-container {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  padding: 20px;
}
.icon-wrapper {
  width: 56px;
  height: 56px;
  background-color: var(--el-color-primary-light-9);
  border-radius: 4px;
}
.icon-wrapper-2 {
  background-color: var(--el-color-success-light-9);
}
.text-color {
  color: var(--el-text-color-primary);
}
</style>
