<template>
  <el-dialog
    :model-value="visible"
    :title="editData ? '编辑数据资源' : '新增数据资源'"
    width="500px"
    :close-on-click-modal="false"
    draggable
    destroy-on-close
    @update:model-value="(v) => emit('update:visible', v)"
    @close="handleClose"
    @closed="handleClosed"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="120px" label-position="right">
      <el-form-item label="数据资源名称" prop="name">
        <el-input v-model="form.name" placeholder="请输入数据资源名称" clearable />
      </el-form-item>
      <el-form-item label="绑定的模板" prop="templateId">
        <el-select
          v-model="form.templateId"
          placeholder="请选择绑定的模板"
          style="width: 100%"
          @change="changeBindingModel"
        >
          <el-option
            v-for="template in templateOptions"
            :key="template.value"
            :label="template.label"
            :value="template.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="绑定的服务" prop="serviceId">
        <el-select
          v-model="form.serviceId"
          placeholder="请先选择绑定的服务"
          style="width: 100%"
          :loading="serviceLoading"
          :disabled="!form.templateId"
        >
          <el-option
            v-for="service in serviceOptions"
            :key="service.value"
            :label="service.label"
            :value="service.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="实例化层级" prop="dataBaseLevel">
        <el-select
          v-model="form.dataBaseLevel"
          placeholder="请选择实例化的层级"
          style="width: 100%"
        >
          <el-option
            v-for="op in databaseOptions"
            :key="op.value"
            :label="op.label"
            :value="op.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item v-if="showParentBinding" label="绑定层级父对象" prop="parentBinding">
        <el-cascader
          v-model="form.parentBinding"
          :options="cascaderOptions"
          :props="cascaderProps"
          style="width: 100%"
          clearable
          @change="handleChange"
        />
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input
          v-model="form.description"
          type="textarea"
          :rows="3"
          placeholder="请输入内容"
          maxlength="200"
          show-word-limit
        />
      </el-form-item>
    </el-form>

    <!-- 分配策略说明 -->
    <div class="strategy-info">
      <el-icon class="info-icon" size="16" color="#409EFF">
        <InfoFilled />
      </el-icon>
      <div class="strategy-text">
        <div class="strategy-title">分配策略说明：</div>
        <div class="strategy-content">
          • 数据库层级：直接在当前最大实例号基础上+1
          <br />
          • 模式/表层级：根据级联选择器选中的值确定父级实例号，当前层级实例号+1
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </div>
    </template>
  </el-dialog>

  <!-- 确认弹窗 -->
  <el-dialog
    v-model="showConfirmDialog"
    title="分配规则确认"
    width="400px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    draggable
  >
    <div class="confirm-content">
      <el-icon class="warning-icon" size="24" color="#E6A23C">
        <Warning />
      </el-icon>
      <div class="confirm-text">
        {{ confirmInfo }}
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="cancelSubmit">取消</el-button>
        <el-button type="primary" @click="confirmSubmit">确认分配</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch, computed } from "vue";
import { ElMessage, type FormInstance, type FormRules } from "element-plus";
import { Warning, InfoFilled } from "@element-plus/icons-vue";
import { useRoute } from "vue-router";

import ResourceAPI from "@/api/resource/resource.api";
import TemplateAPI from "@/api/resource/template.api";

// 表单数据类型
export interface ResourceForm {
  id?: string;
  name?: string;
  templateId: string;
  serviceId: string;
  instanceNos: Array<number>;
  description: string;
  dataBaseLevel?: number;
  parentBinding?: any[];
}

// Props 接口
interface Props {
  visible?: boolean;
  editData?: ResourceForm;
  templateOptions?: Array<{ label: string; value: string; type: number }>;
}

// Emits 接口
interface Emits {
  (e: "update:visible", visible: boolean): void;
  (e: "submit", data: ResourceForm): void;
}

// 定义 props 和 emits
const props = withDefaults(defineProps<Props>(), {
  visible: false,
  editData: undefined,
  templateOptions: () => [],
});

