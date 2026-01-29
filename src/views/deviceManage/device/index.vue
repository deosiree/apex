<template>
  <div class="app-container">
    <div class="device-overview">
      <el-row :gutter="20" class="overview-cards">
        <el-col :span="8">
          <el-card shadow="hover" class="h-full">
            <div class="card-content">
              <el-icon :size="48" color="#369FFF"><Monitor /></el-icon>
              <div class="ml-4">
                <div class="stat-title">设备总数</div>
                <div class="stat-value primary-value">
                  {{ formatNumberWithSeparator(deviceOverView.total) }}
                </div>
              </div>
            </div>
          </el-card>
        </el-col>
        <el-col :span="8">
          <el-card shadow="hover" class="h-full">
            <div class="card-content">
              <el-icon :size="48" color="#67C23A"><Unlock /></el-icon>
              <div class="ml-4 card-content-layout">
                <div class="sub-stats">
                  <div class="stat-title">已分配</div>
                  <div class="stat-value online-value">{{ allocated }}</div>
                </div>
                <div class="sub-stats sub-num-content">
                  <div class="sub-stat-item">
                    在&nbsp;&nbsp;&nbsp;&nbsp;线：
                    <strong class="sub-value online-value">
                      {{ formatNumberWithSeparator(deviceOverView.online) }}
                    </strong>
                  </div>
                  <div class="sub-stat-item">
                    未投运：
                    <strong class="sub-value disconnect-value">
                      {{ formatNumberWithSeparator(deviceOverView.activated) }}
                    </strong>
                  </div>

                  <div class="sub-stat-item">
                    离&nbsp;&nbsp;&nbsp;&nbsp;线：
                    <strong class="sub-value offline-value">
                      {{ formatNumberWithSeparator(deviceOverView.offline) }}
                    </strong>
                  </div>
                  <div class="sub-stat-item">
                    禁&nbsp;&nbsp;&nbsp;&nbsp;用：
                    <strong class="sub-value danger-value">
                      {{ formatNumberWithSeparator(deviceOverView.disabled) }}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </el-card>
        </el-col>

        <el-col :span="8">
          <el-card shadow="hover" class="h-full">
            <div class="card-content">
              <el-icon :size="48" color="#a9aeb8"><Box /></el-icon>
              <div class="ml-4">
                <div class="stat-title">未分配</div>
                <div class="stat-value warning-value">
                  {{ formatNumberWithSeparator(deviceOverView.unactivated) }}
                </div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>
    <el-card class="bg-white bottom-container data-table" shadow="hover">
      <div class="data-table__toolbar">
        <div class="data-table__toolbar--actions">
          <div class="deviceList">设备列表</div>
        </div>
        <div class="data-table__toolbar--tools">
          <div class="search-fields">
            <div class="device-status">
              <el-select
                v-model="queryParams.status"
                clearable
                multiple
                collapse-tags
                collapse-tags-tooltip
                placeholder="请选择设备状态"
                @change="fetchData"
                @clear="fetchData"
              >
                <el-option
                  v-for="(item, i) in DEVICE_STATUS_CONFIG"
                  :key="i"
                  :label="item.label"
                  :value="i"
                />
              </el-select>
            </div>
            <el-input
              v-model="queryParams.keyword"
              placeholder="可通过设备名称/设备ID/机器码/设备描述进行查询"
              class="search-input mr-12px"
              maxlength="256"
              style="width: 330px"
              clearable
              @keyup.enter="fetchData"
              @clear="fetchData"
            />
          </div>
          <div class="action-buttons">
            <el-button type="primary" icon="search" plain size="small" @click="fetchData">
              搜索
            </el-button>
            <el-button
              type="primary"
              icon="plus"
              size="small"
              plain
              @click="handleOpenDialog(undefined, false)"
            >
              新建
            </el-button>
            <el-button
              type="danger"
              :disabled="!ids.length"
              icon="delete"
              size="small"
              plain
              @click="handleDelete()"
            >
              删除
            </el-button>
            <!-- 列过滤组件 -->
            <ColumnFilter v-model="selectedColumns" :columns="tableColumns" />
            <el-dropdown size="small" class="ml-12px">
              <el-button size="small" type="primary" plain>
                更多操作
                <el-icon class="el-icon--right"><arrow-down /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item>
                    <el-button
                      style="width: 100%"
                      type="primary"
                      size="small"
                      plain
                      @click="handleOpenImportDialog"
                    >
                      <div class="i-svg:common-import mr-6px w-[14px] h-[14px]"></div>
                      导入
                    </el-button>
                  </el-dropdown-item>
                  <el-dropdown-item>
                    <el-button
                      style="width: 100%"
                      type="primary"
                      size="small"
                      :loading="exportLoading"
                      plain
                      @click="handleOpenExportDialog"
                    >
                      <div class="i-svg:common-export mr-6px w-[14px] h-[14px]"></div>
                      {{ exportLoading ? "导出中..." : "导出" }}
                    </el-button>
                  </el-dropdown-item>
                  <el-dropdown-item>
                    <el-button
                      :disabled="!ids.length"
                      type="primary"
                      size="small"
                      plain
                      icon="switch"
                      @click="handleMultiToggleActivate('bind')"
                    >
                      分配租户
                    </el-button>
                  </el-dropdown-item>
                  <el-dropdown-item>
                    <el-button
                      :disabled="!ids.length"
                      type="primary"
                      size="small"
                      plain
                      icon="switch"
                      @click="handleMultiToggleActivate('unbind')"
                    >
                      解绑租户
                    </el-button>
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </div>
      </div>
      <div class="table-wrapper">
        <el-table
          ref="dataTableRef"
          v-loading="loading"
          :data="deviceList"
          :row-key="(row) => row.id"
          highlight-current-row
          stripe
          :border="true"
          class="data-table__content deviceManage"
          style="max-height: 100%"
          @selection-change="handleSelectionChange"
          @sort-change="handleSortChange"
        >
          <!-- 动态渲染列 -->
          <template v-for="column in visibleColumns" :key="column.prop">
            <el-table-column
              v-if="column.prop === 'selection'"
              type="selection"
              width="55"
              :align="'center'"
            />
            <el-table-column
              v-else-if="column.prop === 'deviceName'"
              label="设备名称"
              prop="deviceName"
              sortable="custom"
            />
            <el-table-column
              v-else-if="column.prop === 'deviceKey'"
              :label="column.label"
              prop="deviceKey"
            />
            <el-table-column
              v-else-if="column.prop === 'machineCode'"
              :label="column.label"
              prop="machineCode"
              show-overflow-tooltip
            />
            <el-table-column
              v-else-if="column.prop === 'deviceDesc'"
              prop="deviceDesc"
              min-width="150"
            >
              <template #header>
                <div style="display: flex; align-items: center">
                  <span style="margin-right: 5px">设备描述</span>
                  <el-icon :size="14" title="双击编辑">
                    <Edit />
                  </el-icon>
                </div>
              </template>
              <template #default="{ row }">
                <div
                  class="editable-cell"
                  @dblclick="handleEditDeviceDesc(row)"
                  @mouseenter="hoverRowId = row.id"
                  @mouseleave="hoverRowId = null"
                >
                  <span v-if="!row.editing">{{ row.deviceDesc || "-" }}</span>
                  <el-input
                    v-else
                    ref="deviceDescInputRef"
                    v-model="row.editingDeviceDesc"
                    size="small"
                    maxlength="256"
                    placeholder="请输入设备描述"
                    @blur="handleSaveDeviceDesc(row)"
                    @keyup.enter="handleSaveDeviceDesc(row)"
                  />
                  <el-icon
                    v-if="!row.editing && hoverRowId === row.id"
                    class="edit-icon"
                    @click.stop="handleEditDeviceDesc(row)"
                  >
                    <Edit />
                  </el-icon>
                </div>
              </template>
            </el-table-column>

            <el-table-column
              v-else-if="column.prop === 'deviceTypeName'"
              :label="column.label"
              prop="deviceTypeName"
            >
              <template #default="{ row }">
                {{ row.deviceTypeName + (row.version ? `（版本:${row.version}）` : "") }}
              </template>
            </el-table-column>
            <el-table-column
              v-else-if="column.prop === 'tenantName'"
              :label="column.label"
              prop="tenantName"
            />
            <el-table-column
              v-else-if="column.prop === 'status'"
              :label="column.label"
              prop="status"
              width="120"
              sortable="custom"
            >
              <template #default="{ row }">
                <el-tag
                  v-if="DEVICE_STATUS_CONFIG[row.status]"
                  :type="DEVICE_STATUS_CONFIG[row.status].type"
                  size="small"
                >
                  {{ DEVICE_STATUS_CONFIG[row.status].label }}
                </el-tag>
                <el-tag v-else type="info" size="small">未知状态</el-tag>
              </template>
            </el-table-column>
            <el-table-column
              v-else-if="column.prop === 'createTime'"
              :label="column.label"
              prop="createTime"
              sortable="custom"
              width="160"
            >
              <template #default="{ row }">
                <span v-if="row.createTime">{{ row.createTime }}</span>
                <span v-else class="no-data-tag">-</span>
              </template>
            </el-table-column>
            <el-table-column
              v-else-if="column.prop === 'lastOnlineTime'"
              :label="column.label"
              prop="lastOnlineTime"
              width="160"
            >
              <template #default="{ row }">
                <span v-if="row.lastOnlineTime">{{ row.lastOnlineTime }}</span>
                <span v-else class="no-data-tag">-</span>
              </template>
            </el-table-column>
            <el-table-column v-else-if="column.prop === 'address'" label="地区" prop="address" />
            <el-table-column
              v-else-if="column.prop === 'actions'"
              fixed="right"
              label="操作"
              min-width="180"
            >
              <template #default="{ row }">
                <el-button
                  v-hasPerm="'deviceManage:device:detail'"
                  type="primary"
                  size="small"
                  link
                  @click="handleOpenDeviceDetail(row)"
                >
                  <div class="i-svg:look-detail w-[12px] h-[12px]" style="margin-right: 4px"></div>
                  查看
                </el-button>
                <el-button
                  type="primary"
                  size="small"
                  link
                  icon="switch"
                  @click="handleToggleActivate(row)"
                >
                  {{ row.status === DEVICE_STATUS.UNACTIVATED ? "分配租户" : "解绑租户" }}
                </el-button>
                <!-- 暂时隐藏该功能 -->
                <el-button
                  v-if="false && row.status !== DEVICE_STATUS.UNACTIVATED"
                  type="warning"
                  size="small"
                  link
                  icon="removeFilled"
                  @click="handleForbidden(row.id, row.status !== DEVICE_STATUS.DISABLED)"
                >
                  {{ row.status === DEVICE_STATUS.DISABLED ? "启用" : "禁用" }}
                </el-button>

                <el-button
                  v-hasPerm="'deviceManage:device:resource'"
                  type="primary"
                  link
                  size="small"
                  @click="handleOpenProjectResourceDialog(row)"
                >
                  <div class="i-svg:tenant-bind-source mr-[2px] w-[12px] h-[12px]"></div>
                  项目资源绑定
                </el-button>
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
          </template>
        </el-table>
      </div>
      <pagination
        v-if="total > 0"
        v-model:total="total"
        v-model:page="queryParams.page"
        v-model:limit="queryParams.pageSize"
        @pagination="fetchData"
      />
    </el-card>
  </div>
  <!-- 新增/编辑弹窗 -->
  <DeviceDialog
    v-model:visible="dialog.visible"
    :is-edit="isEditTag"
    :form-data="formData"
    :device-type-list="deviceTypeList"
    @submit-success="handleSubmitSuccess"
  />
  <!-- 用户导入 -->
  <DeviceImport
    v-model="importDialogVisible"
    :device-type-list="deviceTypeList"
    :device-type-id="queryParams.deviceTypeId"
    @import-success="fetchData()"
  />

  <!-- 设备详情弹窗 -->
  <DeviceDetail v-model:visible="deviceDetailVisible" :device-info="currentDeviceInfo" />
  <!-- 激活弹窗 -->
  <ActivateDialog
    :visible="activateDialogVisible"
    :device-info="currentDeviceInfo"
    @update:visible="(val) => (activateDialogVisible = val)"
    @confirm="fetchData"
  />

  <!-- 项目资源绑定对话框 -->
  <ProjectResourceBindDialog
    v-model:visible="projectResourceDialog.visible"
    v-model:form-data="projectResourceFormData"
    :bind-info-cache="deviceProjectBindInfoCache"
    :cascader-options="currentProjectCascaderOptions"
    @success="handleProjectResourceBindSuccess"
  />
