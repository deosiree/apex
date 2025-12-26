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
              class="bound-resource-tag clickable-tag"
              @close.stop="handleRemoveResource(resource.id)"
              @click="handleTagClick($event, resource)"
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
const boundResources = ref<Array<{ id: string; label: string; projectId: string }>>([]);
// 提交加载状态
const submitLoading = ref(false);
// 级联选择器的 key，用于强制重新渲染
const cascaderKey = ref(0);
// 保存右侧面板的滚动位置
const rightPanelScrollTop = ref(0);
// 标记是否正在恢复滚动位置，避免无限循环
let isRestoringScroll = false;

/**
 * 级联选择器变化处理
 * 确保每个项目只能选择一个资源
 */
function handleCascaderChange(value: any) {
  const newValue = (value as string[][]) || [];
  const oldValue = [...panelValue.value];

  // 检测当前操作的项目ID（通过比较新旧值找出变化的部分）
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

  // 转换回数组格式
  const newPanelValue = Array.from(projectResourceMap.values());

  // 如果检测到当前操作的项目，将其放在数组第一位，确保级联选择器保持展开当前项目
  if (changedProjectId) {
    const changedIndex = newPanelValue.findIndex(
      (path) => path.length === 2 && path[0] === changedProjectId
    );
    if (changedIndex > 0) {
      // 将当前操作的项目移到第一位
      const changedPath = newPanelValue[changedIndex];
      newPanelValue.splice(changedIndex, 1);
      newPanelValue.unshift(changedPath);
    }
  }

  // 在更新值之前，保存右侧面板的滚动位置
  saveRightPanelScroll();

  panelValue.value = newPanelValue;
  updateBoundResources();

  // 使用 nextTick 确保级联选择器能正确展开当前操作的项目
  nextTick(() => {
    if (cascaderPanelRef.value && changedProjectId) {
      // 通过访问级联选择器的内部方法或 DOM 来保持展开状态
      const cascaderPanel = cascaderPanelRef.value.$el;
      if (cascaderPanel) {
        // 查找对应的项目节点并点击以展开
        const projectNodes = cascaderPanel.querySelectorAll(
          ".el-cascader-menu:first-child .el-cascader-node"
        );
        for (let i = 0; i < projectNodes.length; i++) {
          const node = projectNodes[i] as HTMLElement;

          // 通过比较项目ID来找到对应的节点
          const projectOption = processedCascaderOptions.value.find(
            (p: any) => p.value === changedProjectId
          );
          if (projectOption) {
            const projectLabel = projectOption.label || "";
            const nodeLabel = (
              node.querySelector(".el-cascader-node__label") as HTMLElement
            )?.textContent?.trim();

            // 如果节点标签匹配项目标签，则点击展开
            if (nodeLabel && nodeLabel.includes(projectLabel.split("【")[0])) {
              // 检查节点是否已经展开
              const isExpanded = node.classList.contains("in-active-path");
              if (!isExpanded) {
                // 在点击之前，先设置一个标记，表示我们需要恢复滚动位置
                // 然后立即点击，并在点击后立即恢复滚动位置
                node.click();
                // 使用多个 requestAnimationFrame 确保在DOM更新后立即恢复
                requestAnimationFrame(() => {
                  requestAnimationFrame(() => {
                    restoreRightPanelScroll();
                  });
                });
              } else {
                // 如果已经展开，直接恢复滚动位置
                requestAnimationFrame(() => {
                  restoreRightPanelScroll();
                });
              }
              break;
            }
          }
        }
      }
    } else {
      // 如果没有 changedProjectId，也尝试恢复滚动位置（可能是直接点击左侧节点）
      requestAnimationFrame(() => {
        restoreRightPanelScroll();
      });
    }
  });
}

/**
 * 更新已绑定的资源列表
 */