const emit = defineEmits<Emits>();

// 路由实例
const route = useRoute();

// 表单引用
const formRef = ref<FormInstance>();

// 存储从资源数据生成的级联选择器数据
const resourceCascaderData = ref<any[]>([]);

// 存储资源数据，用于计算实例号
const currentResources = ref<any[]>([]);

// 存储当前模板类型
const currentTemplateType = ref<number>(0);

// 控制确认弹窗的显示
const showConfirmDialog = ref(false);

// 绑定父对象是否显示
const showParentBinding = computed(() => {
  return form.dataBaseLevel !== 1; // 数据库层级时不显示绑定父对象
});

// 生成确认信息
const confirmInfo = computed(() => {
  const levelNames = {
    1: "数据库",
    2: "模式",
    3: "表",
  };
  const levelName = levelNames[form.dataBaseLevel as keyof typeof levelNames] || "未知";
  if (!form.dataBaseLevel || !instanceNos.value.length) {
    return `按照${levelName} 层级分配资源并且实例号都为0\n\n分配之后无法修改，请确认！`;
  }
  const templateNames = {
    1: "关系库",
    2: "时序库",
    3: "，缓存库",
  };
  const templateName =
    templateNames[currentTemplateType.value as keyof typeof templateNames] || "未知";
  const instanceNosText = instanceNos.value.join(", ");

  return `按照${templateName}的${levelName} 层级分配实例号 [${instanceNosText}] 吗？\n\n分配之后无法修改，请确认！`;
});
//提交给父组件根据选择之后计算的实际分配的实例号
//计算规则是
//1、如果选的模式库type=1，实例号数组长度为3，第一个是数据库，第二个是模式，第三个是表
//实例化层级选的是数据库，则根据getResourceList接口拿到的instanceNos 遍历排序得到的最大值的第一个加一，其它置为0

//实例化如果选的是模式，则根据getResourceList接口拿到的instanceNos ，比如最大值数组是[0,1,1] ->[0,2,0] //选模式的时候数据库第一个的值要根据级联选择器选的那个值对应的实例号填写
//修改算法： 模式的计算是先了表，比如[1]，如果当前列表没有1开头的，那就是[1,0,0],如果有1开头的，找到1开头的数组，比如[1,1],[1,2], 取最大值加一，结果就是 [1,3,0]

//如果实例化的是表 , 最大值数组是[1,2,3] ->[1,2,4]  //1，2要根据前面级联选的值修改，而不是最大值
//修改算法，假设前面选了[1,2] 如果有[1,2,1] 这种，最后一个值最大的+1，也就是[1,2,3] ,如果没有[1,2] 开头的就初始化成[1,2,0]

//2、如果选的是历史库type=2，实例号数组长度为2，第一个是数据库，第二个是表
//假设选的是数据库 [2,1] ->[3,0]
//如果选的是表，[2,1] ->[2,2]
//修改算法，如果选的是表，比如当前有[2,1] 1是最大值的情况下得到[2,2],如果没有[2]开头分配的就是[2,0]
const instanceNos = ref<number[]>([]);

// 级联选择器值变化处理函数
const handleChange = (selectedValue: any) => {
  // 当级联选择器值变化时，立即重新计算实例号
  if (currentResources.value.length > 0 && currentTemplateType.value > 0 && form.dataBaseLevel) {
    const calculatedInstanceNos = calculateInstanceNos(
      currentResources.value,
      currentTemplateType.value,
      form.dataBaseLevel,
      selectedValue || []
    );
    instanceNos.value = calculatedInstanceNos;
    console.log("级联选择器变化后计算出的实例号:", instanceNos.value);
  }
};

// 级联选择器的选项数据
const cascaderOptions = computed(() => {
  // 如果有从资源数据生成的级联数据，根据dataBaseLevel决定使用哪种结构
  if (resourceCascaderData.value.length > 0 && form.dataBaseLevel) {
    return generateCascaderDataByLevel(resourceCascaderData.value, form.dataBaseLevel);
  }
  return [];
});

