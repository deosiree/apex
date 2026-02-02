<template>
  <el-drawer
    id="newPackageDrawer"
    :model-value="visible"
    :title="title"
    size="600px"
    draggable
    :close-on-click-modal="false"
    append-to-body
    @update:model-value="emit('update:visible', $event)"
    @close="handleClose"
    @closed="handleClosed"
  >
    <el-form
      ref="formRef"
      v-loading="isFetching || isLocalUploading"
      :model="formData"
      :rules="formRules"
      label-width="120px"
    >
      <el-form-item label="上传升级包" prop="packageFile">
        <el-upload
          ref="uploadRef"
          :auto-upload="false"
          :http-request="handleCustomUpload"
          :before-upload="beforeUpload"
          :on-change="onFileChange"
          :on-remove="onFileRemove"
          :on-exceed="handleExceed"
          :file-list="fileList"
          :limit="1"
          accept=".tar.gz"
          drag
          class="upload-area"
        >
          <el-icon class="el-icon--upload"><Upload /></el-icon>
          <div class="el-upload__text">
            将文件拖到此处，或
            <em>点击上传</em>
          </div>
          <template #tip>
            <div class="el-upload__tip">
              包名规则：&lt;设备型号标识&gt;_&lt;补充说明&gt;_&lt;版本号&gt;_&lt;编译时间&gt;.tar.gz
              文件，且单文件大小上限为 1GB。 例：SY_install_v1.0.0_20260114.tar.gz
            </div>
          </template>
        </el-upload>
      </el-form-item>
      <el-form-item label="设备型号标识" prop="deviceTypeMark">
        <el-input v-model="formData.deviceTypeMark" placeholder="上传升级包后自动获取" readonly />
      </el-form-item>
      <el-form-item label="升级包名称" prop="packageName">
        <el-input v-model="formData.packageName" placeholder="上传升级包后自动获取" readonly />
      </el-form-item>
      <el-form-item label="升级包版本" prop="packageVersion">
        <el-input v-model="formData.packageVersion" placeholder="上传升级包后自动获取" readonly />
      </el-form-item>
      <el-form-item label="打包时间" prop="packageCreateTime">
        <el-date-picker
          v-model="formData.packageCreateTime"
          type="datetime"
          placeholder="上传升级包后自动获取"
          style="width: 100%"
          readonly
        />
      </el-form-item>
      <el-form-item label="支持所有版本" prop="supportAllVersions">
        <el-radio-group v-model="formData.supportAllVersions">
          <el-radio :value="true">是</el-radio>
          <el-radio :value="false" :disabled="!versionOptions.length">否</el-radio>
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
      <el-form-item label="升级包描述" prop="packageDesc">
        <el-input
          v-model="formData.packageDesc"
          type="textarea"
          maxlength="128"
          :rows="3"
          placeholder="请输入"
          resize="vertical"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="handleClose">取消</el-button>
        <el-button
          type="primary"
          :disabled="isFetching || isLocalUploading"
          :loading="submitting"
          size="small"
          @click="handleSubmit"
        >
          确定
        </el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, reactive, watch, nextTick } from "vue";
import { Upload } from "@element-plus/icons-vue";
import { calculateFileMD5 } from "@/utils/md5";
import { useDeviceTypeData } from "@/api/device/useDeviceTypeData";
import { showNotification } from "@/utils/notification";
const { isFetching, versionOptions, setVersionEmpty, getVersionList } = useDeviceTypeData();
import {
  usePackageNameValidator,
  parseBuildDateToDate,
} from "@/composables/usePackageNameValidator";
const { validateAndParse } = usePackageNameValidator();

// 定义组件属性
interface Props {
  visible: boolean;
  title: string;
  editData?: any;
}

// 定义组件事件
interface Emits {
  (e: "update:visible", value: boolean): void;
  (e: "confirm", data: any, callback: () => void): void;
  (e: "cancel"): void;
}

// 表单的类型定义
interface FormData {
  id: string;
  packageName: string;
  deviceTypeId: string;
  deviceTypeMark: string;
  packageVersion: string;
  supportAllVersions: boolean;
  targetVersion: string[];
  packageDesc: string;
  packageFile: string;
  packageFileName: string;
  packageFileMd5: string;
  packageCreateTime: string | Date;
}

// 使用 Element Plus 的类型定义
import type { UploadUserFile, UploadFile } from "element-plus";

const props = defineProps<Props>();
const emit = defineEmits<Emits>();
const isLocalUploading = ref(false); // 是否正在本地上传文件
// 响应式数据
const submitting = ref(false);
const fileList = ref<UploadUserFile[]>([]);
const formRef = ref();
const uploadFile = ref<File | null>(null);
const uploadRef = ref<any>(null);

// 表单数据
const formData = reactive<FormData>({
  id: "",
  packageName: "",
  deviceTypeId: "",
  deviceTypeMark: "",
  packageVersion: "",
  supportAllVersions: true,
  targetVersion: [] as string[],
  packageDesc: "",
  packageFile: "",
  packageFileName: "",
  packageFileMd5: "",
  packageCreateTime: "",
});

