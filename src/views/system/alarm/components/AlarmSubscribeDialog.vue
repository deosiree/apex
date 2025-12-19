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
    <div class="header-info">
      <template v-if="sourceType === 'user'">
        <span class="label">用户名：</span>
        <span class="value">{{ sourceData.userName }}</span>
        <span class="label ml-20">角色：</span>
        <span class="value">{{ sourceData.roleName || "暂无" }}</span>
        <el-button
          v-if="false"
          type="primary"
          link
          icon="Download"
          class="ml-20"
          @click="handleInherit"
        >
          从角色继承订阅规则
        </el-button>
      </template>
      <template v-else>
        <span class="label">角色名称：</span>
        <span class="value">{{ sourceData.roleName }}</span>
        <span class="label ml-20">角色描述：</span>
        <span class="value">{{ sourceData.description }}</span>
      </template>
    </div>

    <div class="subscribe-container">
      <div class="left-panel">
        <div class="panel-header">
          <span>规则列表</span>
          <el-button type="primary" icon="Plus" size="small" @click="handleAddRule">新建</el-button>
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
              <el-input
                v-model="rule.ruleName"
                v-focus
                size="small"
                @keyup.enter="editingIndex = -1"
                @blur="editingIndex = -1"
              />
              <el-icon class="check-icon" @click.stop="editingIndex = -1"><Check /></el-icon>
            </div>
            <div v-else class="display-box">
              <span class="rule-name">{{ rule.ruleName }}</span>
              <div class="actions">
                <el-icon @click.stop="editingIndex = index"><Edit /></el-icon>
                <el-icon @click.stop="handleCopyRule(rule)"><CopyDocument /></el-icon>
                <el-popconfirm title="确定删除此规则吗？" @confirm="handleDeleteRule(index)">
                  <template #reference>
                    <el-icon @click.stop><Delete /></el-icon>
                  </template>
                </el-popconfirm>
              </div>
            </div>
          </div>
        </el-scrollbar>
      </div>

      <div class="right-panel">
        <div v-if="activeRule" class="config-content">
          <div class="section-title">
            告警项选择：
            <el-checkbox v-if="false" v-model="showSelectedOnly" label="显示已选" />
          </div>

          <el-table
            ref="tableRef"
            :data="filteredAlarmData"
            row-key="id"
            :border="true"
            height="350px"
            default-expand-all
            @selection-change="handleSelectionChange"
          >
            <el-table-column type="selection" width="50" />
            <el-table-column prop="name" label="名称" />
            <el-table-column prop="code" label="编码" />
            <el-table-column prop="description" label="描述" />
            <el-table-column prop="level" label="告警等级" width="100">
              <template #default="{ row }">
                <el-tag v-if="!row.isGroup" :type="getLevelTagType(row.level)" size="small">
                  {{ getLevelName(row.level) }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>

          <div class="time-setting mt-20">
            <span class="label">告警接收时间：</span>
            <el-time-picker
              v-model="activeRuleTime"
              is-range
              range-separator="-"
              start-placeholder="开始时间"
              end-placeholder="结束时间"
              value-format="HH:mm:ss"
              format="HH:mm:ss"
            />
          </div>

          <div class="method-setting mt-20">
            <span class="label">告警接收方式：</span>
            <el-select v-model="activeChannels" multiple placeholder="请选择" style="width: 350px">
              <el-option label="邮件" value="email" />
              <el-option label="短信" value="sms" />
            </el-select>
          </div>
        </div>
        <div v-else class="empty-state">请选择或新建一条规则进行配置</div>
      </div>
    </div>

    <template #footer>
      <el-button size="small" @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="saveLoading" size="small" @click="handleConfirm">
        确认
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import AlarmAPI from "@/api/system/alarm.api";
import { useAlarmDict } from "@/composables/useAlarmDict";
import { showNotification } from "@/utils/notification";
interface AlarmItem {
  id: string;
  rawId: number;
  name: string;
  isGroup: boolean;
  [key: string]: any; // 允许其他业务字段
}
const vFocus = { mounted: (el: any) => el.querySelector("input").focus() };
const { loadDictData, getLevelName, getLevelTagType } = useAlarmDict();

const visible = ref(false);
const saveLoading = ref(false);
const sourceType = ref<"user" | "role">("user");
const sourceData = ref<any>({});
const activeRuleIndex = ref(0);
const editingIndex = ref(-1);
const showSelectedOnly = ref(false);
const tableRef = ref();

const localRules = ref<any[]>([]);
const allRuleItems = ref<any[]>([]);
const alarmTreeData = ref<any[]>([]);

const activeRule = computed(() => localRules.value[activeRuleIndex.value]);

// 计算属性：规则时间绑定
const activeRuleTime = computed({
  get: () => [activeRule.value?.startTime, activeRule.value?.endTime],
  set: (val) => {
    if (activeRule.value) {
      activeRule.value.startTime = val ? val[0] : "";
      activeRule.value.endTime = val ? val[1] : "";
    }
  },
});

// 计算属性：接收渠道绑定
const activeChannels = computed({
  get: () => {
    if (!activeRule.value || !activeRule.value.channels) return [];
    return Object.keys(activeRule.value.channels).filter((k) => activeRule.value.channels[k]);
  },
  set: (val) => {
    if (activeRule.value) {
      Object.keys(activeRule.value.channels).forEach((k) => {
        activeRule.value.channels[k] = val.includes(k);
      });
    }
  },
});

// 核心：修正后的数据映射逻辑，与主页面的 fetchData 保持一致
const fetchAlarmTree = async () => {
  try {
    const res = await AlarmAPI.list({ page: 1, pageSize: 1000 });
    alarmTreeData.value = res.list.map((item: any) => {
      return {
        id: `g-${item.group.id}`,
        name: item.group.groupName,
        code: item.group.groupCode,
        description: item.group.description,
        isGroup: true,
        rawId: item.group.id,
        children:
          item.items && item.items.length > 0
            ? item.items.map((sub: any) => ({
                ...sub,
                id: `i-${sub.id}`, // 为 item 增加唯一 id 防止和 group 冲突
                rawId: sub.id,
                groupId: item.group.id,
                name: sub.alarmName,
                code: sub.alarmCode,
                level: sub.defaultLevel,
                isGroup: false,
              }))
            : [],
      };
    });
  } catch (error) {
    console.error("加载告警树失败", error);
  }
};

// 过滤已选数据逻辑
const filteredAlarmData = computed(() => {
  if (!showSelectedOnly.value) return alarmTreeData.value;

  const currentSelectedIds = allRuleItems.value
    .filter((i) => i.ruleId === activeRule.value?.id)
    .map((i) => i.alarmItemId);

  return alarmTreeData.value
    .map((group) => {
      const matchedChildren = group.children?.filter((child: AlarmItem) =>
        currentSelectedIds.includes(child.rawId)
      );
      if (matchedChildren && matchedChildren.length > 0) {
        return { ...group, children: matchedChildren };
      }
      return null;
    })
    .filter((item) => item !== null);
});

const open = async (type: "user" | "role", data: any) => {
  sourceType.value = type;
  sourceData.value = data;
  visible.value = true;
  activeRuleIndex.value = 0;
  editingIndex.value = -1;
  await loadDictData();
  await fetchAlarmTree();
  await loadSubscriptionData();
};

const loadSubscriptionData = async () => {
  const params = {
    receiverType: sourceType.value === "user" ? 1 : 2,
    receiverId: sourceData.value.id,
  };
  const res = await AlarmAPI.querySub(params);
  localRules.value = res.rules || [];
  allRuleItems.value = res.ruleItems || [];
  updateTableSelection();
};

const handleInherit = async () => {
  if (!sourceData.value.roleId) return showNotification("该用户未绑定角色", { type: "warning" });
  const res = await AlarmAPI.querySub({ receiverType: 2, receiverId: sourceData.value.roleId });
  localRules.value = [...localRules.value, ...(res.rules || [])];
  allRuleItems.value = [...allRuleItems.value, ...(res.ruleItems || [])];
};

const handleAddRule = () => {
  const newRule = {
    id: Date.now(),
    ruleName: "新规则" + (localRules.value.length + 1),
    channels: { email: true, sms: false },
    startTime: "00:00:00",
    endTime: "23:59:59",
    enable: true,
    receiverName: sourceData.value.roleName,
  };
  localRules.value.push(newRule);
  activeRuleIndex.value = localRules.value.length - 1;
};

const handleDeleteRule = (index: number) => {
  const deletedRuleId = localRules.value[index].id;
  localRules.value.splice(index, 1);
  // 删除该规则关联的告警项
  allRuleItems.value = allRuleItems.value.filter((i) => i.ruleId !== deletedRuleId);
  if (activeRuleIndex.value >= localRules.value.length) {
    activeRuleIndex.value = Math.max(0, localRules.value.length - 1);
  }
};

const isUpdatingSelection = ref(false); // 标记位：是否正在执行自动回显

// 复制规则功能
const handleCopyRule = (rule: any) => {
  const newId = Date.now();
  // 1. 复制规则基本信息
  const clonedRule = {
    ...JSON.parse(JSON.stringify(rule)),
    id: newId,
    ruleName: `${rule.ruleName}_副本`,
  };
  localRules.value.push(clonedRule);

  // 2. 复制该规则关联的告警项
  const relatedItems = allRuleItems.value
    .filter((i) => i.ruleId === rule.id)
    .map((i) => ({ ...i, ruleId: newId }));

  allRuleItems.value.push(...relatedItems);

  // 3. 跳转到新规则
  activeRuleIndex.value = localRules.value.length - 1;
  showNotification("复制成功", { type: "success" });
};

// 勾选处理逻辑优化
const handleSelectionChange = (selection: any[]) => {
  // 如果是由于程序自动回显导致的 change，不执行逻辑，防止覆盖掉已有数据
  if (isUpdatingSelection.value || !activeRule.value) return;

  // 仅提取告警项
  const selectedItems = selection.filter((s) => !s.isGroup);

  // 过滤掉当前规则旧的数据，合并新的勾选数据
  const otherRulesItems = allRuleItems.value.filter((i) => i.ruleId !== activeRule.value.id);
  const currentRuleItems = selectedItems.map((s) => ({
    ruleId: activeRule.value.id,
    alarmItemId: s.rawId,
    alarmItemCode: s.code,
    alarmGroupId: s.groupId,
  }));

  allRuleItems.value = [...otherRulesItems, ...currentRuleItems];
};

// 根据数据同步表格勾选状态优化
const updateTableSelection = () => {
  nextTick(() => {
    if (!tableRef.value || !activeRule.value) return;

    isUpdatingSelection.value = true; // 开启保护
    tableRef.value.clearSelection();

    const currentRuleIds = allRuleItems.value
      .filter((i) => i.ruleId === activeRule.value.id)
      .map((i) => i.alarmItemId);

    alarmTreeData.value.forEach((group) => {
      group.children?.forEach((child: AlarmItem) => {
        if (currentRuleIds.includes(child.rawId)) {
          tableRef.value.toggleRowSelection(child, true);
        }
      });
    });

    // 关键：在下一个 tick 关闭保护，确保 DOM 渲染和内部状态同步完成
    nextTick(() => {
      isUpdatingSelection.value = false;
    });
  });
};

// 监听“显示已选”切换，也要触发回显
watch(
  showSelectedOnly,
  () => {
    updateTableSelection();
  },
  { flush: "post" } // 确保在 DOM 更新后执行
);

watch(activeRuleIndex, () => {
  updateTableSelection();
});

const handleConfirm = async () => {
  saveLoading.value = true;
  try {
    const payload = {
      tenantId: sourceData.value.tenantId,
      receiverType: sourceType.value === "user" ? 1 : 2,
      receiverId: sourceData.value.id,
      rules: localRules.value,
      ruleItems: allRuleItems.value,
    };
    await AlarmAPI.updateSub(payload);
    showNotification("保存成功", { type: "success" });
    visible.value = false;
  } finally {
    saveLoading.value = false;
  }
};

defineExpose({ open });
</script>

<style scoped>
.header-info {
  padding: 12px 20px;
  margin-bottom: 20px;
  font-size: 14px;
  background: #f8f9fb;
  border-radius: 4px;
}
.label {
  color: #606266;
}
.value {
  font-weight: bold;
  color: #303133;
}
.ml-20 {
  margin-left: 20px;
}
.mt-20 {
  margin-top: 20px;
}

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
  font-weight: bold;
  border-bottom: 1px solid #f0f0f0;
}

.rule-item {
  padding: 12px 15px;
  cursor: pointer;
  border-bottom: 1px solid #fafafa;
  transition: all 0.3s;
}
.rule-item:hover {
  background-color: #f5f7fa;
}
.rule-item.active {
  color: #409eff;
  background-color: #ecf5ff;
}

.display-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.rule-item .actions {
  display: none;
  gap: 8px;
}
.rule-item:hover .actions {
  display: flex;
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

.right-panel {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}
.section-title {
  display: flex;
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
</style>