</template>
<script setup lang="ts">
import DeviceImport from "@/views/deviceManage/device/components/DeviceImportDialog.vue";
import DeviceDetail from "@/views/deviceManage/device/components/DeviceDetailDialog.vue";
import ActivateDialog from "@/views/deviceManage/device/components/ActivateDialog.vue";
import DeviceDialog from "@/views/deviceManage/device/components/DeviceDialog.vue";
import ProjectResourceBindDialog from "@/views/deviceManage/device/components/ProjectResourceBindDialog.vue";
import DeviceAPI, {
  DEVICE_STATUS,
  DeviceForm,
  DevicePageQuery,
  DEVICE_STATUS_CONFIG,
} from "@/api/device/device.api";
import TypeAPI from "@/api/device/type.api";
import { downloadFile } from "@/utils/file";
import ProjectAPI from "@/api/resource/project.api";
import { showNotification } from "@/utils/notification";
import { useFetchAll } from "@/composables/useFetchAll";
const { fetchAll } = useFetchAll();
defineOptions({
  name: "Device",
  inheritAttrs: false,
});

const route = useRoute();
const loading = ref(false);
const ids = ref<number[]>([]);
const total = ref(0);
// 导入弹窗显示状态
const importDialogVisible = ref(false);
const deviceDetailVisible = ref(false);
const currentDeviceInfo = ref<DeviceForm>({});
const deviceList = ref<Array<DeviceForm>>([]);
const deviceTypeList = ref<any[]>([]);
/**
 * 新建/编辑设备弹窗状态
 */
