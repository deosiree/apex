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
      <div class="header-info">
        <template v-if="sourceType === 'user'">
          <span class="label">用户名：</span>
          <span class="value mr-20">{{ sourceData.userName }}</span>
          <span class="label ml-20">角色：</span>
          <span class="value">{{ sourceData.roleName || "暂无" }}</span>
          <el-button type="primary" link icon="Download" class="ml-20" @click="handleInherit">
            从角色继承订阅规则
          </el-button>
        </template>
        <template v-else>
          <span class="label">角色名称：</span>
          <span class="value mr-20">{{ sourceData.roleName }}</span>
          <span class="label ml-20">角色描述：</span>
          <span class="value">{{ sourceData.description }}</span>
        </template>
      </div>
      <div class="subscribe-container">
        <div class="left-panel">
          <div class="panel-header">
            <span>规则列表</span>
            <el-button type="primary" icon="Plus" size="small" @click="handleAddRule">
              新建
            </el-button>
          </div>
          <el-scrollbar>
            <div
              v-for="(rule, index) in localRules"
              :key="rule.id"
              class="rule-item"
              :class="{ active: activeRuleIndex === index }"
              @click="activeRuleIndex = index"
            >
              <div v-if="editingIndex === index" class="edit-box">
                <el-input v-model="rule.ruleName" v-focus size="small" @blur="editingIndex = -1" />
                <el-icon class="check-icon" @click.stop="editingIndex = -1"><Check /></el-icon>
              </div>
              <div v-else class="display-box">
                <span class="rule-name">{{ rule.ruleName }}</span>
                <div class="actions">
                  <el-icon @click.stop="editingIndex = index"><Edit /></el-icon>
                  <el-icon @click.stop="handleCopyRule(rule)"><CopyDocument /></el-icon>
                  <el-popconfirm
                    title="确定删除此规则吗？"
                    width="180"
                    @confirm="handleDeleteRule(index)"
                  >
                    <template #reference>
                      <el-icon @click.stop><Delete /></el-icon>
                    </template>
                  </el-popconfirm>
                </div>
              </div>
            </div>
          </el-scrollbar>
        </div>
        <div v-loading="panelLoading" class="right-panel">
          <div v-if="activeRule" class="config-content">
            <div class="section-title">
              告警项选择：
              <el-checkbox v-if="false" label="显示已选" />
            </div>
            <el-table
              ref="tableRef"
              :data="alarmTreeData"
              row-key="id"
              :border="true"
              height="356px"
              default-expand-all
              :row-class-name="tableRowClassName"
              @selection-change="handleSelectionChange"
            >
              <el-table-column type="selection" width="50" :selectable="checkSelectable" />
              <el-table-column prop="name" label="名称" />
              <el-table-column prop="code" label="编码" />
              <el-table-column prop="level" label="告警等级" width="100">
                <template #default="{ row }">
                  <el-tag v-if="!row.isGroup" :type="getLevelTagType(row.level)" size="small">
                    {{ getLevelName(row.level) }}
                  </el-tag>
                </template>
              </el-table-column>
            </el-table>
            <div class="time-setting mt-20px">
              <span class="label">告警接收时间：</span>
              <el-time-picker
                v-model="activeRuleTime"
                is-range
                range-separator="-"
                value-format="HH:mm:ss"
              />
            </div>
            <div class="method-setting mt-20px">
              <span class="label">告警接收方式：</span>
              <el-select v-model="activeChannels" multiple style="width: 350px">
                <el-option
                  v-for="option in channelOptions"
                  :key="option.value"
                  :label="option.label"
                  :value="option.value"
                />
              </el-select>
            </div>
          </div>
          <div v-else class="empty-state">请选择或新建一条规则进行配置</div>
        </div>
      </div>
    </div>
    <template #footer>
      <el-button size="small" @click="visible = false">取消</el-button>
      <el-button
        type="primary"
        :disabled="localRules.length == 0"
        :loading="saveLoading"
        size="small"
        @click="handleConfirm"
      >
        确认
      </el-button>
    </template>
  </el-dialog>
