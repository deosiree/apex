<template>
  <el-dialog
    v-model="dialogVisible"
    title="数据资源绑定"
    append-to-body
    width="40%"
    draggable
    @close="handleClose"
  >
    <el-form ref="formRef" :model="innerForm" :rules="rules as any" label-width="100px">
      <el-form-item label="数据库类型" prop="libraryType">
        <el-checkbox-group v-model="libraryTypeArray" @change="handleLibraryTypeChange">
          <el-checkbox value="1">关系库</el-checkbox>
          <el-checkbox value="2">时序库</el-checkbox>
          <el-checkbox value="3">缓存库</el-checkbox>
        </el-checkbox-group>
      </el-form-item>
      <el-form-item label="数据资源" prop="resourceIds">
        <div style="width: 100%">
          <el-cascader-panel
            v-model="panelValue"
            style="width: fit-content"
            :options="cascaderOptions"
            :props="{ multiple: true, emitPath: true, checkStrictly: false }"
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
import TenantAPI from "@/api/system/tenant.api";
import ResourceAPI from "@/api/resource/resource.api";
import { ElMessage } from "element-plus";

interface ResourceFormData {
  tenantId?: string | number;
  resourceIds: string[];
  libraryType?: string;
  deviceId?: string | number;
}

interface Props {
  visible: boolean;
  tenantName?: string;
  formData: ResourceFormData;
  resourceData?: {
    [key: string]: {
      options: any[];
      idToTpl: Record<string, string>;
    };
  };
  // 注意：不再使用父组件传入的缓存，每次打开弹窗都从接口实时加载
}

const props = withDefaults(defineProps<Props>(), {
  tenantName: "",
  resourceData: () => ({
    "1": { options: [], idToTpl: {} },
    "2": { options: [], idToTpl: {} },
    "3": { options: [], idToTpl: {} },
  }),
});

const emit = defineEmits<{
  "update:visible": [value: boolean];
  "update:formData": [value: ResourceFormData];
  submit: [data: { tenantId: string | number; resourceIds: string[] }];
  success: [];
}>();

const formRef = ref();
const submitLoading = ref(false);
// 级联面板数据
const cascaderOptions = ref<any[]>([]);
const panelValue = ref<string[][]>([]); // 每项为 [templateId, resourceId]
const resourceIdToTemplateId = ref<Record<string, string>>({});
// 是否正在初始化，用于避免在初始化时触发 libraryType 的 watch
const isInitializing = ref(false);
const DEFAULT_LIBRARY_TYPES = ["1", "2", "3"];
const libraryTypes = computed(() =>
  Array.from(new Set([...DEFAULT_LIBRARY_TYPES, ...Object.keys(props.resourceData || {})]))
);
const typeResourceCache = reactive<Record<string, string[]>>({});
const typeInitialized = reactive<Record<string, boolean>>({});

const dialogVisible = computed({
  get: () => props.visible,
  set: (val) => emit("update:visible", val),
});

// 内部表单状态，避免直接两向绑定父级 reactive 对象
const innerForm = reactive<ResourceFormData>({
  tenantId: undefined,
  deviceId: undefined,
  resourceIds: [],
  libraryType: "1", // 默认选中模型库
});

// 数据库类型数组（用于 checkbox-group，但只能单选）
const libraryTypeArray = computed({
  get: () => (innerForm.libraryType ? [innerForm.libraryType] : ["1"]),
  set: (val: string[]) => {
    // 确保只能选择一个
    if (val.length > 1) {
      // 保留最后一个选中的
      innerForm.libraryType = val[val.length - 1];
    } else if (val.length === 1) {
      innerForm.libraryType = val[0];
    } else {
      // 至少保留一个
      innerForm.libraryType = "1";
    }
  },
});

// 处理数据库类型变化（确保单选行为）
function handleLibraryTypeChange(val: any[]) {
  const stringVal = val.map((v) => String(v));
  if (stringVal.length === 0) {
    // 如果全部取消，重新选中第一个
    libraryTypeArray.value = ["1"];
    innerForm.libraryType = "1";
  } else if (stringVal.length > 1) {
    // 如果选择了多个，只保留最后一个
    const lastSelected = stringVal[stringVal.length - 1];
    libraryTypeArray.value = [lastSelected];
    innerForm.libraryType = lastSelected;
  } else {
    innerForm.libraryType = stringVal[0];
  }
}

