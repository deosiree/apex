<template>
  <el-dialog
    v-model="dialogVisible"
    title="设备详情"
    width="60%"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    draggable
    @close="handleClose"
  >
    <el-tabs v-model="activeTab" type="border-card">
      <!-- 设备信息标签页 -->
      <el-tab-pane label="设备信息" name="deviceInfo">
        <div class="device-info-container">
          <div class="info-row">
            <div class="info-item">
              <label>设备描述</label>
              <span>{{ deviceInfo?.deviceDesc || "111111" }}</span>
            </div>
            <div class="info-item">
              <label>设备标识</label>
              <span>{{ deviceInfo?.deviceName || "111111" }}</span>
            </div>
          </div>

          <div class="info-row">
            <div class="info-item">
              <label>设备密钥</label>
              <span>
                {{ deviceInfo?.deviceSecret || "111111" }}
                <el-button type="primary" link size="small" @click="handleCopySecret">
                  复制
                </el-button>
              </span>
            </div>
            <div class="info-item">
              <label>当前状态</label>
              <span :class="['status-text', getStatusClass(deviceInfo?.status)]">
                {{ getStatusText(deviceInfo?.status) }}
              </span>
            </div>
          </div>

          <div class="info-row">
            <div class="info-item">
              <label>产品描述</label>
              <span>{{ deviceInfo?.productDesc || "111111" }}</span>
            </div>
            <div class="info-item">
              <label>产品标识</label>
              <span>{{ deviceInfo?.productKey || "111111" }}</span>
            </div>
          </div>

          <div class="info-row">
            <div class="info-item">
              <label>租户名称</label>
              <span>{{ deviceInfo?.tenantName || "111111" }}</span>
            </div>
            <div class="info-item">
              <label>租户ID</label>
              <span>{{ deviceInfo?.tenantId || "111111" }}</span>
            </div>
          </div>

          <div class="info-row">
            <div class="info-item">
              <label>机器码</label>
              <span>
                {{ deviceInfo?.machineCode || "111111" }}
                <el-button type="primary" link size="small" @click="handleCopyMachineCode">
                  复制
                </el-button>
              </span>
            </div>
            <div class="info-item">
              <label>固件版本</label>
              <span>{{ deviceInfo?.version || "111111" }}</span>
            </div>
          </div>

          <div class="info-row">
            <div class="info-item">
              <label>创建时间</label>
              <span>{{ deviceInfo?.create_time || "2025/08/18 10:00:22" }}</span>
            </div>
            <div class="info-item">
              <label>激活时间</label>
              <span>{{ deviceInfo?.activate_time || "2025/08/18 10:00:22" }}</span>
            </div>
          </div>

          <div class="info-row">
            <div class="info-item">
              <label>地域</label>
              <span>{{ deviceInfo?.address || "南京" }}</span>
            </div>
            <div class="info-item">
              <label>最后上线时间</label>
              <span>{{ deviceInfo?.lastOnlineTime || "2025/08/18 10:00:22" }}</span>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <!-- 在线调试标签页 -->
      <el-tab-pane label="在线调试" name="onlineDebug">
        <div class="debug-container">
          <!-- 左侧调试命令区域 -->
          <div class="debug-left-panel">
            <div class="debug-section">
              <h4>调试命令</h4>
              <el-form :model="debugForm" label-width="100px">
                <el-form-item label="调试命令:">
                  <el-select
                    v-model="debugForm.debugCommand"
                    placeholder="请选择调试命令"
                    style="width: 100%"
                  >
                    <el-option
                      v-for="item in commandList"
                      :key="item.value"
                      :label="item.label"
                      :value="item.value"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item label="命令参数:">
                  <el-input
                    v-model="debugForm.commandParams"
                    type="textarea"
                    :rows="6"
                    placeholder="请输入命令参数"
                  />
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" @click="handleDebugCommand">调试</el-button>
                </el-form-item>
              </el-form>
            </div>
          </div>

          <!-- 右侧调试记录区域 -->
          <div class="debug-right-panel">
            <div class="debug-section">
              <div class="title flex justify-between">
                <h4>调试日志</h4>
                <el-button type="default">
                  <Refresh />
                  刷新
                </el-button>
              </div>

              <el-table :data="debugHistory" style="width: 100%" max-height="400">
                <!-- <el-table-column prop="result" label="调试结果" width="100">
                  <template #default="{ row }">
                    <el-tag :type="row.result === '成功' ? 'success' : 'danger'" size="small">
                      {{ row.result }}
                    </el-tag>
                    <div v-if="row.subStatus" class="sub-status">
                      <el-icon color="#f56c6c" size="12">
                        <Warning />
                      </el-icon>
                      <span class="sub-status-text">{{ row.subStatus }}</span>
                    </div>
                  </template>
                </el-table-column> -->
                <el-table-column prop="time" label="消息时间" width="150" />
                <el-table-column prop="content" label="内容" />
              </el-table>
            </div>
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { ElMessage } from "element-plus";

import deviceApi, { DeviceForm } from "@/api/device/device.api";
import { Refresh } from "@element-plus/icons-vue";

// Props
interface Props {
  visible: boolean;
  deviceInfo?: DeviceForm;
}