// 级联选择器的配置
const cascaderProps = {
  expandTrigger: "hover" as const,
  checkStrictly: true, // 允许选择任意层级
};

// 表单数据
const form = reactive<ResourceForm>({
  name: "",
  templateId: "",
  serviceId: "",
  instanceNos: [],
  description: "",
  dataBaseLevel: undefined,
  parentBinding: [],
});

// 服务选项（动态获取）
const serviceOptions = ref<Array<{ label: string; value: string }>>([]);
const serviceLoading = ref(false);

const databaseOptions = ref<Array<{ label: string; value: number }>>([
  {
    label: "数据库",
    value: 1,
  },
  {
    label: "模式",
    value: 2,
  },
  {
    label: "表",
    value: 3,
  },
]);

// 表单验证规则
const rules: FormRules = {
  name: [{ required: true, message: "请输入数据资源名称", trigger: "blur" }],
  templateId: [{ required: true, message: "请选择绑定的模板", trigger: "blur" }],
  serviceId: [{ required: true, message: "请选择绑定的服务", trigger: "blur" }],
  dataBaseLevel: [{ required: true, message: "请选择实例化层级", trigger: "blur" }],
  parentBinding: [
    {
      validator: (rule: any, value: any, callback: any) => {
        if (
          showParentBinding.value &&
          (!value || value.length === 0) &&
          (form.parentBinding?.length ?? 0) > 0
        ) {
          callback(new Error("请选择绑定父对象"));
        } else {
          callback();
        }
      },
      trigger: "change",
    },
  ],
  description: [{ max: 200, message: "描述不能超过200个字符", trigger: "blur" }],
};

// 监听编辑数据变化
watch(
  () => props.editData,
  async (newData) => {
    if (newData) {
      Object.assign(form, newData);

      // 如果是编辑模式且有模板ID，需要加载对应的服务选项和树形数据
      if (newData.templateId) {
        const selectedTemplate = props.templateOptions?.find(
          (template) => template.value === newData.templateId
        );
        if (selectedTemplate) {
          // 根据模板类型获取服务列表
          await fetchServicesByType(selectedTemplate.type);
        }
      }

      // 如果有实例号数据，需要转换为选中状态
      if (newData.instanceNos && newData.instanceNos.length > 0) {
        selectedInstances.value = [
          {
            label: newData.instanceNos.join("_"),
            type: "table", // 假设是表节点
            path: newData.instanceNos.join(" -> "),
            instanceNos: newData.instanceNos,
            instanceNo: newData.instanceNos[newData.instanceNos.length - 1],
            resourceId: "",
          },
        ];
      }
    }
  },
  { immediate: true }
);

// 监听弹窗显示状态
watch(
  () => props.visible,
  async (newVisible) => {
    if (newVisible) {
      // 重置表单
      resetForm();

      // 检查URL参数中的templateId
      const templateIdFromUrl = route.query.templateId as string;
      if (templateIdFromUrl && props.templateOptions?.length > 0) {
        // 检查templateId是否在模板选项中
        const templateExists = props.templateOptions.some(
          (template) => template.value === templateIdFromUrl
        );

        if (templateExists) {
          form.templateId = templateIdFromUrl;
          await changeBindingModel(templateIdFromUrl);
        }
      }
    }
  }
);

// 监听实例化层级变化
watch(
  () => form.dataBaseLevel,
  (newLevel) => {
    // 当层级变化时，重新计算实例号
    if (currentResources.value.length > 0 && currentTemplateType.value > 0 && newLevel) {
      const calculatedInstanceNos = calculateInstanceNos(
        currentResources.value,
        currentTemplateType.value,
        newLevel,
        form.parentBinding || []
      );
      instanceNos.value = calculatedInstanceNos;
    }

    // 当层级变化时，可以在这里添加相应的逻辑
    // 比如重新计算级联选择器的数据或清空选择的值
    if (newLevel === 1) {
      // 选择数据库层级时，清空级联选择器的值
      form.parentBinding = [];
    }
  }
);