const dialog = reactive({
  visible: false,
});
const isEditTag = ref(false);
const deviceOverView = reactive({
  online: 0,
  total: 0,
  activated: 0,
  disabled: 0,
  offline: 0,
  unactivated: 0,
});
const allocated = computed(() =>
  formatNumberWithSeparator(
    deviceOverView.activated +
      deviceOverView.online +
      deviceOverView.offline +
      deviceOverView.disabled
  )
);
/**
 * 设备表单模型
 */
const formData = reactive<DeviceForm>({
  id: undefined,
  deviceName: "",
  deviceMark: "",
  deviceDesc: "",
  deviceSecret: "",
  deviceTypeId: undefined,
  deviceTypeDesc: "",
  status: 0,
  lastOnlineTime: "",
});
const queryParams = reactive<DevicePageQuery>({
  page: 1,
  pageSize: 10,
  keyword: "",
  status: [],
  sortKey: "",
  sortOrder: "",
});
/**
 * 2. 处理排序点击事件
 */
const handleSortChange = ({ prop, order }: { prop: string; order: string }) => {
  queryParams.sortKey = order ? prop : "";
  queryParams.sortOrder = order === "ascending" ? "asc" : "desc";
  fetchData();
};
/**
 * 拉取设备列表与概览数据
 * - 根据 queryParams 组装查询条件
 * - 支持设备型号、状态、设备描述筛选
 */
