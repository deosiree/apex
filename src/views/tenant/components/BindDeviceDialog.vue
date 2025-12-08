<template>
  <el-dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    width="65%"
    :close-on-click-modal="false"
    draggable
    @close="handleClose"
    @closed="handleClosed"
  >
    <div v-loading="loading" class="transfer-container">
      <el-transfer
        ref="transferRef"
        v-model="selectedDeviceKeys"
        :data="transferData"
        filterable
        :filter-method="filterMethod"
        filter-placeholder="请输入关键字进行模糊搜索"
        :titles="transferTitles"
        :button-texts="['解绑', '绑定']"
        class="full-height-transfer"
      >
        <template #left-footer>
          <div class="transfer-header">
            <div class="header-item">设备名称</div>
            <div class="header-item">设备描述</div>
            <div class="header-item">机器码</div>
            <div class="header-item">租户</div>
            <div class="header-item">状态</div>
          </div>
        </template>

        <template #right-footer>
          <div class="transfer-header">
            <div class="header-item">设备名称</div>
            <div class="header-item">设备描述</div>
            <div class="header-item">机器码</div>
            <div class="header-item">租户</div>
            <div class="header-item">状态</div>
          </div>
        </template>

        <template #default="{ option }">
          <div class="transfer-item">
            <div class="transfer-item__desc" :title="option.device?.deviceDesc">
              {{ option.device?.deviceName || "-" }}
            </div>
            <div class="transfer-item__desc" :title="option.device?.deviceDesc">
              {{ option.device?.deviceDesc || "-" }}
            </div>
            <div class="transfer-item__desc" :title="option.device?.machineCode">
              {{ option.device?.machineCode || "-" }}
            </div>
            <div class="transfer-item__desc" :title="option.device?.tenantName">
              {{ option.device?.tenantName || "-" }}
            </div>
            <div class="transfer-item__desc">
              <el-tag
                v-if="option.device?.status && DEVICE_STATUS_CONFIG[option.device.status]"
                :type="DEVICE_STATUS_CONFIG[option.device.status].type"
                size="small"
              >
                {{ DEVICE_STATUS_CONFIG[option.device.status].label }}
              </el-tag>
              <span v-else>-</span>
            </div>
          </div>
        </template>
      </el-transfer>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="submitting" size="small" @click="handleSubmit">
          确定
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch, computed, nextTick } from "vue";
import { showNotification } from "@/utils/notification";
import DeviceAPI, { DEVICE_STATUS_CONFIG, DEVICE_STATUS } from "@/api/device/device.api";

interface Props {
  visible?: boolean;
  tenantId?: number | string;
  tenantName?: string;
}

interface Emits {
  (e: "update:visible", visible: boolean): void;
  (e: "success"): void;
}

const props = withDefaults(defineProps<Props>(), {
  visible: false,
  tenantId: undefined,
  tenantName: undefined,
});

const emit = defineEmits<Emits>();

const dialogVisible = computed({
  get: () => props.visible,
  set: (value) => emit("update:visible", value),
});

// 动态生成对话框标题，包含租户名称
const dialogTitle = computed(() => {
  const baseTitle = "绑定设备";
  if (props.tenantName) {
    return `【${props.tenantName}】${baseTitle}`;
  }
  return baseTitle;
});

const loading = ref(false);
const submitting = ref(false);
const unboundDeviceList = ref<any[]>([]); // 未绑定设备列表
const boundDeviceList = ref<any[]>([]); // 已绑定设备列表
const selectedDeviceKeys = ref<string[]>([]); // 穿梭框选中的设备key数组
const transferData = ref<any[]>([]); // 穿梭框数据源
const transferRef = ref<any>(); // 穿梭框组件引用

// 未绑定设备总数
const unboundTotal = ref(0);
// 已绑定设备总数
const boundTotal = ref(0);

// 每页加载数量
const pageSize = 100;

// 动态生成穿梭框标题，显示总数
const transferTitles = computed<[string, string]>(() => {
  return [`待绑定设备 (${unboundTotal.value})`, `已绑定设备 (${boundTotal.value})`];
});

// 监听 visible 变化，打开时加载设备列表
watch(
  () => props.visible,
  (newVal) => {
    if (newVal) {
      selectedDeviceKeys.value = [];
      loadDeviceList();
    }
  }
);

// 分批加载未绑定设备列表（自动加载所有数据）
async function loadUnboundDeviceList() {
  if (!props.tenantId) return;

  try {
    // 先获取第一页，获取总数
    const firstRes = await DeviceAPI.get({
      page: 1,
      pageSize,
      productId: 0,
      status: [DEVICE_STATUS.UNACTIVATED],
    });

    const total = firstRes?.total || 0;
    unboundTotal.value = total;

    if (total === 0) {
      unboundDeviceList.value = [];
      buildTransferData();
      return;
    }

    // 计算需要加载的页数
    const totalPages = Math.ceil(total / pageSize);
    const allDevices: any[] = [...(firstRes?.list || [])];

    // 如果有多页，继续加载剩余页
    if (totalPages > 1) {
      const promises = [];
      for (let page = 2; page <= totalPages; page++) {
        promises.push(
          DeviceAPI.get({
            page,
            pageSize,
            productId: 0,
            status: [DEVICE_STATUS.UNACTIVATED],
          })
        );
      }

      const results = await Promise.all(promises);
      results.forEach((res) => {
        if (res?.list) {
          allDevices.push(...res.list);
        }
      });
    }

    unboundDeviceList.value = allDevices;
    buildTransferData();
  } catch (error) {
    console.error("加载未绑定设备列表失败:", error);
    showNotification("加载未绑定设备列表失败", { type: "error" });
    unboundDeviceList.value = [];
    unboundTotal.value = 0;
  }
}