// 监听级联选择器值变化
watch(
  () => form.parentBinding,
  (newValue) => {
    // 当级联选择器值变化时，重新计算实例号
    if (currentResources.value.length > 0 && currentTemplateType.value > 0 && form.dataBaseLevel) {
      const calculatedInstanceNos = calculateInstanceNos(
        currentResources.value,
        currentTemplateType.value,
        form.dataBaseLevel,
        newValue || []
      );
      instanceNos.value = calculatedInstanceNos;
    }
  }
);

//修改绑定的模板
const changeBindingModel = async (templateId: string) => {
  // 根据选择的模板ID找到对应的模板信息
  const selectedTemplate = props.templateOptions?.find((template) => template.value === templateId);
  if (selectedTemplate) {
    // 清空服务选择并重置表单
    form.serviceId = "";
    serviceOptions.value = [];
    const template = await TemplateAPI.getTemplateList({
      type: selectedTemplate.type,
      ids: [templateId],
      page: 1,
      pageSize: 1000,
    });
    const levelName: any = {};
    if (template?.templates && template?.templates.length > 0) {
      const templateName = template?.templates[0];
      // eslint-disable-next-line @typescript-eslint/no-unused-expressions
      ((levelName.dbName = templateName?.dbName || ""),
        (levelName.schemaName = templateName?.schemaName || ""));
    }
    const res = await ResourceAPI.getResourceList({
      type: selectedTemplate.type,
      page: 1,
      pageSize: 1000,
      templateIds: [templateId],
    });
    // 根据模板类型生成实例化层级选项
    databaseOptions.value = generateDatabaseLevelOptions(selectedTemplate.type);

    // 遍历res.resources，根据instanceNos数组长度生成级联选择器数据
    if (res?.resources && res.resources.length > 0) {
      // 存储资源数据和模板类型
      currentResources.value = res.resources;
      currentTemplateType.value = selectedTemplate.type;

      // 生成级联选择器的数据
      const cascaderData = generateCascaderDataFromResources(
        res.resources,
        levelName,
        selectedTemplate.type
      );
      // 存储到响应式变量中
      resourceCascaderData.value = cascaderData;
    } else {
      currentResources.value = [];
      currentTemplateType.value = 0;
      resourceCascaderData.value = [];
    }
    await fetchServicesByType(selectedTemplate.type);
  }
};

// 重置表单
const resetForm = () => {
  // 只有在新增模式下才重置表单
  if (!props.editData) {
    Object.assign(form, {
      name: "",
      instanceNos: [],
      description: "",
      dataBaseLevel: "",
      parentBinding: [],
    });
    // 清空服务选项、树形数据和选中的实例号
    serviceOptions.value = [];
    data.value = [];
    selectedInstances.value = [];
  }

  // 清空所有新增的响应式数据
  instanceNos.value = [];
  resourceCascaderData.value = [];
  currentResources.value = [];
  currentTemplateType.value = 0;

  formRef.value?.clearValidate();
};

// 关闭弹窗
const handleClose = () => {
  emit("update:visible", false);
};

// 对话框完全关闭后清空表单
const handleClosed = () => {
  resetForm();
};
// 树形数据
const data = ref<any[]>([]);

// 选中的实例号
const selectedInstances = ref<
  Array<{
    label: string;
    type: string;
    path: string;
    instanceNos: number[];
    instanceNo?: number;
    resourceId?: string;
  }>
>([]);

// 根据模板类型获取服务列表
const fetchServicesByType = async (type: number) => {
  serviceLoading.value = true;
  try {
    const res = await ResourceAPI.getServicesList({
      type,
      page: 1,
      pageSize: 1000,
    });
    if (res?.services) {
      serviceOptions.value = res.services.map((service: any) => ({
        label: service.name,
        value: service.id,
      }));
    }
  } catch (error) {
    console.error("获取服务列表失败:", error);
    ElMessage.error("获取服务列表失败");
  } finally {
    serviceLoading.value = false;
  }
};

