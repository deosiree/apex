<template>
  <div class="app-container">
    <div class="flex flex-col">
      <div class="top-content flex gap-16px mb-16px">
        <div class="color-[#a5a5a5] text-12px flex-1 flex item">
          <div class="icon-wrapper flex-center p-12px">
            <div class="i-svg:common-monitor-blue w-full h-full"></div>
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

    <el-card class="bg-white bottom-container data-table" shadow="hover">
      <div class="data-table__toolbar">
        <div class="data-table__toolbar--actions">
          <div class="deviceList">设备列表</div>
        </div>
        <div class="data-table__toolbar--tools">
          <div class="search-fields">
            <el-select
              v-model="queryParams.searchField"
              placeholder="选择字段"
              class="search-select"
              clearable
              @change="handleFieldChange"
            >
              <el-option
                v-for="col in tableColumns"
                :key="col.prop"
                :label="col.label"
                :value="col.prop"
              />
            </el-select>
            <el-select
              v-if="queryParams.searchField === 'productId'"
              v-model="queryParams.keywords"
              placeholder="请选择产品"
              filterable
              clearable
              class="search-select"
            >
              <el-option
                v-for="item in productList"
                :key="item.productKey"
                :label="item.productDesc"
                :value="item.id ?? ''"
              />
            </el-select>
            <el-select
              v-if="queryParams.searchField === 'status'"
              v-model="queryParams.keywords"
              filterable
              clearable
              class="search-select"
            >
              <el-option
                v-for="(item, index) in statusList"
                :key="index"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
            <el-input
              v-if="queryParams.searchField === 'deviceDesc'"
              v-model="queryParams.keywords"
              suffix-icon="search"
              :placeholder="`请输入${getFieldLabel(queryParams.searchField ?? '')}`"
              class="search-input mr-12px"
              clearable
              @keyup.enter="handleQuery"
            />
          </div>

          <div class="action-buttons">
            <el-button type="default" icon="search" @click="handleQuery">搜索</el-button>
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
          </div>
        </div>
      </div>

      <el-table
        ref="dataTableRef"
        v-loading="loading"
        :data="deviceList"
        highlight-current-row
        stripe
        border
        class="data-table__content deviceManage"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="设备标识" prop="deviceKey" width="auto" />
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
        <el-table-column
          label="设备所属产品"
          prop="productDesc"
          width="auto"
          :filters="productFilters"
          :filter-method="filterHandler"
        />
        <el-table-column label="所属租户" prop="tenantName" width="auto" />
        <el-table-column label="版本" prop="version" width="auto" />
        <el-table-column
          label="设备状态"
          prop="status"
          width="auto"
          :filters="[
            { text: '未激活', value: '1' },
            { text: '离线', value: '2' },
            { text: '在线', value: '3' },
          ]"
          :filter-method="filterHandler"
        >
          <template #default="{ row }">
            <el-tag
              :type="
                row.status === 1
                  ? 'warning'
                  : row.status === 2
                    ? 'danger'
                    : row.status === 3
                      ? 'success'
                      : 'info'
              "
            >
              {{
                row.status === 1
                  ? "未激活"
                  : row.status === 2
                    ? "离线"
                    : row.status === 3
                      ? "在线"
                      : "未知状态"
              }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="最后上线时间" prop="lastOnlineTime" sortable />
        <el-table-column fixed="right" label="操作" min-width="180" width="auto">
          <template #default="scope">
            <el-button
              v-hasPerm="'deviceManage:device:detail'"
              type="primary"
              size="small"
              link
              @click="handleOpenDeviceDetail(scope.row)"
            >
              <div class="i-svg:look-detail" style="margin-right: 4px"></div>
              查看
            </el-button>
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
              v-if="scope.row.status === 1"
              v-hasPerm="'deviceManage:product:edit'"
              type="primary"
              size="small"
              link
              icon="pointer"
              @click="handleActivate(scope.row)"
            >
              激活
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
            <!--            <el-button type="primary" size="small" link @click="handleBindResource(scope.row.id)">-->
            <!--              <div class="i-svg:binding" style="margin-right: 4px"></div>-->
            <!--              绑定数据资源-->
            <!--            </el-button>-->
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

  <!-- 绑定数据资源弹窗 -->
  <BindResourceDialog
    v-model:visible="bindResourceDialogVisible"
    :device-id="currentDeviceId"
    @submit="handleBindResourceSubmit"
  />
  <!-- 激活弹窗 -->
  <ActivateDialog
    :visible="activateDialogVisible"
    :device-info="currentDeviceInfo"
    @update:visible="(val) => (activateDialogVisible = val)"
    @confirm="fetchData"
  />
</template>
<script setup lang="ts">
import DeviceImport from "@/views/deviceManage/allDevice/components/deviceImport.vue";
import DeviceDetail from "@/views/deviceManage/allDevice/components/deviceDetail.vue";
import BindResourceDialog from "@/views/deviceManage/allDevice/components/BindResourceDialog.vue";
import ActivateDialog from "@/views/deviceManage/allDevice/components/ActivateDialog.vue";
import deviceApi, { DeviceForm, DevicePageQuery } from "@/api/device/device.api";
import productApi from "@/api/device/product.api";
import { requiredRule } from "@/utils/formRules";
import { Device_STATUS } from "@/constants";
import { TableColumnCtx } from "element-plus";

defineOptions({
  name: "Device",
  inheritAttrs: false,
});

/**
 * 设备密钥显示状态映射
 * key: 设备ID，value: 是否显示明文密钥
 */
const showSecretKeys = reactive<{ [key: number]: boolean }>({});

/**
 * 切换某设备密钥的显示/隐藏
 * @param id 设备ID
 */
function toggleSecret(id: number) {
  showSecretKeys[id] = !showSecretKeys[id];
}

/**
 * 设备密钥脱敏显示
 * - 长度<=4 时用 **** 替代
 * - 其他情况保留前后各2位
 * @param secret 原始密钥
 * @returns 脱敏后的密钥
 */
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
const bindResourceDialogVisible = ref(false);
const currentDeviceId = ref<string | number>("");
const currentDeviceInfo = ref<DeviceForm>({});

const deviceList = ref<Array<DeviceForm>>();
const productList = ref();
const productFilters = computed(() => {
  const list = productList.value || [];
  return list.map((p: any) => ({ text: p.productDesc, value: p.productDesc }));
});

/**
 * 新建/编辑设备弹窗状态
 */
const dialog = reactive({
  title: "",
  visible: false,
});
const deviceOverView = reactive({
  online: 0,
  total: 0,
  activated: 0,
});

const statusList = ref(Device_STATUS);

/**
 * 设备表单模型
 */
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
  { prop: "deviceDesc", label: "设备描述" },
  { prop: "status", label: "设备状态" },
  {
    prop: "productId",
    label: "所属产品",
  },
];

