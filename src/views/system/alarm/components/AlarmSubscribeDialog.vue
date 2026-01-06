<template>
  <el-dialog
    v-model="visible"
    title="告警订阅"
    width="65%"
    :close-on-click-modal="false"
    destroy-on-close
    top="5%"
    draggable
  >
    <div v-loading="initLoading" element-loading-text="数据初始化中...">
      <!-- 顶部信息 -->
      <div class="header-info">
        <template v-if="sourceType === RECEIVER_TYPE.USER">
          <span class="label">用户名：</span>
          <span class="value mr-20">{{ sourceData.userName }}</span>
          <span class="label ml-20">角色：</span>
          <span class="value">{{ sourceData.roleName || "暂无" }}</span>
          <el-button
            type="primary"
            link
            icon="Download"
            class="ml-20"
            :disabled="!sourceData.roleId"
            @click="handleInherit"
          >
            从角色继承订阅规则
          </el-button>
        </template>
        <template v-else-if="sourceType === RECEIVER_TYPE.ROLE">
          <span class="label">角色名称：</span>
          <span class="value mr-20">{{ sourceData.roleName }}</span>
          <span class="label ml-20">角色描述：</span>
          <span class="value">{{ sourceData.description }}</span>
        </template>
      </div>

      <div class="subscribe-container">
        <!-- 左侧规则 -->
        <div class="left-panel">
          <div class="panel-header">
            <span>规则列表</span>
            <el-button
              size="small"
              type="primary"
              :disabled="editingIndex !== -1"
              @click="handleAddRule"
            >
              新建
            </el-button>
          </div>

          <el-scrollbar>
            <div
              v-for="(rule, index) in localRules"
              :key="rule.id"
              class="rule-item"
              :class="{
                active: activeRuleIndex === index,
                editing: editingIndex === index,
              }"
              @click="handleRuleClick(index)"
              @dblclick.stop="handleDoubleClick(index)"
            >
              <div v-if="editingIndex === index" class="edit-box">
                <el-input
                  ref="ruleInputRefs"
                  v-model="rule.ruleName"
                  size="small"
                  maxlength="64"
                  show-word-limit
                  :class="{ 'is-error': isDuplicateName(rule.ruleName, index) }"
                  @blur="handleInputBlur"
                  @keyup.enter="finishEditing"
                  @keydown.esc.stop.prevent="cancelEditing"
                />
                <el-tooltip
                  v-if="isDuplicateName(rule.ruleName, index)"
                  content="规则名称已存在"
                  placement="top"
                >
                  <el-icon class="warn-icon">
                    <Warning />
                  </el-icon>
                </el-tooltip>
                <el-icon class="check-icon" @click.stop="finishEditing">
                  <Check />
                </el-icon>
                <el-icon class="cancel-icon" @click.stop="cancelEditing">
                  <Close />
                </el-icon>
              </div>
              <div v-else class="display-box">
                <span class="rule-name">{{ rule.ruleName }}</span>
                <div class="actions">
                  <el-icon @click.stop="handleEditClick(index)">
                    <Edit />
                  </el-icon>
                  <el-icon @click.stop="handleCopyRule(rule)">
                    <CopyDocument />
                  </el-icon>
                  <el-popconfirm
                    title="确定删除此规则吗？"
                    width="180"
                    @confirm="handleDeleteRule(index)"
                  >
                    <template #reference>
                      <el-icon @click.stop>
                        <Delete />
                      </el-icon>
                    </template>
                  </el-popconfirm>
                </div>
              </div>
            </div>

            <div v-if="localRules.length === 0" class="empty-rules">
              <el-empty description="暂无规则，点击新建按钮创建" :image-size="80" />
            </div>
          </el-scrollbar>
        </div>

        <!-- 右侧配置 -->
        <div v-loading="panelLoading" class="right-panel">
          <div v-if="activeRule" class="config-content">
            <div class="section-title">
              <span>告警项选择</span>
              <el-checkbox v-model="showCheckedOnly" size="small">仅显示已选</el-checkbox>
            </div>

            <div class="tree-container">
              <el-tree
                ref="treeRef"
                :data="alarmTreeData"
                node-key="id"
                show-checkbox
                default-expand-all
                :props="treeProps"
                :filter-node-method="filterTreeNode"
                class="alarm-tree"
                @check-change="handleTreeCheckChange"
              >
                <template #default="{ data }">
                  <div class="tree-row">
                    <span class="col name">{{ data.name }}</span>
                    <span class="col code">{{ data.code || "-" }}</span>
                    <span class="col level">
                      <el-tag v-if="!data.isGroup" size="small" :type="getLevelTagType(data.level)">
                        {{ getLevelName(data.level) }}
                      </el-tag>
                    </span>
                  </div>
                </template>
              </el-tree>

              <div class="tree-footer">
                <span class="selected-count">已选择 {{ checkedLeafCount }} 个告警项</span>
              </div>
            </div>

            <!-- 时间设置 -->
            <div class="config-item mt-20px">
              <span class="label">告警接收时间：</span>
              <div class="config-content">
                <el-time-picker
                  v-model="activeRuleTime"
                  is-range
                  value-format="HH:mm:ss"
                  range-separator="至"
                  start-placeholder="开始时间"
                  end-placeholder="结束时间"
                  style="width: 280px"
                />
              </div>
            </div>

            <!-- 接收方式 -->
            <div class="config-item mt-20px">
              <span class="label">告警接收方式：</span>
              <div class="config-content">
                <el-select
                  v-model="activeChannels"
                  multiple
                  placeholder="请选择接收方式"
                  style="width: 280px"
                >
                  <el-option
                    v-for="opt in channelOptions"
                    :key="opt.value"
                    :label="opt.label"
                    :value="opt.value"
                  />
                </el-select>
              </div>
            </div>
          </div>

          <div v-else class="empty-state">
            <el-empty description="请选择或新建一条规则" :image-size="100" />
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <el-button size="small" @click="handleCancel">取消</el-button>
      <el-button
        size="small"
        type="primary"
        :loading="submitLoading"
        :disabled="editingIndex !== -1"
        @click="handleConfirm"
      >
        保存
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { type ElTree, type TreeNodeData } from "element-plus";
import { Check, Close, Edit, CopyDocument, Delete } from "@element-plus/icons-vue";
import AlarmAPI, {
  ALARM_RECEIVER_TYPE,
  ALARM_CHANNEL_LABELS,
  RECEIVER_TYPE,
  RECEIVER_TYPE_CODE,
  getReceiverTypeCode,
  type AlarmRule,
  type AlarmRuleItem,
  type AlarmGroup,
} from "@/api/system/alarm.api";
import { useAlarmDict } from "@/composables/useAlarmDict";
import { showNotification } from "@/utils/notification";