const rules = reactive({
  libraryType: [
    {
      required: true,
      message: "请选择数据库类型",
      trigger: "change",
    },
  ],
  resourceIds: [
    {
      required: true,
      validator: (rule: any, value: any, callback: any) => {
        // 检查所有类型的已绑定资源，而不仅仅是当前类型
        const hasAnyResource = libraryTypes.value.some((type) => {
          const ids = typeResourceCache[type] || [];
          return ids.length > 0;
        });
        if (!hasAnyResource) {
          callback(new Error("请选择数据资源"));
        } else {
          callback();
        }
      },
      trigger: "blur",
    },
  ],
});

// 设备绑定信息缓存（组件内部维护，仅用于单次弹窗会话）
// 缓存结构：{ deviceId: { "1": [resourceIds], "2": [resourceIds], "3": [resourceIds] } }
// key: 设备ID, value: 按数据库类型分组的资源ID数组
// 注意：每次打开弹窗都会从接口实时加载，关闭弹窗时会清空所有缓存
const internalTenantBindInfoCache = ref<Record<string | number, Record<string, string[]>>>({});

/**
 * 加载所有类型的设备绑定信息（实时从接口读取，不使用缓存）
 * 加载所有数据库类型的绑定信息并初始化所有类型的缓存
 *
 */
async function loadAllTypesBindInfo() {
  const deviceId = innerForm.deviceId || props.formData.deviceId;

  if (!deviceId) {
    console.warn("设备ID不存在，无法加载绑定信息");
    return;
  }

  // 每次都从API实时加载设备绑定信息，不使用缓存
  try {
    const bindRes = await TenantAPI.getTenantBindInfo({
      deviceIds: [deviceId],
      page: 1,
      pageSize: 1000,
    });
    const bindData = (bindRes as any)?.tenantBinds?.[0]?.binds || [];
    const resourceIds = bindData.map((item: any) => item.resourceId);

    if (resourceIds.length > 0) {
      const res = await ResourceAPI.getResourceList({
        page: 1,
        pageSize: 1000,
        returnTotal: true,
        ids: resourceIds,
      });
      if (res?.resources.length > 0) {
        // 根据资源的 instanceNos 长度判断数据库类型并分组
        // instanceNos.length === 3 -> 关系库(type: "1")
        // instanceNos.length === 2 -> 时序库(type: "2")
        // instanceNos.length === 1 -> 缓存库(type: "3")
        const typeMap: Record<string, string> = {
          "3": "1", // 关系库：instanceNos.length === 3
          "2": "2", // 时序库：instanceNos.length === 2
          "1": "3", // 缓存库：instanceNos.length === 1
        };

        // 按类型分组缓存 resourceIds
        const resourceIdsByType: Record<string, string[]> = {
          "1": [],
          "2": [],
          "3": [],
        };

        res.resources.forEach((resource: any) => {
          const instanceNosLength = resource.instanceNos?.length || 0;
          const libraryType = typeMap[String(instanceNosLength)];
          if (libraryType && resource.id) {
            resourceIdsByType[libraryType].push(String(resource.id));
          }
        });

        // 缓存按类型分组的 resourceIds
        internalTenantBindInfoCache.value[deviceId] = resourceIdsByType;

        // 初始化所有类型的缓存，确保所有已绑定资源都能立即显示
        libraryTypes.value.forEach((type) => {
          typeResourceCache[type] = resourceIdsByType[type] ? [...resourceIdsByType[type]] : [];
          typeInitialized[type] = true;
        });
      } else {
        // 如果没有资源，初始化空缓存
        internalTenantBindInfoCache.value[deviceId] = {
          "1": [],
          "2": [],
          "3": [],
        };
        libraryTypes.value.forEach((type) => {
          typeResourceCache[type] = [];
          typeInitialized[type] = true;
        });
      }
    } else {
      // 如果没有绑定资源，初始化空缓存
      internalTenantBindInfoCache.value[deviceId] = {
        "1": [],
        "2": [],
        "3": [],
      };
      libraryTypes.value.forEach((type) => {
        typeResourceCache[type] = [];
        typeInitialized[type] = true;
      });
    }
  } catch (error) {
    console.error("加载设备绑定信息失败:", error);
    // 查询失败时初始化空数据
    internalTenantBindInfoCache.value[deviceId] = {
      "1": [],
      "2": [],
      "3": [],
    };
    libraryTypes.value.forEach((type) => {
      typeResourceCache[type] = [];
      typeInitialized[type] = true;
    });
  }
}

