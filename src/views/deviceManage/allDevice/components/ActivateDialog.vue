<template>
  <el-dialog
    :model-value="visible"
    title="设备激活"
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
    <el-form
      v-else
      ref="formRef"
      :model="formData"
      :rules="rules"
      label-width="120px"
      style="padding-top: 10px"
    >
      <el-form-item label="机器码">
        <el-input v-model="formData.machineCode" readonly size="small" />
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
    </el-form>

    <template #footer>
      <div class="dialog-footer">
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
import { ElMessage } from "element-plus";
import { Loading } from "@element-plus/icons-vue";
import DeviceAPI, { DeviceForm } from "@/api/device/device.api";
import TenantAPI, { TenantPageQuery, TenantPageVO } from "@/api/system/tenant.api";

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

const formRef = ref();
const tenantList = ref<TenantPageVO[]>([]);
const loading = ref(false);
const submitting = ref(false);

const formData = reactive({
  deviceSecret: "",
  machineCode: "",
  tenantId: "",
  tenantName: "",
  activateDeviceKeys: <string[]>[],
});
const queryParams = reactive<TenantPageQuery>({
  page: 1,
  pageSize: 1000,
  contactName: "",
  tenantName: "",
  contactEmail: "",
  contactPhone: "",
});
const rules = {
  tenantId: [{ required: true, message: "请选择租户", trigger: "change" }],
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
    await DeviceAPI.deviceActivate({ ...formData });
    // 成功后提示并关闭弹窗
    ElMessage.success("设备激活成功");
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
      formData.activateDeviceKeys = props.deviceInfo.deviceKey ? [props.deviceInfo.deviceKey] : [];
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
</style>