// ==================== 类型定义 ====================
interface TreeData {
  id: string;
  name: string;
  code?: string;
  level?: string;
  isGroup: boolean;
  children?: TreeData[];
  rawId?: number;
  groupId?: number;
}

interface SourceData {
  id: number;
  userName?: string;
  roleName?: string;
  description?: string;
  roleId?: number;
  tenantId?: string;
}

// ==================== 基础数据 ====================
const { loadDictData, getLevelName, getLevelTagType } = useAlarmDict();

const visible = ref(false);
const initLoading = ref(false);
const panelLoading = ref(false);
const submitLoading = ref(false);

const sourceType = ref<RECEIVER_TYPE>(RECEIVER_TYPE.USER);
const sourceData = ref<SourceData>({} as SourceData);

// ==================== 规则管理 ====================
const localRules = ref<AlarmRule[]>([]);
const allRuleItems = ref<AlarmRuleItem[]>([]);
const activeRuleIndex = ref(-1);
const editingIndex = ref(-1);
const ruleInputRefs = ref<any[]>([]);

// ==================== 树形组件 ====================
const treeRef = ref<InstanceType<typeof ElTree>>();
const showCheckedOnly = ref(false);
const checkedLeafIds = ref<Set<string>>(new Set());
const alarmTreeData = ref<TreeData[]>([]);
const isHandlingCancel = ref(false);

const treeProps = {
  label: "name",
  children: "children",
  disabled: (data: any) => {
    // 如果是分组节点（父项）且没有子项，则禁用
    return data.isGroup && (!data.children || data.children.length === 0);
  },
} as const;

// ==================== 计算属性 ====================
const activeRule = computed(() =>
  activeRuleIndex.value >= 0 && activeRuleIndex.value < localRules.value.length
    ? localRules.value[activeRuleIndex.value]
    : null
);

