<template>
  <el-dialog
    v-model="dialogVisible"
    :title="`【${deviceName}】项目资源绑定`"
    append-to-body
    width="50%"
    draggable
    class="min-width-dialog"
    @close="handleClose"
    @closed="handleClosed"
  >
    <el-form ref="formRef" :model="innerForm" label-width="80px">
      <el-form-item label="项目资源" prop="resourceIds">
        <div class="cascader-wrapper">
          <el-cascader-panel
            ref="cascaderPanelRef"
            :key="cascaderKey"
            v-model="panelValue"
            style="width: fit-content"
            :options="processedCascaderOptions"
            :props="{ multiple: true, emitPath: true, checkStrictly: false }"
            @change="handleCascaderChange"
          />
        </div>
        <!-- 已绑定的资源列表 -->
        <div v-if="boundResources.length > 0" class="bound-resources-list">
          <div class="bound-resources-title">已绑定的资源：</div>
          <div class="bound-resources-items">
            <el-tag
              v-for="resource in boundResources"
              :key="resource.id"
              closable
              type="primary"
              size="small"
              disable-transitions
              class="bound-resource-tag"
              @close="handleRemoveResource(resource.id)"
            >
              {{ resource.label }}
            </el-tag>
          </div>
        </div>
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="handleClose">取 消</el-button>
        <el-button type="primary" :loading="submitLoading" size="small" @click="handleSubmit">
          确 定
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, nextTick } from "vue";
import ProjectAPI from "@/api/resource/project.api";
import { showNotification } from "@/utils/notification";

interface ProjectResourceFormData {
  deviceId?: string | number;
  deviceName?: string;
  resourceIds: string[];
}

interface Props {
  visible: boolean;
  formData?: ProjectResourceFormData;
  bindInfoCache?: Record<string | number, any>;
  cascaderOptions?: any[]; // 完整的级联选择器数据结构
}

const props = withDefaults(defineProps<Props>(), {
  formData: () => ({
    deviceId: "",
    deviceName: "",
    resourceIds: [],
  }),
  bindInfoCache: () => ({}),
  cascaderOptions: () => [],
});

const emit = defineEmits<{
  "update:visible": [value: boolean];
  "update:formData": [value: ProjectResourceFormData];
  success: [];
}>();

const formRef = ref();
const cascaderPanelRef = ref();
const dialogVisible = computed({
  get: () => props.visible,
  set: (val) => emit("update:visible", val),
});

const deviceName = computed(() => props.formData.deviceName || "");

// 内部表单状态
const innerForm = reactive<ProjectResourceFormData>({
  deviceId: undefined,
  deviceName: "",
  resourceIds: [],
});

// 级联面板数据（从父组件传入的完整结构）
const cascaderOptions = computed(() => props.cascaderOptions || []);

/**
 * 处理级联选择器选项，将描述添加到标签中
 */
const processedCascaderOptions = computed(() => {
  return cascaderOptions.value.map((project: any) => {
    const projectLabel = project.label || "";
    const projectDescription = project.description || "";
    const processedProject = {
      ...project,
      label: projectDescription ? `${projectLabel}【描述：${projectDescription}】` : projectLabel,
      children: (project.children || []).map((resource: any) => {
        const resourceLabel = resource.label || "";
        const resourceDescription = resource.description || "";
        return {
          ...resource,
          label: resourceDescription
            ? `${resourceLabel}【描述：${resourceDescription}】`
            : resourceLabel,
        };
      }),
    };
    return processedProject;
  });
});

// 级联选择器的选中值，每项为 [projectId, resourceId]
const panelValue = ref<string[][]>([]);
// 已绑定的资源列表
const boundResources = ref<Array<{ id: string; label: string }>>([]);
// 提交加载状态
const submitLoading = ref(false);
// 级联选择器的 key，用于强制重新渲染
const cascaderKey = ref(0);
// 记录当前正在操作的项目ID，用于保持展开状态
const currentActiveProjectId = ref<string | null>(null);

/**
 * 级联选择器变化处理
 * 确保每个项目只能选择一个资源
 */