/**
 * 加载指定类型的设备绑定信息（用于切换类型时）
 * 根据当前 libraryType 加载对应类型的资源并回填到表单
 *
 * @param tenantId 租户ID（保留参数以兼容，实际使用 deviceId）
 * @param libraryType 数据库类型（1:关系库, 2:时序库, 3:缓存库）
 */
async function loadTenantBindInfo(tenantId: string | number, libraryType?: string) {
  const currentType = libraryType || innerForm.libraryType || "1";
  const deviceId = innerForm.deviceId || props.formData.deviceId;

  if (!deviceId) {
    console.warn("设备ID不存在，无法加载绑定信息");
    return;
  }

  // 从已加载的缓存中读取当前数据库类型对应的资源ID，并回填到表单
  const deviceCache = internalTenantBindInfoCache.value[deviceId] || {};
  // 直接使用当前类型的资源ID
  typeResourceCache[currentType] = deviceCache[currentType] ? [...deviceCache[currentType]] : [];
  typeInitialized[currentType] = true;
  // 回填当前类型已绑定的资源ID到表单
  innerForm.resourceIds = [...(typeResourceCache[currentType] || [])];
}

/**
 * 加载数据资源列表（使用父组件传入的数据）
 */
function loadTemplateAndResources(type?: string) {
  const libraryType = type || innerForm.libraryType || "1";

  // 使用父组件传入的数据
  if (props.resourceData && props.resourceData[libraryType]) {
    const data = props.resourceData[libraryType];
    cascaderOptions.value = data.options;
    resourceIdToTemplateId.value = data.idToTpl;
  } else {
    // 如果没有数据，使用空数组
    cascaderOptions.value = [];
    resourceIdToTemplateId.value = {};
  }
}

/**
 * 根据已绑定的 resourceIds 更新级联选择器的选中值
 * 将 resourceId 转换为级联选择器需要的格式：[templateId, resourceId]
 */
function updatePanelValueFromResourceIds() {
  panelValue.value = (innerForm.resourceIds || [])
    .map((rid: string) => {
      const tplId = resourceIdToTemplateId.value[String(rid)];
      return tplId ? [tplId, String(rid)] : undefined;
    })
    .filter(Boolean) as string[][];
}

// 监听弹窗显示状态，打开时初始化数据并回填
watch(
  () => props.visible,
  async (val) => {
    if (val) {
      // 设置初始化标志，避免在初始化时触发 libraryType 的 watch
      isInitializing.value = true;

      try {
        // 用父组件传入的值初始化内部表单（设备ID、租户ID等）
        innerForm.tenantId = props.formData.tenantId;
        innerForm.deviceId = props.formData.deviceId;
        const libraryType = props.formData.libraryType || "1"; // 默认选中关系库

        // 初始化各库类型的缓存（每次打开弹窗都重新从接口加载，不使用缓存）
        const deviceId = innerForm.deviceId;
        // 清空之前的缓存，确保每次打开都是最新数据
        if (deviceId) {
          delete internalTenantBindInfoCache.value[deviceId];
        }
        // 初始化各类型的资源ID缓存为空
        libraryTypes.value.forEach((type) => {
          typeResourceCache[type] = [];
          typeInitialized[type] = false;
        });

        // 实时从接口加载所有类型的设备绑定信息（不使用缓存）
        if (innerForm.deviceId) {
          await loadAllTypesBindInfo();
        }

        // 加载对应数据库类型的数据资源列表（模板和资源）
        loadTemplateAndResources(libraryType);

        // 等待 resourceIdToTemplateId 映射关系更新完成
        await nextTick();

        // 设置数据库类型（此时不会触发 watch 清空数据，因为 isInitializing 为 true）
        innerForm.libraryType = libraryType;

        // 回填当前类型已绑定的资源ID到表单（从已加载的缓存中读取）
        if (deviceId) {
          const deviceCache = internalTenantBindInfoCache.value[deviceId] || {};
          innerForm.resourceIds = deviceCache[libraryType] ? [...deviceCache[libraryType]] : [];
        }

        // 等待所有响应式更新完成
        await nextTick();

        // 根据已绑定的 resourceIds 初始化级联选择器的选中值
        updatePanelValueFromResourceIds();
      } finally {
        // 重置初始化标志
        isInitializing.value = false;
      }
    }
  },
  { flush: "post" }
);

