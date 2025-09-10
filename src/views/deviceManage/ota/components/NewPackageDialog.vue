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
      <el-form-item label="升级包名称" prop="packageName">
        <el-input v-model="formData.packageName" placeholder="请输入" clearable />
      </el-form-item>

      <el-form-item label="所属产品" prop="productId">
        <el-select
          v-model="formData.productId"
          placeholder="请选择"
          style="width: 100%"
          @change="handleProductChange"
        >
          <el-option
            v-for="product in productOptions"
            :key="product.value"
            :label="product.label"
            :value="product.value"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="升级包版本" prop="packageVersion">
        <el-input
          v-model="formData.packageVersion"
          placeholder="请输入版本号，如：1.0.0"
          clearable
          style="width: 100%"
        />
        <div class="mt-4px text-12px color-[#909399]">
          版本格式：主版本号.次版本号.修订号，如：1.0.0、2.1.3
        </div>
      </el-form-item>

      <el-form-item label="支持所有版本" prop="supportAllVersions">
        <el-radio-group
          v-model="formData.supportAllVersions"
          @change="handleSupportAllVersionsChange"
        >
          <el-radio :value="true">是</el-radio>
          <el-radio :value="false">否</el-radio>
        </el-radio-group>
      </el-form-item>

      <el-form-item v-if="!formData.supportAllVersions" label="待升级版本" prop="targetVersion">
        <el-select
          v-model="formData.targetVersion"
          placeholder="请选择"
          multiple
          collapse-tags
          collapse-tags-tooltip
          style="width: 100%"
        >
          <el-option
            v-for="version in versionOptions"
            :key="version.value"
            :label="version.label"
            :value="version.value"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="上传升级包" prop="packageFile">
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
            <div class="el-upload__tip">支持 .bin, .zip, .tar.gz 格式，最大支持 100M</div>
          </template>
        </el-upload>

        <!-- 上传进度 -->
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
  (e: "product-change", productId: string): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 响应式数据
const submitting = ref(false);
const fileList = ref([]);
const formRef = ref();
const uploadRef = ref();

// 文件上传相关状态
const uploadFile = ref<File | null>(null);
const uploadStatus = ref<"idle" | "uploading" | "completed" | "error">("idle");
const uploadProgress = ref(0);
const uploadedBytes = ref(0);
const uploadSpeed = ref(0);
const uploadError = ref("");
const lastUploadTime = ref(0);
const lastUploadedBytes = ref(0);

// 表单数据
const formData = reactive({
  id: "",
  packageName: "",
  productId: "",
  packageVersion: "",
  supportAllVersions: false,
  targetVersion: [] as string[],
  description: "",
  packageFile: "",
  packageFileName: "",
});

// 版本格式校验函数
const validateVersionFormat = (rule: any, value: string, callback: any) => {
  if (!value || value.trim() === "") {
    callback(new Error("请输入升级包版本"));
    return;
  }

  // 版本格式：主版本号.次版本号.修订号，如：1.0.0、2.1.3
  const versionRegex = /^\d+\.\d+\.\d+$/;
  if (!versionRegex.test(value.trim())) {
    callback(new Error("版本格式不正确，应为：主版本号.次版本号.修订号，如：1.0.0"));
    return;
  }

  // 检查版本号是否合理（每个部分不超过3位数）
  const parts = value.trim().split(".");
  for (const part of parts) {
    if (parseInt(part) > 999) {
      callback(new Error("版本号各部分不能超过999"));
      return;
    }
  }

  callback();
};

// 表单验证规则
const formRules = {
  packageName: [{ required: true, message: "升级包名称不能为空", trigger: "blur" }],
  productId: [{ required: true, message: "请选择所属产品", trigger: "change" }],
  packageVersion: [
    { required: true, message: "请输入升级包版本", trigger: "blur" },
    { validator: validateVersionFormat, trigger: "blur" },
  ],
  targetVersion: [
    {
      validator: (rule: any, value: string[], callback: any) => {
        if (!formData.supportAllVersions && (!value || value.length === 0)) {
          callback(new Error("请选择待升级版本"));
        } else {
          callback();
        }
      },
      trigger: "change",
    },
    { required: true, message: "请选择待升级的版本", trigger: "blur" },
  ],
  supportAllVersions: [{ required: true, message: "请选择是否支持所有版本", trigger: "blur" }],
  packageFile: [{ required: true, message: "请上传升级包", trigger: "blur" }],
};