</template>
<script setup lang="ts">
import AlarmAPI, { ALARM_RECEIVER_TYPE, ALARM_CHANNEL_LABELS } from "@/api/system/alarm.api";
import { useAlarmDict } from "@/composables/useAlarmDict";
import { showNotification } from "@/utils/notification";
const { loadDictData, getLevelName, getLevelTagType } = useAlarmDict();
const vFocus = { mounted: (el: any) => el.querySelector("input").focus() };
const visible = ref(false);
const initLoading = ref(false);
const panelLoading = ref(false);
const saveLoading = ref(false);
const tableRef = ref();
const sourceType = ref<"user" | "role">("user");
const sourceData = ref<any>({});
const activeRuleIndex = ref(0);
const editingIndex = ref(-1);
const localRules = ref<any[]>([]);
const allRuleItems = ref<any[]>([]);
const alarmTreeData = ref<any[]>([]);
const activeRule = computed(() => localRules.value[activeRuleIndex.value]);
let isManualSelection = true;
const channelOptions = Object.values(ALARM_RECEIVER_TYPE).map((value) => ({
  value,
  label: ALARM_CHANNEL_LABELS[value],
}));
const checkSelectable = (row: any) => {
  // 如果是分组行，必须有子项才可选
  if (row.isGroup) {
    return row.children && row.children.length > 0;
  }
  // 子项行默认可选
  return true;
};
const tableRowClassName = ({ row }: { row: any }) => {
  if (!activeRule.value) return "";
  if (row.isGroup && !checkSelectable(row)) return "row-disabled";

  // 获取当前规则选中的子项 ID
  const selectedIds = allRuleItems.value
    .filter((i) => i.ruleId === activeRule.value.id)
    .map((i) => i.alarmItemId);

  if (row.isGroup) {
    const children = row.children || [];
    if (children.length === 0) return "";

    const selectedCount = children.filter((child: any) => selectedIds.includes(child.rawId)).length;

    if (selectedCount === children.length) {
      return "force-is-checked"; // 全选类
    } else if (selectedCount > 0) {
      return "force-is-indeterminate"; // 半选类
    }
    return "force-none"; // 明确告诉 CSS：这是一个未选中的父项
  }

  return "";
};
// --- 接收渠道绑定 ---
const activeChannels = computed({
  get: () => {
    if (!activeRule.value?.channels) return [];
    return Object.keys(activeRule.value.channels).filter((k) => activeRule.value.channels[k]);
  },
  set: (val) => {
    if (activeRule.value) {
      if (activeRule.value) {
        // 初始化所有渠道为false
        const allChannels = Object.values(ALARM_RECEIVER_TYPE);
        const channelsConfig: Record<string, boolean> = {};

        allChannels.forEach((channel) => {
          channelsConfig[channel] = val.includes(channel);
        });

        activeRule.value.channels = channelsConfig;
      }
    }
  },
});
// --- 接收时间绑定 ---
const activeRuleTime = computed({
  get: () => [activeRule.value?.startTime, activeRule.value?.endTime],
  set: (val) => {
    if (activeRule.value) {
      [activeRule.value.startTime, activeRule.value.endTime] = val || ["", ""];
    }
  },
});
// --- 获取告警树 ---
const fetchAlarmTree = async () => {
  const res = await AlarmAPI.list({ page: 1, pageSize: 1000 });
  alarmTreeData.value = res.list.map((item: any) => ({
    id: `g-${item.group.id}`,
    rawId: item.group.id,
    name: item.group.groupName,
    code: item.group.groupCode,
    isGroup: true,
    children: (item.items || []).map((sub: any) => ({
      ...sub,
      id: `i-${sub.id}`,
      rawId: sub.id,
      groupId: item.group.id,
      name: sub.alarmName,
      code: sub.alarmCode,
      level: sub.defaultLevel,
      isGroup: false,
    })),
  }));
};
// --- 表格勾选回调 ---
const handleSelectionChange = (selection: any[]) => {
  if (!activeRule.value || !isManualSelection) return;
  const otherRuleItems = allRuleItems.value.filter((i) => i.ruleId !== activeRule.value.id);
  const currentSelections = selection
    .filter((item) => !item.isGroup)
    .map((item) => ({
      ruleId: activeRule.value.id,
      alarmItemId: item.rawId,
      alarmItemCode: item.code,
      alarmGroupId: item.groupId,
    }));
  allRuleItems.value = [...otherRuleItems, ...currentSelections];
  nextTick(() => {
    tableRef.value?.doLayout();
  });
};
// --- 数据回显逻辑 ---
const syncTableSelection = () => {
  if (!tableRef.value || !activeRule.value) return;
  isManualSelection = false; // 锁定，防止触发 selection-change 逻辑
  tableRef.value.clearSelection();
  const selectedIds = allRuleItems.value
    .filter((i) => i.ruleId === activeRule.value.id)
    .map((i) => i.alarmItemId);
  // 遍历树，恢复勾选
  alarmTreeData.value.forEach((group) => {
    let groupAllSelected = true;
    group.children?.forEach((child: any) => {
      if (selectedIds.includes(child.rawId)) {
        tableRef.value.toggleRowSelection(child, true);
      } else {
        groupAllSelected = false;
      }
    });
    // 如果子项全选，勾选父项
    if (group.children?.length > 0 && groupAllSelected) {
      tableRef.value.toggleRowSelection(group, true);
    }
  });
  nextTick(() => {
    isManualSelection = true;
  });
};
// --- 初始化打开 ---
const open = async (type: "user" | "role", data: any) => {
  sourceType.value = type;
  sourceData.value = data;
  visible.value = true;
  initLoading.value = true;
  try {
    await Promise.all([loadDictData(), fetchAlarmTree()]);
    const res = await AlarmAPI.querySub({
      receiverType: sourceType.value === "user" ? 1 : 2,
      receiverId: sourceData.value.id,
    });
    localRules.value = res.rules || [];
    allRuleItems.value = res.ruleItems || [];
    // 如果有规则，默认选中第一条
    if (localRules.value.length > 0) {
      activeRuleIndex.value = 0;
      nextTick(() => {
        syncTableSelection();
      });
    } else {
      activeRuleIndex.value = -1; // 如果没有规则，重置索引
    }
  } finally {
    console.log(localRules.value);
    initLoading.value = false;
  }
};