const fetchData = async () => {
  loading.value = true;
  try {
    fetchDeviceTypeList();
    const deviceRes = await DeviceAPI.get(queryParams);
    deviceList.value = deviceRes.list;
    total.value = Number(deviceRes.total);
    //【关键优化】校验当前页码是否超出范围
    const maxPage = Math.ceil(total.value / queryParams.pageSize);
    // 只有当总数大于 0 且当前页码超出最大页码时，才需要重置并重新查询
    if (total.value > 0 && queryParams.page > maxPage) {
      queryParams.page = 1;
      // 重新发起请求，获取第一页数据
      await fetchData();
      // 结束当前调用，避免后续重复操作
      return;
    }
    // 如果总数是 0，也应将页码显示为 1
    if (total.value === 0) {
      queryParams.page = 1;
    }
    const viewRes = await DeviceAPI.overview();
    Object.assign(deviceOverView, viewRes);
  } catch {
    return;
  } finally {
    loading.value = false;
  }
};

/**
 * 打开设备详情弹窗
 */
const handleOpenDeviceDetail = (row?: DeviceForm) => {
  deviceDetailVisible.value = true;
  currentDeviceInfo.value = row || {};
};

/**
 * 打开导入设备数据弹窗
 */
const handleOpenImportDialog = () => {
  fetchDeviceTypeList();
  importDialogVisible.value = true;
};
const exportLoading = ref(false);
const handleOpenExportDialog = async () => {
  exportLoading.value = true;
  try {
    const params = {
      status: queryParams.status,
      key: queryParams.keyword,
    };
    const response = await DeviceAPI.exportDeviceConfig(params);
    const { content, fileName } = response;
    // 使用公共方法下载文件
    downloadFile(content, fileName, {
      onSuccess: () => {
        showNotification("导出成功", { type: "success" });
      },
    });
  } catch {
    return;
  } finally {
    exportLoading.value = false;
  }
};
/**
 * 表格多选变化
 */
const handleSelectionChange = (selection: any) => {
  ids.value = selection.map((item: any) => item.id);
};
/**
 * 打开新建/编辑设备弹窗
 * @param row 当前行数据（编辑）
 * @param isEdit 是否编辑模式
 */
const handleOpenDialog = (row?: DeviceForm, isEdit?: boolean) => {
  fetchDeviceTypeList();
  isEditTag.value = isEdit ?? false;
  dialog.visible = true;
  if (isEdit && row) {
    Object.assign(formData, row);
  } else {
    formData.id = undefined;
    formData.deviceName = "";
    formData.deviceMark = "";
    formData.deviceDesc = "";
    formData.deviceTypeId = undefined;
    formData.deviceTypeDesc = "";
    formData.status = 0;
    formData.lastOnlineTime = "";
    formData.deviceSecret = "";
    formData.machineCode = "";
  }
};
const handleSubmitSuccess = () => {
  dialog.visible = false;
  fetchData();
};
const handleForbidden = (id?: number, disable?: boolean) => {
  const forbiddenIds = id ? [id] : ids.value;
  if (!forbiddenIds.length) return;
  const action = disable ? "禁用" : "启用";
  ElMessageBox.confirm(`确认${action}已选中的设备？`, "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
    buttonSize: "small",
    closeOnClickModal: false,
  }).then(async () => {
    try {
      await DeviceAPI.forbidden({ ids: forbiddenIds, disabled: disable! });
      showNotification(`${action}成功`, { type: "success" });
      fetchData();
    } catch {
      return;
    }
  });
};
const handleDelete = (id?: number) => {
  const deleteIds = id ? [id] : ids.value;
  if (!deleteIds.length) return;
  ElMessageBox.confirm("确认删除设备?", "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
    buttonSize: "small",
    closeOnClickModal: false,
  }).then(async () => {
    try {
      await DeviceAPI.delete({ ids: deleteIds });
      showNotification("删除成功", { type: "success" });
      fetchData();
    } catch {
      return;
    }
  });
};
/**
 * 绑定/解绑
 */
const activateDialogVisible = ref(false);
/**
 * 单个设备绑定/解绑
 */
const handleToggleActivate = (row: DeviceForm) => {
  currentDeviceInfo.value = {
    ...row,
    activateDeviceIds: row.id ? [row.id] : [],
  };
  if (row.status === DEVICE_STATUS.UNACTIVATED) {
    // 未激活状态，绑定
    activateDialogVisible.value = true;
  } else {
    handleMultiUnbind([row]);
  }
};
/**
 * 批量绑定/解绑租户
 */
const handleMultiToggleActivate = async (action: "bind" | "unbind") => {
  const selectedDevices = deviceList.value.filter((item) => ids.value.includes(item.id!));
  if (action === "bind") {
    // 批量绑定
    await handleMultiBind(selectedDevices);
  } else {
    // 批量解绑
    await handleMultiUnbind(selectedDevices, true); // 用于确认是否批量解绑
  }
};

/**
 * 批量分配租户
 */
