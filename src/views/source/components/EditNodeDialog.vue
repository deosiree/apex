<template>
  <el-dialog
    v-model="dialogVisible"
    :title="`编辑${cachedType}`"
    width="35%"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    draggable
    @closed="handleClosed"
  >
    <div class="edit-node-dialog-content">
      <el-form ref="formRef" :model="formModel" :rules="rules" label-width="90px">
        <el-form-item label="名称" prop="name">
          <el-input
            v-model="formModel.name"
            placeholder="请输入名称"
            maxlength="20"
            show-word-limit
            clearable
            @keyup.enter="handleConfirm"
          />
        </el-form-item>
        <el-form-item v-if="isInstance" label="数据库" prop="instanceType">
          <el-select v-model="formModel.instanceType" placeholder="请选择数据库">
            <el-option label="关系库" value="rdb" />
            <el-option label="时序库" value="hisdb" />
          </el-select>
        </el-form-item>
        <el-form-item label="描述">
          <el-input
            v-model="formModel.description"
            type="textarea"
            :rows="3"
            placeholder="请输入描述"
          />
        </el-form-item>
      </el-form>
    </div>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleCancel">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch, reactive, nextTick } from "vue";
import { ElMessage } from "element-plus";
import type { FormInstance, FormRules } from "element-plus";

interface Props {
  visible: boolean;
  node: any;
}
// interface editForm {
//   name: string;
//   description: string;
//   instanceType?: string | number;
//   type?: string;
// }

interface Emits {
  (e: "update:visible", value: boolean): void;
  (
    e: "confirm",
    data: {
      name: string;
      description: string;
      instanceType?: string | number;
      type?: string;
    }
  ): void;
  (e: "cancel"): void;
}

const props = withDefaults(defineProps<Props>(), {
  node: () => ({}),
});

const emit = defineEmits<Emits>();

// 表单与校验
const formRef = ref<FormInstance>();
const formModel = reactive<{ name: string; description: string; instanceType?: string | number }>({
  name: "",
  description: "",
});
const rules = reactive<FormRules>({
  name: [
    { required: true, message: "请输入名称", trigger: "blur" },
    { min: 1, max: 20, message: "长度为 1-20 个字符", trigger: "blur" },
  ],
  instanceType: [{ required: true, message: "请选择数据库", trigger: "blur" }],
});

// 计算属性
const dialogVisible = computed({
  get: () => props.visible,
  set: (value) => emit("update:visible", value),
});

const typeMap: Record<string, string> = {
  instance: "实例",
  database: "数据库",
  schema: "模式",
  table: "表",
};
const cachedType = ref<string>("");
const isInstance = computed(() => props.node?.type === "instance");

// 监听对话框显示状态，初始化表单
watch(dialogVisible, (visible) => {
  if (visible && props.node) {
    formModel.name = props.node.name || "";
    formModel.description = props.node.description || "";
    formModel.instanceType = props.node.instanceType || undefined;
    nextTick(() => formRef.value?.clearValidate());
    // 缓存类型，避免父级清空 props.node 时标题闪烁
    cachedType.value = typeMap[props.node.type] || "节点";
  }
});

// 事件处理
const handleConfirm = () => {
  formRef.value?.validate((valid) => {
    if (!valid) return;
    if (!formModel.name.trim()) {
      ElMessage.warning("请输入名称");
      return;
    }
    emit("confirm", {
      name: formModel.name.trim(),
      description: formModel.description.trim(),
      instanceType: formModel.instanceType,
      type: props.node.type,
    });
    handleCancel();
  });
};

const handleCancel = () => {
  emit("cancel");
  emit("update:visible", false);
};

// 关闭动画结束后再清空，避免标题闪烁为 undefined
const handleClosed = () => {
  formModel.name = "";
  formModel.description = "";
  formModel.instanceType = undefined;
  cachedType.value = "节点";
};
</script>

<style scoped>
.form-item {
  margin-bottom: 16px;
}

.form-item label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: var(--el-text-color-primary);
}

.dialog-footer {
  text-align: right;
}
</style>
