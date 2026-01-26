<template>
  <div class="upload-progress-container">
    <div class="upload-progress-card">
      <!-- 文件信息 -->
      <div class="upload-info">
        <div class="filename" :title="fileName">{{ fileName }}</div>
        <div class="file-size">{{ formatSize(uploadedSize) }} / {{ formatSize(fileSize) }}</div>
      </div>

      <!-- 进度条 -->
      <el-progress
        :percentage="percentage"
        :text-inside="true"
        :stroke-width="24"
        class="progress-bar"
        :format="progressText"
      />

      <!-- 操作按钮 -->
      <div class="upload-controls">
        <el-button
          size="small"
          type="danger"
          icon="close"
          :disabled="!canCancel"
          @click="handleCancel"
        >
          取消上传
        </el-button>
        <el-button
          v-if="showRetry && !isUploading"
          size="small"
          type="primary"
          icon="refresh"
          @click="handleRetry"
        >
          重试
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

interface Props {
  fileName: string;
  fileSize: number;
  uploadedSize?: number;
  percentage?: number;
  canCancel?: boolean;
  showRetry?: boolean;
  isUploading?: boolean;
  onCancel?: () => void;
  onRetry?: () => void;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: "cancel"): void;
  (e: "retry"): void;
}>();

const percentage = computed(() => props.percentage ?? 0);
const canCancel = computed(() => props.canCancel ?? true);
const isUploading = computed(() => props.isUploading ?? true);
const showRetry = computed(() => props.showRetry ?? false);
const uploadedSize = computed(() => props.uploadedSize ?? 0);

const handleCancel = () => {
  emit("cancel");
  props.onCancel?.();
};

const handleRetry = () => {
  emit("retry");
  props.onRetry?.();
};

const formatSize = (size: number) => {
  if (!size) return "0 B";
  const kb = 1024,
    mb = kb * 1024,
    gb = mb * 1024;
  if (size >= gb) return (size / gb).toFixed(2) + " GB";
  if (size >= mb) return (size / mb).toFixed(2) + " MB";
  if (size >= kb) return (size / kb).toFixed(2) + " KB";
  return size + " B";
};

// 自定义进度条文字显示
const progressText = (p: number) => {
  return `${formatSize(uploadedSize.value)} / ${formatSize(props.fileSize)} (${p}%)`;
};
</script>

<style scoped lang="scss">
.upload-progress-container {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 9999;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  padding: 12px;
  background-color: rgba(0, 0, 0, 0.4);
}

.upload-progress-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 320px;
  max-width: 420px;
  padding: 28px 36px;
  background-color: #fff;
  border-radius: 14px;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.2); // 阴影更明显
}

.upload-info {
  display: flex;
  justify-content: space-between;
  width: 100%;
  margin-bottom: 18px;
  font-size: 14px;
  color: #333;

  .filename {
    flex: 1;
    margin-right: 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .file-size {
    font-size: 13px;
    font-weight: 500;
    color: #555;
  }
}

.progress-bar {
  width: 100%;
  margin-bottom: 18px;

  .el-progress-bar__inner {
    background: linear-gradient(90deg, #409eff, #66b1ff);
    border-radius: 12px;
    transition: width 0.3s ease;
  }

  .el-progress-bar__text {
    font-weight: 600;
    color: #fff;
  }
}

.upload-controls {
  display: flex;
  gap: 12px;

  .el-button {
    min-width: 80px;
  }
}
:deep(.el-progress-bar__outer) {
  background-color: #b8b8b8;
}
</style>
