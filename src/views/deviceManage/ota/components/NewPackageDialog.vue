<template>
  <el-dialog
    :model-value="visible"
    :title="dialogTitle"
    width="600px"
    draggable
    @update:model-value="emit('update:visible', $event)"
    @close="handleClose"
    @closed="handleClosed"
  >
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="120px">
      <el-form-item label="升级包名称" prop="packageName" required>
        <el-input v-model="formData.packageName" placeholder="请输入" clearable />
      </el-form-item>

      <el-form-item label="所属产品" prop="productId" required>
        <el-select v-model="formData.productId" placeholder="请选择" style="width: 100%">
          <el-option
            v-for="product in productOptions"
            :key="product.value"
            :label="product.label"
            :value="product.value"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="升级包版本" prop="packageVersion" required>
        <el-select v-model="formData.packageVersion" placeholder="请选择" style="width: 100%">
          <el-option
            v-for="version in versionOptions"
            :key="version.value"
            :label="version.label"
            :value="version.value"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="待升级版本" prop="targetVersion" required>
        <el-select v-model="formData.targetVersion" placeholder="请选择" style="width: 100%">
          <el-option
            v-for="version in versionOptions"
            :key="version.value"
            :label="version.label"
            :value="version.value"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="上传升级包" prop="packageFile" required>
        <el-upload
          ref="uploadRef"
          :auto-upload="false"
          :http-request="handleCustomUpload"
          :before-upload="beforeUpload"
          :on-change="onFileChange"
          :file-list="fileList"
          :limit="1"
          accept=".bin,.zip,.tar.gz"
          drag
          class="upload-area"
        >
          <el-icon class="el-icon--upload"><Upload /></el-icon>
          <div class="el-upload__text">
            将文件拖到此处，或
            <em>点击上传</em>
          </div>
          <template #tip>
            <div class="el-upload__tip">支持 .bin, .zip, .tar.gz 格式，最大支持 2GB</div>
          </template>
        </el-upload>

        <!-- 上传进度和控制 -->
        <div v-if="uploadFile && uploadStatus !== 'idle'" class="upload-progress-container">
          <div class="upload-info">
            <span class="filename">{{ uploadFile.name }}</span>
            <span class="file-size">{{ formatFileSize(uploadFile.size) }}</span>
          </div>

          <div class="progress-bar">
            <el-progress
              :percentage="uploadProgress"
              :status="uploadStatus === 'error' ? 'exception' : undefined"
              :stroke-width="8"
            />
            <div class="progress-details">
              <span>
                {{ formatFileSize(uploadedBytes) }} / {{ formatFileSize(uploadFile.size) }}
              </span>
              <span v-if="uploadSpeed > 0" class="upload-speed">
                {{ formatFileSize(uploadSpeed) }}/s
              </span>
            </div>
          </div>

          <div class="upload-controls">
            <el-button v-if="uploadStatus === 'uploading'" size="small" @click="pauseUpload">
              暂停
            </el-button>
            <el-button
              v-if="uploadStatus === 'paused'"
              size="small"
              type="primary"
              @click="resumeUpload"
            >
              继续
            </el-button>
            <el-button
              v-if="['uploading', 'paused', 'error'].includes(uploadStatus)"
              size="small"
              type="danger"
              @click="cancelUpload"
            >
              取消
            </el-button>
          </div>

          <div v-if="uploadStatus === 'error'" class="upload-error">
            <el-alert :title="uploadError" type="error" :closable="false" show-icon />
            <el-button size="small" type="primary" class="mt-2" @click="retryUpload">
              重试
            </el-button>
          </div>
        </div>
      </el-form-item>

      <el-form-item label="升级包描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入"
          resize="vertical"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from "vue";
import { ElMessage } from "element-plus";
import { Upload } from "@element-plus/icons-vue";
import { calculateFileMD5Base64, calculateChunkMD5Base64 } from "@/utils/md5";

// 定义组件属性
interface Props {
  visible: boolean;
  editData?: any;
  productOptions: Array<{ label: string; value: string }>;
  versionOptions: Array<{ label: string; value: string }>;
}

