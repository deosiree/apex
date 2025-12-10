<template>
  <div>
    <el-dialog
      v-model="visible"
      draggable
      :close-on-click-modal="false"
      title="导入数据"
      width="500px"
      @close="handleClose"
      @closed="handleClosed"
    >
      <el-scrollbar max-height="60vh">
        <ElForm
          ref="importFormRef"
          style="padding-right: var(--el-dialog-padding-primary)"
          :model="importFormData"
          :rules="importFormRules"
        >
          <el-form-item label="设备型号" prop="deviceTypeId">
            <el-select
              v-model="importFormData.deviceTypeId"
              placeholder="请选择设备型号"
              filterable
              clearable
              style="width: 100%"
            >
              <el-option
                v-for="item in deviceTypeList"
                :key="item.deviceTypeKey ?? ''"
                :label="item.deviceTypeKey ?? ''"
                :value="item.id ?? ''"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="文件名" prop="files">
            <el-upload
              ref="uploadRef"
              v-model:file-list="importFormData.files"
              class="w-full"
              accept="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
              :drag="true"
              :limit="1"
              :auto-upload="false"
              :on-exceed="handleFileExceed"
              :on-change="handleFileChange"
            >
              <el-icon class="el-icon--upload"><upload-filled /></el-icon>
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
      </el-scrollbar>
      <template #footer>
        <div style="padding-right: var(--el-dialog-padding-primary)">
          <el-button
            v-if="resultData.length > 0"
            type="primary"
            size="small"
            @click="handleShowResult"
          >
            错误信息
          </el-button>
          <el-button size="small" @click="handleClose">取 消</el-button>
          <el-button type="primary" :loading="submitting" size="small" @click="handleUpload">
            确 定
          </el-button>
        </div>
      </template>
    </el-dialog>

    <!--    <el-dialog v-model="resultVisible" title="导入结果" width="600px">-->
    <!--      <el-alert-->
    <!--        :title="`导入结果：${invalidCount}条无效数据，${validCount}条有效数据`"-->
    <!--        type="warning"-->
    <!--        :closable="false"-->
    <!--      />-->
    <!--      <el-table :data="resultData" style="width: 100%; max-height: 400px">-->
    <!--        <el-table-column prop="index" align="center" width="100" type="index" label="序号" />-->
    <!--        <el-table-column prop="message" label="错误信息" width="400">-->
    <!--          <template #default="scope">-->
    <!--            {{ scope.row }}-->
    <!--          </template>-->
    <!--        </el-table-column>-->
    <!--      </el-table>-->
    <!--      <template #footer>-->
    <!--        <div class="dialog-footer">-->
    <!--          <el-button @click="handleCloseResult">关闭</el-button>-->
    <!--        </div>-->
    <!--      </template>-->
    <!--    </el-dialog>-->
  </div>
</template>

<script lang="ts" setup>
import { ElForm, type UploadUserFile } from "element-plus";
import { showNotification } from "@/utils/notification";
import deviceApi from "@/api/device/device.api";
import { downloadFile } from "@/utils/file";
const emit = defineEmits(["import-success"]);
const visible = defineModel("modelValue", {
  type: Boolean,
  required: true,
  default: false,
});
const props = defineProps<{
  deviceTypeList:
    | Array<{
        id?: string | number;
        deviceTypeKey?: string;
        deviceTypeDesc?: string;
        [key: string]: any;
      }>
    | undefined;
  deviceTypeId: string | number | undefined;
}>();
watch([visible, () => props.deviceTypeId], ([newVisible, newDeviceTypeId]) => {
  if (newVisible) {
    resultData.value = [];
    resultVisible.value = false;
    invalidCount.value = 0;
    validCount.value = 0;
    importFormData.deviceTypeId = newDeviceTypeId;
    // 重置表单验证
    nextTick(() => {
      importFormRef.value?.clearValidate();
    });
  }
});
const resultVisible = ref(false);
const resultData = ref<string[]>([]);
const invalidCount = ref(0);
const validCount = ref(0);

