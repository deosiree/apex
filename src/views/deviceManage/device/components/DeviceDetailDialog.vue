<template>
  <el-dialog
    v-model="dialogVisible"
    title="设备详情"
    width="50%"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    draggable
    @close="handleClose"
  >
    <el-descriptions :column="2" border>
      <el-descriptions-item label="设备名称">
        {{ deviceInfo?.deviceName ?? "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="设备标识">
        {{ deviceInfo?.deviceMark ?? "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="设备ID">
        {{ deviceInfo?.deviceKey || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="机器码">
        {{ deviceInfo?.machineCode || "-" }}
        <el-button type="primary" link size="small" @click="handleCopyMachineCode">复制</el-button>
      </el-descriptions-item>
      <el-descriptions-item label="设备密钥">
        {{ deviceInfo?.deviceSecret || "-" }}
        <el-button type="primary" link size="small" @click="handleCopySecret">复制</el-button>
      </el-descriptions-item>
      <el-descriptions-item label="设备描述">
        {{ deviceInfo?.deviceDesc ?? "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="当前状态">
        <el-tag
          v-if="DEVICE_STATUS_CONFIG[deviceInfo?.status]"
          :type="DEVICE_STATUS_CONFIG[deviceInfo?.status].type"
          size="small"
        >
          {{ DEVICE_STATUS_CONFIG[deviceInfo?.status].label }}
        </el-tag>
        <el-tag v-else type="info" size="small">未知状态</el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="租户名称">
        {{ deviceInfo?.tenantName || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="租户ID">
        {{ deviceInfo?.tenantId || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="设备型号描述">
        {{ deviceInfo?.deviceTypeDesc || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="设备型号标识">
        {{ deviceInfo?.deviceTypeName || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="固件版本">
        {{ deviceInfo?.version || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="创建时间">
        {{ deviceInfo?.create_time || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="激活时间">
        {{ deviceInfo?.activate_time || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="在线时间">
        {{ deviceInfo?.lastOnlineTime || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="地区">
        {{ deviceInfo?.address || "-" }}
      </el-descriptions-item>
    </el-descriptions>
  </el-dialog>
</template>

<script setup lang="ts">
import { DeviceForm, DEVICE_STATUS_CONFIG } from "@/api/device/device.api";
import { showNotification } from "@/utils/notification";
// Props
interface Props {
  visible: boolean;
  deviceInfo?: DeviceForm;
}

// Emits
interface Emits {
  (e: "update:visible", value: boolean): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();
// 计算属性
const dialogVisible = computed({
  get: () => props.visible,
  set: (value) => emit("update:visible", value),
});

// 复制设备密钥
const handleCopySecret = () => {
  const secret = props.deviceInfo?.deviceSecret || "111111";
  navigator.clipboard
    .writeText(secret)
    .then(() => {
      showNotification("设备密钥已复制到剪贴板", { type: "success" });
    })
    .catch(() => {
      showNotification("复制失败", { type: "warning" });
    });
};

// 复制机器码
const handleCopyMachineCode = () => {
  const machineCode = props.deviceInfo?.machineCode || "111111";
  navigator.clipboard
    .writeText(machineCode)
    .then(() => {
      showNotification("机器码已复制到剪贴板", { type: "success" });
    })
    .catch(() => {
      showNotification("复制失败", { type: "warning" });
    });
};

// 关闭弹窗
const handleClose = () => {
  dialogVisible.value = false;
};
</script>

<style lang="scss" scoped></style>
