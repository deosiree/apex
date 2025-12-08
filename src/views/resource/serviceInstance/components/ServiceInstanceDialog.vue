<template>
  <el-dialog
    :model-value="visible"
    :title="title"
    width="600px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    draggable
    @update:model-value="(v) => emit('update:visible', v)"
    @close="handleClose"
    @closed="handleClosed"
  >
    <el-form
      ref="formRef"
      :model="localFormData"
      :rules="rules"
      label-width="100px"
      label-position="right"
    >
      <el-form-item label="实例名称" prop="name">
        <el-input v-model="localFormData.name" placeholder="请输入实例名称" clearable />
      </el-form-item>

      <el-form-item v-if="!isEditMode" label="服务名" prop="host">
        <el-input v-model="localFormData.host" placeholder="请输入服务名" clearable />
      </el-form-item>

      <el-form-item v-if="!isEditMode" label="类型" prop="type">
        <el-select v-model="localFormData.type" placeholder="请选择类型" style="width: 100%">
          <el-option label="模型库" value="1" />
          <el-option label="历史库" value="2" />
          <el-option label="实时库" value="3" />
        </el-select>
      </el-form-item>

      <el-form-item v-if="!isEditMode" label="部署模式" prop="mode">
        <el-select v-model="localFormData.mode" placeholder="请选择部署模式" style="width: 100%">
          <el-option label="集群" value="1" />
          <el-option label="单机" value="2" />
        </el-select>
      </el-form-item>

      <el-form-item v-if="!isEditMode" label="访问端口" prop="port">
        <el-input v-model="localFormData.port" placeholder="请输入端口号" clearable />
      </el-form-item>

      <el-form-item v-if="!isEditMode" label="测试地址" prop="testAddress">
        <el-input v-model="localFormData.testAddress" placeholder="请输入测试地址" clearable />
      </el-form-item>

      <el-form-item label="描述" prop="description">
        <el-input
          v-model="localFormData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入描述"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" @click="handleSubmit">确定</el-button>
        <el-button @click="handleClose">取消</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch, reactive, computed } from "vue";
import type { FormRules } from "element-plus";

// 服务实例数据类型
interface ServiceItem {
  id: string;
  name: string;
  host: string;
  type: number | "";
  mode: number | "";
  port: number | string;
  testAddress: string;
  description: string;
}

interface Props {
  visible: boolean;
  title: string;
  formData: ServiceItem;
}

interface Emits {
  (e: "update:visible", value: boolean): void;
  (e: "submit", data: ServiceItem): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 表单引用
const formRef = ref();

// 本地表单数据
const localFormData = ref<ServiceItem>({
  id: "",
  name: "",
  host: "",
  type: "",
  mode: "",
  port: "",
  testAddress: "",
  description: "",
});

// 判断是否为编辑模式
const isEditMode = computed(() => !!props.formData.id);

// 表单验证规则
const rules = reactive<FormRules<ServiceItem>>({
  name: [{ required: true, message: "请输入实例名称", trigger: [] }],
  host: [{ required: true, message: "请输入服务名", trigger: [] }],
  type: [{ required: true, message: "请选择类型", trigger: [] }],
  mode: [{ required: true, message: "请选择部署模式", trigger: [] }],
  port: [{ required: true, message: "请输入访问端口", trigger: [] }],
  testAddress: [{ required: true, message: "请输入测试地址", trigger: [] }],
});

// 关闭弹窗
const handleClose = () => {
  emit("update:visible", false);
};

// 对话框完全关闭后清空表单
const handleClosed = () => {
  formRef.value?.clearValidate();
  // 重置表单数据
  localFormData.value = {
    id: "",
    name: "",
    host: "",
    type: "",
    mode: "",
    port: "",
    testAddress: "",
    description: "",
  };
};

// 提交表单
const handleSubmit = () => {
  // 根据编辑模式动态更新校验规则
  if (isEditMode.value) {
    // 编辑模式：只校验name和description
    rules.type = [];
    rules.mode = [];
    rules.port = [];
    rules.testAddress = [];
    rules.host = [];
  } else {
    // 新建模式：校验所有字段
    rules.type = [{ required: true, message: "请选择类型", trigger: [] }];
    rules.mode = [{ required: true, message: "请选择部署模式", trigger: [] }];
    rules.port = [{ required: true, message: "请输入访问端口", trigger: [] }];
    rules.testAddress = [{ required: true, message: "请输入测试地址", trigger: [] }];
    rules.host = [{ required: true, message: "请输入服务名", trigger: [] }];
  }

  // 执行校验
  formRef.value?.validate((valid: boolean) => {
    if (valid) {
      emit("submit", localFormData.value);
    }
  });
};

// 监听弹窗关闭，清除验证
watch(
  () => props.visible,
  (newVal) => {
    if (!newVal) {
      formRef.value?.clearValidate();
    }
  }
);

// 监听 props.formData 变化，同步到本地数据（用于编辑模式）
watch(
  () => props.formData,
  (newData) => {
    if (newData && Object.keys(newData).length > 0) {
      localFormData.value = { ...newData } as ServiceItem;
    } else {
      // 重置为初始值（新建模式）
      localFormData.value = {
        id: "",
        name: "",
        host: "",
        type: "",
        mode: "",
        port: "",
        testAddress: "",
        description: "",
      };
    }
  },
  { immediate: true, deep: true }
);
</script>

<style lang="scss" scoped>
.dialog-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}
</style>