const importFormRef = ref<InstanceType<typeof ElForm>>();
const uploadRef = ref(null);

const importFormData = reactive<{
  files: UploadUserFile[];
  deviceTypeId: any;
}>({
  files: [],
  deviceTypeId: undefined,
});

watch(visible, (newValue) => {
  if (newValue) {
    resultData.value = [];
    resultVisible.value = false;
    invalidCount.value = 0;
    validCount.value = 0;
  }
});

const importFormRules = {
  deviceTypeId: [{ required: true, message: "设备型号不能为空", trigger: "blur" }],
  files: [
    {
      required: true,
      validator: (rule: any, value: any, callback: any) => {
        if (!value || !value.length) {
          callback(new Error("请上传文件"));
        } else {
          callback();
        }
      },
      trigger: "change",
    },
  ],
};

// 文件超出个数限制
const handleFileExceed = () => {
  showNotification("只能上传一个文件", { type: "warning" });
};
// 文件变化处理
const handleFileChange = (file: UploadUserFile, fileList: UploadUserFile[]) => {
  // 文件校验 - 只在有文件时校验
  if (file.raw && file.name) {
    const fileExtension = file.name.split(".").pop()?.toLowerCase();
    const isExcel = ["xlsx", "xls"].includes(fileExtension || "");
    const isLt10M = file.raw.size / 1024 / 1024 < 10;

    if (!isExcel) {
      showNotification("只能上传 .xlsx 或 .xls 格式的 Excel 文件!", { type: "error" });
      importFormData.files = []; // 清空无效文件
      return;
    }
    if (!isLt10M) {
      showNotification("文件大小不能超过 10MB!", { type: "error" });
      importFormData.files = []; // 清空无效文件
      return;
    }
  } else if (file.raw && !file.name) {
    // 处理没有文件名的情况
    showNotification("文件名称无效，请重新选择文件!", { type: "error" });
    importFormData.files = [];
    return;
  }

  // 文件校验通过，更新文件列表
  importFormData.files = fileList;
  // 触发表单校验
  importFormRef.value?.validateField("files");
};
// 下载导入模板
const handleDownloadTemplate = async () => {
  try {
    const response = await deviceApi.downloadTemplate();
    const { content, fileName = "device_template.xlsx" } = response;
    // 使用公共方法下载文件
    downloadFile(content, fileName, {
      onSuccess: () => {
        showNotification("模板下载成功", { type: "success" });
      },
    });
  } catch {
    return;
  }
};
const submitting = ref(false);
// 通用文件转 Base64 函数
const fileToBase64 = (file: File) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      // reader.result 包含 base64 字符串
      const base64 = (reader.result as string)?.split(",")[1];
      resolve(base64);
    };
    reader.onerror = (error) => {
      reject(error);
    };
    // 读取文件为 Data URL (base64)
    reader.readAsDataURL(file);
  });
};

// 上传文件
const handleUpload = async () => {
  if (!importFormRef.value) return;
  submitting.value = true;
  try {
    await importFormRef.value.validate();
    const file = importFormData.files[0]?.raw as File;
    const base64 = await fileToBase64(file);
    await deviceApi.import({
      file: base64,
      deviceTypeId: importFormData.deviceTypeId,
    });
    showNotification("设备导入成功", { type: "success" });
    emit("import-success");
    handleClose();
  } catch {
    return;
  } finally {
    submitting.value = false;
  }
};
// 显示错误信息
const handleShowResult = () => {
  resultVisible.value = true;
};

// 关闭弹窗
const handleClose = () => {
  visible.value = false;
};

// 对话框完全关闭后清空表单
const handleClosed = () => {
  importFormData.files = [];
  importFormData.deviceTypeId = undefined;
  importFormRef.value?.resetFields();
};
</script>
