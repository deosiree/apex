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
          :action="uploadAction"
          :before-upload="beforeUpload"
          :on-success="onUploadSuccess"
          :on-error="onUploadError"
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
            <div class="el-upload__tip">支持 .bin, .zip, .tar.gz 格式，文件大小不超过 100MB</div>
          </template>
        </el-upload>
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
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 响应式数据
const submitting = ref(false);
const fileList = ref([]);
const formRef = ref();
const uploadRef = ref();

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

const uploadAction = computed(() => {
  return "/api/upload/package"; // 替换为实际的上传接口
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
    productId: "",
    packageVersion: "",
    targetVersion: "",
    description: "",
    packageFile: "",
  });
  fileList.value = [];
  formRef.value?.clearValidate();
};

const beforeUpload = (file: File) => {
  const isValidType = /\.(bin|zip|tar\.gz)$/.test(file.name);
  const isValidSize = file.size / 1024 / 1024 < 100;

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

const onUploadSuccess = (response: any) => {
  formData.packageFile = response.data.url;
  ElMessage.success("文件上传成功");
};

const onUploadError = () => {
  ElMessage.error("文件上传失败");
};

// 暴露方法给父组件
defineExpose({
  resetForm,
});
</script>

<style lang="scss" scoped>
.upload-area {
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
</style>