function updateBoundResources() {
  const resources: Array<{ id: string; label: string; projectId: string }> = [];

  panelValue.value.forEach((path) => {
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
            projectId,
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
 * 点击标签时展开对应的资源路径
 */
function handleTagClick(event: Event, resource: { id: string; label: string; projectId: string }) {
  // 如果点击的是关闭按钮，不处理
  const target = event.target as HTMLElement;
  if (target.closest(".el-tag__close")) {
    return;
  }

  if (!cascaderPanelRef.value) return;

  const cascaderPanel = cascaderPanelRef.value.$el;
  if (!cascaderPanel) return;

  const projectId = resource.projectId;
  const resourceId = resource.id;

  // 先找到对应的项目选项
  const projectOption = processedCascaderOptions.value.find((p: any) => p.value === projectId);
  if (!projectOption) return;

  // 通过项目在数据中的索引位置来匹配项目节点（避免 label 重名问题）
  const projectIndex = processedCascaderOptions.value.findIndex((p: any) => p.value === projectId);
  if (projectIndex < 0) return;

  // 查找对应的项目节点并展开
  const projectNodes = cascaderPanel.querySelectorAll(
    ".el-cascader-menu:first-child .el-cascader-node"
  );

  // 通过索引位置匹配项目节点（级联选择器按数据顺序渲染）
  if (projectNodes[projectIndex]) {
    const node = projectNodes[projectIndex] as HTMLElement;

    // 验证节点是否匹配（通过检查节点是否包含项目的基本信息）
    const nodeLabel = (
      node.querySelector(".el-cascader-node__label") as HTMLElement
    )?.textContent?.trim();
    const projectLabelBase = projectOption.label?.split("【")[0] || "";

    // 双重验证：索引匹配 + label 验证
    if (nodeLabel && nodeLabel.includes(projectLabelBase)) {
      // 检查节点是否已经展开
      const isExpanded = node.classList.contains("in-active-path");
      if (!isExpanded) {
        // 点击展开项目
        node.click();
      }

      // 等待展开后，验证右侧面板显示的是正确项目的资源，然后滚动到对应的资源位置
      nextTick(() => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const rightMenu = cascaderPanel.querySelector(".el-cascader-menu:nth-child(2)");
            if (rightMenu) {
              // 验证右侧面板显示的是正确项目的资源
              // 通过检查右侧面板的资源数量是否与项目资源数量一致
              const resourceNodes = rightMenu.querySelectorAll(".el-cascader-node");
              const expectedResourceCount = projectOption.children?.length || 0;

              // 如果资源数量不匹配，说明右侧面板还没有更新，需要再等待
              if (resourceNodes.length !== expectedResourceCount) {
                // 再等待一次更新
                requestAnimationFrame(() => {
                  requestAnimationFrame(() => {
                    scrollToResource(resourceId, projectOption, rightMenu);
                  });
                });
              } else {
                scrollToResource(resourceId, projectOption, rightMenu);
              }
            }
          });
        });
      });
    }
  }
}

/**
 * 滚动到指定的资源节点
 */