const handleMultiBind = async (devices: DeviceForm[]) => {
  try {
    // 检查是否都是未激活状态
    // const invalidDevices = devices.filter((device) => device.status !== DEVICE_STATUS.UNACTIVATED);
    // if (invalidDevices.length > 0) {
    //   showNotification("只能选择未激活状态的设备进行绑定");
    //   return;
    // }
    // 打开绑定弹窗，传入选中的设备
    currentDeviceInfo.value = {
      activateDeviceIds: devices.map((d) => d.id!).filter(Boolean) as number[],
      // 存储所有设备信息（可选，如果需要显示设备列表）
      batchDevices: devices,
    };
    activateDialogVisible.value = true;
  } catch {
    return;
  }
};

/**
 * 批量解绑租户
 */
const handleMultiUnbind = async (devices: DeviceForm[], isMulti = false) => {
  try {
    // 提取设备名称
    const deviceNames = devices.map((d) => d.deviceName || "未知设备");
    // 根据 isMulti 标志决定显示方式
    let messageContent = "";
    if (!isMulti && deviceNames.length === 1) {
      // 非批量操作且单个设备
      messageContent = `确定要解绑设备 <strong>${deviceNames[0]}</strong> 吗？`;
    } else {
      // 批量操作模式：全部展示在滚动容器中
      const nameList = deviceNames.map((name) => `<div>${name}</div>`).join("");
      messageContent = `
        <div style="font-weight: 500;">
          确定要${isMulti ? "批量" : ""}解绑以下 ${deviceNames.length} 台设备吗？
        </div>
        <div style="
          max-height: 200px;
          overflow-y: auto;
        ">
          ${nameList}
        </div>
      `;
    }
    await ElMessageBox.confirm(messageContent, `${isMulti ? "批量解绑租户" : "解绑租户"}`, {
      dangerouslyUseHTMLString: true,
      buttonSize: "small",
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
      customClass: "device-unbind-dialog",
    });
    // 调用批量解绑接口
    const deactivateDeviceIds = devices.map((d) => d.id!).filter(Boolean);
    loading.value = true;
    await DeviceAPI.deviceActivate({
      deactivateDeviceIds,
    });
    showNotification(`设备${isMulti ? "批量" : ""}解绑成功`, { type: "success" });
    await fetchData();
  } catch {
    loading.value = false;
    return;
  }
};
/**
 * 获取设备型号列表
 */
const fetchDeviceTypeList = async () => {
  try {
    deviceTypeList.value = await fetchAll(TypeAPI.list);
    // 获取设备型号列表后，加载所有设备型号的项目资源
    await loadAllDeviceTypeProjectResources();
  } catch {
    deviceTypeList.value = [];
  }
};
/**
 * 路由入参监听：支持通过设备型号跳转带入 deviceTypeId
 */
watch(
  () => route.query.deviceTypeId,
  (newDeviceTypeId) => {
    if (newDeviceTypeId) {
      queryParams.deviceTypeId = Number(newDeviceTypeId);
    }
  },
  { immediate: true }
);
// 项目资源绑定弹窗
const projectResourceDialog = reactive({
  visible: false,
});

const projectResourceFormData = reactive<{
  deviceId: number | string;
  deviceName: string;
  resourceIds: string[];
}>({
  deviceId: "",
  deviceName: "",
  resourceIds: [],
});

// 所有设备的项目资源绑定信息缓存
// 结构：{ deviceId: { resourceIds: string[], binds: any[], selectedPaths: string[][] } }
const deviceProjectBindInfoCache = ref<Record<string | number, any>>({});
// 项目级联选择器数据结构缓存（按设备型号分组）
// 结构：{ deviceTypeMark: cascaderOptions[] }
const projectCascaderOptionsCache = ref<Record<string, any[]>>({});
// 项目资源列表缓存（按 projectId 分组，避免不同 deviceType 重复请求）
// 结构：{ projectId: { value: string, label: string, description: string, children: any[] } }
const projectResourceListCache = ref<Record<string, any>>({});
// 当前弹窗使用的项目级联选择器数据（从缓存中获取）
const currentProjectCascaderOptions = ref<any[]>([]);

/**
 * 打开项目资源绑定弹窗
 * @param row 设备表单数据
 */
async function handleOpenProjectResourceDialog(row: DeviceForm) {
  if (!row?.deviceKey) {
    showNotification("该设备没有设备Key,无法进行项目资源绑定", { type: "warning" });
    return;
  }
  const deviceId = String(row.deviceKey);
  const deviceType = deviceTypeList.value.find((type: any) => type.id === row.deviceTypeId);
  const deviceTypeMark = deviceType?.deviceTypeMark || "";
  if (!deviceTypeMark) {
    showNotification("该设备没有设备型号标识,无法进行项目资源绑定", { type: "warning" });
    return;
  }
  // 从缓存中获取该设备型号的项目资源数据
  let cascaderOptions = projectCascaderOptionsCache.value[deviceTypeMark];
  // 如果缓存中没有，先加载
  if (!cascaderOptions || cascaderOptions.length === 0) {
    await loadAllProjectResourcesCache(deviceTypeMark);
    cascaderOptions = projectCascaderOptionsCache.value[deviceTypeMark] || [];
  }
  // 设置当前弹窗使用的项目资源数据
  currentProjectCascaderOptions.value = cascaderOptions;
  // 获取该设备的绑定信息
  const selectedPaths: string[][] = [];
  try {
    const bindRes = await ProjectAPI.getDeviceBindInfo({
      deviceIds: [deviceId],
      page: 1,
      pageSize: 1000,
    });
    const deviceBinds = bindRes?.deviceBinds || [];
    if (deviceBinds.length > 0) {
      const binds = deviceBinds[0]?.binds || [];
      const resourceIds = binds.map((bind: any) => bind.pvrId || bind.id).filter(Boolean);
      // 根据 resourceId 在级联选择器数据中找到对应的 projectId
      for (const projectOption of cascaderOptions) {
        const projectId = projectOption.value;
        const children = projectOption.children || [];
        for (const resourceOption of children) {
          if (resourceIds.includes(resourceOption.value)) {
            selectedPaths.push([projectId, resourceOption.value]);
            break; // 每个项目只选一个资源
          }
        }
      }
    }
  } catch {
    return;
  }
  // 初始化表单数据
  Object.assign(projectResourceFormData, {
    deviceId, // 设备ID（字符串类型）
    deviceName: row.deviceName || "", // 设备名称（用于显示）
    resourceIds: [], // 资源ID列表（弹窗内部会从缓存或接口加载并回填）
  });
  // 缓存已选中的路径（如果没有绑定信息，selectedPaths 为空数组）
  deviceProjectBindInfoCache.value[deviceId] = {
    deviceId,
    selectedPaths: selectedPaths || [],
  };
  projectResourceDialog.visible = true;
}