// 定义组件事件
interface Emits {
  (e: "update:visible", value: boolean): void;
  (e: "confirm", data: any): void;
  (e: "cancel"): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 响应式数据
const submitting = ref(false);
const fileList = ref([]);
const formRef = ref();
const uploadRef = ref();

// 大文件上传相关状态
const uploadFile = ref<File | null>(null);
const uploadStatus = ref<"idle" | "uploading" | "paused" | "completed" | "error">("idle");
const uploadProgress = ref(0);
const uploadedBytes = ref(0);
const uploadSpeed = ref(0);
const uploadError = ref("");
const uploadId = ref("");
const uploadedParts = ref<Array<{ partNumber: number; etag: string; size: number }>>([]);
const abortController = ref<AbortController | null>(null);
const lastUploadTime = ref(0);
const lastUploadedBytes = ref(0);

// 分片上传配置
const CHUNK_SIZE = 8 * 1024 * 1024; // 8MB 分片
const MAX_CONCURRENT_CHUNKS = 4; // 最大并发分片数

// 表单数据
const formData = reactive({
  id: "",
  packageName: "",
  productId: "",
  packageVersion: "",
  targetVersion: "",
  description: "",
  packageFile: "",
});

// 表单验证规则
const formRules = {
  packageName: [{ required: true, message: "升级包名称不能为空", trigger: "blur" }],
  productId: [{ required: true, message: "请选择所属产品", trigger: "change" }],
  packageVersion: [{ required: true, message: "请选择升级包版本", trigger: "change" }],
  targetVersion: [{ required: true, message: "请选择待升级版本", trigger: "change" }],
  packageFile: [{ required: true, message: "请上传升级包文件", trigger: "change" }],
};

// 计算属性
const dialogTitle = computed(() => {
  return formData.id ? "编辑升级包" : "新建升级包";
});

// const uploadAction = computed(() => {
//   return "/api/upload/package"; // 替换为实际的上传接口
// });

// 监听编辑数据变化
watch(
  () => props.editData,
  (newData) => {
    if (newData) {
      Object.assign(formData, newData);
    }
  },
  { immediate: true }
);

// 监听弹窗显示状态
watch(
  () => props.visible,
  (newVisible) => {
    if (newVisible && !props.editData) {
      resetForm();
    }
  }
);

// 方法
const handleClose = () => {
  emit("update:visible", false);
  emit("cancel");
};

const handleClosed = () => {
  formRef.value?.clearValidate();
};

const handleSubmit = async () => {
  try {
    await formRef.value.validate();

    // 检查是否有文件正在上传
    if (uploadStatus.value === "uploading") {
      ElMessage.warning("请等待文件上传完成");
      return;
    }

    // 检查是否已上传文件
    if (!formData.packageFile) {
      ElMessage.warning("请先上传升级包文件");
      return;
    }

    submitting.value = true;
    emit("confirm", { ...formData });
  } catch (error) {
    console.error("表单验证失败:", error);
  } finally {
    submitting.value = false;
  }
};

const resetForm = () => {
  Object.assign(formData, {
    id: "",
    packageName: "",
    packageVersion: "",
    targetVersion: "",
    description: "",
    packageFile: "",
  });
  fileList.value = [];
  formRef.value?.clearValidate();
  resetUploadState();
};

const beforeUpload = (file: File) => {
  const isValidType = /\.(bin|zip|tar\.gz)$/.test(file.name);
  const isValidSize = file.size / 1024 / 1024 / 1024 < 2; // 支持最大 2GB

  if (!isValidType) {
    ElMessage.error("只支持 .bin, .zip, .tar.gz 格式的文件");
    return false;
  }

  if (!isValidSize) {
    ElMessage.error("文件大小不能超过 2GB");
    return false;
  }
  return true;
};

// 文件选择变化处理
const onFileChange = (file: any) => {
  if (file && file.raw) {
    uploadFile.value = file.raw;
    uploadStatus.value = "idle";
    uploadProgress.value = 0;
    uploadedBytes.value = 0;
    uploadSpeed.value = 0;
    uploadError.value = "";
    uploadedParts.value = [];
  }
};

// 自定义上传处理
const handleCustomUpload = async (options: any) => {
  const { file } = options;
  if (!file) return;

  try {
    await startUpload(file);
  } catch (error) {
    console.error("上传失败:", error);
    uploadError.value = error instanceof Error ? error.message : "上传失败";
    uploadStatus.value = "error";
  }
};

// 开始上传
const startUpload = async (file: File) => {
  uploadFile.value = file;
  uploadStatus.value = "uploading";
  uploadProgress.value = 0;
  uploadedBytes.value = 0;
  uploadSpeed.value = 0;
  uploadError.value = "";

  // 初始化上传
  await initUpload(file);

  // 开始分片上传
  await uploadChunks(file);

  // 完成上传
  await completeUpload();

  uploadStatus.value = "completed";
  formData.packageFile = uploadId.value;
  ElMessage.success("文件上传成功");
};

// 初始化上传
const initUpload = async (file: File) => {
  try {
    // 计算文件的MD5值（Base64编码）
    const fileMD5 = await calculateFileMD5Base64(file);
    console.log("fileMD5", fileMD5);

    // 这里调用后端接口初始化分片上传
    const response = await fetch("/api/upload/init", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        filename: file.name,
        size: file.size,
        contentType: file.type || "application/octet-stream",
        fileMD5, // 添加文件MD5值
      }),
    });

    if (!response.ok) {
      throw new Error("初始化上传失败");
    }

    const data = await response.json();
    uploadId.value = data.uploadId;
    uploadedParts.value = data.uploadedParts || [];

    // 计算已上传的字节数
    uploadedBytes.value = uploadedParts.value.reduce((sum, part) => sum + part.size, 0);
    updateProgress();
  } catch (error) {
    throw new Error(`初始化上传失败: ${error instanceof Error ? error.message : "未知错误"}`);
  }
};

