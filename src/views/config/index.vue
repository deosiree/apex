<template>
  <div class="app-container config-page">
    <el-card shadow="hover" class="bg-white bottom-container data-table h-full">
      <div class="data-table__toolbar">
        <div class="data-table__toolbar--actions">子应用列表</div>
        <div class="data-table__toolbar--tools">
          <el-button type="primary" plain size="small" @click="openAddDialog">
            <el-icon><Plus /></el-icon>
            新增子应用
          </el-button>
          <el-button type="primary" plain size="small" @click="reloadConfig">
            <el-icon><Refresh /></el-icon>
            重新加载配置
          </el-button>
        </div>
      </div>
      <!-- 配置列表 -->
      <el-table :data="appList" border stripe style="width: 100%">
        <el-table-column prop="name" label="应用名称" />
        <el-table-column prop="entry" label="访问地址" />
        <el-table-column prop="activeRule" label="激活路由" />
        <el-table-column label="操作">
          <template #default="scope">
            <el-button
              type="primary"
              text
              size="small"
              plain
              icon="edit"
              @click="openEditDialog(scope.row)"
            >
              编辑
            </el-button>
            <el-button
              type="danger"
              plain
              text
              size="small"
              icon="delete"
              @click="deleteApp(scope.row.id || scope.row.name)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 新增/编辑弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑子应用' : '新增子应用'"
      width="50%"
      draggable
      class="min-width-dialog"
      :close-on-click-modal="false"
      @close="handleDialogClose"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="应用名称" prop="name">
          <el-input
            v-model="form.name"
            placeholder="如：vue-app（唯一）"
            clearable
            maxlength="64"
          />
        </el-form-item>
        <el-form-item label="访问地址" prop="entry">
          <el-input
            v-model="form.entry"
            placeholder="如：/cloud/Apex?isSubApp=true【isSubApp=true用来区分部署的】"
            clearable
            maxlength="255"
          />
        </el-form-item>
        <el-form-item label="挂载容器" prop="container">
          <el-input
            v-model="form.container"
            placeholder="如：#subapp-container"
            :disabled="true"
            maxlength="64"
          />
        </el-form-item>
        <el-form-item label="激活路由" prop="activeRule">
          <el-input v-model="form.activeRule" placeholder="如：/vue-app" clearable maxlength="64" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button size="small" @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" size="small" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch, nextTick } from "vue";
import { ElMessageBox, type FormInstance } from "element-plus";
import { Plus, Refresh } from "@element-plus/icons-vue";
import {
  useAppConfigStore,
  type MicroAppConfig,
  MICRO_APP_STORAGE_KEY,
} from "@/store/modules/appConfig.store";
import { Storage } from "@/utils/storage";
import { showNotification } from "@/utils";

const appConfigStore = useAppConfigStore();
const appList = ref<MicroAppConfig[]>([]);

// 监听配置变化，同步到页面
watch(
  () => appConfigStore.appList,
  (newList) => {
    appList.value = newList;
  },
  { immediate: true }
);

// 弹窗相关
const dialogVisible = ref(false);
const isEdit = ref(false);
const formRef = ref<FormInstance>();
const originalName = ref<string>(""); // 保存编辑时的原始名称

// 表单规则
const rules = reactive({
  name: [{ required: true, message: "请输入应用名称", trigger: "blur" }],
  entry: [{ required: true, message: "请输入访问地址", trigger: "blur" }],
  activeRule: [{ required: true, message: "请输入激活路由", trigger: "blur" }],
  container: [{ required: true, message: "请输入挂载容器", trigger: "blur" }],
});

// 表单数据
const form = reactive({
  name: "",
  entry: "",
  container: "#subapp-container", // 默认容器
  activeRule: "",
  enabled: true, // 写死为开启
  id: "",
});

// 打开新增弹窗
const openAddDialog = () => {
  isEdit.value = false;
  originalName.value = "";
  // 重置表单
  form.name = "";
  form.entry = "";
  form.container = "#subapp-container";
  form.activeRule = "";
  form.enabled = true; // 写死为开启
  // 清空表单验证
  nextTick(() => {
    formRef.value?.clearValidate();
  });
  dialogVisible.value = true;
};