// 计算属性
const dialogTitle = computed(() => {
  return formData.id ? "编辑升级包" : "新建升级包";
});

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
  () => {
    resetForm();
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
    // if (uploadStatus.value === "uploading") {
    //   ElMessage.warning("请等待文件上传完成");
    //   return;
    // }

    // // 检查是否已上传文件
    // if (!formData.packageFile) {
    //   ElMessage.warning("请先上传升级包文件");
    //   return;
    // }

    submitting.value = true;
    emit("confirm", { ...formData });
  } catch (error) {
    console.error("表单验证失败:", error);
  } finally {
    submitting.value = false;
  }
};

/**
 * 处理产品选择变化
 */
const handleProductChange = (productId: string) => {
  // 清空待升级版本选择
  formData.targetVersion = [];
  // 通知父组件产品变化，获取对应的版本列表
  emit("product-change", productId);
};

/**
 * 处理支持所有版本变化
 */
const handleSupportAllVersionsChange = (value: string | number | boolean | undefined) => {
  const boolValue = Boolean(value);
  if (boolValue) {
    // 如果选择支持所有版本，清空待升级版本
    formData.targetVersion = [];
  }
  // 重新验证表单
  formRef.value?.validateField("targetVersion");
};

const resetForm = () => {
  Object.assign(formData, {
    id: "",
    packageName: "",
    packageVersion: "",
    supportAllVersions: false,
    targetVersion: [],
    description: "",
    packageFile: "",
    packageFileName: "",
    productId: "",
  });
  fileList.value = [];
  formRef.value?.clearValidate();
  resetUploadState();
};

const beforeUpload = (file: File) => {
  const isValidType = /\.(bin|zip|tar\.gz)$/.test(file.name);
  const isValidSize = file.size / 1024 / 1024 < 100; // 支持最大 100MB

  if (!isValidType) {
    ElMessage.error("只支持 .bin, .zip, .tar.gz 格式的文件");
    return false;
  }

  if (!isValidSize) {
    ElMessage.error("文件大小不能超过 100MB");
    return false;
  }
  return true;
};

// 文件选择变化处理
const onFileChange = (file: any) => {
  console.log("file", file);
  if (file && file.raw) {
    uploadFile.value = file.raw;
    uploadStatus.value = "idle";
    uploadProgress.value = 0;
    uploadedBytes.value = 0;
    uploadSpeed.value = 0;
    uploadError.value = "";
    formData.packageFileName = file.raw.name;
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

  try {
    // 创建FormData
    const uploadFormData = new FormData();
    uploadFormData.append("file", file);
    uploadFormData.append("filename", file.name);

    // 使用XMLHttpRequest支持上传进度
    const xhr = new XMLHttpRequest();

    // 监听上传进度
    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        uploadProgress.value = Math.round((event.loaded / event.total) * 100);
        uploadedBytes.value = event.loaded;

        // 计算上传速度
        const now = Date.now();
        if (lastUploadTime.value > 0) {
          const timeDiff = (now - lastUploadTime.value) / 1000;
          const bytesDiff = event.loaded - lastUploadedBytes.value;
          if (timeDiff > 0) {
            uploadSpeed.value = bytesDiff / timeDiff;
          }
        }
        lastUploadTime.value = now;
        lastUploadedBytes.value = event.loaded;
      }
    });

    // 监听上传完成
    xhr.addEventListener("load", () => {
      if (xhr.status === 200) {
        const response = JSON.parse(xhr.responseText);
        uploadStatus.value = "completed";
        formData.packageFile = response.data?.url || response.data?.fileId || "uploaded";
        // 保存文件名到 packageFileName 字段
        formData.packageFileName = file.name;
        ElMessage.success("文件上传成功");
      } else {
        throw new Error(`上传失败: ${xhr.statusText}`);
      }
    });

    // 监听上传错误
    xhr.addEventListener("error", () => {
      throw new Error("网络错误，上传失败");
    });

    // 发送请求
    xhr.open("POST", "/api/upload/package");
    xhr.send(uploadFormData);
  } catch (error) {
    uploadStatus.value = "error";
    uploadError.value = error instanceof Error ? error.message : "上传失败";
    throw error;
  }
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
  lastUploadTime.value = 0;
  lastUploadedBytes.value = 0;
  formData.packageFileName = "";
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
  retryUpload,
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