function handleCascaderChange(value: any) {
  const newValue = (value as string[][]) || [];
  console.log(newValue, "newValue");

  // 检测当前操作的项目ID（通过比较新旧值找出变化的部分）
  const oldValue = [...panelValue.value];
  let changedProjectId: string | null = null;

  // 找出新增或修改的项目
  for (const path of newValue) {
    if (path.length === 2) {
      const [projectId, resourceId] = path;
      const oldPath = oldValue.find((p) => p.length === 2 && p[0] === projectId);
      if (!oldPath || oldPath[1] !== resourceId) {
        // 这是新增或修改的项目
        changedProjectId = projectId;
        break;
      }
    }
  }

  // 按项目ID分组，确保每个项目只有一个资源
  const projectResourceMap = new Map<string, string[]>();

  newValue.forEach((path) => {
    if (path.length === 2) {
      const [projectId, resourceId] = path;
      // 如果该项目已经有资源，则替换（保留最新的）
      projectResourceMap.set(projectId, [projectId, resourceId]);
    }
  });

  // 记录当前操作的项目ID
  if (changedProjectId) {
    currentActiveProjectId.value = changedProjectId;
  }

  // 转换回数组格式
  const newPanelValue = Array.from(projectResourceMap.values());

  // 只有当值真正改变时才更新，避免不必要的重新渲染
  const oldValueStr = JSON.stringify(
    [...oldValue].sort((a, b) => {
      if (a[0] !== b[0]) return a[0].localeCompare(b[0]);
      return (a[1] || "").localeCompare(b[1] || "");
    })
  );
  const newValueStr = JSON.stringify(
    [...newPanelValue].sort((a, b) => {
      if (a[0] !== b[0]) return a[0].localeCompare(b[0]);
      return (a[1] || "").localeCompare(b[1] || "");
    })
  );

  // 立即更新 panelValue，确保已绑定资源能正确显示
  panelValue.value = newPanelValue;

  // 立即更新已绑定资源列表，直接传入新值确保正确显示
  updateBoundResources(newPanelValue);

  // 使用 nextTick 确保级联选择器能正确同步高亮状态
  // 级联选择器会根据 panelValue 自动高亮对应的项目
  nextTick(() => {
    // 延迟恢复展开状态，避免影响已绑定资源的显示和高亮
    if (oldValueStr !== newValueStr && currentActiveProjectId.value) {
      // 尝试通过 DOM 操作来保持当前项目的展开状态
      if (cascaderPanelRef.value) {
        const cascaderPanel =
          cascaderPanelRef.value.$el ||
          document.querySelector(".cascader-wrapper .el-cascader-panel");
        if (cascaderPanel) {
          // 查找对应的项目节点并尝试展开
          const projectNodes = cascaderPanel.querySelectorAll(
            ".el-cascader-menu:first-child .el-cascader-node"
          );
          projectNodes.forEach((node: any) => {
            // 尝试多种方式获取节点值
            const nodeValue =
              node.getAttribute("data-value") ||
              node.getAttribute("data-key") ||
              node.__vueParentComponent?.props?.node?.value;
            if (nodeValue === currentActiveProjectId.value) {
              // 触发点击事件来展开该项目
              const clickEvent = new MouseEvent("click", { bubbles: true, cancelable: true });
              node.dispatchEvent(clickEvent);
            }
          });
        }
      }
    }
  });
}

/**
 * 更新已绑定的资源列表
 * @param value 可选，如果提供则使用该值，否则使用 panelValue.value
 */
function updateBoundResources(value?: string[][]) {
  const resources: Array<{ id: string; label: string }> = [];
  const pathsToProcess = value || panelValue.value;

  pathsToProcess.forEach((path) => {
    if (path.length === 2) {
      const [projectId, resourceId] = path;
      // 从处理后的级联选择器数据中查找资源信息（已包含描述）
      const projectOption = processedCascaderOptions.value.find((p: any) => p.value === projectId);
      if (projectOption) {
        const resourceOption = projectOption.children?.find((r: any) => r.value === resourceId);
        if (resourceOption) {
          resources.push({
            id: resourceId,
            label: resourceOption.label,
          });
        }
      }
    }
  });

  boundResources.value = resources;
}

/**
 * 移除已绑定的资源
 */
function handleRemoveResource(resourceId: string) {
  // 从级联选择器中移除该资源
  panelValue.value = panelValue.value.filter((path) => {
    if (path.length === 2) {
      return path[1] !== resourceId;
    }
    return true;
  });
  updateBoundResources();
}

/**
 * 加载设备已绑定的项目资源信息
 * 直接使用列表页面预处理好的 selectedPaths，不请求接口
 */
function loadDeviceBindInfo() {
  const deviceId = props.formData.deviceId;
  if (!deviceId) {
    // 如果没有设备ID，清空选中状态
    panelValue.value = [];
    boundResources.value = [];
    return;
  }

  // 从缓存中读取预处理好的 selectedPaths
  const cachedInfo = props.bindInfoCache?.[deviceId];
  const selectedPaths: string[][] = cachedInfo?.selectedPaths || [];

  // 直接使用预处理好的 selectedPaths（如果没有绑定信息，selectedPaths 为空数组）
  panelValue.value = selectedPaths || [];

  // 确保级联选择器数据已准备好后再更新已绑定资源列表
  if (cascaderOptions.value.length > 0) {
    updateBoundResources();
  } else {
    // 如果级联选择器数据还没准备好，先清空已绑定资源列表
    boundResources.value = [];
  }
}

/**
 * 提交绑定
 */