// --- 规则操作 ---
const handleAddRule = () => {
  const channelsConfig: Record<string, boolean> = {};
  Object.values(ALARM_RECEIVER_TYPE).forEach((channel) => {
    channelsConfig[channel] = false; // 默认邮件开启
  });
  const newRule = {
    id: Date.now(),
    ruleName: "新规则" + (localRules.value.length + 1),
    channels: channelsConfig,
    startTime: "00:00:00",
    endTime: "23:59:59",
  };
  localRules.value.push(newRule);
  activeRuleIndex.value = localRules.value.length - 1;
};

const handleCopyRule = (rule: any) => {
  const newId = Date.now();
  localRules.value.push({
    ...JSON.parse(JSON.stringify(rule)),
    id: newId,
    ruleName: rule.ruleName + "_副本",
  });
  const items = allRuleItems.value
    .filter((i) => i.ruleId === rule.id)
    .map((i) => ({ ...i, ruleId: newId }));
  allRuleItems.value.push(...items);
  activeRuleIndex.value = localRules.value.length - 1;
};
const handleDeleteRule = (index: number) => {
  const id = localRules.value[index].id;
  localRules.value.splice(index, 1);
  allRuleItems.value = allRuleItems.value.filter((i) => i.ruleId !== id);
  activeRuleIndex.value = Math.max(0, localRules.value.length - 1);
};
watch(activeRuleIndex, () => {
  panelLoading.value = true;
  nextTick(() => {
    syncTableSelection();
    panelLoading.value = false;
  });
});
const handleConfirm = async () => {
  saveLoading.value = true;
  try {
    await AlarmAPI.updateSub({
      receiverType: sourceType.value === "user" ? 1 : 2,
      receiverId: sourceData.value.id,
      rules: localRules.value,
      ruleItems: allRuleItems.value,
    });
    showNotification("保存成功", { type: "success" });
    visible.value = false;
  } finally {
    saveLoading.value = false;
  }
};
const handleInherit = async () => {
  if (!sourceData.value.roleId) {
    return showNotification("该用户未绑定角色", { type: "warning" });
  }

  // 检查当前是否有配置，如果有则提示
  if (localRules.value.length > 0 || allRuleItems.value.length > 0) {
    try {
      await ElMessageBox.confirm("继承角色订阅规则将清空当前所有配置，是否继续？", "确认继承", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
      });
    } catch {
      // 用户取消操作
      return;
    }
  }

  // 清空当前所有配置
  localRules.value = [];
  allRuleItems.value = [];

  // 获取角色订阅规则
  try {
    const res = await AlarmAPI.querySub({
      receiverType: 2,
      receiverId: sourceData.value.roleId,
    });

    // 深度复制角色规则，避免引用问题
    const roleRules = JSON.parse(JSON.stringify(res.rules || []));
    const roleRuleItems = JSON.parse(JSON.stringify(res.ruleItems || []));

    // 更新本地数据
    localRules.value = roleRules;
    allRuleItems.value = roleRuleItems;
    if (!allRuleItems.value.length) {
      showNotification("角色订阅规则为空，请手动配置", { type: "info" });
      return;
    }

    // 如果有规则，默认选中第一个
    if (localRules.value.length > 0) {
      activeRuleIndex.value = 0;
      // 同步表格选中状态
      nextTick(() => {
        syncTableSelection();
      });
    }
    showNotification("角色订阅规则加载成功", { type: "success" });
  } catch {
    return;
  }
};