/**
 * 项目资源绑定成功回调
 */
async function handleProjectResourceBindSuccess() {
  // 清除该设备的缓存，下次打开时会重新加载
  const deviceId = projectResourceFormData.deviceId;
  if (deviceId) {
    delete deviceProjectBindInfoCache.value[deviceId];
  }
  // 重新加载设备列表
  await fetchData();
}

/**
 * 加载指定设备型号的项目资源列表，组织成完整的 el-cascader 结构
 * @param deviceTypeMark 设备型号标识
 */
async function loadAllProjectResourcesCache(deviceTypeMark: string) {
  // 如果缓存中已有，直接返回
  if (projectCascaderOptionsCache.value[deviceTypeMark]) {
    return;
  }
  try {
    // 先加载项目列表
    const res = await ProjectAPI.getProjectList({
      page: 1,
      pageSize: 1000,
      deviceType: deviceTypeMark,
    });
    const projects = res?.projects || [];
    if (projects.length === 0) {
      projectCascaderOptionsCache.value[deviceTypeMark] = [];
      return;
    }

    // 并行加载所有项目的资源列表
    const cascaderOptions = await Promise.all(
      projects.map(async (project: any) => {
        const projectId = String(project.id);
        // 先检查缓存中是否已有该项目的资源列表
        if (projectResourceListCache.value[projectId]) {
          // 使用缓存的数据，但需要更新 label 和 description（可能不同设备型号的项目名称不同）
          const cached = projectResourceListCache.value[projectId];
          return {
            ...cached,
            label: project.name,
            description: project.description || "",
          };
        }
        try {
          // 获取该项目的资源列表
          const resourceRes = await ProjectAPI.getProjectResourceList({
            projectId,
            page: 1,
            pageSize: 1000,
          });
          const resources = resourceRes?.resources || [];
          // 构建级联选择器的子节点
          const children = resources.map((resource: any) => ({
            value: String(resource.id),
            label: resource.name || resource.resourceName,
            description: resource.description || "",
            leaf: true,
          }));
          const projectOption = {
            value: projectId,
            label: project.name,
            description: project.description || "",
            children,
          };
          // 缓存项目资源列表，避免重复请求
          projectResourceListCache.value[projectId] = projectOption;
          return projectOption;
        } catch (error) {
          console.error(`加载项目 ${projectId} 的资源失败:`, error);
          const projectOption = {
            value: projectId,
            label: project.name,
            description: project.description || "",
            children: [],
          };
          // 即使失败也缓存，避免重复请求失败接口
          projectResourceListCache.value[projectId] = projectOption;
          return projectOption;
        }
      })
    );
    // 缓存到对应设备型号
    projectCascaderOptionsCache.value[deviceTypeMark] = cascaderOptions;
  } catch (error) {
    console.error(`加载设备型号 ${deviceTypeMark} 的项目资源列表失败:`, error);
    projectCascaderOptionsCache.value[deviceTypeMark] = [];
  }
}

/**
 * 加载所有设备型号的项目资源列表并缓存
 */
async function loadAllDeviceTypeProjectResources() {
  if (deviceTypeList.value.length === 0) {
    return;
  }
  // 顺序加载所有设备型号的项目资源，结合 projectResourceListCache 避免同一项目重复请求
  for (const deviceType of deviceTypeList.value as any[]) {
    const deviceTypeMark = deviceType.deviceTypeMark || "";
    if (deviceTypeMark) {
      // 按顺序等待，确保前一个 deviceType 已经把项目资源写入缓存
      await loadAllProjectResourcesCache(deviceTypeMark);
    }
  }
}

/************************** 双击表格中设备描述编辑功能 start ***************************/
// 添加响应式数据
const deviceDescInputRef = ref();
const editingRowId = ref<number | null>(null);
const hoverRowId = ref<number | null>(null); // 鼠标悬停的行ID
const isSaving = ref(false); // 防止重复保存

/**
 * 双击编辑设备描述
 */
