<template>
  <el-dialog
    :model-value="visible"
    title="批量升级"
    width="600px"
    :close-on-click-modal="false"
    draggable
    @update:model-value="emit('update:visible', $event)"
  >
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="180px">
      <el-form-item label="升级范围" prop="upgradeScope" required>
        <el-select v-model="formData.upgradeScope" placeholder="请选择" style="width: 100%">
          <el-option label="全部设备" value="all" />
          <el-option label="指定设备" value="device" />
        </el-select>
      </el-form-item>

      <!-- 指定设备选择 -->
      <el-form-item
        v-if="formData.upgradeScope === 'device'"
        label="选择设备"
        prop="selectedDevices"
      >
        <el-select
          v-model="formData.selectedDevices"
          placeholder="请选择设备"
          multiple
          filterable
          style="width: 100%"
          @change="handleDeviceSelectionChange"
        >
          <el-option
            v-for="device in deviceList"
            :key="device.id"
            :label="`${device.deviceDesc} (${device.deviceKey})`"
            :value="device.id"
          />
        </el-select>
        <div class="mt-8px text-12px color-[#909399]">
          已选择 {{ formData.selectedDevices.length }} 个设备
        </div>
      </el-form-item>

      <el-form-item label="用户确认升级" prop="userConfirmation">
        <el-switch v-model="formData.userConfirmation" active-text="是" inactive-text="否" />
      </el-form-item>

      <el-form-item label="升级失败重试间隔(min)" prop="retryInterval" required>
        <el-input-number
          v-model="formData.retryInterval"
          :min="0.1"
          :max="60"
          :step="0.1"
          :precision="2"
          style="width: 100%"
        />
      </el-form-item>

      <el-form-item label="升级重试上限次数" prop="maxRetries" required>
        <el-input-number
          v-model="formData.maxRetries"
          :min="0"
          :max="10"
          :step="1"
          style="width: 100%"
        />
      </el-form-item>

      <el-form-item label="覆盖之前的升级任务" prop="overwritePrevious">
        <el-switch v-model="formData.overwritePrevious" active-text="是" inactive-text="否" />
      </el-form-item>
      <el-form-item label="升级方式" prop="upgradeMode">
        <el-radio-group v-model="formData.upgradeMode">
          <el-radio value="static">静态升级</el-radio>
          <el-radio value="dynamic">动态升级</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="升级策略" prop="upgradeStrategy" required>
        <el-radio-group v-model="formData.upgradeStrategy">
          <el-radio value="grayscale">灰度</el-radio>
          <el-radio value="batch">批量升级</el-radio>
        </el-radio-group>
      </el-form-item>

      <el-form-item
        v-if="formData.upgradeStrategy === 'grayscale'"
        label="灰度比例(%)"
        prop="grayscaleRatio"
        required
      >
        <el-input-number
          v-model="formData.grayscaleRatio"
          :min="1"
          :max="100"
          :step="1"
          style="width: 100%"
        />
      </el-form-item>

      <el-form-item
        v-if="formData.upgradeStrategy === 'grayscale'"
        label="灰度成功阈值(%)"
        prop="grayscaleThreshold"
        required
      >
        <el-input-number
          v-model="formData.grayscaleThreshold"
          :min="1"
          :max="100"
          :step="1"
          style="width: 100%"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="handleClose">取消</el-button>
        <el-button type="primary" size="small" :loading="submitting" @click="handleSubmit">
          确认
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from "vue";
import deviceApi from "@/api/device/device.api";