const hasRules = computed(() => localRules.value.length > 0);

const checkedLeafCount = computed(
  () => allRuleItems.value.filter((item) => item.ruleId === activeRule.value?.id).length
);

// 渠道选项
const channelOptions = computed(() =>
  Object.values(ALARM_RECEIVER_TYPE).map((v) => ({
    value: v,
    label: ALARM_CHANNEL_LABELS[v],
  }))
);

// 渠道绑定
const activeChannels = computed({
  get() {
    if (!activeRule.value?.channels) return [];
    return Object.keys(activeRule.value.channels)
      .filter((k) => activeRule.value!.channels[k])
      .map((k) => k as keyof typeof ALARM_RECEIVER_TYPE);
  },
  set(val: string[]) {
    if (!activeRule.value) return;
    const channels = {} as Record<string, boolean>;
    Object.values(ALARM_RECEIVER_TYPE).forEach((k) => {
      channels[k] = val.includes(k);
    });
    activeRule.value.channels = channels;
  },
});

// 时间绑定
const activeRuleTime = computed({
  get: () => {
    if (!activeRule.value) return ["00:00:00", "23:59:59"] as [string, string];
    const start = activeRule.value.startTime || "00:00:00";
    const end = activeRule.value.endTime || "23:59:59";
    return [start, end] as [string, string];
  },
  set: (val: [string, string] | null) => {
    if (!activeRule.value) return;
    if (val && val.length === 2) {
      [activeRule.value.startTime, activeRule.value.endTime] = val;
    } else {
      activeRule.value.startTime = "00:00:00";
      activeRule.value.endTime = "23:59:59";
    }
  },
});

// 验证所有规则是否都有接收方式
const validateRules = () => {
  const invalidRules: string[] = [];

  localRules.value.forEach((rule) => {
    const hasChannels = rule.channels && Object.values(rule.channels).some((v) => v === true);
    if (!hasChannels) {
      invalidRules.push(rule.ruleName);
    }
  });

  if (invalidRules.length > 0) {
    showNotification(`${invalidRules.join("、")}:未设置告警接收方式`, {
      type: "warning",
      title: "提示",
    });
    return false;
  }

  return true;
};

// ==================== 数据获取 ====================
const fetchAlarmTree = async () => {
  try {
    const res = await AlarmAPI.list({ page: 1, pageSize: 1000 });
    alarmTreeData.value = res.list.map((item: AlarmGroup) => ({
      id: `g-${item.group.id}`,
      name: item.group.groupName,
      isGroup: true,
      children:
        item.items?.map((sub: any) => ({
          id: `i-${sub.id}`,
          rawId: sub.id,
          groupId: item.group.id,
          name: sub.alarmName,
          code: sub.alarmCode,
          level: sub.defaultLevel,
          isGroup: false,
        })) || [],
    }));
  } catch {
    return;
  }
};

// ==================== 规则编辑 ====================
const handleRuleClick = (index: number) => {
  if (editingIndex.value === index) return;
  activeRuleIndex.value = index;
};

const handleDoubleClick = (index: number) => {
  if (editingIndex.value === index) return;
  startEditing(index);
};

const handleEditClick = (index: number) => {
  startEditing(index);
};

const startEditing = async (index: number) => {
  if (index < 0 || index >= localRules.value.length) return;
  const rule = localRules.value[index];
  if (!rule.originalName) {
    rule.originalName = rule.ruleName;
  }
  editingIndex.value = index;
  activeRuleIndex.value = index;
  await nextTick();
  setTimeout(() => {
    const inputEl = document.querySelector(
      `.rule-item:nth-child(${index + 1}) input`
    ) as HTMLInputElement;
    if (inputEl) {
      inputEl.focus();
    }
  }, 50);
};

const handleInputBlur = (event: FocusEvent) => {
  // 检查点击的目标是否是图标按钮
  const relatedTarget = event.relatedTarget as HTMLElement;
  const isClickingIcon = relatedTarget?.closest(".check-icon, .cancel-icon, .warn-icon");

  // 如果点击的是图标，不触发失焦处理
  if (isClickingIcon) {
    return;
  }

  // 检查是否点击了弹窗按钮
  const isClickingDialogButton = relatedTarget?.closest(".el-button, .el-message-box");
  if (isClickingDialogButton) {
    // 如果点击的是弹窗按钮，不触发失焦验证
    return;
  }

  // 延迟处理失焦
  setTimeout(() => {
    if (editingIndex.value >= 0) {
      finishEditing();
    }
  }, 100);
};

