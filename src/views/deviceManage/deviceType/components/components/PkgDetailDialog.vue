<template>
  <el-drawer
    :model-value="visible"
    title="升级包详情"
    size="600px"
    :close-on-click-modal="false"
    draggable
    append-to-body
    @update:model-value="emit('update:visible', $event)"
  >
    <el-descriptions :column="1" :border="true" :label-width="'15%'">
      <el-descriptions-item label="升级包名称" width="35%">
        {{ detailData.packageName }}
      </el-descriptions-item>
      <el-descriptions-item label="设备型号标识" width="35%">
        {{ detailData.deviceTypeMark }}
      </el-descriptions-item>
      <el-descriptions-item label="升级包版本" width="35%">
        {{ detailData.packageVersion }}
      </el-descriptions-item>
      <el-descriptions-item label="状态" width="35%">
        <el-tag :type="OTA_PACKAGE_STATUS_CONFIG[detailData.packageStatus].type" size="small">
          {{ OTA_PACKAGE_STATUS_CONFIG[detailData.packageStatus].label }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item
        :label="`${detailData.signAlgorithm ? detailData.signAlgorithm.toUpperCase() : '-'}`"
      >
        {{ detailData.signature }}
      </el-descriptions-item>
      <el-descriptions-item label="升级包大小" width="35%">
        {{ detailData.packageSize ? Number(detailData.packageSize / 1024 / 1024).toFixed(2) : 0 }}
        MB
      </el-descriptions-item>
      <el-descriptions-item label="待升级版本" width="35%">
        <template v-if="!detailData.supportAllVersions">
          <el-tag
            v-for="version in detailData.availableVersions"
            :key="version"
            type="primary"
            size="small"
            style="margin-right: 8px; margin-bottom: 4px"
          >
            {{ version }}
          </el-tag>
        </template>
        <span v-else>全部版本</span>
      </el-descriptions-item>
      <el-descriptions-item label="升级包描述" width="35%">
        <el-tooltip
          effect="light"
          :disabled="!detailData?.packageDesc"
          :content="detailData?.packageDesc"
          placement="top"
          :popper-style="{ 'max-width': '400px' }"
        >
          <div class="description-text-limit">
            {{ detailData?.packageDesc || "-" }}
          </div>
        </el-tooltip>
      </el-descriptions-item>
      <el-descriptions-item label="打包时间" width="35%">
        {{ detailData.createTime }}
      </el-descriptions-item>
      <el-descriptions-item label="上传时间" width="35%">
        {{ detailData.updateTime }}
      </el-descriptions-item>
    </el-descriptions>
  </el-drawer>
</template>

<script setup lang="ts">
import { OTA_PACKAGE_STATUS_CONFIG } from "@/api/device/ota.api";
defineOptions({
  name: "PackageDetailDialog",
  inheritAttrs: false,
});
// 定义组件属性
interface Props {
  visible: boolean;
  detailData: any;
}

// 定义组件事件
interface Emits {
  (e: "update:visible", value: boolean): void;
}

defineProps<Props>();
const emit = defineEmits<Emits>();
</script>

<style lang="scss" scoped>
.description-text-limit {
  display: -webkit-box;
  overflow: hidden;
  line-clamp: 3;
  word-break: break-all;
  -webkit-box-orient: vertical;
}
</style>