// 根据模板类型生成实例化层级选项
const generateDatabaseLevelOptions = (templateType: number) => {
  const levelOptions = [
    { label: "数据库", value: 1 },
    { label: "模式", value: 2 },
    { label: "表", value: 3 },
  ];

  switch (templateType) {
    case 1: // 模型库 - 支持数据库、模式、表三层结构
      return levelOptions;
    case 2: // 历史库 - 只支持数据库和表两层结构
      return levelOptions.filter((option) => option.value === 1 || option.value === 3);
    case 3: // 实时库 - 只支持数据库一层结构
      return levelOptions.filter((option) => option.value === 1);
    default:
      return levelOptions;
  }
};

//根据当前选的库类型和实例化层级计算出表的实例号，给级联选择器提供数据
//{
//     "description": "资源描述-修改后",
//     "id": "RESOURCE--3",
//     "instanceNos": [
//         0,
//         0,
//         0
//     ],
//     "serviceId": "SERVICE--5",
//     "templateId": "TEMPLATE--13"
// }
//resource 的结构是instanceNos数组第一个标识dbName,名字是levelName.dbName,数组第二个标识是模式
//逻辑是遍历res.resources，找到instanceNos属性并且遍历这个数组找到第一个元素的所有值和dbName组成dbName_数据库实例号这样的数据作为
//绑定父对象的级联数据
//模式库，也就是type=1的逻辑
//1、遍历instanceNos，计算出三个层级的最大分配值，如果选的是数据库，直接在数组第一个上面+1
//2、如果选的是模式，数组第一个最大的数值不变，模式加一，表置为0
//3、如果选的是表，需要组织两层级联数据，第二层的数据是levelName.schemaName+instanceNos[2]，注意有多少个instanceNos就得列多少
//历史库 type=2的逻辑是
//1、遍历instanceNos，计算出二个层级的最大分配值
//2、如果选的是数据库，直接在最大分配值上面加一，表置为0
//3、如果选的表，第一个值不变，后面表值+1

// 按前缀过滤资源后在该范围内取最大值再加一
// 模式库
// 数据库：返回 [max(db)+1, 0, 0]
// 模式：若所选 db 无记录 => [db, 0, 0]；否则 [db, max(schema|db)+1, 0]
// 表：若所选 [db, schema] 无记录 => [db, schema, 0]；否则 [db, schema, max(table|db,schema)+1]
// 历史库
// 数据库：返回 [max(db)+1, 0]
// 表：若所选 db 无记录 => [db, 0]；否则 [db, max(table|db)+1]
// 实时库：返回 [max(db)+1]

// 根据资源数据生成级联选择器数据
const generateCascaderDataFromResources = (
  resources: any[],
  levelName: any,
  templateType: number
) => {
  // 收集所有唯一的数据库实例号
  const databaseInstances = new Set<number>();
  const schemaInstances = new Set<number>();

  resources.forEach((resource) => {
    const instanceNos = resource.instanceNos || [];
    if (instanceNos.length > 0) {
      databaseInstances.add(instanceNos[0]);
      if (instanceNos.length > 1) {
        schemaInstances.add(instanceNos[1]);
      }
    }
  });

  // 始终生成完整的级联数据结构（包含children），然后在generateCascaderDataByLevel中根据dataBaseLevel决定是否使用children
  switch (templateType) {
    case 1: // 模型库 - 三层结构：数据库 -> 模式 -> 表
      return generateModelDatabaseCascader(
        Array.from(databaseInstances),
        Array.from(schemaInstances),
        levelName
      );

    case 2: // 历史库 - 两层结构：数据库 -> 表
      return generateHistoryDatabaseCascader(Array.from(databaseInstances), levelName);

    case 3: // 实时库 - 一层结构：只有数据库
      return generateRealtimeDatabaseCascader(Array.from(databaseInstances), levelName);

    default:
      return [];
  }
};

