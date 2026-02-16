<template>
  <el-dialog
    v-model="visible"
    title="导入菜单"
    width="600px"
    draggable
    :close-on-click-modal="false"
    @close="handleClose"
    @closed="handleClosed"
  >
    <ElForm
      ref="importFormRef"
      :model="importFormData"
      :rules="importFormRules"
      label-width="100px"
    >
      <el-form-item label="选择文件" prop="files">
        <el-upload
          ref="uploadRef"
          v-model:file-list="importFormData.files"
          class="w-full"
          accept="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
          :drag="true"
          :limit="1"
          :auto-upload="false"
          :on-exceed="handleFileExceed"
        >
          <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
          <div class="el-upload__text">
            将文件拖到此处，或
            <em>点击上传</em>
          </div>
          <template #tip>
            <div class="el-upload__tip">
              格式为*.xlsx / *.xls，文件不超过一个
              <el-link
                type="primary"
                icon="download"
                underline="never"
                @click="handleDownloadTemplate"
              >
                下载模板
              </el-link>
            </div>
          </template>
        </el-upload>
      </el-form-item>
    </ElForm>

    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="handleClose">取 消</el-button>
        <el-button
          type="primary"
          size="small"
          :disabled="importFormData.files.length === 0"
          :loading="loading"
          @click="handleSubmit"
        >
          确 定
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from "vue";
import { ElForm, type UploadInstance, type UploadRawFile, type UploadUserFile } from "element-plus";

defineOptions({
  name: "MenuImportDialog",
});
import { UploadFilled } from "@element-plus/icons-vue";
import { genFileId } from "element-plus";
import MenuAPI from "@/api/system/menu.api";
import { showNotification } from "@/utils/notification";
import { fileToBase64 } from "@/utils/file";

const emit = defineEmits(["success"]);

const visible = defineModel<boolean>("modelValue", {
  required: true,
  default: false,
});

const loading = ref(false);
const importFormRef = ref<InstanceType<typeof ElForm>>();
const uploadRef = ref<UploadInstance>();

const importFormData = reactive<{
  files: UploadUserFile[];
}>({
  files: [],
});

const importFormRules = {
  files: [{ required: true, message: "请选择文件", trigger: "change" }],
};

// 监听visible变化，重置表单
watch(visible, (newValue) => {
  if (newValue) {
    importFormData.files = [];
    importFormRef.value?.clearValidate();
  }
});

/**
 * 文件超出个数限制
 */
function handleFileExceed(files: File[]) {
  const file = files[0] as UploadRawFile;
  file.uid = genFileId();
  uploadRef.value!.handleStart(file);
}

/**
 * 下载导入模板
 */
function handleDownloadTemplate() {
  MenuAPI.menuTemplateDownload()
    .then((response: any) => {
      // responseType为blob时，response就是AxiosResponse，data是blob
      const fileData = response.data || response;
      // 生成带时间戳的文件名（使用北京时间）
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, "0");
      const day = String(now.getDate()).padStart(2, "0");
      const hours = String(now.getHours()).padStart(2, "0");
      const minutes = String(now.getMinutes()).padStart(2, "0");
      const seconds = String(now.getSeconds()).padStart(2, "0");
      const timestamp = `${year}${month}${day}${hours}${minutes}${seconds}`;
      const fileName = `菜单导入模板_${timestamp}.xlsx`;
      const fileType =
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=utf-8";
      const blob = fileData instanceof Blob ? fileData : new Blob([fileData], { type: fileType });
      const downloadUrl = window.URL.createObjectURL(blob);
      const downloadLink = document.createElement("a");
      downloadLink.href = downloadUrl;
      downloadLink.download = fileName;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      window.URL.revokeObjectURL(downloadUrl);
      showNotification("模板下载成功", { type: "success" });
    })
    .catch((error) => {
      console.error("下载模板失败:", error);
      showNotification(error?.message || "下载模板失败", { type: "error" });
    });
}

/**
 * 提交导入
 */
function handleSubmit() {
  importFormRef.value?.validate((valid: boolean) => {
    if (valid) {
      if (!importFormData.files.length) {
        showNotification("请选择文件", { type: "warning" });
        return;
      }
      handleImport();
    }
  });
}

/**
 * 执行导入
 */
async function handleImport() {
  const file = importFormData.files[0].raw as File;
  if (!file) {
    showNotification("请选择文件", { type: "warning" });
    return;
  }
  loading.value = true;
  const base64 = await fileToBase64(file);
  MenuAPI.menuImport({ file: base64 })
    .then(() => {
      showNotification("导入成功", { type: "success" });
      handleClose();
      emit("success");
    })
    .catch((error) => {
      console.error("导入失败:", error);
      showNotification(error?.message || "导入失败", { type: "error" });
    })
    .finally(() => {
      loading.value = false;
    });
}

/**
 * 关闭对话框
 */
function handleClose() {
  visible.value = false;
}

/**
 * 对话框完全关闭后清空表单
 */
function handleClosed() {
  importFormRef.value?.resetFields();
  importFormRef.value?.clearValidate();
  importFormData.files = [];
}
</script>

<style lang="scss" scoped>
.el-upload__tip {
  margin-top: 7px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
