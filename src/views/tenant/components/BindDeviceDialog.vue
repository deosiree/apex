<template>
  <el-dialog
    v-model="dialogVisible"
    title="绑定设备"
    width="1000px"
    :close-on-click-modal="false"
    draggable
    @close="handleClose"
  >
    <div v-loading="loading" class="transfer-container">
      <el-transfer
        ref="transferRef"
        v-model="selectedDeviceKeys"
        :data="transferData"
        :titles="transferTitles"
        :button-texts="['解绑', '绑定']"
        filterable
        :filter-method="filterMethod"
        filter-placeholder="请输入设备名称或机器码"
        class="full-height-transfer"
      >
        <template #default="{ option }">
          <div class="transfer-item">
            <div class="transfer-item__name">{{ option.label }}</div>
            <div class="transfer-item__desc">{{ option.desc }}</div>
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
import { ElMessage } from "element-plus";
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
    ElMessage.error("加载未绑定设备列表失败");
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
    ElMessage.error("加载已绑定设备列表失败");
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
    ElMessage.error("加载设备列表失败");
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
    ElMessage.warning("租户信息不存在");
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
      ElMessage.success("操作成功");
    }
    handleClose();
    emit("success");
  } catch (error) {
    console.error("操作设备失败:", error);
    ElMessage.error("操作设备失败，请重试");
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
  margin-top: 16px;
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
    flex: 1;
    height: 100%;
    margin: 0;

    .el-transfer-panel__body {
      height: calc(100% - 40px);
    }

    .el-transfer-panel__list {
      height: 85%;
      max-height: 90%;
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

.transfer-item {
  display: flex;
  gap: 10px;

  &__name {
    font-weight: 500;
    color: var(--el-text-color-primary);
  }

  &__desc {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}
</style>