/**
 * 路由入参监听：支持通过产品跳转带入 productId
 */
watch(
  () => route.query.productId,
  (newProductId) => {
    if (newProductId) {
      queryParams.productId = Number(newProductId);
    }
  },
  { immediate: true }
);
/**
 * 根据列 prop 获取显示标签
 */
function getFieldLabel(field: string) {
  const col = tableColumns.find((c) => c.prop === field);
  return col ? col.label : "";
}
/**
 * 切换搜索字段时清空关键字
 */
function handleFieldChange() {
  queryParams.keywords = "";
}
/**
 * 拉取设备列表与概览数据
 * - 根据 queryParams 组装查询条件
 * - 支持产品、状态、设备描述筛选
 */
function fetchData() {
  loading.value = true;
  const data: any = {
    page: queryParams.page,
    pageSize: queryParams.pageSize,
    productId: queryParams?.productId,
  };

  // 清空可能的旧筛选字段后再赋值
  data.productId = null;
  data.status = 0;
  data.deviceDesc = "";
  if (queryParams.searchField === "productId") {
    data.productId = Number(queryParams.keywords);
  } else if (queryParams.searchField === "status") {
    data.status = Number(queryParams.keywords) || 0;
  } else if (queryParams.searchField === "deviceDesc") {
    data.deviceDesc = queryParams.keywords?.trim() || "";
  }
  deviceApi.get(data).then((res) => {
    loading.value = false;
    deviceList.value = res.list;
    total.value = Number(res.total);
  });
  deviceApi.overview().then((res) => {
    Object.assign(deviceOverView, res);
  });
}