const finishEditing = async (): Promise<boolean> => {
  if (editingIndex.value < 0) return false;

  const rule = localRules.value[editingIndex.value];
  const newName = rule.ruleName?.trim();

  // 非空验证
  if (!newName) {
    showNotification("规则名称不能为空", { title: "提示", type: "warning" });
    // 恢复原始名称
    if (rule.originalName) {
      rule.ruleName = rule.originalName;
    }
    editingIndex.value = -1;
    return false;
  }

  // 如果没有修改名称，直接退出编辑
  if (newName === rule.originalName) {
    delete rule.originalName;
    editingIndex.value = -1;
    return true;
  }

  // 检查名称重复（排除自身）
  const duplicateIndex = localRules.value.findIndex(
    (r, idx) => idx !== editingIndex.value && r.ruleName === newName
  );

  if (duplicateIndex >= 0) {
    showNotification(`规则名称"${newName}"已存在，请使用其他名称`, {
      title: "提示",
      type: "warning",
      duration: 3000,
    });
    return false;
  }
  rule.ruleName = newName;
  delete rule.originalName;
  editingIndex.value = -1;
  return true;
};

const cancelEditing = () => {
  if (editingIndex.value < 0) return;
  const rule = localRules.value[editingIndex.value];
  if (rule.originalName) {
    rule.ruleName = rule.originalName;
    delete rule.originalName;
  }
  editingIndex.value = -1;
};

// ==================== 规则操作 ====================
const isDuplicateName = (name: string, currentIndex: number): boolean => {
  if (!name?.trim()) return false;
  return localRules.value.some((r, idx) => idx !== currentIndex && r.ruleName === name.trim());
};
const handleAddRule = () => {
  // 如果有正在编辑的规则，先完成或取消编辑
  if (editingIndex.value >= 0) {
    const rule = localRules.value[editingIndex.value];
    const newName = rule.ruleName?.trim();
    if (!newName || isDuplicateName(newName, editingIndex.value)) {
      // 如果名称无效，取消编辑
      cancelEditing();
    } else {
      // 完成编辑
      finishEditing();
    }
  }
  const channels = {} as Record<string, boolean>;
  Object.values(ALARM_RECEIVER_TYPE).forEach((k) => {
    channels[k] = false;
  });
  const receiverType = sourceType.value;
  const receiverId = sourceData.value.id;
  const tenantId = sourceData.value.tenantId;
  const receiverName =
    receiverType === RECEIVER_TYPE.USER ? sourceData.value.userName : sourceData.value.roleName;
  // 生成唯一名称
  const baseName = "新规则";
  let ruleName = baseName;
  let count = 1;
  // 查找不重复的名称
  const existingNames = new Set(localRules.value.map((r) => r.ruleName));
  while (existingNames.has(ruleName)) {
    ruleName = `${baseName}${++count}`;
  }
  const newRule: AlarmRule = {
    id: Date.now(),
    ruleName,
    channels,
    startTime: "00:00:00",
    endTime: "23:59:59",
    originalName: ruleName,
    receiverType: getReceiverTypeCode(receiverType),
    receiverId,
    receiverName,
    tenantId,
  };
  showCheckedOnly.value = false;
  localRules.value.push(newRule);
  activeRuleIndex.value = localRules.value.length - 1;
  // 延迟进入编辑状态
  setTimeout(() => {
    startEditing(localRules.value.length - 1);
  }, 50);
};

const handleCopyRule = (rule: AlarmRule) => {
  const copyCount = localRules.value.filter((r) =>
    r.ruleName.startsWith(rule.ruleName + "_副本")
  ).length;
  let newName = rule.ruleName + "_副本";
  if (copyCount > 0) {
    newName += `(${copyCount})`;
  }
  const receiverType = sourceType.value;
  const receiverId = sourceData.value.id;
  const tenantId = sourceData.value.tenantId;
  const receiverName =
    receiverType === RECEIVER_TYPE.USER ? sourceData.value.userName : sourceData.value.roleName;
  const newRule = {
    ...JSON.parse(JSON.stringify(rule)),
    id: Date.now(),
    ruleName: newName,
    originalName: newName,
    receiverType: getReceiverTypeCode(receiverType),
    receiverId,
    receiverName,
    tenantId,
  };
  localRules.value.push(newRule);
  // 复制关联的告警项
  const copiedItems = allRuleItems.value
    .filter((item) => item.ruleId === rule.id)
    .map((item) => ({
      ...item,
      ruleId: newRule.id,
    }));
  allRuleItems.value.push(...copiedItems);
  activeRuleIndex.value = localRules.value.length - 1;
  nextTick(() => {
    startEditing(localRules.value.length - 1);
  });
};