// 监听数据库类型变化，用户切换类型时重新加载对应类型的数据和绑定信息
watch(
  () => innerForm.libraryType,
  async (newType, oldType) => {
    // 如果正在初始化，不执行此逻辑（避免初始化时触发）
    if (isInitializing.value) {
      return;
    }

    // 保存旧类型的资源ID到缓存（用户切换类型时保存当前选择）
    if (oldType) {
      typeResourceCache[oldType] = [...(innerForm.resourceIds || [])];
      typeInitialized[oldType] = true;
    }

    // 用户主动切换数据库类型时，重新加载对应类型的数据
    if (newType && props.visible) {
      // 重新加载新类型的数据资源列表（模板和资源）
      loadTemplateAndResources(newType);

      // 等待 resourceIdToTemplateId 映射关系更新完成
      await nextTick();

      // 加载新类型的设备绑定信息并回填
      if (innerForm.deviceId) {
        await loadTenantBindInfo(innerForm.tenantId || 0, newType);
      } else {
        // 如果没有设备ID，从缓存中恢复该类型的资源ID
        innerForm.resourceIds = [...(typeResourceCache[newType] || [])];
        typeInitialized[newType] = true;
      }

      // 等待所有响应式更新完成
      await nextTick();

      // 根据新类型已绑定的资源ID更新级联选择器的选中值
      updatePanelValueFromResourceIds();
    }
  }
);

/**
 * 关闭弹窗并销毁所有数据
 * 清空所有缓存和表单数据，确保下次打开时从接口重新加载
 */
function handleClose() {
  dialogVisible.value = false;

  // 清空设备ID相关的所有缓存数据
  const deviceId = innerForm.deviceId || props.formData.deviceId;
  if (deviceId) {
    delete internalTenantBindInfoCache.value[deviceId];
  }

  // 重置内部表单
  innerForm.tenantId = undefined;
  innerForm.deviceId = undefined;
  innerForm.resourceIds = [];
  innerForm.libraryType = "1"; // 重置为默认值（关系库）

  // 清空所有类型的资源ID缓存
  libraryTypes.value.forEach((type) => {
    typeResourceCache[type] = [];
    typeInitialized[type] = false;
  });

  // 清空级联选择器的选中值
  panelValue.value = [];

  // 清空表单验证
  formRef.value?.clearValidate();
}

/**
 * 提交资源绑定
 * 将所有数据库类型的资源ID合并，过滤掉空的 resourceId，然后提交到后端
 */