async function handleSubmit() {
  const deviceId = props.formData.deviceId;
  if (!deviceId) {
    showNotification("设备ID不存在", { type: "warning" });
    return;
  }

  submitLoading.value = true;
  try {
    // 提取所有选中的资源ID
    const resourceIds = panelValue.value
      .filter((path) => path.length === 2)
      .map((path) => path[1])
      .filter((id) => id);

    // 构建提交数据
    const bindData = {
      isUpdate: false, //isupdate true表示更新 false表示增加
      deviceId: String(deviceId),
      binds: resourceIds.map((pvrId) => ({ pvrId })),
    };
    const bindInfo = await ProjectAPI.getDeviceBindInfo({
      deviceIds: [deviceId],
      page: 1,
      pageSize: 1000,
    });
    if (bindInfo.deviceBinds.length > 0) {
      //有绑定信息 更新
      bindData.isUpdate = true;
    }
    await ProjectAPI.createOrUpdateProjectBindInfo(bindData);
    if (resourceIds.length === 0) {
      showNotification("项目资源解绑成功", { type: "success" });
    } else {
      showNotification("项目资源绑定成功", { type: "success" });
    }

    emit("success");
    handleClose();
  } catch (error) {
    console.error("绑定项目资源失败:", error);
  } finally {
    submitLoading.value = false;
  }
}

/**
 * 关闭弹窗（关闭时触发，弹窗还未完全关闭）
 */
function handleClose() {
  dialogVisible.value = false;
}

/**
 * 弹窗完全关闭后清空所有状态（防止闪屏）
 */
function handleClosed() {
  // 清空级联选择器的选中状态
  panelValue.value = [];
  // 清空已绑定资源列表
  boundResources.value = [];
  // 清空内部表单数据
  Object.assign(innerForm, {
    deviceId: undefined,
    deviceName: "",
    resourceIds: [],
  });
  // 清空表单验证
  formRef.value?.clearValidate();
  // 改变 key 值，强制重新渲染级联选择器，清除所有内部状态（包括展开状态）
  cascaderKey.value++;
}

// 监听 panelValue 变化，确保每个项目只有一个资源
watch(
  () => panelValue.value,
  (newValue) => {
    // 按项目ID分组，确保每个项目只有一个资源
    const projectResourceMap = new Map<string, string[]>();

    newValue.forEach((path) => {
      if (path.length === 2) {
        const [projectId, resourceId] = path;
        // 如果该项目已经有资源，则替换（保留最新的）
        projectResourceMap.set(projectId, [projectId, resourceId]);
      }
    });

    // 如果数量发生变化，说明有重复的项目，需要去重
    const uniqueValues = Array.from(projectResourceMap.values());
    if (uniqueValues.length !== newValue.length) {
      panelValue.value = uniqueValues;
    }
  },
  { deep: true }
);

// 监听级联选择器数据变化，当数据准备好时更新已绑定资源列表
watch(
  () => cascaderOptions.value,
  (newOptions) => {
    // 如果级联选择器数据已准备好
    if (newOptions && newOptions.length > 0) {
      // 如果有已选中的值，则更新已绑定资源列表
      if (panelValue.value.length > 0) {
        updateBoundResources();
      } else {
        // 如果没有选中值，确保已绑定资源列表为空
        boundResources.value = [];
      }
    }
  },
  { deep: true, immediate: true }
);

// 监听弹窗打开，加载数据
watch(
  () => props.visible,
  async (newVal) => {
    if (newVal) {
      // 先清空之前的选中状态，确保没有残留的选中状态
      panelValue.value = [];
      boundResources.value = [];
      // 改变 key 值，强制重新渲染级联选择器，清除所有内部状态（包括展开状态）
      cascaderKey.value++;

      // 初始化表单数据
      Object.assign(innerForm, {
        deviceId: props.formData.deviceId,
        deviceName: props.formData.deviceName || "",
        resourceIds: [],
      });
      // 等待 DOM 更新
      await nextTick();
      // 加载设备绑定信息（使用预处理好的数据，不请求接口）
      loadDeviceBindInfo();
    } else {
      // 弹窗关闭时，确保清空所有状态
      panelValue.value = [];
      boundResources.value = [];
      // 改变 key 值，强制重新渲染级联选择器
      cascaderKey.value++;
    }
  },
  { immediate: true }
);
</script>

<style scoped lang="scss">
.bound-resources-list {
  width: 100%;
  padding: 12px;
  margin-top: 12px;
  background-color: var(--el-fill-color-lighter);
  border-radius: 4px;
}

.bound-resources-title {
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 500;
  color: var(--el-text-color-primary);
}

.bound-resources-items {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.bound-resource-tag {
  margin: 0;
}

// 隐藏第一列的复选框，但保留文本显示
.cascader-wrapper {
  width: 100% !important;
  min-height: 250px;
  :deep(.el-scrollbar__wrap) {
    min-height: 250px;
  }
  :deep(.el-cascader-panel) {
    width: 100% !important;
    min-height: 250px;
    .is-bordered {
      border: none;
    }
    .el-cascader-menu {
      width: 50%;
    }
    .el-cascader-menu:first-child {
      .el-cascader-node {
        .el-checkbox {
          display: none;
        }
        // 调整文本位置，因为复选框被隐藏了
        .el-cascader-node__label {
          padding-left: 0;
        }
      }
    }
  }
}

.dialog-footer {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}
</style>