const handleDeleteRule = (index: number) => {
  const rule = localRules.value[index];
  if (!rule) return;
  localRules.value.splice(index, 1);
  allRuleItems.value = allRuleItems.value.filter((item) => item.ruleId !== rule.id);
  // 更新活动索引
  if (activeRuleIndex.value >= localRules.value.length) {
    activeRuleIndex.value = Math.max(0, localRules.value.length - 1);
  }
  // 如果删除了正在编辑的规则，退出编辑状态
  if (editingIndex.value === index) {
    editingIndex.value = -1;
  }
  nextTick(() => {
    if (activeRule.value) {
      syncTreeChecked();
    }
  });
};

// ==================== 树形组件操作 ====================
const handleTreeCheckChange = (data: TreeData) => {
  // 检查节点是否被禁用（空分组）
  if (data.isGroup && (!data.children || data.children.length === 0)) {
    // 如果是被禁用的空分组，立即取消勾选
    nextTick(() => {
      if (treeRef.value) {
        treeRef.value.setChecked(data.id, false, false);
      }
    });
    return;
  }
  if (!activeRule.value || !treeRef.value) return;
  const nodes = treeRef.value.getCheckedNodes(false, true) as TreeData[];
  const leafNodes = nodes.filter((n) => !n.isGroup);
  // 更新当前规则的告警项
  const otherItems = allRuleItems.value.filter((item) => item.ruleId !== activeRule.value!.id);
  const currentItems = leafNodes.map((n) => ({
    ruleId: activeRule.value!.id,
    alarmItemId: n.rawId!,
    alarmGroupId: n.groupId!,
  })) as AlarmRuleItem[];
  allRuleItems.value = [...otherItems, ...currentItems];
  checkedLeafIds.value = new Set(leafNodes.map((n) => n.id));
  // 如果开启"显示已选"，更新过滤
  if (showCheckedOnly.value) {
    nextTick(() => {
      treeRef.value?.filter(true);
    });
  }
};

const syncTreeChecked = async () => {
  if (!treeRef.value || !activeRule.value) return;
  if (showCheckedOnly.value) {
    treeRef.value.filter(false);
  }
  const keys = allRuleItems.value
    .filter((item) => item.ruleId === activeRule.value!.id)
    .map((item) => `i-${item.alarmItemId}`);
  checkedLeafIds.value = new Set(keys);
  await nextTick();
  treeRef.value.setCheckedKeys(keys);
};

// ==================== 树形组件操作 ====================
const filterTreeNode = (value: boolean, data: TreeNodeData) => {
  if (!value) return true;
  const treeData = data as TreeData;
  if (!treeData.isGroup) {
    // 获取当前规则选中的告警项ID
    const currentRuleItemIds = allRuleItems.value
      .filter((item) => item.ruleId === activeRule.value?.id)
      .map((item) => `i-${item.alarmItemId}`);
    return currentRuleItemIds.includes(treeData.id);
  }
  // 父节点：只要有一个子节点在当前规则中被选中就显示
  return (
    treeData.children?.some((child) => {
      const childRuleItemIds = allRuleItems.value
        .filter((item) => item.ruleId === activeRule.value?.id)
        .map((item) => `i-${item.alarmItemId}`);
      return childRuleItemIds.includes(child.id);
    }) || false
  );
};