// 生成模型库的级联数据（三层结构）
const generateModelDatabaseCascader = (
  databaseInstances: number[],
  schemaInstances: number[],
  levelName: any
) => {
  //如果选的是模式dataBaseLevel=2，只有一层树结构，没有children,dataBaseLevel=3才有children
  return databaseInstances
    .sort((a, b) => a - b)
    .map((dbInstance) => ({
      value: `${levelName.dbName}_${dbInstance}`,
      label: `${levelName.dbName}_${dbInstance}`,
      children: schemaInstances
        .sort((a, b) => a - b)
        .map((schemaInstance) => ({
          value: `${levelName.schemaName}_${schemaInstance}`,
          label: `${levelName.schemaName}_${schemaInstance}`,
        })),
    }));
};

// 生成历史库的级联数据（两层结构）
const generateHistoryDatabaseCascader = (databaseInstances: number[], levelName: any) => {
  return databaseInstances
    .sort((a, b) => a - b)
    .map((dbInstance) => ({
      value: `${levelName.dbName}_${dbInstance}`,
      label: `${levelName.dbName}_${dbInstance}`,
    }));
};

// 生成实时库的级联数据（一层结构）
const generateRealtimeDatabaseCascader = (databaseInstances: number[], levelName: any) => {
  return databaseInstances
    .sort((a, b) => a - b)
    .map((dbInstance) => ({
      value: `${levelName.dbName}_${dbInstance}`,
      label: `${levelName.dbName}_${dbInstance}`,
    }));
};

// 根据dataBaseLevel决定级联数据的结构
const generateCascaderDataByLevel = (cascaderData: any[], level: number) => {
  if (level === 2) {
    // dataBaseLevel=2（模式）：只有一层树结构，移除所有children
    return cascaderData.map((item) => ({
      value: item.value,
      label: item.label,
    }));
  } else if (level === 3) {
    // dataBaseLevel=3（表）：保留children，两层结构
    return cascaderData;
  }
  return cascaderData;
};

