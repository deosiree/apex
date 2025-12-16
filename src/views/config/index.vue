<template>
  <div class="app-container config-page">
    <el-card shadow="hover" class="h-full">
      <div class="data-table__toolbar">
        <div class="data-table__toolbar--actions">子应用列表</div>
        <div class="data-table__toolbar--tools">
          <el-button type="primary" plain size="small" @click="openAddDialog">
            <el-icon><Plus /></el-icon>
            新增子应用
          </el-button>
          <el-button type="success" plain size="small" style="display: none" @click="exportConfig">
            <el-icon><Download /></el-icon>
            导出配置
          </el-button>
          <el-button type="warning" plain size="small" @click="reloadConfig">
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
        <el-table-column prop="enabled" label="启用状态">
          <template #default="scope">
            <el-switch
              v-model="scope.row.enabled"
              @change="() => updateEnabled(scope.row.name, scope.row.enabled)"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作">
          <template #default="scope">
            <el-button type="primary" text size="small" plain @click="openEditDialog(scope.row)">
              编辑
            </el-button>
            <el-button
              type="danger"
              plain
              text
              size="small"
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
      width="600px"
      draggable
      @close="handleDialogClose"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="应用名称" prop="name">
          <el-input v-model="form.name" placeholder="如：vue-app（唯一）" />
        </el-form-item>
        <el-form-item label="访问地址" prop="entry">
          <el-input
            v-model="form.entry"
            placeholder="如：/cloud/Apex?isSubApp=true【isSubApp=true用来区分部署的】"
          />
        </el-form-item>
        <el-form-item label="挂载容器" prop="container">
          <el-input v-model="form.container" placeholder="如：#subapp-container" :disabled="true" />
        </el-form-item>
        <el-form-item label="激活路由" prop="activeRule">
          <el-input v-model="form.activeRule" placeholder="如：/vue-app" />
        </el-form-item>
        <el-form-item label="启用状态" prop="enabled">
          <el-switch v-model="form.enabled" />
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
import { Plus, Download, Refresh } from "@element-plus/icons-vue";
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
  enabled: true,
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
  form.enabled = true;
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
  form.enabled = app.enabled;
  // 清空表单验证
  nextTick(() => {
    formRef.value?.clearValidate();
  });
  dialogVisible.value = true;
};

// 提交表单（新增/编辑）
const submitForm = async () => {
  if (!formRef.value) return;
  try {
    await formRef.value.validate();
    const appData: MicroAppConfig = {
      name: form.name,
      entry: form.entry,
      container: form.container,
      activeRule: form.activeRule,
      props: {},
      enabled: form.enabled,
    };

    if (isEdit.value) {
      // 编辑
      // 如果名称改变了，需要先删除旧的，再添加新的
      if (originalName.value !== form.name) {
        // 检查新名称是否已存在
        const exists = appList.value.some((app) => app.name === form.name);
        if (exists) {
          showNotification("应用名称已存在！", { type: "error" });
          return;
        }
        // 删除旧配置
        await appConfigStore.deleteApp(originalName.value);
        // 添加新配置
        await appConfigStore.addApp(appData);
      } else {
        // 名称未改变，直接编辑
        await appConfigStore.editApp(originalName.value, appData);
      }
      showNotification("编辑成功！", { type: "success" });
    } else {
      // 新增：检查名称唯一性
      const exists = appList.value.some((app) => app.name === form.name);
      if (exists) {
        showNotification("应用名称已存在！", { type: "error" });
        return;
      }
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

// 切换启用状态
const updateEnabled = async (name: string, enabled: boolean) => {
  try {
    await appConfigStore.setAppEnabled(name, enabled);
    showNotification("状态已更新！", { type: "success" });
  } catch {
    showNotification("状态更新失败！", { type: "error" });
    // 恢复原状态
    const app = appList.value.find((item) => item.name === name);
    if (app) {
      app.enabled = !enabled;
    }
  }
};

// 删除子应用
const deleteApp = async (id: string) => {
  try {
    await ElMessageBox.confirm("确定删除该子应用？", "提示", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
    });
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

// 导出配置文件
const exportConfig = () => {
  const config = appConfigStore.appList;
  const configContent = `// 子应用配置
// 此文件可以通过修改后重新部署来更新配置，无需重新编译代码
window.__MICRO_APP_CONFIG__ = ${JSON.stringify(config, null, 2)};
`;

  const blob = new Blob([configContent], { type: "application/javascript" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "config.js";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  showNotification("配置文件已导出，请将文件放到 public 目录下替换 config.js", {
    type: "success",
  });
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
    form.enabled = true;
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
  overflow: hidden;
}
</style>