const handleEditDeviceDesc = (row: DeviceForm) => {
  // 如果已经在编辑中，直接返回
  if (row.editing || isSaving.value) return;
  // 如果已经有正在编辑的行，先取消编辑
  if (editingRowId.value && editingRowId.value !== row.id) {
    const editingRow = deviceList.value.find((item) => item.id === editingRowId.value);
    if (editingRow) {
      cancelEdit(editingRow);
    }
  }
  // 设置编辑状态
  row.editing = true;
  row.editingDeviceDesc = row.deviceDesc || "";
  // 修复类型问题：确保 row.id 存在
  if (row.id !== undefined) {
    editingRowId.value = row.id;
  }
  // 下一个tick聚焦输入框
  nextTick(() => {
    if (deviceDescInputRef.value) {
      const inputIns = Array.isArray(deviceDescInputRef.value)
        ? deviceDescInputRef.value[0]
        : deviceDescInputRef.value;

      inputIns?.focus?.();
    }
  });
};

/**
 * 保存设备描述
 */
const handleSaveDeviceDesc = async (row: DeviceForm) => {
  // 防止重复调用
  if (!row?.editing || isSaving.value) return;
  const originalDesc = row.deviceDesc;
  const newDesc = (row.editingDeviceDesc || "").trim();
  // 如果内容没有变化，直接取消编辑
  if (newDesc === originalDesc) {
    cancelEdit(row);
    return;
  }
  isSaving.value = true;
  try {
    // 只调用一次 update 接口
    await DeviceAPI.update({
      ...row,
      deviceDesc: newDesc,
    });
    // 更新本地数据，确保页面显示新值
    row.deviceDesc = newDesc;
    showNotification("设备描述修改成功", { type: "success" });
  } catch {
    // 保存失败时恢复原始值
    row.editingDeviceDesc = originalDesc || "";
    return;
  } finally {
    isSaving.value = false;
    cancelEdit(row);
  }
};

/**
 * 取消编辑状态
 */
const cancelEdit = (row: DeviceForm) => {
  if (row) {
    row.editing = false;
    delete row.editingDeviceDesc;
  }
  if (editingRowId.value === row?.id) {
    editingRowId.value = null;
  }
};

// 点击其他地方保存编辑
const handleClickOutside = (event: MouseEvent) => {
  if (editingRowId.value && !isSaving.value) {
    const inputElement = deviceDescInputRef.value?.$el;
    if (inputElement && !inputElement.contains(event.target as Node)) {
      const row = deviceList.value.find((item) => item.id === editingRowId.value);
      if (row) {
        handleSaveDeviceDesc(row);
      }
    }
  }
};

// 添加ESC键取消编辑的功能
const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === "Escape" && editingRowId.value && !isSaving.value) {
    const row = deviceList.value.find((item) => item.id === editingRowId.value);
    if (row) {
      cancelEdit(row);
    }
  }
};
/************************** 双击表格中设备描述编辑功能 end ***************************/

/**
 * 前端过滤方法：根据选择的设备型号描述 (deviceTypeName) 过滤表格数据
 *
 * @param value 过滤器选中的值 (deviceTypeName 字符串)
 * @param row 当前行数据
 * @returns {boolean} 是否保留该行
 */

/**
 *
 * 将数字格式化为带有千分位分隔符的字符串
 * @param value 要格式化的数字
 * @returns 格式化后的字符串
 */
function formatNumberWithSeparator(value: number | undefined | null): string {
  if (value === undefined || value === null) {
    return "0";
  }
  // 使用 'zh-CN' 或 'en-US' locale 都可以实现千分符，
  // 'en-US' 通常使用逗号(,)作为千分符，更常见于数字统计
  return new Intl.NumberFormat("en-US").format(value);
  // 或者使用 toLocaleString(): return value.toLocaleString('en-US');
}
/************************* 表格列显示/隐藏 *************************/
// 定义表格列配置
const tableColumns = ref([
  { prop: "selection", label: "选择", required: true },
  { prop: "deviceName", label: "设备名称", visible: true },
  { prop: "deviceKey", label: "设备ID", visible: true },
  { prop: "machineCode", label: "机器码", visible: false },
  { prop: "deviceDesc", label: "设备描述", visible: true },
  { prop: "deviceTypeName", label: "设备型号", visible: true },
  { prop: "tenantName", label: "租户名", visible: true },
  { prop: "status", label: "设备状态", visible: true },
  { prop: "createTime", label: "创建时间", visible: true },
  { prop: "lastOnlineTime", label: "最后心跳时间", visible: false },
  { prop: "address", label: "地区", visible: false },
  { prop: "actions", label: "操作", required: true },
]);

// 存储选中的列
const selectedColumns = ref<string[]>([]);

// 计算可见的列
const visibleColumns = computed(() => {
  return tableColumns.value.filter(
    (column) => selectedColumns.value.includes(column.prop) || column.required
  );
});

// 初始化选中列（保存到本地存储）
const initSelectedColumns = () => {
  const storageKey = "device_manage_table_columns";
  const savedColumns = localStorage.getItem(storageKey);

  if (savedColumns) {
    selectedColumns.value = JSON.parse(savedColumns);
  } else {
    // 默认选中所有非必需的列
    selectedColumns.value = tableColumns.value
      .filter((column) => !column.required && column.visible !== false)
      .map((column) => column.prop);
  }
};

