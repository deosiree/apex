<template>
  <el-dialog
    v-model="visible"
    :title="dialogTitle"
    width="600px"
    :close-on-click-modal="false"
    draggable
    @closed="handleClosed"
  >
    <el-form
      ref="formRef"
      :model="formData"
      :rules="rules"
      label-width="120px"
      :validate-on-rule-change="false"
    >
      <el-form-item v-if="showTypeOption" label="类型" prop="type">
        <el-radio-group v-model="formData.type">
          <el-radio value="group">告警组</el-radio>
          <el-radio value="item">告警项</el-radio>
        </el-radio-group>
      </el-form-item>

      <template v-if="formData.type === 'group'">
        <el-form-item label="告警组名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入告警组名称" maxlength="64" />
        </el-form-item>
        <el-form-item label="告警组编码" prop="code">
          <el-input
            v-model="formData.code"
            placeholder="请输入告警组编码"
            :disabled="mode === 'edit'"
            maxlength="64"
          />
        </el-form-item>
        <el-form-item label="告警组描述">
          <el-input
            v-model="formData.description"
            type="textarea"
            :rows="3"
            maxlength="256"
            placeholder="请输入告警组描述"
          />
        </el-form-item>
      </template>

      <template v-else>
        <el-form-item label="告警组名称" prop="groupId">
          <el-select
            v-model="formData.groupId"
            placeholder="请选择告警组名称"
            class="w-full"
            :disabled="mode === 'edit' || isAddingSubItem"
            @change="handleGroupChange"
          >
            <el-option v-for="g in alarmGroups" :key="g.id" :label="g.groupName" :value="g.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="告警组编码">
          <el-input v-model="formData.groupCode" disabled placeholder="选择告警组后自动填充" />
        </el-form-item>
        <el-form-item label="告警项名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入告警项名称" maxlength="64" />
        </el-form-item>
        <el-form-item label="告警项编码" prop="code">
          <el-input
            v-model="formData.code"
            placeholder="请输入告警项编码"
            :disabled="mode === 'edit'"
            maxlength="64"
          />
        </el-form-item>
        <el-form-item label="告警等级" prop="level">
          <el-radio-group v-model="formData.level">
            <el-radio v-for="l in alarmLevels" :key="l.id" :value="l.id">
              {{ l.levelName }}
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="告警项描述">
          <el-input
            v-model="formData.description"
            type="textarea"
            :rows="3"
            maxlength="256"
            placeholder="请输入告警项描述"
          />
        </el-form-item>
      </template>
    </el-form>

    <template #footer>
      <el-button size="small" @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="submitting" size="small" @click="handleSubmit">
        确认
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { type FormInstance } from "element-plus";
import AlarmAPI from "@/api/system/alarm.api";
import { showNotification } from "@/utils/notification";
// --- 接口 Payload 类型定义 ---
interface GroupPayload {
  id: number;
  groupCode: string;
  groupName: string;
  description: string;
  enable: boolean;
}

interface ItemPayload {
  id?: string | number;
  alarmCode: string;
  alarmName: string;
  description: string;
  defaultLevel: string;
  groupId: number;
  enable: boolean;
  sendAudit: boolean;
}

const props = defineProps<{
  alarmLevels: any[];
  alarmGroups: any[];
}>();

const emit = defineEmits(["refresh"]);

const visible = ref(false);
const submitting = ref(false);
const mode = ref<"add" | "edit">("add");
const showTypeOption = ref(true); // 是否显示类型切换
const isAddingSubItem = ref(false); // 是否为行内快捷添加子项
const formRef = ref<FormInstance>();

const formData = reactive({
  type: "group" as "group" | "item",
  id: undefined as any,
  name: "",
  code: "",
  description: "",
  groupId: undefined as any,
  groupCode: "",
  level: "",
});

const dialogTitle = computed(() => {
  if (mode.value === "edit") return "编辑配置";
  return formData.type === "group" ? "新建告警组" : "新建告警项";
});

const rules = computed(() => {
  const prefix = formData.type === "group" ? "告警组" : "告警项";
  return {
    name: [{ required: true, message: `${prefix}名称不能为空`, trigger: "blur" }],
    code: [{ required: true, message: `${prefix}编码不能为空`, trigger: "blur" }],
    groupId: [{ required: true, message: "请选择告警组名称", trigger: "change" }],
    level: [{ required: true, message: "请选择告警等级", trigger: "change" }],
  };
});

// 提交逻辑
const handleSubmit = async () => {
  if (!formRef.value) return;
  try {
    await formRef.value.validate();
    submitting.value = true;
    if (formData.type === "group") {
      const payload = {
        group: {
          id: mode.value === "edit" ? formData.id : 0,
          groupCode: formData.code,
          groupName: formData.name,
          description: formData.description,
          enable: true,
        } as GroupPayload,
      };
      if (mode.value === "edit") {
        await AlarmAPI.updateGroup(payload);
      } else {
        await AlarmAPI.createGroup(payload);
      }
      showNotification(`${mode.value === "edit" ? "修改" : "新增"}告警组成功`, { type: "success" });
    } else {
      const payload = {
        item: {
          ...(mode.value === "edit" ? { id: formData.id } : {}),
          alarmCode: formData.code,
          alarmName: formData.name,
          description: formData.description,
          defaultLevel: formData.level,
          groupId: formData.groupId,
          enable: true,
          sendAudit: true,
        } as ItemPayload,
      };
      if (mode.value === "edit") {
        await AlarmAPI.updateItem(payload);
      } else {
        await AlarmAPI.createItem(payload);
      }
      showNotification(`${mode.value === "edit" ? "修改" : "新增"}告警项成功`, { type: "success" });
    }
    visible.value = false;
    emit("refresh");
  } catch {
    return;
  } finally {
    submitting.value = false;
  }
};

// 重置并清理
const handleClosed = () => {
  formRef.value?.resetFields();
  Object.assign(formData, {
    type: "group",
    id: undefined,
    name: "",
    code: "",
    description: "",
    groupId: undefined,
    groupCode: "",
    level: "",
  });
  showTypeOption.value = true;
  isAddingSubItem.value = false;
};

// 暴露给父组件的 Open 方法
const open = (type: "add" | "edit", row?: any, context?: "toolbar" | "table") => {
  mode.value = type;
  if (type === "add") {
    if (context === "table") {
      // 从表格行内“添加告警项”打开
      formData.type = "item";
      showTypeOption.value = false;
      isAddingSubItem.value = true;
      if (row) {
        formData.groupId = row.rawId;
        handleGroupChange(row.rawId);
      }
    } else {
      // 从顶部新增打开
      formData.type = "group";
      showTypeOption.value = true;
    }
  } else if (row) {
    // 编辑逻辑
    showTypeOption.value = false;
    formData.type = row.isGroup ? "group" : "item";
    formData.id = row.rawId;
    formData.name = row.name;
    formData.code = row.code;
    formData.description = row.description;
    formData.level = row.level;
    if (!row.isGroup) {
      formData.groupId = row.groupId;
      handleGroupChange(row.groupId);
    }
  }
  visible.value = true;
};

const handleGroupChange = (val: number) => {
  const group = props.alarmGroups.find((g) => g.id === val);
  formData.groupCode = group ? group.groupCode : "";
};

defineExpose({ open });
</script>