// 打开编辑弹窗
const openEditDialog = (app: MicroAppConfig) => {
  isEdit.value = true;
  originalName.value = app.name; // 保存原始名称
  form.name = app.name;
  form.entry = app.entry;
  form.container = app.container;
  form.activeRule = app.activeRule;
  form.enabled = true; // 写死为开启
  form.id = app.id || "";
  // 清空表单验证
  nextTick(() => {
    formRef.value?.clearValidate();
  });
  dialogVisible.value = true;
};

// 检查字段唯一性
const checkUniqueFields = (): { valid: boolean; message: string } => {
  // 编辑时排除当前应用（通过 originalName 判断，因为编辑时 originalName 保存了原始名称）
  const otherApps = isEdit.value
    ? appList.value.filter((app) => app.name !== originalName.value)
    : appList.value;

  // 检查应用名称唯一性
  const nameExists = otherApps.some((app) => app.name === form.name);
  if (nameExists) {
    return { valid: false, message: "应用名称已存在！" };
  }

  // 检查访问地址唯一性
  const entryExists = otherApps.some(
    (app) => app.entry === form.entry || app.entry.startsWith(form.entry)
  );
  if (entryExists) {
    return { valid: false, message: "访问地址已存在！" };
  }

  // 检查激活路由唯一性
  const activeRuleExists = otherApps.some((app) => app.activeRule === form.activeRule);
  if (activeRuleExists) {
    return { valid: false, message: "激活路由已存在！" };
  }

  return { valid: true, message: "" };
};

// 提交表单（新增/编辑）
const submitForm = async () => {
  if (!formRef.value) return;
  try {
    await formRef.value.validate();

    // 检查唯一性
    const uniqueCheck = checkUniqueFields();
    if (!uniqueCheck.valid) {
      showNotification(uniqueCheck.message, { type: "error" });
      return;
    }

    const appData: MicroAppConfig = {
      name: form.name,
      entry: form.entry,
      container: form.container,
      activeRule: form.activeRule,
      props: {},
      enabled: true, // 写死为开启
      id: form.id,
    };
    if (isEdit.value) {
      await appConfigStore.editApp(originalName.value, appData);
      showNotification("编辑成功！", { type: "success" });
    } else {
      await appConfigStore.addApp(appData);
      showNotification("新增成功！", { type: "success" });
    }
    // 重新加载配置列表
    await appConfigStore.loadConfig();
    dialogVisible.value = false;
  } catch {
    showNotification("表单验证失败，请检查！", { type: "error" });
  }
};

// 删除子应用
const deleteApp = async (id: string) => {
  try {
    await ElMessageBox.confirm(
      "确定删除该子应用？删除之后重新打开浏览器页面会失效，请谨慎操作",
      "提示",
      {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
        buttonSize: "small",
        closeOnClickModal: false,
      }
    );
    await appConfigStore.deleteApp(id);
    // 重新加载配置列表
    await appConfigStore.loadConfig();
    showNotification("删除成功！", { type: "success" });
  } catch (err: any) {
    if (err === "cancel") {
      showNotification("已取消删除", { type: "info" });
    } else {
      showNotification("删除失败！", { type: "error" });
    }
  }
};

const reloadConfig = async () => {
  try {
    // 清除 localStorage 中的配置，强制从 public/config.js 重新加载
    Storage.remove(MICRO_APP_STORAGE_KEY);

    // 重新加载配置
    await appConfigStore.loadConfig();
    showNotification("配置已重新加载！", { type: "success" });
  } catch {
    showNotification("重新加载配置失败！", { type: "error" });
  }
};

// 关闭弹窗时清空验证
const handleDialogClose = () => {
  nextTick(() => {
    formRef.value?.clearValidate();
    // 重置表单
    form.name = "";
    form.entry = "";
    form.container = "#subapp-container";
    form.activeRule = "";
    form.enabled = true; // 写死为开启
    originalName.value = "";
  });
};

// 页面加载时加载配置
onMounted(async () => {
  await appConfigStore.loadConfig();
});
</script>

<style scoped>
.config-page {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.h-full {
  height: 100%;
}
.bottom-container {
  display: flex;
  flex: 1;
  flex-direction: column;
  height: 100%;
}
</style>
