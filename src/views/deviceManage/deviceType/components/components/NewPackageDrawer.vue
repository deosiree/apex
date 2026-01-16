<template>
  <el-drawer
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
      v-loading="isFetching"
      :model="formData"
      :rules="formRules"
      label-width="120px"
    >
      <el-form-item label="设备型号" prop="deviceTypeId">
        <el-select
          v-model="formData.deviceTypeId"
          disabled
          placeholder="请选择"
          style="width: 100%"
          @change="handleDeviceTypeChange"
        >
          <el-option
            v-for="deviceType in deviceTypeOptions"
            :key="deviceType.value"
            :label="deviceType.label"
            :value="deviceType.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="升级包名称" prop="packageName">
        <el-input v-model="formData.packageName" placeholder="请输入" maxlength="64" clearable />
      </el-form-item>
      <el-form-item label="升级包版本" prop="packageVersion">
        <el-input
          v-model="formData.packageVersion"
          placeholder="请输入版本号，如：1.0.0"
          maxlength="64"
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
          :disabled="!versionOptions.length"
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
        <div class="mt-4px text-12px color-[#909399]">
          待升级版本：通过输入正确的“升级包版本”进行获取
        </div>
      </el-form-item>
      <el-form-item label="打包时间" prop="packageCreateTime">
        <el-date-picker
          v-model="formData.packageCreateTime"
          type="date"
          placeholder="选择打包时间"
          style="width: 100%"
        />
      </el-form-item>
      <el-form-item label="上传升级包" prop="packageFile">
        <el-upload
          ref="uploadRef"
          :auto-upload="false"
          :http-request="handleCustomUpload"
          :before-upload="beforeUpload"
          :on-change="onFileChange"
          :on-remove="onFileRemove"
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
            <div class="el-upload__tip">上传文件仅限于 .tar.gz 格式，且单文件大小上限为 1GB。</div>
          </template>
        </el-upload>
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
          :disabled="isFetching"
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
import { ref, reactive, watch } from "vue";
import { Upload } from "@element-plus/icons-vue";
import { calculateFileMD5 } from "@/utils/md5";
import { useDeviceTypeData } from "@/api/device/useDeviceTypeData";
import { showNotification } from "@/utils/notification";
// 定义组件属性
interface Props {
  visible: boolean;
  title: string;
  editData?: any;
}
const { isFetching, deviceTypeOptions, loadDeviceTypeOptions, versionOptions, getVersionList } =
  useDeviceTypeData();
// 定义组件事件
interface Emits {
  (e: "update:visible", value: boolean): void;
  (e: "confirm", data: any, callback: () => void): void;
  (e: "cancel"): void;
  (e: "device-type-change", deviceTypeId: string): void;
}
// 表单的类型定义
interface FormData {
  id: string;
  packageName: string;
  deviceTypeId: string;
  packageVersion: string;
  supportAllVersions: boolean;
  targetVersion: string[];
  packageDesc: string;
  packageFile: string;
  packageFileName: string;
  packageFileMd5: string;
  packageCreateTime: string;
}
const props = defineProps<Props>();
const emit = defineEmits<Emits>();
// 响应式数据
const submitting = ref(false);
const fileList = ref([]);
const formRef = ref();
const uploadRef = ref();
const uploadFile = ref<File | null>(null);
// 版本格式：主版本号.次版本号.修订号，如：1.0.0、2.1.3
const versionRegex = /^\d+\.\d+\.\d+$/;
// 表单数据
const formData = reactive<FormData>({
  id: "",
  packageName: "",
  deviceTypeId: "",
  packageVersion: "",
  supportAllVersions: false,
  targetVersion: [] as string[],
  packageDesc: "",
  packageFile: "",
  packageFileName: "",
  packageFileMd5: "",
  packageCreateTime: "",
});
// 版本格式校验函数
const validateVersionFormat = (rule: any, value: string, callback: any) => {
  if (!value || !value.trim()) {
    callback(new Error("请输入升级包版本"));
    return;
  }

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
  deviceTypeId: [{ required: true, message: "请选择设备型号", trigger: "change" }],
  packageVersion: [
    { required: true, message: "请输入升级包版本", trigger: "blur" },
    { validator: validateVersionFormat, trigger: "blur" },
  ],
  targetVersion: [
    {
      validator: (rule: any, value: string[], callback: any) => {
        if (!formData.supportAllVersions && (!value || !value.length)) {
          callback(new Error("请选择待升级版本"));
        } else {
          callback();
        }
      },
      trigger: "change",
    },
    { required: true, message: "请选择待升级的版本", trigger: "change" },
  ],
  supportAllVersions: [{ required: true, message: "请选择是否支持所有版本", trigger: "change" }],
  packageCreateTime: [{ required: true, message: "请选择打包时间", trigger: "change" }],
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
};

// 监听弹窗显示状态
watch(
  () => props.visible,
  async (visible) => {
    if (visible) {
      try {
        resetForm();
        await loadDeviceTypeOptions();
        if (props.editData) {
          Object.assign(formData, props.editData);
          nextTick(() => {
            handleDeviceTypeChange(formData.deviceTypeId);
          });
        }
      } catch {
        return;
      }
    }
  },
  { immediate: false }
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
    submitting.value = true;
    emit("confirm", { ...formData, uploadFile: uploadFile.value }, () => {
      submitting.value = false;
    });
  } catch {
    submitting.value = false;
  }
};

/**
 * 处理设备型号选择变化
 */
const handleDeviceTypeChange = (deviceTypeId: string) => {
  if (!deviceTypeId) return;
  // 清空待升级版本选择
  formData.targetVersion = [];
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
    packageDesc: "",
    packageFile: "",
    packageFileName: "",
    packageFileMd5: "",
    packageCreateTime: "",
    deviceTypeId: props.editData?.deviceTypeId || "",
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

// 文件选择变化处理
const onFileChange = async (file: any) => {
  if (file && file.raw) {
    // 验证文件类型和大小
    if (!beforeUpload(file.raw)) {
      // 清空无效文件
      fileList.value = [];
      uploadFile.value = null;
      return;
    }

    uploadFile.value = file.raw;
    formData.packageFileName = file.raw.name;
    formData.packageFileMd5 = await calculateFileMD5(file.raw);

    // 延迟验证，确保数据已更新
    nextTick(() => {
      formRef.value?.validateField("packageFile");
    });
  }
};

// 文件移除处理
const onFileRemove = () => {
  uploadFile.value = null;
  formData.packageFileName = "";
  formData.packageFileMd5 = "";
  fileList.value = [];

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
watch(
  () => formData.packageVersion,
  async (newVersion) => {
    // 清空已选待升级版本
    formData.targetVersion = [];
    versionOptions.value = [];
    if (!formData.deviceTypeId) return;
    if (!newVersion) return;
    // 版本格式校验
    if (!versionRegex.test(newVersion.trim())) return;
    const list = await getVersionList(formData.deviceTypeId, newVersion.trim());
    // 查询待升级版本
    formData.supportAllVersions = list.length === 0;
  }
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
