<template>
  <el-dialog
    v-model="dialogVisible"
    title="绑定设备"
    width="800px"
    :close-on-click-modal="false"
    draggable
    @close="handleClose"
  >
    <el-transfer
      ref="transferRef"
      v-model="selectedDeviceKeys"
      :data="transferData"
      :titles="['待绑定设备', '已绑定设备']"
      :button-texts="['解绑', '绑定']"
      :format="{
        noChecked: '${total}',
        hasChecked: '${checked}/${total}',
      }"
      filterable
      :filter-method="filterMethod"
      filter-placeholder="请输入设备描述或机器码"
      class="full-height-transfer"
    >
      <template #default="{ option }">
        <div class="transfer-item">
          <div class="transfer-item__name">{{ option.label }}</div>
          <div class="transfer-item__desc">{{ option.desc }}</div>
        </div>
      </template>
    </el-transfer>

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

// 加载设备列表（加载未绑定和已绑定的设备）
async function loadDeviceList() {
  if (!props.tenantId) return;

  loading.value = true;
  try {
    const tenantId = typeof props.tenantId === "string" ? Number(props.tenantId) : props.tenantId;

    // 加载未绑定的设备（未激活状态）
    const unboundRes = await DeviceAPI.get({
      page: 1,
      pageSize: 1000,
      productId: 0,
      status: [DEVICE_STATUS.UNACTIVATED],
    });
    console.log(unboundRes, "unboundRes");
    unboundDeviceList.value = unboundRes?.list || [];

    // 加载已绑定的设备（已激活且属于当前租户）
    const boundRes = await DeviceAPI.get({
      page: 1,
      pageSize: 1000,
      productId: 0,
      status: [DEVICE_STATUS.OFFLINE, DEVICE_STATUS.ONLINE],
      tenantId,
    });
    console.log(boundRes, "boundRes");
    boundDeviceList.value = boundRes?.list || [];

    // 构建穿梭框数据源
    buildTransferData();
  } catch (error) {
    console.error("加载设备列表失败:", error);
    ElMessage.error("加载设备列表失败");
    unboundDeviceList.value = [];
    boundDeviceList.value = [];
    transferData.value = [];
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
      label: device.deviceDesc || device.machineCode,
      desc: `机器码: ${device.machineCode}`,
      device,
      type: "unbound",
    });
  });

  // 添加已绑定的设备
  boundDeviceList.value.forEach((device) => {
    data.push({
      key: `bound-${device.id}`,
      label: device.deviceDesc || device.machineCode,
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
      .map((item) => item.device.deviceKey);

    // 获取需要解绑的设备（在左侧但原本是已绑定的）
    const devicesToUnbind = transferData.value
      .filter((item) => !selectedDeviceKeys.value.includes(item.key) && item.type === "bound")
      .map((item) => item.device.deviceKey);

    // 批量绑定和解绑设备
    const res = await DeviceAPI.deviceActivate({
      tenantId,
      // 绑定的所有设备key
      activateDeviceKeys: devicesToBind,
      // 解绑的所有设备key
      deactivateDeviceKeys: devicesToUnbind,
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

.full-height-transfer {
  display: flex;
  width: 100%;
  height: 500px;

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
