<template>
  <div class="app-container">
    <el-card shadow="hover" class="data-table">
      <div class="data-table__toolbar">
        <div class="flex-y-center" style="font-size: 14px">边端设备型号列表</div>
        <div class="data-table__toolbar--tools flex-items-center">
          <el-input
            v-model="queryParams.keyword"
            placeholder="请输入关键字进行查询"
            maxlength="256"
            clearable
            class="mr-12px"
            @keyup.enter.prevent="handleQuery"
          />
          <el-button icon="search" size="small" plain type="primary" @click="handleQuery">
            搜索
          </el-button>
          <el-button size="small" icon="plus" plain type="primary" @click="handleOpenDialog()">
            新增
          </el-button>
          <el-button
            :disabled="!ids.length"
            icon="delete"
            size="small"
            type="danger"
            plain
            @click="handleDelete()"
          >
            删除
          </el-button>
        </div>
      </div>

      <el-table
        v-loading="loading"
        :data="deviceTypeList"
        highlight-current-row
        stripe
        :border="true"
        class="data-table__content"
        :max-height="tableMaxHeight"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="设备型号" prop="deviceTypeName" />
        <el-table-column label="设备型号标识" prop="deviceTypeMark" />
        <el-table-column label="设备型号别名" prop="deviceTypeAlias" />
        <el-table-column label="设备型号描述" prop="deviceTypeDesc" />
        <el-table-column fixed="right" label="操作" align="center" width="240px">
          <template #default="{ row }">
            <el-button
              type="primary"
              size="small"
              link
              icon="files"
              @click="handleUpgradeManage(row)"
            >
              升级包管理
            </el-button>
            <el-button
              v-hasPerm="'deviceManage:deviceType:edit'"
              type="primary"
              size="small"
              link
              icon="edit"
              @click="handleOpenDialog(row)"
            >
              编辑
            </el-button>
            <el-button
              v-hasPerm="'deviceManage:deviceType:delete'"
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
      width="30%"
      draggable
      :close-on-click-modal="false"
      @close="handleCloseDialog"
      @closed="resetForm"
    >
      <ElForm ref="deviceTypeFormRef" :model="formData" :rules="rules" label-width="120px">
        <el-form-item label="设备型号" prop="deviceTypeName">
          <el-input
            v-model="formData.deviceTypeName"
            placeholder="请输入设备型号"
            maxlength="64"
            clearable
          />
        </el-form-item>
        <el-form-item label="设备型号标识" prop="deviceTypeMark">
          <el-input
            v-model="formData.deviceTypeMark"
            :disabled="dialog.isEdit"
            placeholder="请输入设备型号标识"
            maxlength="32"
            clearable
          />
        </el-form-item>
        <el-form-item label="设备型号别名" prop="deviceTypeAlias">
          <el-input
            v-model="formData.deviceTypeAlias"
            placeholder="请输入设备型号别名"
            maxlength="32"
            clearable
          />
        </el-form-item>
        <el-form-item label="设备型号描述" prop="deviceTypeDesc">
          <el-input
            v-model="formData.deviceTypeDesc"
            placeholder="请输入设备型号描述"
            maxlength="64"
            clearable
          />
        </el-form-item>
      </ElForm>

      <template #footer>
        <div class="dialog-footer">
          <el-button size="small" @click="handleCloseDialog">取 消</el-button>
          <el-button
            type="primary"
            :loading="submitting"
            :disabled="submitting"
            size="small"
            @click="handleSubmit"
          >
            确 定
          </el-button>
        </div>
      </template>
    </el-dialog>
    <!-- 升级包管理弹窗 -->
    <el-dialog
      v-model="upgradeDialog.visible"
      title="升级包管理"
      width="65%"
      :close-on-click-modal="false"
      destroy-on-close
      draggable
    >
      <UpgradePackageManager :device-type="upgradeDialog.deviceType" />
    </el-dialog>
  </div>
