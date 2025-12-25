<template>
  <el-dialog v-model="visible" title="订阅查看" width="50%" destroy-on-close draggable>
    <div class="header-info mb-4">
      <el-descriptions :column="3" size="small">
        <el-descriptions-item label="告警项名称：">{{ baseInfo.name }}</el-descriptions-item>
        <el-descriptions-item label="描述：">{{ baseInfo.description }}</el-descriptions-item>
        <el-descriptions-item label="等级：">
          <el-tag :type="baseInfo.tagType" size="small">{{ baseInfo.levelName }}</el-tag>
        </el-descriptions-item>
      </el-descriptions>
    </div>

    <el-tabs v-model="activeTab" @tab-change="handleTabChange">
      <el-tab-pane label="角色配置" :name="RECEIVER_TYPE.ROLE">
        <el-table v-loading="loading" :data="tableData" :border="true" stripe size="small">
          <el-table-column prop="roleName" label="角色名称" />
          <el-table-column prop="ruleName" label="规则名称" />
          <el-table-column prop="startTime" label="开始时间" />
          <el-table-column prop="endTime" label="结束时间" />
          <el-table-column label="告警发送方式">
            <template #default="{ row }">
              <el-space>
                <el-tag
                  v-for="channel in getActiveChannels(row.channels)"
                  :key="channel"
                  size="small"
                  effect="plain"
                >
                  {{ getChannelLabel(channel) }}
                </el-tag>
              </el-space>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="人员配置" :name="RECEIVER_TYPE.USER">
        <el-table v-loading="loading" :data="tableData" :border="true" stripe size="small">
          <el-table-column prop="userName" label="用户名" />
          <el-table-column prop="roleName" label="角色" />
          <el-table-column prop="ruleName" label="规则名称" />
          <el-table-column prop="startTime" label="开始时间" />
          <el-table-column prop="endTime" label="结束时间" />
          <el-table-column label="告警发送方式">
            <template #default="{ row }">
              <el-space>
                <el-tag
                  v-for="channel in getActiveChannels(row.channels)"
                  :key="channel"
                  size="small"
                  effect="plain"
                >
                  {{ getChannelLabel(channel) }}
                </el-tag>
              </el-space>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
    </el-tabs>

    <div v-if="false" class="mt-4 flex justify-end">
      <el-pagination layout="total, prev, pager, next" :total="total" />
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import type { TagProps } from "element-plus";
import AlarmAPI, {
  RECEIVER_TYPE,
  getReceiverTypeCode,
  ALARM_RECEIVER_TYPE,
  ALARM_CHANNEL_LABELS,
} from "@/api/system/alarm.api";
const visible = ref(false);
const loading = ref(false);
const activeTab = ref<RECEIVER_TYPE>(RECEIVER_TYPE.ROLE);
const tableData = ref<any[]>([]);
const total = ref(0);
const baseInfo = reactive({
  id: "",
  name: "",
  description: "",
  levelName: "",
  tagType: "" as TagProps["type"],
});

const getActiveChannels = (channels: Record<string, boolean> | undefined) => {
  if (!channels) return [];
  return Object.values(ALARM_RECEIVER_TYPE).filter((channel) => !!channels[channel]);
};

// 获取渠道标签文本
const getChannelLabel = (channel: ALARM_RECEIVER_TYPE) => {
  return ALARM_CHANNEL_LABELS[channel] || channel;
};

// 打开方法
const open = (row: any, levelInfo: { name: string; type: string }) => {
  baseInfo.id = row.rawId;
  baseInfo.name = row.name;
  baseInfo.description = row.description;
  baseInfo.levelName = levelInfo.name;
  baseInfo.tagType = levelInfo.type as TagProps["type"];
  visible.value = true;
  activeTab.value = RECEIVER_TYPE.ROLE;
  fetchData();
};

const handleTabChange = () => {
  fetchData();
};

const fetchData = async () => {
  loading.value = true;
  try {
    const params = {
      alarmItemId: baseInfo.id,
      receiverType: getReceiverTypeCode(activeTab.value),
    };
    const res = await AlarmAPI.queryItemSub(params);
    if (res.success) {
      const rules = res.rules || [];
      tableData.value = rules.map((rule: any) => ({
        ...rule,
        ...rule.rule,
      }));
      total.value = tableData.value.length;
    }
  } catch {
    return;
  } finally {
    loading.value = false;
  }
};

defineExpose({ open });
</script>

<style scoped lang="scss">
.mb-4 {
  margin-bottom: 1rem;
}
.mt-4 {
  margin-top: 1rem;
}
.header-info {
  :deep(.el-descriptions__cell) {
    width: calc(100% / 3);
  }
}
</style>