// 表单验证规则
const formRules = {
  packageFile: [
    {
      required: true,
      validator: (rule: any, value: any, callback: any) => {
        if (!uploadFile.value) {
          callback(new Error("请上传升级包"));
        } else {
          callback();
        }
      },
      trigger: "change",
    },
  ],
  targetVersion: [
    {
      validator: (rule: any, value: string[], callback: any) => {
        if (!formData.supportAllVersions) {
          if (!value || !value.length) {
            callback(new Error("请选择待升级版本"));
            return;
          }
        }
        callback();
      },
      trigger: "change",
    },
  ],
};

// 方法
const handleClose = () => {
  emit("update:visible", false);
  emit("cancel");
};

const handleClosed = () => {
  formRef.value?.clearValidate();
};

const handleSubmit = async () => {
  if (formData.supportAllVersions) {
    formData.targetVersion = [];
  }
  try {
    await formRef.value.validate();
    submitting.value = true;
    emit("confirm", { ...formData, uploadFile: uploadFile.value }, () => {
      submitting.value = false;
    });
  } catch {
    submitting.value = false;
  }
};

const resetForm = () => {
  Object.assign(formData, {
    id: "",
    packageName: "",
    packageVersion: "",
    supportAllVersions: true,
    targetVersion: [],
    packageDesc: "",
    packageFile: "",
    packageFileName: "",
    packageFileMd5: "",
    packageCreateTime: "",
    deviceTypeId: props.editData?.deviceTypeId || "",
    deviceTypeMark: props.editData?.deviceTypeMark || "",
  });
  fileList.value = [];
  nextTick(() => {
    formRef.value?.clearValidate();
  });
  resetUploadState();
};

const beforeUpload = (file: File) => {
  const isValidType = /\.(bin|zip|tar\.gz)$/.test(file.name);
  const isValidSize = file.size / 1024 / 1024 < 1024; // 支持最大 1G

  if (!isValidType) {
    showNotification("上传文件仅限于 .tar.gz 格式，且单文件大小上限为 1GB", { type: "error" });
    return false;
  }

  if (!isValidSize) {
    showNotification("文件大小不能超过 1G", { type: "error" });
    return false;
  }
  return true;
};

// 文件选择变化处理 - 修复替换问题
const onFileChange = async (file: UploadFile) => {
  isLocalUploading.value = true;
  if (!file?.raw) return;
  clearAutoFields();
  const rawFile = file.raw;
  if (!beforeUpload(rawFile)) {
    fileList.value = [];
    isLocalUploading.value = false;
    return;
  }
  const result = validateAndParse(rawFile.name, props.editData.deviceTypeMark);
  if (!result.ok) {
    showNotification(result.error, { type: "error" });
    uploadFile.value = null;
    fileList.value = [];
    clearAutoFields();
    resetVersionState();
    isLocalUploading.value = false;
    return;
  }
  try {
    const { deviceTypeMark, packageName, packageVersion, buildDate } = result.data;
    uploadFile.value = rawFile;
    formData.deviceTypeId = props.editData.deviceTypeId;
    formData.deviceTypeMark = deviceTypeMark;
    formData.packageName = packageName;
    formData.packageFileName = packageName;
    formData.packageVersion = packageVersion;
    formData.packageCreateTime = parseBuildDateToDate(buildDate);
    formData.packageFileMd5 = await calculateFileMD5(rawFile);
    fileList.value = [
      {
        name: rawFile.name,
        url: "",
        raw: rawFile,
        uid: file.uid,
        status: file.status || "ready",
        percentage: file.percentage || 0,
      },
    ];

    await getVersionList(formData.deviceTypeId, formData.packageVersion);
    await nextTick();
    formRef.value?.validateField("packageFile");
    isLocalUploading.value = false;
  } catch {
    isLocalUploading.value = false;
  }
};

const handleExceed = (files: File[]) => {
  uploadRef.value!.clearFiles();
  const file = files[0];
  uploadRef.value!.handleStart(file);
};

// 文件移除处理
const onFileRemove = () => {
  uploadFile.value = null;
  fileList.value = [];
  clearAutoFields();
  resetVersionState();
  setVersionEmpty();
  // 文件移除后触发验证
  formRef.value?.validateField("packageFile");
};

// 自定义上传处理
const handleCustomUpload = async (options: any) => {
  const { file } = options;
  if (!file) return;
};

// 重置上传状态
const resetUploadState = () => {
  uploadFile.value = null;
  formData.packageFileName = "";
  formData.packageFileMd5 = "";
};
const clearAutoFields = () => {
  formData.packageName = "";
  formData.packageVersion = "";
  formData.packageCreateTime = "";
  formData.packageFileName = "";
  formData.packageFileMd5 = "";
  formData.targetVersion = [];
};
const resetVersionState = () => {
  formData.supportAllVersions = true;
  formData.targetVersion = [];
};
watch(
  () => props.visible,
  (val) => {
    if (val) {
      resetForm();
      setVersionEmpty();
    }
  }
);
watch(
  () => versionOptions.value.length,
  (len) => {
    if (len === 0) {
      formData.supportAllVersions = true;
    }
  },
  { immediate: true }
);

defineExpose({
  resetForm,
  resetUploadState,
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