// ==================== 业务操作 ====================
const handleInherit = async () => {
  if (!sourceData.value.roleId) {
    showNotification("该用户未绑定角色", { type: "warning" });
    return;
  }
  if (hasRules.value) {
    try {
      await ElMessageBox.confirm("继承角色订阅规则将清空当前所有配置，是否继续？", "确认继承", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
        distinguishCancelAndClose: true,
        buttonSize: "small",
      });
    } catch {
      return;
    }
  }
  panelLoading.value = true;
  try {
    const res = await AlarmAPI.querySub({
      receiverType: RECEIVER_TYPE_CODE.ROLE,
      receiverId: sourceData.value.roleId,
    });
    if (!res.rules?.length) {
      showNotification("角色订阅规则为空", { type: "info" });
      return;
    }
    // 清空当前配置
    localRules.value = [];
    allRuleItems.value = [];
    activeRuleIndex.value = -1;
    editingIndex.value = -1;
    // 加载角色配置
    localRules.value = JSON.parse(JSON.stringify(res.rules));
    allRuleItems.value = JSON.parse(JSON.stringify(res.ruleItems || []));
    if (localRules.value.length > 0) {
      activeRuleIndex.value = 0;
      await nextTick();
      await syncTreeChecked();
    }
    showNotification("角色订阅规则加载成功", { type: "success" });
  } catch {
    return;
  } finally {
    panelLoading.value = false;
  }
};

const handleConfirm = async () => {
  if (!validateRules()) {
    return;
  }
  submitLoading.value = true;
  try {
    const receiverTypeCode =
      sourceType.value === RECEIVER_TYPE.USER ? RECEIVER_TYPE_CODE.USER : RECEIVER_TYPE_CODE.ROLE;
    await AlarmAPI.updateSub({
      receiverType: receiverTypeCode,
      receiverId: sourceData.value.id,
      rules: localRules.value,
      ruleItems: allRuleItems.value,
    });
    showNotification("保存成功", { type: "success" });
    visible.value = false;
  } catch {
    return;
  } finally {
    submitLoading.value = false;
  }
};

const handleCancel = () => {
  // 如果有正在编辑的规则，直接取消编辑
  if (editingIndex.value >= 0) {
    cancelEditing();
  }
  // 关闭对话框
  visible.value = false;
};

// ==================== 打开对话框 ====================
const open = async (type: RECEIVER_TYPE, data: SourceData) => {
  resetDialogState();
  sourceType.value = type;
  sourceData.value = data;
  visible.value = true;
  initLoading.value = true;
  showCheckedOnly.value = false;
  try {
    await Promise.all([loadDictData(), fetchAlarmTree()]);
    const res = await AlarmAPI.querySub({
      receiverType: type === RECEIVER_TYPE.USER ? RECEIVER_TYPE_CODE.USER : RECEIVER_TYPE_CODE.ROLE,
      receiverId: data.id,
    });
    localRules.value = res.rules || [];
    allRuleItems.value = res.ruleItems || [];
    if (localRules.value.length > 0) {
      activeRuleIndex.value = 0;
      await nextTick();
      await syncTreeChecked();
    } else {
      activeRuleIndex.value = -1;
    }
  } catch {
    return;
  } finally {
    initLoading.value = false;
  }
};
// 重置函数
const resetDialogState = () => {
  editingIndex.value = -1;
  activeRuleIndex.value = -1;
  showCheckedOnly.value = false;
  ruleInputRefs.value = [];
  isHandlingCancel.value = false;
};
// ==================== 监听器 ====================
watch(activeRuleIndex, async (newIndex, oldIndex) => {
  if (newIndex === oldIndex) return;
  // 如果正在编辑，先尝试完成编辑，但如果存在重复名称，允许取消
  if (editingIndex.value >= 0 && editingIndex.value !== newIndex) {
    const rule = localRules.value[editingIndex.value];
    const newName = rule.ruleName?.trim();
    // 如果名称为空或重复，取消编辑而不是强制完成
    if (!newName || isDuplicateName(newName, editingIndex.value)) {
      cancelEditing();
    } else {
      await finishEditing();
    }
  }

  if (activeRule.value) {
    await nextTick();
    await syncTreeChecked();
  }
});
watch(activeRule, async (newRule, oldRule) => {
  if (newRule?.id === oldRule?.id) return;
  if (showCheckedOnly.value) {
    await nextTick();
    treeRef.value?.filter(true);
  }
});
watch(showCheckedOnly, async (val) => {
  await nextTick();
  treeRef.value?.filter(val);
});

// ==================== 生命周期 ====================
onUnmounted(() => {
  // 清理
  localRules.value = [];
  allRuleItems.value = [];
  alarmTreeData.value = [];
  checkedLeafIds.value.clear();
});