/**
 * 打开设备详情弹窗
 */
function handleOpenDeviceDetail(row?: DeviceForm) {
  deviceDetailVisible.value = true;
  currentDeviceInfo.value = row || {};
}

/**
 * 查询：重置页码后获取数据
 */
function handleQuery() {
  queryParams.page = 1;
  fetchData();
}

/**
 * 重置查询条件并刷新
 */
function handleResetQuery() {
  queryFormRef.value.resetFields();
  queryParams.page = 1;
  fetchData();
}
/**
 * 打开导入设备数据弹窗
 */
function handleOpenImportDialog() {
  importDialogVisible.value = true;
}

/**
 * 打开绑定数据资源弹窗
 */
// function handleBindResource(deviceId: string | number) {
//   currentDeviceId.value = deviceId;
//   bindResourceDialogVisible.value = true;
// }

/**
 * 处理绑定资源提交
 */
function handleBindResourceSubmit(data: any) {
  console.log("绑定资源数据:", data);
  console.log("设备ID:", currentDeviceId.value);
  // 这里可以调用API进行绑定操作
}
/**
 * 表格多选变化
 */
function handleSelectionChange(selection: any) {
  ids.value = selection.map((item: any) => item.id);
}
const isEditTag = ref<boolean>();
/**
 * 打开新建/编辑设备弹窗
 * @param row 当前行数据（编辑）
 * @param isEdit 是否编辑模式
 */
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

/**
 * 新建/编辑提交
 */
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
            deviceDesc: formData.deviceDesc,
            productId: formData.productId,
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

/**
 * 关闭弹窗
 */
function handleCloseDialog() {
  dialog.visible = false;
}
/**
 * 弹窗关闭后清理表单校验状态
 */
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
/**
 * 列过滤方法
 * @param value 选中的筛选值（字符串）
 * @param row 当前行数据
 * @param column 列定义
 */
const filterHandler = (value: string, row: DeviceForm, column: TableColumnCtx<DeviceForm>) => {
  const property = column.property as keyof DeviceForm | undefined;
  if (!property) return true;
  const cell = row[property];
  if (typeof cell === "number") return cell === Number(value);
  return String(cell ?? "") === String(value);
};
/**
 * 激活
 */
const activateDialogVisible = ref(false);
const handleActivate = (row: DeviceForm) => {
  activateDialogVisible.value = true;
  currentDeviceInfo.value = row || {};
};

onMounted(() => {
  handleQuery();
  productApi
    .get({
      page: 1,
    })
    .then((res) => {
      loading.value = false;
      productList.value = res.list;
    });
});
</script>

<style scoped lang="scss">
:deep(.deviceManage .el-table__column-filter-trigger .el-icon:before) {
  font-family: "iconfont", sans-serif;
  content: "\ea20";
}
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

/* 工具栏响应式布局，避免拥挤时变形 */
.data-table__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
}

.data-table__toolbar--tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}

.search-fields {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.search-select {
  width: 220px;
  min-width: 160px;
}

.search-input {
  width: 220px;
  min-width: 160px;
}

.search-buttons {
  display: flex;
  gap: 8px;
  align-items: center;
}

.action-buttons {
  display: flex;
  align-items: center;
}

@media (max-width: 1200px) {
  .data-table__toolbar {
    flex-direction: column;
    align-items: stretch;
  }
  .data-table__toolbar--tools {
    justify-content: space-between;
  }
  .search-fields {
    flex: 1;
  }
}

@media (max-width: 768px) {
  .data-table__toolbar--tools {
    flex-direction: column;
    align-items: stretch;
  }
  .search-fields {
    flex-direction: column;
    align-items: stretch;
  }
  .search-select,
  .search-input {
    width: 100%;
    min-width: auto;
  }
}
</style>
