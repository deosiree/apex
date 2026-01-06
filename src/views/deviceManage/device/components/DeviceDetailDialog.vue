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
    <el-descriptions :column="2" :border="true" :label-width="'15%'">
      <el-descriptions-item label="设备名称" width="35%">
        {{ deviceInfo?.deviceName ?? "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="设备ID" width="35%">
        {{ deviceInfo?.deviceKey || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="机器码" class-name="des-copy">
        <el-tooltip
          effect="light"
          :disabled="!deviceInfo?.machineCode"
          :content="deviceInfo?.machineCode"
          placement="top"
          :popper-style="{ 'max-width': '400px' }"
        >
          <div class="description-text-limit">
            {{ deviceInfo?.machineCode || "-" }}
          </div>
        </el-tooltip>
        <el-button type="primary" link size="small" @click="handleCopyMachineCode">复制</el-button>
      </el-descriptions-item>
      <el-descriptions-item label="设备密钥" class-name="des-copy">
        <el-tooltip
          effect="light"
          :disabled="!deviceInfo?.deviceSecret"
          :content="deviceInfo?.deviceSecret"
          placement="top"
          :popper-style="{ 'max-width': '400px' }"
        >
          <div class="description-text-limit">
            {{ deviceInfo?.deviceSecret || "-" }}
          </div>
        </el-tooltip>
        <el-button type="primary" link size="small" @click="handleCopySecret">复制</el-button>
      </el-descriptions-item>
      <el-descriptions-item label="设备标识" width="35%">
        {{ deviceInfo?.deviceMark ?? "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="设备描述" width="35%">
        <el-tooltip
          effect="light"
          :disabled="!deviceInfo?.deviceDesc"
          :content="deviceInfo?.deviceDesc"
          placement="top"
          :popper-style="{ 'max-width': '400px' }"
        >
          <div class="description-text-limit">
            {{ deviceInfo?.deviceDesc || "-" }}
          </div>
        </el-tooltip>
      </el-descriptions-item>
      <el-descriptions-item label="当前状态" width="35%">
        <el-tag
          v-if="DEVICE_STATUS_CONFIG[deviceInfo?.status]"
          :type="DEVICE_STATUS_CONFIG[deviceInfo?.status].type"
          size="small"
        >
          {{ DEVICE_STATUS_CONFIG[deviceInfo?.status].label }}
        </el-tag>
        <el-tag v-else type="info" size="small">未知状态</el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="租户名称" width="35%">
        {{ deviceInfo?.tenantName || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="租户ID" width="35%">
        {{ deviceInfo?.tenantId || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="设备型号描述" width="35%">
        {{ deviceInfo?.deviceTypeDesc || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="设备型号标识" width="35%">
        {{ deviceInfo?.deviceTypeName || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="固件版本" width="35%">
        {{ deviceInfo?.version || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="创建时间" width="35%">
        {{ deviceInfo?.createTime || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="激活时间" width="35%">
        {{ deviceInfo?.activateTime || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="在线时间" width="35%">
        {{ deviceInfo?.lastOnlineTime || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="地区" width="35%">
        {{ deviceInfo?.address || "-" }}
      </el-descriptions-item>
      <el-descriptions-item label="IP地址" :span="2">
        <div class="ip-scroll-container">
          <div class="ip-group">
            <template v-if="deviceInfo?.ips && deviceInfo.ips.length > 0">
              <el-tag
                v-for="(ip, index) in deviceInfo.ips"
                :key="index"
                theme="plain"
                class="ip-tag"
              >
                {{ ip }}
              </el-tag>
            </template>
            <span v-else>-</span>
          </div>
        </div>
      </el-descriptions-item>
    </el-descriptions>
  </el-dialog>
</template>

<script setup lang="ts">
import { DeviceForm, DEVICE_STATUS_CONFIG } from "@/api/device/device.api";
import { showNotification } from "@/utils/notification";
import { copyToClipboard } from "@/utils/clipboard";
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
  const secret = props.deviceInfo?.deviceSecret || "";
  copyToClipboard(
    secret,
    showNotification, // 传入你的通知函数
    "设备密钥已复制到剪贴板"
  );
};

// 复制机器码
const handleCopyMachineCode = () => {
  const machineCode = props.deviceInfo?.machineCode || "";
  copyToClipboard(
    machineCode,
    showNotification, // 传入你的通知函数
    "机器码已复制到剪贴板"
  );
};

// 关闭弹窗
const handleClose = () => {
  dialogVisible.value = false;
};
</script>

<style lang="scss" scoped>
:deep(.des-copy) {
  display: flex;
  flex-direction: row;
  border-top: none !important;
  border-bottom: none !important;
  border-left: none !important;
}
.description-text-limit {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  word-break: break-all;
  -webkit-box-orient: vertical;
}
.ip-scroll-container {
  /* 设置最大高度 */
  max-height: 100px;
  padding: 5px;
  overflow-y: auto;
}

.ip-group {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 24px;
  align-items: center;
}

.ip-scroll-container::-webkit-scrollbar-thumb {
  background: #e5e7eb;
  border-radius: 10px;
}
</style>