defineExpose({ open });
</script>
<style scoped lang="scss">
.subscribe-container {
  display: flex;
  height: 550px;
  border: 1px solid #e4e7ed;
}
.left-panel {
  display: flex;
  flex-direction: column;
  width: 260px;
  border-right: 1px solid #e4e7ed;
}
.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 15px;
  border-bottom: 1px solid #f0f0f0;
}
.rule-item {
  padding: 12px 15px;
  cursor: pointer;
  border-bottom: 1px solid #fafafa;
}
.rule-item.active {
  color: #409eff;
  background-color: #ecf5ff;
}
.rule-item:hover .actions {
  display: flex;
}
.actions {
  display: none;
  gap: 8px;
}
.edit-box {
  display: flex;
  gap: 5px;
  align-items: center;
}
.check-icon {
  color: #67c23a;
  cursor: pointer;
}

.display-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.right-panel {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}
.header-info {
  padding: 12px 20px;
  margin-bottom: 20px;
  font-size: 14px;
  background: #f8f9fb;
}
.section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 15px;
  font-weight: bold;
}
.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #909399;
}
/* 强制显示为“半选”状态（横杠） */
:deep(.force-is-indeterminate) .el-checkbox__input .el-checkbox__inner {
  background-color: var(--el-color-primary);
  border-color: var(--el-color-primary);
}
:deep(.force-is-indeterminate) .el-checkbox__input .el-checkbox__inner::before {
  position: absolute;
  top: 5px;
  right: 0;
  left: 0;
  display: block;
  height: 2px;
  content: "";
  background-color: #fff;
  transform: scale(0.5);
}
:deep(.force-is-indeterminate) .is-checked .el-checkbox__inner::after {
  display: none;
}
:deep(.force-none) .is-checked .el-checkbox__inner::after {
  display: none;
}
:deep(.force-none) .is-checked .el-checkbox__inner {
  background-color: transparent;
  border: var(--el-checkbox-input-border) !important;
}
:deep(.force-is-checked) .el-checkbox__input .el-checkbox__inner {
  background-color: var(--el-color-primary);
  border-color: var(--el-color-primary);
}
:deep(.force-is-checked) .el-checkbox__input .el-checkbox__inner::before {
  position: absolute;
  top: 1px;
  left: 4px;
  box-sizing: content-box;
  display: block !important;
  width: 3px;
  height: 7px;
  content: "";
  border: 1px solid #fff;
  border-top: 0;
  border-left: 0;
  opacity: 1; /* 确保可见 */
  transform: rotate(45deg) scaleY(1);
  transform-origin: center;
  transition: transform 0.15s ease-in 0.05s;
}
</style>