</template>
<script setup lang="ts">
defineOptions({
  name: "DeviceType",
  inheritAttrs: false,
});
import TypeAPI, { DeviceTypeForm, DeviceTypePageQuery } from "@/api/device/type.api";
import UpgradePackageManager from "@/views/deviceManage/deviceType/components/UpgradePackageManager.vue";
import { ElForm } from "element-plus";
import { showNotification } from "@/utils/notification";
const deviceTypeFormRef = ref<InstanceType<typeof ElForm>>();
const loading = ref(false);
const submitting = ref(false);
const ids = ref<(number | string)[]>([]);
const total = ref(0);
// 设备型号表单
const formData = reactive<DeviceTypeForm>({
  id: undefined,
  deviceTypeName: "",
  deviceTypeMark: "",
  deviceTypeAlias: "",
  deviceTypeDesc: "",
});
const queryParams = reactive<DeviceTypePageQuery>({
  page: 1,
  pageSize: 10,
  keyword: "",
});
// 弹窗
const dialog = reactive({
  title: "",
  visible: false,
  isEdit: false,
});
const rules = reactive({
  deviceTypeName: [{ required: true, message: "设备型号不能为空", trigger: "blur" }],
  deviceTypeMark: [
    { required: true, message: "设备型号标识不能为空", trigger: "blur" },
    { min: 1, max: 4, message: "设备型号标识长度为1-4位", trigger: "blur" },
    {
      pattern: /^[a-zA-Z0-9]{1,4}$/,
      message: "设备型号标识必须是1-4位英文字母或数字",
      trigger: "blur",
    },
  ],
});
const deviceTypeList = ref<DeviceTypeForm[]>([]);
// 获取数据
const fetchData = async () => {
  loading.value = true;
  try {
    const res = await TypeAPI.list({
      page: queryParams.page,
      pageSize: queryParams.pageSize,
      keyword: queryParams.keyword,
    });
    deviceTypeList.value = res.list || [];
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
const handleSelectionChange = (selection: DeviceTypeForm[]) => {
  ids.value = selection.map((item) => item.id as number | string);
};
// 打开弹窗
const handleOpenDialog = (row?: DeviceTypeForm) => {
  dialog.visible = true;
  dialog.isEdit = !!row;
  dialog.title = row ? "修改边端设备型号" : "新建边端设备型号";
  Object.assign(formData, {
    id: row?.id ?? undefined,
    deviceTypeName: row?.deviceTypeName ?? "",
    deviceTypeMark: row?.deviceTypeMark ?? "",
    deviceTypeAlias: row?.deviceTypeAlias ?? "",
    deviceTypeDesc: row?.deviceTypeDesc ?? "",
  });
};

const handleSubmit = async () => {
  if (!deviceTypeFormRef.value) return;
  submitting.value = true;
  try {
    await deviceTypeFormRef.value?.validate();
    if (dialog.isEdit && formData.id) {
      await TypeAPI.update(formData);
      showNotification("修改成功", { type: "success" });
    } else {
      await TypeAPI.create(formData);
      showNotification("新增成功", { type: "success" });
    }
    handleCloseDialog();
    fetchData();
  } catch {
    return;
  } finally {
    submitting.value = false;
  }
};
const handleDelete = (id?: number | string) => {
  ElMessageBox.confirm("确认删除已选中的数据项?", "警告", {
    type: "warning",
  })
    .then(async () => {
      const deleteIds = id ? [id] : ids.value;
      await TypeAPI.delete({ ids: deleteIds });
      showNotification("删除成功", { type: "success" });
      fetchData();
    })
    .catch(() => {});
};
// 关闭弹窗
const handleCloseDialog = () => {
  dialog.visible = false;
};
const resetForm = () => {
  deviceTypeFormRef.value?.resetFields();
  deviceTypeFormRef.value?.clearValidate();
};
const upgradeDialog = reactive({
  visible: false,
  deviceType: null as DeviceTypeForm | null,
});
const handleUpgradeManage = (row: DeviceTypeForm) => {
  upgradeDialog.deviceType = row;
  upgradeDialog.visible = true;
};
// 表格最大高度（根据屏幕大小动态计算）
const tableMaxHeight = ref<number>(600);
// 计算表格最大高度
function calculateTableMaxHeight() {
  // 视口高度
  const viewportHeight = window.innerHeight;
  // 顶部导航栏高度（50px）
  const navbarHeight = 50;
  // app-container 的 padding（13px * 2 = 26px）
  const containerPadding = 26;
  // 卡片内边距（约 20px * 2 = 40px）
  const cardPadding = 40;
  // 工具栏高度（约 60px）
  const toolbarHeight = 60;
  // 分页器高度（约 60px）
  const paginationHeight = 65;
  // 预留一些边距（30px）
  const margin = 40;

  // 计算可用高度
  const availableHeight =
    viewportHeight -
    navbarHeight -
    containerPadding -
    cardPadding -
    toolbarHeight -
    paginationHeight -
    margin;

  // 设置最小高度为 300px，最大高度不超过计算值
  tableMaxHeight.value = Math.max(400, availableHeight);
}
onMounted(() => {
  // 初始化计算表格高度
  calculateTableMaxHeight();
  // 监听窗口大小变化
  window.addEventListener("resize", calculateTableMaxHeight);
  handleQuery();
});
onUnmounted(() => {
  // 移除窗口大小变化监听
  window.removeEventListener("resize", calculateTableMaxHeight);
});
</script>

<style scoped lang="scss">
.app-container {
  display: flex;
  flex-direction: column;
}
</style>