async function handleSubmit() {
  if (!innerForm.deviceId) {
    ElMessage.warning("设备ID不存在");
    return;
  }

  if (!formRef.value) {
    return;
  }

  await formRef.value.validate(async (valid: boolean) => {
    if (!valid) {
      return;
    }

    submitLoading.value = true;
    try {
      // 保存当前类型的资源ID到缓存
      const currentType = innerForm.libraryType || "1";
      typeResourceCache[currentType] = [...(innerForm.resourceIds || [])];

      // 构建提交数据：将所有数据库类型的资源ID合并，过滤掉空的 resourceId
      const bindsPayload = libraryTypes.value.flatMap((type) => {
        const ids = typeResourceCache[type] || [];
        return ids
          .filter((resourceId) => {
            // 过滤掉无效的 resourceId（null、undefined、空字符串、只包含空格的字符串）
            if (!resourceId) return false;
            const strId = String(resourceId).trim();
            return strId !== "";
          })
          .map((resourceId) => ({
            resourceId,
            dataNum: 0,
            type, // 数据库类型：1-关系库, 2-时序库, 3-缓存库
          }));
      });

      if (!bindsPayload.length) {
        ElMessage.warning("请至少选择一个数据资源");
        submitLoading.value = false;
        return;
      }

      // 提交设备资源绑定信息到后端
      const bindData = {
        deviceId: innerForm.deviceId, // 设备ID（字符串类型）
        binds: bindsPayload, // 绑定数据数组
        isUpdate: true, // 标识为更新操作
      };

      await TenantAPI.updateResourceBindInfo(bindData);
      ElMessage.success("数据资源绑定成功");
      handleClose();
      emit("success");
    } catch (error) {
      console.error("绑定数据资源失败:", error);
      ElMessage.error("绑定数据资源失败");
    } finally {
      submitLoading.value = false;
    }
  });
}

/**
 * 获取所有已绑定资源的显示信息（包括所有数据库类型）
 * 根据所有类型的 resourceIds 从 resourceData 中找到对应的资源名称
 */
const boundResources = computed(() => {
  const resources: Array<{ id: string; label: string }> = [];

  // 获取所有类型的已绑定资源ID
  const allResourceIds = new Set<string>();
  libraryTypes.value.forEach((type) => {
    const ids = typeResourceCache[type] || [];
    ids.forEach((id) => allResourceIds.add(id));
  });

  // 在所有类型的 resourceData 中查找对应的资源
  allResourceIds.forEach((resourceId) => {
    let found = false;
    // 遍历所有数据库类型
    for (const type of libraryTypes.value) {
      if (found) break;
      const resourceData = props.resourceData?.[type];
      if (resourceData?.options) {
        // 在每个类型的选项中查找
        for (const template of resourceData.options) {
          if (Array.isArray(template.children)) {
            const resource = template.children.find((child: any) => child.value === resourceId);
            if (resource) {
              resources.push({
                id: resourceId,
                label: resource.label || resourceId,
              });
              found = true;
              break;
            }
          }
        }
      }
    }
    // 如果没找到，使用 resourceId 作为显示
    if (!found) {
      resources.push({
        id: resourceId,
        label: resourceId,
      });
    }
  });

  return resources;
});

/**
 * 删除已绑定的资源
 * 从所有类型的缓存中移除该资源ID
 * @param resourceId 要删除的资源ID
 */
function handleRemoveResource(resourceId: string) {
  // 从所有类型的缓存中移除该资源ID
  libraryTypes.value.forEach((type) => {
    const ids = typeResourceCache[type] || [];
    const index = ids.indexOf(resourceId);
    if (index > -1) {
      ids.splice(index, 1);
      typeResourceCache[type] = [...ids];
    }
  });

  // 从当前类型的 resourceIds 中移除（如果存在）
  const currentIndex = innerForm.resourceIds.indexOf(resourceId);
  if (currentIndex > -1) {
    innerForm.resourceIds.splice(currentIndex, 1);
  }

  // 从 panelValue 中移除对应的项
  panelValue.value = panelValue.value.filter((arr) => arr[1] !== resourceId);
}

// 监听级联选择值变化：允许多选，但每个模板只允许选择一个资源
watch(
  () => panelValue.value.map((arr) => arr.join("|")),
  (vals) => {
    const latestPerTpl = new Map<string, string[]>();
    vals.forEach((v) => {
      const [tplId, resId] = v.split("|");
      latestPerTpl.set(tplId, [tplId, resId]); // 保留最后一次
    });
    const normalized = Array.from(latestPerTpl.values());
    if (normalized.length !== panelValue.value.length) {
      panelValue.value = normalized; // 去重同一模板多选
    }
    // 同步到内部 resourceIds
    innerForm.resourceIds = panelValue.value.map((arr) => arr[1]);
    const currentType = innerForm.libraryType || "1";
    typeResourceCache[currentType] = [...innerForm.resourceIds];
    typeInitialized[currentType] = true;
  }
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
</style>