// 分批加载已绑定设备列表（自动加载所有数据）
async function loadBoundDeviceList() {
  if (!props.tenantId) return;

  try {
    const tenantId = typeof props.tenantId === "string" ? Number(props.tenantId) : props.tenantId;

    // 先获取第一页，获取总数
    const firstRes = await DeviceAPI.get({
      page: 1,
      pageSize,
      productId: 0,
      status: [
        DEVICE_STATUS.ACTIVATED, //2
        DEVICE_STATUS.OFFLINE, //3
        DEVICE_STATUS.ONLINE, //4
        DEVICE_STATUS.DISABLED, //5
      ],
      tenantId,
    });

    const total = firstRes?.total || 0;
    boundTotal.value = total;

    if (total === 0) {
      boundDeviceList.value = [];
      buildTransferData();
      return;
    }

    // 计算需要加载的页数
    const totalPages = Math.ceil(total / pageSize);
    const allDevices: any[] = [...(firstRes?.list || [])];

    // 定义状态数组，与第一次请求保持一致
    const statusList = [
      DEVICE_STATUS.ACTIVATED, //2
      DEVICE_STATUS.OFFLINE, //3
      DEVICE_STATUS.ONLINE, //4
      DEVICE_STATUS.DISABLED, //5
    ];

    // 如果有多页，继续加载剩余页
    if (totalPages > 1) {
      const promises = [];
      for (let page = 2; page <= totalPages; page++) {
        promises.push(
          DeviceAPI.get({
            page,
            pageSize,
            productId: 0,
            status: statusList,
            tenantId,
          })
        );
      }

      const results = await Promise.all(promises);
      results.forEach((res) => {
        if (res?.list) {
          allDevices.push(...res.list);
        }
      });
    }

    boundDeviceList.value = allDevices;
    buildTransferData();
  } catch (error) {
    console.error("加载已绑定设备列表失败:", error);
    showNotification("加载已绑定设备列表失败", { type: "error" });
    boundDeviceList.value = [];
    boundTotal.value = 0;
  }
}

// 加载设备列表（加载未绑定和已绑定的设备）
async function loadDeviceList() {
  if (!props.tenantId) return;

  loading.value = true;
  try {
    // 并行加载未绑定和已绑定设备
    await Promise.all([loadUnboundDeviceList(), loadBoundDeviceList()]);
  } catch (error) {
    console.error("加载设备列表失败:", error);
    showNotification("加载设备列表失败", { type: "error" });
    unboundDeviceList.value = [];
    boundDeviceList.value = [];
    transferData.value = [];
    unboundTotal.value = 0;
    boundTotal.value = 0;
  } finally {
    loading.value = false;
  }
}

// 构建穿梭框数据源
function buildTransferData() {
  const data: any[] = [];
  selectedDeviceKeys.value = [];

  // 添加未绑定的设备
  unboundDeviceList.value.forEach((device) => {
    data.push({
      key: `unbound-${device.id}`,
      label: device.deviceName || device.deviceDesc || device.machineCode,
      desc: `机器码: ${device.machineCode}`,
      device,
      type: "unbound",
    });
  });

  // 添加已绑定的设备
  boundDeviceList.value.forEach((device) => {
    data.push({
      key: `bound-${device.id}`,
      label: device.deviceName || device.deviceDesc || device.machineCode,
      desc: `机器码: ${device.machineCode} | 状态: ${DEVICE_STATUS_CONFIG[device.status]?.label || "-"}`,
      device,
      type: "bound",
    });
    // 已绑定的设备默认在右侧（选中状态）
    selectedDeviceKeys.value.push(`bound-${device.id}`);
  });

  transferData.value = data;
}

// 穿梭框过滤方法
function filterMethod(query: string, item: any) {
  return (
    item.label.toLowerCase().includes(query.toLowerCase()) ||
    item.desc.toLowerCase().includes(query.toLowerCase())
  );
}

// 关闭对话框
function handleClose() {
  dialogVisible.value = false;
}

