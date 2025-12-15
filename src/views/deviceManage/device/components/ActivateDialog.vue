<template>
  <el-dialog
    :model-value="visible"
    title="分配租户"
    width="500px"
    draggable
    :close-on-click-modal="false"
    @update:model-value="emit('update:visible', $event)"
  >
    <!-- 加载中 -->
    <div v-if="loading" class="flex-center" style="min-height: 160px">
      <el-icon class="is-loading" size="24"><Loading /></el-icon>
      <span class="ml-8px">租户信息加载中...</span>
    </div>

    <!-- 表单 -->
    <el-form v-else ref="formRef" :model="formData" :rules="rules" label-width="120px">
      <el-form-item label="机器码">
        <div v-if="isBatchMode" class="batch-devices-info">
          <div class="devices-count">共 {{ formData.activateDeviceIds.length }} 台设备</div>
          <div class="devices-list">
            <div v-for="(device, index) in batchMachineCodes" :key="index" class="device-item">
              {{ device }}
            </div>
          </div>
        </div>
        <el-input v-else v-model="formData.machineCode" maxlength="64" readonly size="small" />
      </el-form-item>
      <el-form-item label="租户" prop="tenantId">
        <el-select
          v-model="formData.tenantId"
          placeholder="请选择租户"
          filterable
          clearable
          @change="handleTenantSelectedChange"
        >
          <el-option
            v-for="item in tenantList"
            :key="item.id"
            :label="item.tenantName"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item v-if="!isBatchMode" label="设备ID生成方式" prop="autoDeviceKey">
        <el-radio-group v-model="formData.autoDeviceKey">
          <el-radio :value="1">自动生成</el-radio>
          <el-radio :value="0">设备标识_租户标识</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item
        v-if="!isBatchMode && formData.autoDeviceKey == 0"
        label="设备标识"
        prop="deviceMark"
      >
        <el-input
          v-model="formData.deviceMark"
          placeholder="请输入设备标识"
          maxlength="64"
          clearable
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div v-show="!loading" class="dialog-footer">
        <el-button size="small" @click="handleClose">取 消</el-button>
        <el-button type="primary" :loading="submitting" size="small" @click="handleSubmit">
          确 定
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from "vue";
import { Loading } from "@element-plus/icons-vue";
import DeviceAPI, { DeviceForm } from "@/api/device/device.api";
import TenantAPI, { TenantPageQuery, TenantPageVO } from "@/api/system/tenant.api";
import { showNotification } from "@/utils/notification";
interface Props {
  visible: boolean;
  deviceInfo: DeviceForm | null; // 从父组件传来的设备信息对象
}

interface Emits {
  (e: "update:visible", value: boolean): void;
  (e: "confirm"): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();
// 添加计算属性
const isBatchMode = computed(() => {
  return props.deviceInfo?.batchDevices;
});
const batchMachineCodes = computed(() => {
  // 如果有批量设备信息，显示所有机器码
  if (props.deviceInfo?.batchDevices) {
    return props.deviceInfo.batchDevices.map((device) => device.machineCode).filter(Boolean);
  }
  // 否则显示设备数量
  if (formData.activateDeviceIds.length > 1) {
    return [`共 ${formData.activateDeviceIds.length} 台设备`];
  }
  return [props.deviceInfo?.machineCode || ""];
});

const formRef = ref();
const tenantList = ref<TenantPageVO[]>([]);
const loading = ref(false);
const submitting = ref(false);

const formData = reactive({
  deviceSecret: "",
  machineCode: "",
  tenantId: "",
  tenantName: "",
  deviceMark: "",
  autoDeviceKey: 1,
  activateDeviceIds: <number[]>[],
});
const queryParams = reactive<TenantPageQuery>({
  page: 1,
  pageSize: 1000,
  contactName: "",
  tenantName: "",
  contactEmail: "",
  contactPhone: "",
});
// 验证设备标识
const validateDeviceName = (rule: any, value: any, callback: any) => {
  if (!value) {
    return callback(new Error("设备标识不能为空"));
  }
  // 验证只能包含字母和数字
  const reg = /^[a-zA-Z0-9]+$/;
  if (!reg.test(value)) {
    return callback(new Error("设备标识只能包含大小写字母和数字"));
  }
  // 验证字节长度（中文算2个字节，英文数字算1个字节）
  let byteLength = 0;
  for (let i = 0; i < value.length; i++) {
    const charCode = value.charCodeAt(i);
    byteLength += charCode > 255 ? 2 : 1;
  }
  if (byteLength > 8) {
    return callback(new Error("长度为 1-8个字符"));
  }
  callback();
};
const rules = {
  tenantId: [{ required: true, message: "请选择租户", trigger: "change" }],
  autoDeviceKey: [{ required: true, message: "请选择设备ID生成方式", trigger: "change" }],
  deviceMark: [
    { required: true, message: "请输入设备标识", trigger: "blur" },
    { validator: validateDeviceName, trigger: "blur" },
  ],
};
// 加载租户列表
const loadTenantList = async () => {
  loading.value = true;
  tenantList.value = [];
  try {
    const res = await TenantAPI.getPage(queryParams);
    tenantList.value = res.result || [];
  } finally {
    loading.value = false;
  }
};
const handleTenantSelectedChange = (val: number) => {
  const tenant = tenantList.value.find((item) => item.id === val);
  formData.tenantName = tenant?.tenantName || "";
};

const handleClose = () => {
  emit("update:visible", false);
};

const handleSubmit = async () => {
  if (!formRef.value) return;
  submitting.value = true;
  try {
    await formRef.value.validate();
    // 调用后端接口提交升级任务
    await DeviceAPI.deviceActivate({ ...formData, autoDeviceKey: formData.autoDeviceKey === 1 });
    // 成功后提示并关闭弹窗
    showNotification("设备绑定成功", { type: "success" });
    emit("confirm");
    emit("update:visible", false);
  } catch {
    return;
  } finally {
    submitting.value = false;
  }
};
// 当弹窗打开时：同步设备信息 + 加载租户列表
watch(
  () => props.visible,
  async (val) => {
    if (val && props.deviceInfo) {
      formData.deviceSecret = props.deviceInfo.deviceSecret || "";
      formData.machineCode = props.deviceInfo.machineCode || "";
      formData.tenantId = "";
      formData.tenantName = "";
      formData.deviceMark = "";
      formData.autoDeviceKey = 1;
      // 使用批量设备ID或单个设备ID
      formData.activateDeviceIds =
        props.deviceInfo.activateDeviceIds ||
        (props.deviceInfo.id ? [props.deviceInfo.id as number] : []);
      await loadTenantList();
    }
  }
);
</script>

<style scoped>
.flex-center {
  display: flex;
  align-items: center;
  justify-content: center;
}
.dialog-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}
.batch-devices-info {
  width: 100%;
  padding: 0 12px;
  border: 1px solid var(--el-border-color);
  border-radius: 4px;
}

.devices-count {
  margin-bottom: 8px;
  font-weight: 500;
  color: var(--el-text-color-primary);
}

.devices-list {
  max-height: 120px;
  overflow-y: auto;
}

.device-item {
  font-size: 12px;
  border-radius: 2px;
}
</style>