// 定义组件属性
interface Props {
  visible: boolean;
  selectedPackage?: any;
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
const formRef = ref();

// 表单数据
const formData = reactive({
  upgradeScope: "",
  selectedDevices: [] as number[],
  userConfirmation: false,
  retryInterval: 1.0,
  maxRetries: 1,
  overwritePrevious: false,
  upgradeStrategy: "grayscale",
  grayscaleRatio: 10,
  grayscaleThreshold: 90,
  upgradeMode: "static",
});

// 设备列表数据
const deviceList = ref<any[]>([]);

// 表单验证规则
const formRules = {
  upgradeScope: [{ required: true, message: "请选择升级范围", trigger: "blur" }],
  selectedDevices: [
    {
      validator: (rule: any, value: number[], callback: any) => {
        if (formData.upgradeScope === "device" && (!value || value.length === 0)) {
          callback(new Error("请选择至少一个设备"));
        } else {
          callback();
        }
      },
      trigger: "change",
    },
  ],
  upgradeMode: [{ required: true, message: "请选择升级方式", trigger: "change" }],
  userConfirmation: [{ required: true, message: "请选择用户确认", trigger: "change" }],
  overwritePrevious: [{ required: true, message: "请选择是否覆盖", trigger: "change" }],
  retryInterval: [
    { required: true, message: "请输入重试间隔", trigger: "blur" },
    { type: "number" as const, min: 0.1, message: "重试间隔必须大于0.1分钟", trigger: "blur" },
  ],
  maxRetries: [
    { required: true, message: "请输入重试次数", trigger: "blur" },
    {
      type: "number" as const,
      min: 1,
      max: 10,
      message: "重试次数必须在1-10之间",
      trigger: "blur",
    },
  ],
  upgradeStrategy: [{ required: true, message: "请选择升级策略", trigger: "change" }],
  grayscaleRatio: [
    { required: true, message: "请输入灰度比例", trigger: "blur" },
    {
      type: "number" as const,
      min: 1,
      max: 100,
      message: "灰度比例必须在1-100之间",
      trigger: "blur",
    },
  ],
  grayscaleThreshold: [
    { required: true, message: "请输入灰度阈值", trigger: "blur" },
    {
      type: "number" as const,
      min: 1,
      max: 100,
      message: "灰度阈值必须在1-100之间",
      trigger: "blur",
    },
  ],
};

// 监听弹窗显示状态
watch(
  () => props.visible,
  (newVisible) => {
    if (newVisible) {
      resetForm();
      loadDeviceList();
    }
  }
);

// 监听选中的升级包变化
watch(
  () => props.selectedPackage,
  (newPackage) => {
    if (newPackage) {
      // 可以根据升级包信息加载相关设备
      loadDeviceList();
    }
  },
  { immediate: true }
);

/**
 * 加载设备列表
 */
const loadDeviceList = async () => {
  try {
    const res = await deviceApi.get({
      page: 1,
      pageSize: 1000, // 获取所有设备
      productId: Number(props.selectedPackage?.productId), // 根据升级包的产品ID筛选设备
    });
    deviceList.value = res.list || [];
  } catch (error) {
    console.error("加载设备列表失败:", error);
    deviceList.value = [];
  }
};

// 方法
const handleClose = () => {
  emit("update:visible", false);
  emit("cancel");
};

const handleSubmit = async () => {
  try {
    await formRef.value.validate();
    submitting.value = true;

    // 将选中的升级包信息和表单数据一起传递
    emit("confirm", {
      ...formData,
      packageInfo: props.selectedPackage,
    });
  } catch (error) {
    console.error("表单验证失败:", error);
  } finally {
    submitting.value = false;
  }
};

/**
 * 处理设备选择变化
 */
const handleDeviceSelectionChange = (selectedDevices: number[]) => {
  formData.selectedDevices = selectedDevices;
};

const resetForm = () => {
  Object.assign(formData, {
    upgradeScope: "",
    selectedDevices: [],
    userConfirmation: false,
    retryInterval: 1.0,
    maxRetries: 1,
    overwritePrevious: false,
    upgradeStrategy: "grayscale",
    grayscaleRatio: 10,
    grayscaleThreshold: 90,
  });
  formRef.value?.clearValidate();
};

// 暴露方法给父组件
defineExpose({
  resetForm,
});
</script>

<style lang="scss" scoped>
.dialog-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}
</style>