// 对话框完全关闭后清空数据
function handleClosed() {
  selectedDeviceKeys.value = [];
  unboundDeviceList.value = [];
  boundDeviceList.value = [];
  transferData.value = [];
  unboundTotal.value = 0;
  boundTotal.value = 0;

  // 清空搜索框的值
  nextTick(() => {
    if (transferRef.value) {
      // 清空左侧搜索框
      const leftPanel = transferRef.value.$el?.querySelector(".el-transfer-panel:first-child");
      if (leftPanel) {
        const leftInput = leftPanel.querySelector(".el-transfer-panel__filter input");
        if (leftInput) {
          (leftInput as HTMLInputElement).value = "";
          leftInput.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }
      // 清空右侧搜索框
      const rightPanel = transferRef.value.$el?.querySelector(".el-transfer-panel:last-child");
      if (rightPanel) {
        const rightInput = rightPanel.querySelector(".el-transfer-panel__filter input");
        if (rightInput) {
          (rightInput as HTMLInputElement).value = "";
          rightInput.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }
    }
  });
}

// 绑定设备
async function handleSubmit() {
  if (!props.tenantId || !props.tenantName) {
    showNotification("租户信息不存在", { type: "warning" });
    return;
  }

  submitting.value = true;
  try {
    const tenantId = typeof props.tenantId === "string" ? Number(props.tenantId) : props.tenantId;

    // 获取需要绑定的设备（在右侧但原本是未绑定的）
    const devicesToBind = transferData.value
      .filter((item) => selectedDeviceKeys.value.includes(item.key) && item.type === "unbound")
      .map((item) => item.device.id);

    // 获取需要解绑的设备（在左侧但原本是已绑定的）
    const devicesToUnbind = transferData.value
      .filter((item) => !selectedDeviceKeys.value.includes(item.key) && item.type === "bound")
      .map((item) => item.device.id);
    // 批量绑定和解绑设备
    const res = await DeviceAPI.deviceActivate({
      tenantId,
      // 绑定的所有设备key
      activateDeviceIds: devicesToBind,
      // 解绑的所有设备key
      deactivateDeviceIds: devicesToUnbind,
      autoDeviceKey: true,
      deviceName: "",
    });
    if (res) {
      showNotification("操作成功", { type: "success" });
    }
    handleClose();
    emit("success");
  } catch (error) {
    console.error("操作设备失败:", error);
    showNotification("操作设备失败，请重试", { type: "error" });
  } finally {
    submitting.value = false;
  }
}
</script>

<style scoped lang="scss">
.dialog-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.transfer-container {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 500px;
}

.full-height-transfer {
  display: flex;
  flex: 1;
  width: 100%;
  min-height: 0;

  :deep(.el-transfer) {
    display: flex;
    width: 100%;
    height: 100%;
  }

  :deep(.el-transfer-panel) {
    display: flex;
    flex: 1;
    flex-direction: column;
    height: 100%;
    margin: 0;
    .el-transfer-panel__filter {
      padding: 4px !important;
    }
    .el-transfer-panel__header {
      flex-shrink: 0;
      order: 1;
    }
    .el-transfer-panel__body {
      order: 3;
      height: 100%;
    }

    // 将 footer 移到 body 之前作为表头
    .el-transfer-panel__footer {
      flex-shrink: 0;
      order: 2;
      height: 25px !important;
      padding: 0;
      margin: 0;
      border-top: none;
    }

    .el-transfer-panel__list {
      flex: 1;
      //pannel 的高度减去 filter 的高度
      height: calc(100% - var(--el-transfer-filter-height)) !important;
      min-height: 0;
      overflow-y: auto;
    }

    // 调整 checkbox 高度与列表项一致
    .el-checkbox {
      display: flex;
      align-items: center;
      margin-right: 8px;
      .el-checkbox__inner {
        margin: 0;
      }
    }

    // 列表项容器
    .el-transfer-panel__item {
      display: flex;
      justify-content: center;
    }
  }

  :deep(.el-transfer__buttons) {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: auto;
    padding: 0 10px;

    .el-button {
      width: 80px;
      height: 28px;
      padding: 7px 15px;
      margin: 0;
      font-size: 12px;
      line-height: 1;

      + .el-button {
        margin-top: 10px;
      }
    }
  }
}

:deep(.el-transfer-panel .el-checkbox__inner::after) {
  left: 6px;
}

/* 表头样式 */
.transfer-header {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr 1fr 1fr;
  padding: 4px 18px 4px 38px;
  font-size: 12px;
  font-weight: 600;
  color: #606266;
  background: #f5f7fa;

  .header-title {
    grid-column: 1 / -1;
    padding-bottom: 4px;
    margin-bottom: 4px;
    font-size: 14px;
    font-weight: 600;
    color: var(--el-text-color-primary);
    border-bottom: 1px solid var(--el-border-color-light);
  }

  .header-item {
    overflow: hidden;
    text-overflow: ellipsis;
    text-align: left;
    white-space: nowrap;
  }

  :nth-child(5).header-item {
    padding: 0 7px;
  }
}

.transfer-item {
  display: flex;
  align-items: center;
  font-size: 12px;

  &__name {
    flex: 1;
    padding: 0 4px;
    overflow: hidden;
    text-overflow: ellipsis;
    font-weight: 500;
    color: var(--el-text-color-primary);
    white-space: nowrap;
  }

  &__desc {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--el-text-color-regular);
    text-align: left;
    white-space: nowrap;
  }
}
</style>
