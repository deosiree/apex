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
      <el-form-item label="租户名称">
        <el-input :value="localTenantName" disabled />
      </el-form-item>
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
import { ElMessage } from "element-plus";

interface ResourceFormData {
  tenantId?: string | number;
  resourceIds: string[];
  libraryType?: string;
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
  tenantBindInfoCache?: Record<string | number, Record<string, string[]>>;
}

const props = withDefaults(defineProps<Props>(), {
  tenantName: "",
  resourceData: () => ({
    "1": { options: [], idToTpl: {} },
    "2": { options: [], idToTpl: {} },
    "3": { options: [], idToTpl: {} },
  }),
  tenantBindInfoCache: () => ({}) as Record<string | number, Record<string, string[]>>,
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

// tenantName 只读，不从组件内部修改
const localTenantName = computed(() => props.tenantName ?? "");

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
        if (!innerForm.resourceIds || innerForm.resourceIds.length === 0) {
          callback(new Error("请选择数据资源"));
        } else {
          callback();
        }
      },
      trigger: "blur",
    },
  ],
});

/**
 * 加载租户的绑定信息（使用父组件传入的缓存数据，根据当前 libraryType 加载对应类型的资源）
 */
function loadTenantBindInfo(tenantId: string | number, libraryType?: string) {
  const currentType = libraryType || innerForm.libraryType || "1";
  const tenantCache = props.tenantBindInfoCache?.[tenantId] || {};
  if (!typeInitialized[currentType]) {
    typeResourceCache[currentType] = tenantCache[currentType] ? [...tenantCache[currentType]] : [];
    typeInitialized[currentType] = true;
  }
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

function updatePanelValueFromResourceIds() {
  panelValue.value = (innerForm.resourceIds || [])
    .map((rid: string) => {
      const tplId = resourceIdToTemplateId.value[String(rid)];
      return tplId ? [tplId, String(rid)] : undefined;
    })
    .filter(Boolean) as string[][];
}

// 监听 visible 变化，打开时加载数据
watch(
  () => props.visible,
  async (val) => {
    if (val) {
      // 设置初始化标志
      isInitializing.value = true;

      try {
        // 打开时用父组件传入的值初始化内部表单
        innerForm.tenantId = props.formData.tenantId;
        const libraryType = props.formData.libraryType || "1"; // 默认选中模型库

        // 初始化各库类型的缓存（以父级缓存为基准）
        const tenantCache = innerForm.tenantId
          ? props.tenantBindInfoCache?.[innerForm.tenantId] || {}
          : {};
        libraryTypes.value.forEach((type) => {
          const cachedIds = tenantCache[type] || [];
          typeResourceCache[type] = [...cachedIds];
          typeInitialized[type] = true;
        });

        // 先加载对应类型的数据资源
        loadTemplateAndResources(libraryType);

        // 然后加载租户绑定信息（根据当前类型加载对应类型的资源）
        if (innerForm.tenantId) {
          loadTenantBindInfo(innerForm.tenantId, libraryType);
        }

        // 使用 nextTick 确保 resourceIdToTemplateId 已经更新
        await nextTick();

        // 最后设置 libraryType（此时不会触发 watch 清空数据，因为 isInitializing 为 true）
        innerForm.libraryType = libraryType;

        // 再次使用 nextTick 确保所有响应式更新完成
        await nextTick();

        // 初始化级联面板选中值（根据租户已绑定的 resourceIds）
        updatePanelValueFromResourceIds();
      } finally {
        // 重置初始化标志
        isInitializing.value = false;
      }
    }
  },
  { flush: "post" }
);

// 监听数据库类型变化，重新加载数据资源
watch(
  () => innerForm.libraryType,
  async (newType, oldType) => {
    // 如果正在初始化，不执行此逻辑
    if (isInitializing.value) {
      return;
    }

    // 只有在弹窗打开且不是初始化时（即用户主动切换类型时）才重新加载
    if (oldType) {
      typeResourceCache[oldType] = [...(innerForm.resourceIds || [])];
      typeInitialized[oldType] = true;
    }

    if (newType && props.visible) {
      // 重新加载对应类型的数据资源
      loadTemplateAndResources(newType);

      // 使用 nextTick 确保 resourceIdToTemplateId 已经更新
      await nextTick();

      // 根据新的类型加载对应类型的绑定资源
      if (innerForm.tenantId) {
        loadTenantBindInfo(innerForm.tenantId, newType);
      } else {
        innerForm.resourceIds = [...(typeResourceCache[newType] || [])];
        typeInitialized[newType] = true;
      }

      // 再次使用 nextTick 确保 resourceIdToTemplateId 已经更新
      await nextTick();

      // 回填当前类型下已绑定的资源
      updatePanelValueFromResourceIds();
    }
  }
);

function handleClose() {
  dialogVisible.value = false;
  // 重置内部表单，但不触碰父组件
  innerForm.resourceIds = [];
  innerForm.libraryType = "1"; // 重置为默认值（模型库）
  libraryTypes.value.forEach((type) => {
    typeResourceCache[type] = [];
    typeInitialized[type] = false;
  });
  formRef.value?.clearValidate();
}

async function handleSubmit() {
  if (!innerForm.tenantId) {
    ElMessage.warning("租户信息不存在");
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
      const currentType = innerForm.libraryType || "1";
      typeResourceCache[currentType] = [...(innerForm.resourceIds || [])];
      const bindsPayload = libraryTypes.value.flatMap((type) => {
        const ids = typeResourceCache[type] || [];
        return ids.map((resourceId) => ({
          resourceId,
          dataNum: 0,
          type,
        }));
      });

      if (!bindsPayload.length) {
        ElMessage.warning("请至少选择一个数据资源");
        submitLoading.value = false;
        return;
      }

      const bindData = {
        tenantId: Number(innerForm.tenantId),
        binds: bindsPayload,
        isUpdate: true,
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