function scrollToResource(resourceId: string, projectOption: any, rightMenu: Element) {
  const scrollWrap = rightMenu.querySelector(".el-scrollbar__wrap") as HTMLElement;
  if (!scrollWrap) return;

  // 从数据中查找对应的资源信息
  const resourceOption = projectOption.children?.find((r: any) => r.value === resourceId);
  if (!resourceOption) return;

  // 找到资源在项目 children 数组中的索引
  const resourceIndex = projectOption.children?.findIndex((r: any) => r.value === resourceId);
  if (resourceIndex === undefined || resourceIndex < 0) return;

  const resourceNodes = rightMenu.querySelectorAll(".el-cascader-node");

  // 验证：确保右侧面板的资源数量与项目资源数量一致（确保显示的是正确项目的资源）
  if (resourceNodes.length !== projectOption.children?.length) {
    // 如果数量不匹配，说明右侧面板还没有更新，延迟重试
    setTimeout(() => {
      scrollToResource(resourceId, projectOption, rightMenu);
    }, 100);
    return;
  }

  // 通过索引位置匹配对应的 DOM 节点（级联选择器按数据顺序渲染）
  if (resourceNodes[resourceIndex]) {
    const resourceNode = resourceNodes[resourceIndex] as HTMLElement;

    // 额外验证：通过检查节点 label 是否包含资源的基本名称（去掉描述部分）
    const resourceNodeLabel = (
      resourceNode.querySelector(".el-cascader-node__label") as HTMLElement
    )?.textContent?.trim();
    const resourceLabelBase = resourceOption.label?.split("【")[0] || "";

    // 如果 label 匹配，或者索引位置正确且资源数量匹配，则认为是正确的节点
    if (
      (resourceNodeLabel && resourceNodeLabel.includes(resourceLabelBase)) ||
      resourceNodes.length === projectOption.children?.length
    ) {
      const nodeTop = resourceNode.offsetTop;
      const nodeHeight = resourceNode.offsetHeight;
      const scrollTop = scrollWrap.scrollTop;
      const scrollHeight = scrollWrap.clientHeight;

      // 如果节点不在可视区域内，滚动到该位置（居中显示）
      if (nodeTop < scrollTop || nodeTop + nodeHeight > scrollTop + scrollHeight) {
        scrollWrap.scrollTop = nodeTop - scrollHeight / 2 + nodeHeight / 2;
      }

      // 高亮显示该资源节点
      resourceNode.style.backgroundColor = "var(--el-color-primary-light-9)";
      setTimeout(() => {
        resourceNode.style.backgroundColor = "";
      }, 2000);
    }
  }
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

/**
 * 恢复右侧面板的滚动位置
 */
function restoreRightPanelScroll() {
  if (isRestoringScroll) return;

  if (cascaderPanelRef.value) {
    const cascaderPanel = cascaderPanelRef.value.$el;
    if (cascaderPanel) {
      const rightMenu = cascaderPanel.querySelector(".el-cascader-menu:nth-child(2)");
      if (rightMenu) {
        const scrollWrap = rightMenu.querySelector(".el-scrollbar__wrap");
        if (scrollWrap && rightPanelScrollTop.value > 0) {
          isRestoringScroll = true;
          // 直接设置滚动位置，不使用动画
          scrollWrap.scrollTop = rightPanelScrollTop.value;
          // 立即恢复标记，允许下次恢复
          requestAnimationFrame(() => {
            isRestoringScroll = false;
          });
        }
      }
    }
  }
}

/**
 * 保存右侧面板的滚动位置
 */
function saveRightPanelScroll() {
  if (cascaderPanelRef.value) {
    const cascaderPanel = cascaderPanelRef.value.$el;
    if (cascaderPanel) {
      const rightMenu = cascaderPanel.querySelector(".el-cascader-menu:nth-child(2)");
      if (rightMenu) {
        const scrollWrap = rightMenu.querySelector(".el-scrollbar__wrap");
        if (scrollWrap) {
          rightPanelScrollTop.value = scrollWrap.scrollTop;
        }
      }
    }
  }
}

// 监听弹窗打开，加载数据
watch(
  () => props.visible,
  async (newVal) => {
    if (newVal) {
      // 先清空之前的选中状态，确保没有残留的选中状态
      panelValue.value = [];
      boundResources.value = [];
      // 重置滚动位置
      rightPanelScrollTop.value = 0;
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

      // 监听级联选择器的点击事件，保存和恢复滚动位置
      await nextTick();
      if (cascaderPanelRef.value) {
        const cascaderPanel = cascaderPanelRef.value.$el;
        if (cascaderPanel) {
          // 监听左侧面板的点击事件
          const leftMenu = cascaderPanel.querySelector(".el-cascader-menu:first-child");
          if (leftMenu) {
            // 在点击时保存滚动位置
            const handleLeftMenuClick = (e: Event) => {
              // 只在点击节点本身时保存（不是点击复选框）
              const target = e.target as HTMLElement;
              if (target.closest(".el-cascader-node") && !target.closest(".el-checkbox")) {
                saveRightPanelScroll();
                // 在点击后立即恢复滚动位置
                requestAnimationFrame(() => {
                  requestAnimationFrame(() => {
                    restoreRightPanelScroll();
                  });
                });
              }
            };
            leftMenu.addEventListener("click", handleLeftMenuClick, true);
            // 保存事件处理器，以便后续移除
            (leftMenu as any)._scrollHandler = handleLeftMenuClick;
          }
        }
      }
    } else {
      // 弹窗关闭时，确保清空所有状态
      panelValue.value = [];
      boundResources.value = [];
      rightPanelScrollTop.value = 0;
      // 改变 key 值，强制重新渲染级联选择器
      cascaderKey.value++;

      // 移除事件监听器
      if (cascaderPanelRef.value) {
        const cascaderPanel = cascaderPanelRef.value.$el;
        if (cascaderPanel) {
          const leftMenu = cascaderPanel.querySelector(".el-cascader-menu:first-child");
          if (leftMenu && (leftMenu as any)._scrollHandler) {
            leftMenu.removeEventListener("click", (leftMenu as any)._scrollHandler, true);
            delete (leftMenu as any)._scrollHandler;
          }
        }
      }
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

.clickable-tag {
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    opacity: 0.8;
    transform: scale(1.05);
  }

  &:active {
    transform: scale(0.95);
  }
}

// 隐藏第一列的复选框，但保留文本显示
.cascader-wrapper {
  width: 100% !important;
  min-height: 400px;
  :deep(.el-scrollbar__wrap) {
    min-height: 400px;
  }
  :deep(.el-cascader-panel) {
    width: 100% !important;
    min-height: 400px;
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