// 计算最终分配的实例号（按前缀范围取最大值的改进算法）
const calculateInstanceNos = (
  resources: any[],
  templateType: number,
  dataBaseLevel: number,
  selectedCascaderValue: any[]
) => {
  // 无数据时给出各类型的初始化
  if (!resources || resources.length === 0) {
    return templateType === 1 ? [0, 0, 0] : templateType === 2 ? [0, 0] : [0];
  }

  // 提取当前所有实例号数组
  const allInstanceNos: number[][] = resources.map((r) => r.instanceNos || []);

  // 辅助函数：在给定前缀下，计算第 index 位的最大值
  const getMaxWithPrefix = (prefix: number[], index: number) => {
    const filtered = allInstanceNos.filter((arr) => {
      if (arr.length < prefix.length) return false;
      for (let i = 0; i < prefix.length; i++) {
        if (arr[i] !== prefix[i]) return false;
      }
      return arr.length > index;
    });
    if (filtered.length === 0) return 0;
    return Math.max(...filtered.map((arr) => arr[index] ?? 0));
  };

  // 辅助：全局每一位最大值
  const globalMax = (index: number) => {
    const vals = allInstanceNos.filter((a) => a.length > index).map((a) => a[index]);
    return vals.length ? Math.max(...vals) : 0;
  };

  // 计算
  if (templateType === 1) {
    // 模式库：[db, schema, table]
    if (dataBaseLevel === 1) {
      // 新数据库：[max(db)+1, 0, 0]
      return [globalMax(0) + 1, 0, 0];
    }
    if (dataBaseLevel === 2) {
      // 新模式：根据选中的 db，若无该前缀则 [db,0,0]；否则 schema=max(schema|db)+1，table=0
      const db = extractInstanceNoFromCascaderValue(selectedCascaderValue?.[0] || "0");
      const hasDbPrefix = allInstanceNos.some((arr) => arr[0] === db);
      if (!hasDbPrefix) return [db, 0, 0];
      const schemaMax = getMaxWithPrefix([db], 1);
      return [db, schemaMax + 1, 0];
    }
    if (dataBaseLevel === 3) {
      // 新表：根据选中的 [db,schema]，无此前缀 => [db,schema,0]，有则 table=max(table|db,schema)+1
      const db = extractInstanceNoFromCascaderValue(selectedCascaderValue?.[0] || "0");
      const schema = extractInstanceNoFromCascaderValue(selectedCascaderValue?.[1] || "0");
      const hasPrefix = allInstanceNos.some((arr) => arr[0] === db && arr[1] === schema);
      if (!hasPrefix) return [db, schema, 0];
      const tableMax = getMaxWithPrefix([db, schema], 2);
      return [db, schema, tableMax + 1];
    }
    // 兜底：保持不变
    const max0 = globalMax(0),
      max1 = globalMax(1),
      max2 = globalMax(2);
    return [max0, max1, max2];
  }

  if (templateType === 2) {
    // 历史库：[db, table]
    if (dataBaseLevel === 1) {
      return [globalMax(0) + 1, 0];
    }
    if (dataBaseLevel === 3) {
      const db = extractInstanceNoFromCascaderValue(selectedCascaderValue?.[0] || "0");
      const hasDb = allInstanceNos.some((arr) => arr[0] === db);
      if (!hasDb) return [db, 0];
      const tableMax = getMaxWithPrefix([db], 1);
      return [db, tableMax + 1];
    }
    const max0 = globalMax(0),
      max1 = globalMax(1);
    return [max0, max1];
  }

  // 实时库：[db]
  return [globalMax(0) + 1];
};

// 从级联选择器的值中提取实例号
const extractInstanceNoFromCascaderValue = (cascaderValue: string): number => {
  // 级联选择器的值格式通常是 "数据库名_实例号" 或 "模式名_实例号"
  // 例如: "testdb_1" -> 1, "schema_2" -> 2
  const parts = cascaderValue.split("_");
  const instanceNo = parts[parts.length - 1];
  return parseInt(instanceNo) || 0;
};

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value) return;

  try {
    // 先进行表单验证
    await formRef.value.validate();

    // 使用计算出的实例号
    form.instanceNos = instanceNos.value;
    console.log("提交的实例号:", form.instanceNos);

    // 显示确认弹窗
    showConfirmDialog.value = true;
  } catch (error) {
    console.error("表单验证失败:", error);
  }
};

// 确认提交
const confirmSubmit = () => {
  emit("submit", { ...form });
  showConfirmDialog.value = false;
  handleClose();
};

// 取消提交
const cancelSubmit = () => {
  showConfirmDialog.value = false;
};
</script>

<style lang="scss" scoped>
.dialog-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

:deep(.el-form-item__label) {
  font-weight: 500;
}

:deep(.el-textarea__inner) {
  resize: vertical;
}

/* 策略说明样式 */
.strategy-info {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  padding: 12px 16px;
  margin-top: 16px;
  margin-bottom: 16px;

  border-radius: 6px;

  .info-icon {
    flex-shrink: 0;
    margin-top: 2px;
  }

  .strategy-text {
    flex: 1;

    .strategy-title {
      margin-bottom: 6px;
      font-size: 14px;
      font-weight: 500;
      color: #409eff;
    }

    .strategy-content {
      font-size: 13px;
      line-height: 1.5;
      color: #606266;
    }
  }
}

.confirm-content {
  display: flex;
  gap: 12px;
  align-items: flex-start;

  .warning-icon {
    flex-shrink: 0;
    margin-top: 2px;
  }

  .confirm-text {
    flex: 1;
    font-size: 14px;
    line-height: 1.6;
    color: #606266;
    white-space: pre-line;
  }
}
</style>