// Emits
interface Emits {
  (e: "update:visible", value: boolean): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 响应式数据
const activeTab = ref("deviceInfo");
const debugForm = ref({
  debugCommand: "",
  commandParams: "",
});

// 调试命令列表类型
interface DebugCommand {
  label: string;
  value: string;
}

const commandList = ref<DebugCommand[]>([]);
const debugHistory = ref([
  {
    result: "成功",
    time: "2025-08-05 10:00:00",
    content: "11111111111111",
  },
  {
    result: "成功",
    time: "2025-08-05 12:00:00",
    content: "1111111111",
  },
  {
    result: "失败",
    subStatus: "超时",
    time: "2025-08-05 14:00:00",
    content: "111111111111",
  },
  {
    result: "成功",
    time: "2025-08-05 16:00:00",
    content: "111111111111111",
  },
]);

// 计算属性
const dialogVisible = computed({
  get: () => props.visible,
  set: (value) => emit("update:visible", value),
});

// 获取状态文本
const getStatusText = (status?: number) => {
  switch (status) {
    case 0:
      return "未激活";
    case 1:
      return "离线";
    case 2:
      return "在线";
    default:
      return "在线";
  }
};

// 获取状态样式类
const getStatusClass = (status?: number) => {
  switch (status) {
    case 0:
      return "status-inactive";
    case 1:
      return "status-offline";
    case 2:
      return "status-online";
    default:
      return "status-online";
  }
};

// 复制设备密钥
const handleCopySecret = () => {
  const secret = props.deviceInfo?.deviceSecret || "111111";
  navigator.clipboard
    .writeText(secret)
    .then(() => {
      ElMessage.success("设备密钥已复制到剪贴板");
    })
    .catch(() => {
      ElMessage.warning("复制失败");
    });
};

// 复制机器码
const handleCopyMachineCode = () => {
  const machineCode = props.deviceInfo?.machineCode || "111111";
  navigator.clipboard
    .writeText(machineCode)
    .then(() => {
      ElMessage.success("机器码已复制到剪贴板");
    })
    .catch(() => {
      ElMessage.warning("复制失败");
    });
};

// 调试命令
const handleDebugCommand = async () => {
  console.log(debugForm.value.debugCommand);
  if (typeof debugForm.value.debugCommand !== "number") {
    ElMessage.warning("请选择调试命令");
    return;
  }

  try {
    const response = await deviceApi.commandExecute({
      deviceId: props.deviceInfo?.id || "",
      commandId: Number(debugForm.value.debugCommand),
      param: debugForm.value.commandParams,
    });
    console.log(response);
    if (response && response?.executeID) {
      ElMessage.success("执行调试命令成功");
    }
  } catch (error) {
    console.error("执行调试命令失败:", error);
    ElMessage.error("调试命令执行失败，请检查网络连接");
  }
};

// 获取调试命令列表
const fetchDebugCommands = async () => {
  try {
    const response = await deviceApi.queryDebugCommandsList({
      deviceId: props.deviceInfo?.id || "",
    });
    if (response && response.list) {
      commandList.value = response.list.map((item: any) => {
        return {
          label: `${item.commandDesc}(${item.commandName})`,
          value: item.commandId,
        };
      });
    }
  } catch (error) {
    console.error("获取调试命令列表失败:", error);
    ElMessage.error("获取调试命令列表失败");
  }
};

// 监听弹窗状态变化
watch(dialogVisible, (newVisible) => {
  if (newVisible) {
    // 弹窗打开时获取调试命令列表
    fetchDebugCommands();
  } else {
    // 弹窗关闭时清空调试命令和参数
    debugForm.value.debugCommand = "";
    debugForm.value.commandParams = "";
  }
});

// 关闭弹窗
const handleClose = () => {
  dialogVisible.value = false;
  // 清空调试命令和参数
  debugForm.value.debugCommand = "";
  debugForm.value.commandParams = "";
  activeTab.value = "deviceInfo";
};
</script>

<style lang="scss" scoped>
.device-info-container {
  padding: 20px;

  .info-row {
    display: flex;
    margin-bottom: 16px;

    .info-item {
      display: flex;
      flex: 1;
      align-items: center;

      label {
        width: 100px;
        //color: #606266;
        margin-right: 12px;
        font-weight: 500;
      }

      span {
        flex: 1;
        //color: #303133;
      }

      .status-text {
        font-weight: 500;

        &.status-online {
          color: #67c23a;
        }

        &.status-offline {
          color: #f56c6c;
        }

        &.status-inactive {
          color: #909399;
        }
      }
    }
  }
}

.debug-container {
  display: flex;
  gap: 20px;
  height: 500px;
  padding: 20px;

  .debug-left-panel {
    flex: 1;
    min-width: 300px;
  }

  .debug-right-panel {
    flex: 1;
    min-width: 400px;
  }

  .debug-section {
    height: 100%;

    h4 {
      padding-bottom: 8px;
      margin: 0 0 16px 0;
      font-size: 16px;
      font-weight: 500;
      border-bottom: 1px solid #e4e7ed;
    }
  }

  .sub-status {
    display: flex;
    gap: 4px;
    align-items: center;
    margin-top: 4px;

    .sub-status-text {
      font-size: 12px;
      color: #f56c6c;
    }
  }
}

.dialog-footer {
  text-align: right;
}

:deep(.el-tabs__content) {
  padding: 0;
}
</style>