// 监听选中的列变化，保存到本地存储
watch(
  selectedColumns,
  (newVal) => {
    const storageKey = "device_manage_table_columns";
    localStorage.setItem(storageKey, JSON.stringify(newVal));
  },
  { deep: true }
);
onMounted(() => {
  initSelectedColumns(); // 初始化列显示状态
  document.addEventListener("click", handleClickOutside);
  document.addEventListener("keydown", handleKeydown);
  fetchData();
});

onUnmounted(() => {
  document.removeEventListener("click", handleClickOutside);
  document.removeEventListener("keydown", handleKeydown);
});
</script>

<style scoped lang="scss">
:deep(.deviceManage .el-table__column-filter-trigger .el-icon:before) {
  font-family: "iconfont", sans-serif;
  content: "\ea20";
}
.app-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  .el-statistic {
    position: relative;
    top: 4px;
    &_head {
      margin-bottom: 0;
    }
  }
}
.device-overview {
  display: flex;
  flex-direction: column;
}
.overview-cards {
  display: flex;
  flex-wrap: wrap;
  margin-bottom: 13px;
  .el-col {
    :deep(.el-card__body) {
      padding: 10px;
    }
  }
}
.overview-card {
  display: flex;
  flex: 1 1 220px;
  align-items: center;
  min-width: 200px;
  height: 94px;
  padding-left: 16px;
  font-size: 12px;
  color: #a5a5a5;
  background-color: var(--menu-background);
}
.overview-card__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  padding: 12px;
  background-color: var(--el-color-primary-light-9);
  border-radius: 4px;
}
.overview-card__icon--success {
  background-color: var(--el-color-success-light-9);
}
.icon-svg {
  width: 100%;
  height: 100%;
}
.overview-card__info {
  display: flex;
  flex-direction: column;
  margin-left: 32px;
}
.overview-card__title {
  color: var(--el-text-color-primary);
}
.overview-card__value {
  font-size: 32px;
  font-weight: 700;
  color: #3a3636;
}
.bottom-container {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  :deep(.el-card__body) {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
  }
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
  .device-status {
    b {
      margin-right: 5px;
      font-weight: 400;
    }
    display: flex;
    align-items: center;
    justify-content: center;
    width: 250px;
    font-size: 14px;
  }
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

.table-wrapper {
  display: flex;
  flex: 1;
  flex-direction: column;
  height: calc(100% - 85px);
}

.editable-cell {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 32px;
  padding: 4px 8px;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.3s ease;
  .edit-icon {
    margin-left: 8px;
    font-size: 14px;
    color: var(--el-color-primary);
    opacity: 0;
    transition: opacity 0.3s ease;
  }
  &:hover {
    background-color: var(--el-fill-color-light);

    .edit-icon {
      opacity: 1;
    }
  }

  &.editing {
    padding: 0;
    background-color: var(--el-color-primary-light-9);
  }
}
.el-table :deep(.el-input) {
  width: 100%;
  .el-input__wrapper {
    box-shadow: 0 0 0 1px var(--el-color-primary) inset;
  }
}

/* 布局：Flex，使图标和右侧文字在一行，并垂直居中 */
.card-content {
  display: flex;
  align-items: center; /* 垂直居中对齐图标和文字容器 */
  height: 100%;
  padding: 10px; /* 增加一点上下间距，使内容不紧贴边缘 */
}

/* 通用间距 */
.ml-4 {
  flex-grow: 1;
  height: 100%;
  margin-left: 1rem; /* 约 16px */
}

/* 已分配卡片中的 Flex 设置 */
.flex-col {
  display: flex;
  flex-direction: column;
}
.justify-content-between {
  justify-content: space-between; /* 将标题和子状态分开 */
}

/* 标题样式 */
.stat-title {
  font-size: 14px;
  font-weight: normal;
  color: #606266;
}
/* 单行卡片的数量样式 */
.stat-value {
  font-size: 32px;
  font-weight: bold;
  /* 调整行高，确保大数字不超出卡片范围 */
  line-height: 1.2;
}

/* 颜色定义 */
.primary-value {
  color: #369fff;
}
.warning-value {
  color: #a9aeb8;
}
.danger-value {
  color: #f56c6c;
}
.online-value {
  color: #67c23a; /* 在线使用绿色 */
}
.offline-value {
  color: #ff9a2e; /* 离线使用灰色 */
}
.disconnect-value {
  color: #4080ff;
}
/* 已分配卡片中的子统计样式 */
.assigned-total-value {
  font-weight: bold;
  color: #606266; /* 已分配总数突出显示 */
}

.sub-stats {
  font-size: 13px;
  line-height: 1.5; /* 紧凑行高 */
  color: #909399; /* 描述文字使用浅色 */
}

.card-content-layout {
  display: flex;
  .sub-stats {
    width: 45%;
  }
  .sub-num-content {
    display: flex;
    flex-wrap: wrap; /* 允许项目换行 */
    align-items: center;
    width: 55%;
    .sub-stat-item {
      width: 50%;
    }
    .sub-value {
      font-size: 16px;
    }
  }
}
</style>
<style lang="scss">
.device-unbind-dialog {
  font-size: 18px;
  .el-message-box__message {
    width: 100%;
  }
}
</style>
