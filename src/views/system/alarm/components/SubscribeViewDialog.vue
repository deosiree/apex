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
      <el-tab-pane label="角色配置" name="role">
        <el-table v-loading="loading" :data="tableData" :border="true" stripe size="small">
          <el-table-column prop="receiverName" label="角色名称" />
          <el-table-column prop="ruleName" label="规则名称" />
          <el-table-column prop="startTime" label="开始时间" />
          <el-table-column prop="endTime" label="结束时间" />
          <el-table-column label="告警发送方式">
            <template #default="{ row }">
              <el-space>
                <el-tag v-if="row.channels?.email" size="small" effect="plain">邮件</el-tag>
                <el-tag v-if="row.channels?.sms" size="small" type="success" effect="plain">
                  短信
                </el-tag>
              </el-space>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="人员配置" name="user">
        <el-table v-loading="loading" :data="tableData" :border="true" stripe size="small">
          <el-table-column prop="receiverName" label="用户名" />
          <el-table-column prop="roleName" label="角色" />
          <el-table-column prop="startTime" label="开始时间" />
          <el-table-column prop="endTime" label="结束时间" />
          <el-table-column label="告警发送方式">
            <template #default="{ row }">
              <el-space>
                <el-tag v-if="row.channels?.email" size="small" effect="plain">邮件</el-tag>
                <el-tag v-if="row.channels?.sms" size="small" type="success" effect="plain">
                  短信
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
import AlarmAPI, { RECEIVER_TYPE } from "@/api/system/alarm.api";
import UserAPI from "@/api/system/user.api";
const visible = ref(false);
const loading = ref(false);
const activeTab = ref<"role" | "user">("role");
const tableData = ref<any[]>([]);
const total = ref(0);

const baseInfo = reactive({
  id: "",
  name: "",
  description: "",
  levelName: "",
  tagType: "" as TagProps["type"],
});

// 打开方法
const open = (row: any, levelInfo: { name: string; type: string }) => {
  baseInfo.id = row.rawId;
  baseInfo.name = row.name;
  baseInfo.description = row.description;
  baseInfo.levelName = levelInfo.name;
  baseInfo.tagType = levelInfo.type as TagProps["type"];

  visible.value = true;
  activeTab.value = "role"; // 默认打开角色页
  fetchData();
};

const handleTabChange = () => {
  fetchData();
};

const fetchData = async () => {
  loading.value = true;
  try {
    // 1. 构造基础查询参数
    const params = {
      alarmItemId: baseInfo.id,
      receiverType: activeTab.value === "user" ? RECEIVER_TYPE.USER : RECEIVER_TYPE.ROLE, // 1: 人员, 2: 角色
    };

    // 2. 并发请求：订阅数据 和 (如果是人员标签页) 用户列表
    const promises: [Promise<any>, Promise<any> | null] = [
      AlarmAPI.querySub(params),
      activeTab.value === "user" ? UserAPI.getPage({ page: 1, pageSize: 99999 }) : null,
    ];

    const [res, userRes] = await Promise.all(promises);
    if (res.success) {
      const rules = res.rules || [];
      if (activeTab.value === "user" && userRes) {
        // 3. 人员配置：匹配用户信息
        // 假设 userRes 结构为 { result: [...] } 或直接是数组，请根据实际 API 调整
        const userList = userRes.result || [];
        tableData.value = rules.map((rule: any) => {
          // 在用户列表中查找匹配的对象
          const matchedUser = userList.find((u: any) => String(u.id) === String(rule.id));
          console.log(matchedUser);
          return {
            ...rule,
            // 如果匹配到了，合并用户信息；否则保留原有的 receiverName
            receiverName: matchedUser ? matchedUser.userName : rule.userName,
            roleName: matchedUser ? matchedUser.roleName : "",
          };
        });
      } else {
        // 4. 角色配置：直接赋值
        tableData.value = rules;
      }

      total.value = tableData.value.length;
    }
  } catch (error) {
    console.error("加载订阅数据失败", error);
  } finally {
    loading.value = false;
  }
};

defineExpose({ open });
</script>

<style scoped>
.mb-4 {
  margin-bottom: 1rem;
}
.mt-4 {
  margin-top: 1rem;
}
.header-info :deep(.el-descriptions__label) {
  width: 120px;
}
</style>
