<template>
  <el-dialog
    v-model="dialogVisible"
    title="新建实例"
    width="35%"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    draggable
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="100px"
      class="new-connection-form"
    >
      <el-form-item label="实例名称:" prop="name">
        <el-input v-model="form.name" placeholder="请输入实例名称" maxlength="20" show-word-limit />
      </el-form-item>
      <el-form-item label="数据库:" prop="database">
        <el-select
          v-model="form.database"
          placeholder="请选择数据库"
          style="width: 100%"
          :disabled="!!props.database"
        >
          <el-option
            v-for="db in databaseOptions"
            :key="db.value"
            :label="db.label"
            :value="db.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="描述:" prop="description">
        <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入描述" />
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleCancel">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, reactive, watch } from "vue";
import { ElMessage } from "element-plus";

/**
 * 表单数据结构
 */
interface ConnectionForm {
  name: string;
  database: string | number;
  description: string;
}

/**
 * 下拉选项
 */
interface DatabaseOption {
  label: string;
  value: string | number;
}

/**
 * 组件入参
 * - database: 若传入则默认选中并禁用下拉。
 *   - "RDB" => 默认选“关系库”
 *   - "hisDb" => 默认选“历史库”
 */
interface Props {
  visible: boolean;
  databaseOptions?: DatabaseOption[];
  database?: string; // RDB | hisDb | 其他值
}

interface Emits {
  (e: "update:visible", value: boolean): void;
  (e: "confirm", data: ConnectionForm): void;
  (e: "cancel"): void;
}

const props = defineProps<Props>();

const emit = defineEmits<Emits>();

// 表单数据
const formRef = ref();
const form = reactive<ConnectionForm>({
  name: "",
  database: "",
  description: "",
});

// 表单验证规则
const rules = {
  name: [
    { required: true, message: "请输入连接名称", trigger: "blur" },
    { min: 1, max: 50, message: "连接名称长度在 1 到 50 个字符", trigger: "blur" },
  ],
  database: [{ required: true, message: "请选择数据库", trigger: "blur" }],
};

// 计算属性
const dialogVisible = computed({
  get: () => props.visible,
  set: (value) => emit("update:visible", value),
});

// 可用的数据库选项（兜底空数组）
const databaseOptions = computed<DatabaseOption[]>(() => props.databaseOptions || []);

/**
 * 根据传入的 props.database 设置默认选择
 */
function setDefaultDatabaseIfProvided(): void {
  if (!props.database) return;
  if (props.database === "RDB") {
    form.database = "1";
  } else {
    form.database = "2";
  }
}

// 监听对话框显示状态，重置表单
watch(dialogVisible, (visible) => {
  if (visible) {
    resetForm();
    setDefaultDatabaseIfProvided();
  }
});

// 当外部 database 或 options 发生变化时，同步默认值（对话框已打开场景）
watch(
  () => [props.database, databaseOptions.value],
  () => {
    if (dialogVisible.value && !!props.database) {
      setDefaultDatabaseIfProvided();
    }
  },
  { deep: true }
);

// 重置表单
const resetForm = () => {
  form.name = "";
  form.database = "";
  form.description = "";
  // 清空表单校验状态
  formRef.value?.clearValidate();
};

// 暴露重置方法给父组件
defineExpose({
  resetForm,
});

// 事件处理
const handleConfirm = async () => {
  try {
    const res = await formRef.value.validate();
    if (res) {
      emit("confirm", { ...form });
    } else {
      ElMessage.error("校验失败");
    }
  } catch {
    // 验证失败
    ElMessage.error("校验失败");
  }
};

const handleCancel = () => {
  resetForm();
  emit("cancel");
  emit("update:visible", false);
};
</script>

<style scoped>
.dialog-footer {
  display: flex;
  align-items: center;
}
</style>
