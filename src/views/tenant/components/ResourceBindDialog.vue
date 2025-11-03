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
        <el-button @click="handleClose">取 消</el-button>
        <el-button type="primary" :loading="submitLoading" @click="handleSubmit">确 定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import TenantAPI from "@/api/system/tenant.api";
import ResourceAPI from "@/api/resource/resource.api";
import TemplateAPI from "@/api/resource/template.api";
import { ElMessage } from "element-plus";

interface ResourceFormData {
  tenantId?: string | number;
  resourceIds: string[];
}

interface Props {
  visible: boolean;
  tenantName?: string;
  formData: ResourceFormData;
}

const props = withDefaults(defineProps<Props>(), {
  tenantName: "",
});

const emit = defineEmits<{
  "update:visible": [value: boolean];
  "update:formData": [value: ResourceFormData];
  submit: [data: { tenantId: string | number; resourceIds: string[] }];
  success: [];
}>();

function formatResourceLabel(resource: any): string {
  const ins = Array.isArray(resource?.instanceNos) ? resource.instanceNos : [];
  let instanceText = "";
  if (ins.length === 3) {
    instanceText = `数据库:${ins[0]} / 模式:${ins[1]} / 表:${ins[2]}`;
  } else if (ins.length === 2) {
    instanceText = `数据库:${ins[0]} / 表:${ins[1]}`;
  } else if (ins.length === 1) {
    instanceText = `数据库:${ins[0]}`;
  } else {
    instanceText = "实例:无";
  }
  return `${resource.id}【${instanceText}】`;
}

const formRef = ref();
const loading = ref(false);
const submitLoading = ref(false);
// 级联面板数据
const cascaderOptions = ref<any[]>([]);
const panelValue = ref<string[][]>([]); // 每项为 [templateId, resourceId]
const resourceIdToTemplateId = ref<Record<string, string>>({});

// 简单缓存，避免每次打开都重新请求（页面存活期间有效）
const cascaderCache = reactive<{
  loaded: boolean;
  options: any[];
  idToTpl: Record<string, string>;
  promise: Promise<void> | null;
}>({ loaded: false, options: [], idToTpl: {}, promise: null });

const dialogVisible = computed({
  get: () => props.visible,
  set: (val) => emit("update:visible", val),
});

// 内部表单状态，避免直接两向绑定父级 reactive 对象
const innerForm = reactive<ResourceFormData>({ tenantId: undefined, resourceIds: [] });

// tenantName 只读，不从组件内部修改
const localTenantName = computed(() => props.tenantName ?? "");

const rules = reactive({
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
 * 加载租户的绑定信息
 */
async function loadTenantBindInfo(tenantId: string | number) {
  try {
    const res = await TenantAPI.getTenantBindInfo({
      tenantIds: [Number(tenantId)],
      page: 1,
      pageSize: 1000,
    });
    if ((res as any)?.tenantBinds?.[0]?.binds?.length > 0) {
      const resourceIds = (res as any).tenantBinds[0].binds.map((item: any) => item.resourceId);
      innerForm.resourceIds = resourceIds;
    } else {
      innerForm.resourceIds = [];
    }
  } catch (error) {
    console.error("加载租户绑定信息失败:", error);
  }
}

/**
 * 加载数据资源列表
 */
async function loadTemplateAndResources() {
  loading.value = true;
  try {
    // 命中已加载缓存
    if (cascaderCache.loaded) {
      cascaderOptions.value = cascaderCache.options;
      resourceIdToTemplateId.value = cascaderCache.idToTpl;
      return;
    }
    // 若正在加载，复用同一个请求
    if (cascaderCache.promise) {
      await cascaderCache.promise;
      cascaderOptions.value = cascaderCache.options;
      resourceIdToTemplateId.value = cascaderCache.idToTpl;
      return;
    }

    cascaderCache.promise = (async () => {
      // 获取模板列表
      const tplRes = await TemplateAPI.getTemplateList({ page: 1, pageSize: 1000 });
      const templates: any[] = tplRes?.templates ?? [];

      const options: any[] = [];
      const idToTpl: Record<string, string> = {};

      // 并行获取每个模板的资源
      await Promise.all(
        templates.map(async (tpl: any) => {
          const res = await ResourceAPI.getResourceList({
            page: 1,
            pageSize: 1000,
            templateIds: [tpl.id],
          });
          const resources: any[] = res?.resources ?? [];
          resources.forEach((r: any) => {
            idToTpl[String(r.id)] = String(tpl.id);
          });
          options.push({
            value: String(tpl.id),
            label: `${tpl.id}`,
            children: resources.map((r: any) => ({
              value: String(r.id),
              label: formatResourceLabel(r),
            })),
          });
        })
      );

      cascaderCache.options = options;
      cascaderCache.idToTpl = idToTpl;
      cascaderCache.loaded = true;
      cascaderOptions.value = cascaderCache.options;
      resourceIdToTemplateId.value = cascaderCache.idToTpl;
    })();

    await cascaderCache.promise;
    cascaderCache.promise = null;
  } catch (error) {
    ElMessage.error(error as any);
  } finally {
    loading.value = false;
  }
}

// 监听 visible 变化，打开时加载数据
watch(
  () => props.visible,
  async (val) => {
    if (val) {
      // 打开时用父组件传入的值初始化内部表单
      innerForm.tenantId = props.formData.tenantId;
      innerForm.resourceIds = [];

      await loadTemplateAndResources();

      if (innerForm.tenantId) {
        await loadTenantBindInfo(innerForm.tenantId);
      }
      // 初始化级联面板选中值（根据租户已绑定的 resourceIds）
      panelValue.value = (innerForm.resourceIds || [])
        .map((rid: string) => {
          const tplId = resourceIdToTemplateId.value[String(rid)];
          return tplId ? [tplId, String(rid)] : undefined;
        })
        .filter(Boolean) as string[][];
    }
  },
  { flush: "post" }
);

function handleClose() {
  dialogVisible.value = false;
  // 重置内部表单，但不触碰父组件
  innerForm.resourceIds = [];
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
      const bindData = {
        tenantId: Number(innerForm.tenantId),
        binds: innerForm.resourceIds.map((item) => {
          return {
            resourceId: item,
            dataNum: 0,
          };
        }),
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
  }
);
</script>
