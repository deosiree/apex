<template>
  <el-drawer
    :model-value="visible"
    title="升级包详情"
    size="600px"
    :close-on-click-modal="false"
    draggable
    @update:model-value="emit('update:visible', $event)"
  >
    <el-descriptions :column="1" border>
      <el-descriptions-item label="升级包名称">
        {{ detailData.packageName }}
      </el-descriptions-item>
      <el-descriptions-item label="升级包版本">
        {{ detailData.packageVersion }}
      </el-descriptions-item>
      <el-descriptions-item label="状态">
        <el-tag type="success" size="small">
          {{ detailData.packageStatus === PACKAGE_STATUS.DRAFT ? "草稿" : "发布" }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="签名">
        {{ detailData.signature }}
      </el-descriptions-item>
      <el-descriptions-item label="升级包大小">
        {{ detailData.packageSize }}（B）
      </el-descriptions-item>
      <el-descriptions-item label="所属产品">
        {{ detailData.productDesc }}
      </el-descriptions-item>
      <el-descriptions-item label="待升级版本">
        <el-tag
          v-for="version in detailData.availableVersions"
          :key="version"
          type="primary"
          size="small"
          style="margin-right: 8px; margin-bottom: 4px"
        >
          {{ version }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="描述">
        {{ detailData.packageDesc }}
      </el-descriptions-item>
      <el-descriptions-item label="签名算法">
        {{ detailData.signAlgorithm }}
      </el-descriptions-item>
      <el-descriptions-item label="创建时间">
        {{ detailData.createTime }}
      </el-descriptions-item>
    </el-descriptions>
  </el-drawer>
</template>

<script setup lang="ts">
import { PACKAGE_STATUS } from "@/api/device/product.api";
defineOptions({
  name: "ProductDetailDialog",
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

<style lang="scss" scoped></style>