// 上传分片
const uploadChunks = async (file: File) => {
  const chunks = createChunks(file);
  const remainingChunks = chunks.filter(
    (chunk) => !uploadedParts.value.find((part) => part.partNumber === chunk.partNumber)
  );

  if (remainingChunks.length === 0) {
    return; // 所有分片都已上传
  }

  // 并发上传分片
  const chunkGroups = chunkArray(remainingChunks, MAX_CONCURRENT_CHUNKS);

  for (const group of chunkGroups) {
    if (uploadStatus.value === "paused") {
      await waitForResume();
    }

    if (uploadStatus.value === "error") {
      throw new Error("上传被中断");
    }

    await Promise.all(group.map((chunk) => uploadChunk(chunk, file)));
  }
};

// 创建分片
const createChunks = (file: File) => {
  const chunks = [];
  let partNumber = 1;

  for (let start = 0; start < file.size; start += CHUNK_SIZE) {
    const end = Math.min(start + CHUNK_SIZE, file.size);
    chunks.push({
      partNumber,
      blob: file.slice(start, end),
      start,
      end,
      size: end - start,
    });
    partNumber++;
  }

  return chunks;
};

// 数组分组
const chunkArray = <T,>(array: T[], size: number): T[][] => {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
};

// 上传单个分片
const uploadChunk = async (chunk: any, file: File) => {
  try {
    // 获取分片上传签名
    const signResponse = await fetch("/api/upload/sign", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        uploadId: uploadId.value,
        partNumber: chunk.partNumber,
      }),
    });

    if (!signResponse.ok) {
      throw new Error(`获取分片 ${chunk.partNumber} 签名失败`);
    }

    const signData = await signResponse.json();

    // 计算分片的MD5值（Base64编码）
    const chunkMD5 = await calculateChunkMD5Base64(chunk.blob);

    // 上传分片到对象存储，添加Content-MD5头进行校验
    const uploadResponse = await fetch(signData.presignedUrl, {
      method: "PUT",
      body: chunk.blob,
      headers: {
        "Content-Type": file.type || "application/octet-stream",
        "Content-MD5": chunkMD5, // 添加分片MD5值用于对象存储校验
      },
    });

    if (!uploadResponse.ok) {
      // 检查是否是MD5校验失败
      if (uploadResponse.status === 500) {
        throw new Error(`分片 ${chunk.partNumber} MD5校验失败，请重试`);
      }
      throw new Error(`上传分片 ${chunk.partNumber} 失败`);
    }

    const etag = uploadResponse.headers.get("ETag")?.replace(/"/g, "") || "";

    // 记录已上传的分片
    uploadedParts.value.push({
      partNumber: chunk.partNumber,
      etag,
      size: chunk.size,
    });

    uploadedBytes.value += chunk.size;
    updateProgress();
  } catch (error) {
    throw new Error(
      `分片 ${chunk.partNumber} 上传失败: ${error instanceof Error ? error.message : "未知错误"}`
    );
  }
};

// 完成上传
const completeUpload = async () => {
  try {
    const response = await fetch("/api/upload/complete", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        uploadId: uploadId.value,
        parts: uploadedParts.value.sort((a, b) => a.partNumber - b.partNumber),
      }),
    });

    if (!response.ok) {
      throw new Error("完成上传失败");
    }
  } catch (error) {
    throw new Error(`完成上传失败: ${error instanceof Error ? error.message : "未知错误"}`);
  }
};