defineExpose({ open });
</script>

<style scoped lang="scss">
.subscribe-container {
  display: flex;
  height: 550px;
  overflow: hidden;
  border: 1px solid var(--el-border-color);
  border-radius: 4px;
}

.left-panel {
  // background: var(--el-fill-color-light);
  display: flex;
  flex-direction: column;
  width: 280px;
  border-right: 1px solid var(--el-border-color);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: var(--el-bg-color);
  border-bottom: 1px solid var(--el-border-color);
  span {
    font-weight: 500;
    color: var(--el-text-color-primary);
  }
}

.rule-item {
  position: relative;
  padding: 10px 16px;
  cursor: pointer;
  border-bottom: 1px solid var(--el-border-color-lighter);
  transition: all 0.2s ease;
  &:hover {
    background: var(--el-color-primary-light-9);
    .actions {
      display: flex;
    }
  }

  &.active {
    font-weight: 500;
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    &::before {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 0;
      width: 3px;
      content: "";
      background: var(--el-color-primary);
    }
  }
  &.editing {
    background: var(--el-color-primary-light-9);
  }
}

.check-icon {
  color: var(--el-color-success);
  cursor: pointer;
  transition: transform 0.2s;
  &:hover {
    transform: scale(1.1);
  }
}

.cancel-icon {
  color: var(--el-color-error);
  cursor: pointer;
  transition: transform 0.2s;
  &:hover {
    transform: scale(1.1);
  }
}

.display-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 24px;
}

.rule-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 14px;
  white-space: nowrap;
}

.actions {
  display: none;
  gap: 8px;
  margin-left: 8px;
  .el-icon {
    font-size: 16px;
    color: var(--el-text-color-secondary);
    cursor: pointer;
    transition: color 0.2s;
    &:hover {
      color: var(--el-color-primary);
    }
  }
}

.empty-rules {
  padding: 40px 20px;
  text-align: center;
}

.right-panel {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 0 20px;
  background: var(--el-bg-color);
}

.section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 5px;
  span {
    font-weight: 500;
    color: var(--el-text-color-primary);
  }
}

.tree-container {
  display: flex;
  flex-direction: column;
  height: 375px;
  overflow: hidden;
  border: 1px solid var(--el-border-color);
  border-radius: 4px;
}

.alarm-tree {
  flex: 1;
  padding: 8px;
  overflow-y: auto;
  :deep(.el-tree-node__content) {
    height: 36px;
    &:hover {
      background: var(--el-color-primary-light-9);
    }
  }
}

.tree-row {
  display: flex;
  align-items: center;
  width: 100%;
  height: 100%;
}

.col {
  padding: 0 8px;
  &.name {
    flex: 2;
    min-width: 200px;
  }
  &.code {
    flex: 1;
    min-width: 120px;
    color: var(--el-text-color-secondary);
  }
  &.level {
    width: 80px;
    text-align: center;
  }
}

.tree-footer {
  padding: 8px 16px;
  background: var(--el-fill-color-light);
  border-top: 1px solid var(--el-border-color);
  .selected-count {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}

.config-item {
  display: flex;
  align-items: center;
  margin-top: 20px;
  .label {
    flex-shrink: 0;
    width: 100px;
    font-weight: 500;
    color: var(--el-text-color-primary);
  }
  .hint {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}

.header-info {
  padding: 16px 20px;
  margin-bottom: 20px;
  font-size: 14px;
  background: var(--el-fill-color-light);
  border-radius: 4px;
  .label {
    margin-right: 4px;
    color: var(--el-text-color-secondary);
  }
  .value {
    font-weight: 500;
    color: var(--el-text-color-primary);
  }
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  :deep(.el-empty__description) {
    margin-top: 8px;
  }
}
.edit-box {
  display: flex;
  gap: 8px;
  align-items: center;
  :deep(.el-input) {
    flex: 1;
    &.is-error {
      .el-input__wrapper {
        box-shadow: 0 0 0 1px var(--el-color-error);
        &:focus {
          box-shadow: 0 0 0 1px var(--el-color-error);
        }
      }
    }
    .el-input__inner {
      height: 28px;
      line-height: 28px;
    }
  }
}

.warn-icon {
  font-size: 16px;
  color: var(--el-color-error);
}
</style>
