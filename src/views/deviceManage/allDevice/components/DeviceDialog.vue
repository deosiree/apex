<template>
  <el-dialog
    v-model="visible"
    align-center
    :title="isEdit ? '修改设备' : '新建设备'"
    width="500px"
    draggable
    :close-on-click-modal="false"
    @closed="handleClosed"
  >
    <ElForm ref="formRef" :model="localForm" :rules="rules" label-width="120px">
      <el-form-item label="设备名称" prop="deviceName">
        <el-input
          v-model="localForm.deviceName"
          placeholder="请输入设备名称"
          :disabled="isEdit"
          clearable
        />
      </el-form-item>
      <el-form-item label="机器码" prop="machineCode">
        <el-input
          v-model="localForm.machineCode"
          placeholder="请输入设备机器码"
          :disabled="isEdit"
          clearable
        />
      </el-form-item>
      <el-form-item label="设备密钥" prop="deviceSecret">
        <el-input
          v-model="localForm.deviceSecret"
          placeholder="请输入设备密钥"
          :disabled="isEdit"
          clearable
        />
      </el-form-item>
      <el-form-item v-if="!isEdit" label="设备所属产品" prop="productId">
        <el-select
          v-model="localForm.productId"
          placeholder="请选择设备所属产品"
          filterable
          clearable
          style="width: 100%"
        >
          <el-option
            v-for="item in productList"
            :key="item.id"
            :label="item.productKey"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="设备描述" prop="deviceDesc">
        <el-input v-model="localForm.deviceDesc" placeholder="请输入设备描述" clearable />
      </el-form-item>
    </ElForm>

    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="visible = false">取 消</el-button>
        <el-button type="primary" size="small" :loading="submitting" @click="handleSubmit">
          确 定
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import deviceApi, { DeviceForm } from "@/api/device/device.api";
import { requiredRule } from "@/utils/formRules";
import { ElForm } from "element-plus";

const props = defineProps<{
  visible: boolean;
  isEdit: boolean;
  formData: DeviceForm;
  productList: Array<any>;
}>();

const emits = defineEmits(["update:visible", "submit-success"]);

const visible = useVModel(props, "visible", emits);
const formRef = ref<InstanceType<typeof ElForm>>();
const submitting = ref(false);

// 本地副本，避免直接修改父组件数据
const localForm = reactive<DeviceForm>({ ...props.formData });

// 监听父组件传入数据变化
watch(
  () => props.formData,
  (val) => {
    Object.assign(localForm, val);
  },
  { deep: true, immediate: true }
);
// 验证设备名称
const validateDeviceName = (rule: any, value: any, callback: any) => {
  if (!value) {
    return callback(new Error("设备名称不能为空"));
  }
  // 验证只能包含字母和数字
  const reg = /^[a-zA-Z0-9]+$/;
  if (!reg.test(value)) {
    return callback(new Error("设备名称只能包含大小写字母和数字"));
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

const rules = reactive({
  productId: requiredRule("请选择所属产品"),
  deviceSecret: requiredRule("请输入设备密钥"),
  machineCode: requiredRule("请输入机器码"),
  deviceName: [
    { required: true, message: "请输入设备名称", trigger: "blur" },
    { validator: validateDeviceName, trigger: "blur" },
  ],
});

const handleSubmit = async () => {
  if (!formRef.value) return;
  submitting.value = true;
  try {
    await formRef.value.validate();
    if (props.isEdit) {
      await deviceApi.update(localForm);
      ElMessage.success("修改成功");
    } else {
      await deviceApi.create(localForm);
      ElMessage.success("新增成功");
    }
    emits("submit-success");
  } catch {
    return;
  } finally {
    submitting.value = false;
  }
};

const handleClosed = () => {
  formRef.value?.resetFields();
};
</script>