// 更新进度
const updateProgress = () => {
  if (uploadFile.value) {
    uploadProgress.value = Math.floor((uploadedBytes.value / uploadFile.value.size) * 100);

    // 计算上传速度
    const now = Date.now();
    if (lastUploadTime.value > 0) {
      const timeDiff = (now - lastUploadTime.value) / 1000;
      const bytesDiff = uploadedBytes.value - lastUploadedBytes.value;
      if (timeDiff > 0) {
        uploadSpeed.value = bytesDiff / timeDiff;
      }
    }
    lastUploadTime.value = now;
    lastUploadedBytes.value = uploadedBytes.value;
  }
};

// 等待恢复
const waitForResume = () => {
  return new Promise<void>((resolve) => {
    const checkResume = () => {
      if (uploadStatus.value === "uploading") {
        resolve();
      } else if (uploadStatus.value === "paused") {
        setTimeout(checkResume, 100);
      } else {
        resolve(); // 其他状态也继续
      }
    };
    checkResume();
  });
};

// 暂停上传
const pauseUpload = () => {
  uploadStatus.value = "paused";
  if (abortController.value) {
    abortController.value.abort();
  }
};

// 恢复上传
const resumeUpload = () => {
  if (uploadFile.value) {
    uploadStatus.value = "uploading";
    startUpload(uploadFile.value);
  }
};

// 取消上传
const cancelUpload = () => {
  uploadStatus.value = "idle";
  if (abortController.value) {
    abortController.value.abort();
  }
  resetUploadState();
};

// 重试上传
const retryUpload = () => {
  if (uploadFile.value) {
    uploadStatus.value = "uploading";
    startUpload(uploadFile.value);
  }
};

// 重置上传状态
const resetUploadState = () => {
  uploadFile.value = null;
  uploadStatus.value = "idle";
  uploadProgress.value = 0;
  uploadedBytes.value = 0;
  uploadSpeed.value = 0;
  uploadError.value = "";
  uploadId.value = "";
  uploadedParts.value = [];
  lastUploadTime.value = 0;
  lastUploadedBytes.value = 0;
};

// 格式化文件大小
const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};

// const onUploadSuccess = (response: any) => {
//   formData.packageFile = response.data.url;
//   ElMessage.success("文件上传成功");
// };
//
// const onUploadError = () => {
//   ElMessage.error("文件上传失败");
// };

// 暴露方法给父组件
defineExpose({
  resetForm,
  resetUploadState,
  startUpload,
  pauseUpload,
  resumeUpload,
  cancelUpload,
});
</script>

<style lang="scss" scoped>
.upload-area {
  width: 100%;
  :deep(.el-upload-dragger) {
    width: 100%;
    height: 200px;
    background-color: var(--el-fill-color-light);
    border: 2px dashed var(--el-border-color);
    border-radius: 8px;
    transition: all 0.3s;

    &:hover {
      background-color: var(--el-fill-color);
      border-color: var(--el-color-primary);
    }
  }

  :deep(.el-icon--upload) {
    margin-bottom: 16px;
    font-size: 48px;
    color: var(--el-text-color-placeholder);
  }

  :deep(.el-upload__text) {
    font-size: 14px;
    color: var(--el-text-color-regular);

    em {
      font-style: normal;
      font-weight: 600;
      color: var(--el-color-primary);
    }
  }
  :deep(.el-form-item__content) {
    width: 100% !important;
  }

  :deep(.el-upload__tip) {
    margin-top: 8px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}

.dialog-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

// 上传进度容器样式
.upload-progress-container {
  padding: 16px;
  margin-top: 16px;
  background-color: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;

  .upload-info {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;

    .filename {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      font-weight: 500;
      color: var(--el-text-color-primary);
      white-space: nowrap;
    }

    .file-size {
      margin-left: 12px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }
  }

  .progress-bar {
    margin-bottom: 16px;

    .progress-details {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 8px;
      font-size: 12px;
      color: var(--el-text-color-secondary);

      .upload-speed {
        font-weight: 500;
        color: var(--el-color-success);
      }
    }
  }

  .upload-controls {
    display: flex;
    gap: 8px;
    margin-bottom: 16px;
  }

  .upload-error {
    .mt-2 {
      margin-top: 8px;
    }
  }
}
</style>
