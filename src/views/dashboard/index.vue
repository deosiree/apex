<template>
  <div class="dashboard-container">
    <!-- KPI卡片区域 -->
    <el-row :gutter="13" class="mb-[13px]">
      <!-- 租户总数 -->
      <el-col :span="6" :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="kpi-card">
          <div class="kpi-content">
            <div class="kpi-icon" style="background-color: #ecf5ff">
              <el-icon :size="32"><OfficeBuilding color="#369fff" /></el-icon>
            </div>
            <div class="kpi-info">
              <div class="kpi-title">租户总数</div>
              <div class="kpi-value">{{ kpiData.tenantTotal }}</div>
              <!-- <div class="kpi-detail">
                <span class="detail-item">
                  <span class="detail-label">启用：</span>
                  <span class="detail-value enabled">{{ kpiData.tenantEnabled }}</span>
                </span>
                <span class="detail-item">
                  <span class="detail-label">禁用：</span>
                  <span class="detail-value disabled">{{ kpiData.tenantDisabled }}</span>
                </span>
              </div> -->
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 用户总数 -->
      <el-col :span="6" :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="kpi-card">
          <div class="kpi-content">
            <div class="kpi-icon" style="background-color: #f0f9eb">
              <div class="i-svg:common-user-1 w-[32px] h-[32px]" color="#67C23A"></div>
            </div>
            <div class="kpi-info">
              <div class="kpi-title">用户总数</div>
              <div class="kpi-value">{{ kpiData.userTotal }}</div>
              <div class="kpi-detail">
                <span class="detail-item">
                  <span class="detail-label">启用：</span>
                  <span class="detail-value enabled">{{ kpiData.userEnabled }}</span>
                </span>
                <span class="detail-item">
                  <span class="detail-label">禁用：</span>
                  <span class="detail-value disabled">{{ kpiData.userDisabled }}</span>
                </span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 设备总数 -->
      <el-col :span="6" :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="kpi-card">
          <div class="kpi-content">
            <div class="kpi-icon" style="background-color: #ecf5ff">
              <div class="i-svg:common-monitor w-[32px] h-[32px]" color="#369fff"></div>
            </div>
            <div class="kpi-info device-info">
              <div class="kpi-title">设备总数</div>
              <div class="kpi-value">{{ formatNumberWithSeparator(deviceOverView.total) }}</div>
              <div class="kpi-detail device-detail">
                <div class="sub-stat-item">
                  在线：
                  <strong class="sub-value online-value">
                    {{ formatNumberWithSeparator(deviceOverView.online) }}
                  </strong>
                </div>
                <div class="sub-stat-item">
                  离线：
                  <strong class="sub-value offline-value">
                    {{ formatNumberWithSeparator(deviceOverView.offline) }}
                  </strong>
                </div>
                <div class="sub-stat-item">
                  未投运：
                  <strong class="sub-value disconnect-value">
                    {{ formatNumberWithSeparator(deviceOverView.activated) }}
                  </strong>
                </div>
                <div class="sub-stat-item">
                  禁用：
                  <strong class="sub-value danger-value">
                    {{ formatNumberWithSeparator(deviceOverView.disabled) }}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 资源使用 -->
      <el-col :span="6" :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="kpi-card">
          <div class="kpi-content">
            <div class="kpi-icon" style="background-color: #f0f9eb">
              <div
                class="i-svg:common-pie-chart w-[32px] h-[32px]"
                color="#67C23A"
                style="color: #67c23a"
              ></div>
            </div>
            <div class="kpi-info">
              <div class="kpi-title">资源使用</div>
              <div class="kpi-resource">
                <div class="resource-item">
                  <span class="resource-label">接入设备量：</span>
                  <span class="resource-value">
                    {{ kpiData.accessDevices }}/{{ kpiData.maxAccessDevices }}
                  </span>
                </div>
                <div class="resource-item">
                  <span class="resource-label">接入点数：</span>
                  <span class="resource-value">
                    {{ kpiData.accessPoints }}/{{ kpiData.maxAccessPoints }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 状态分布图表区域 -->
    <el-row :gutter="13" class="mb-[13px] chart-row">
      <!-- 租户状态分布 -->
      <el-col :span="12" :xs="24" :sm="24" :md="12" class="chart-col">
        <el-card shadow="hover" class="chart-card-full">
          <template #header>
            <div class="card-header">租户状态分布</div>
          </template>
          <ECharts :options="tenantStatusChartOptions" height="100%" />
        </el-card>
      </el-col>

      <!-- 用户状态分布 -->
      <el-col :span="12" :xs="24" :sm="24" :md="12" class="chart-col">
        <el-card shadow="hover" class="chart-card-full">
          <template #header>
            <div class="card-header">用户状态分布</div>
          </template>
          <ECharts :options="userStatusChartOptions" height="100%" />
        </el-card>
      </el-col>
    </el-row>

    <!-- 设备状态和访问趋势 -->
    <el-row :gutter="13" class="chart-row">
      <!-- 设备状态分布 -->
      <el-col :span="12" :xs="24" :sm="24" :md="12" class="chart-col">
        <el-card shadow="hover" class="chart-card-full">
          <template #header>
            <div class="card-header">设备状态分布</div>
          </template>
          <ECharts :options="deviceStatusChartOptions" height="100%" />
        </el-card>
      </el-col>

      <!-- 系统访问趋势 -->
      <el-col :span="12" :xs="24" :sm="24" :md="12" class="chart-col">
        <el-card shadow="hover" class="chart-card-full">
          <template #header>
            <div class="card-header">系统访问趋势</div>
          </template>
          <ECharts :options="accessTrendChartOptions" height="100%" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
defineOptions({
  name: "Dashboard",
  inheritAttrs: false,
});

import { OfficeBuilding } from "@element-plus/icons-vue";
import ECharts from "@/components/ECharts/index.vue";
import * as echarts from "echarts/core";
import DeviceAPI from "@/api/device/device.api";
import TenantAPI from "@/api/system/tenant.api";
import UserAPI from "@/api/system/user.api";

// KPI数据
const kpiData = ref({
  tenantTotal: 156,
  tenantEnabled: 142,
  tenantDisabled: 14,
  userTotal: 3248,
  userEnabled: 856,
  userDisabled: 2389,
  accessDevices: 100,
  maxAccessDevices: 200,
  accessPoints: "10K",
  maxAccessPoints: "1000W",
});

// 设备概览数据
const deviceOverView = reactive({
  online: 0,
  total: 0,
  activated: 0,
  disabled: 0,
  offline: 0,
  unactivated: 0,
});

/**
 * 格式化数字，添加千分符
 */
function formatNumberWithSeparator(value: number | undefined | null): string {
  if (value === undefined || value === null) {
    return "0";
  }
  // 使用 'zh-CN' 或 'en-US' locale 都可以实现千分符，
  // 'en-US' 通常使用逗号(,)作为千分符，更常见于数字统计
  return new Intl.NumberFormat("en-US").format(value);
}

// 租户状态分布环形图
const tenantStatusChartOptions = computed(() => {
  const enabled = kpiData.value.tenantEnabled;
  const disabled = kpiData.value.tenantDisabled;

  return {
    tooltip: {
      trigger: "item",
      formatter: "{b}: {c} ({d}%)",
    },
    legend: {
      orient: "vertical",
      right: "right",
      itemWidth: 12,
      itemHeight: 12,
      data: [
        { name: "启用", icon: "rect" },
        { name: "禁用", icon: "rect" },
      ],
    },
    series: [
      {
        name: "租户状态",
        type: "pie",
        radius: ["40%", "70%"],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: "#fff",
          borderWidth: 2,
        },
        label: {
          show: true,
          formatter: "{b}\n{d}%",
          position: "outside",
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 16,
            fontWeight: "bold",
          },
        },
        labelLine: {
          show: true,
          length: 15,
          length2: 10,
          lineStyle: {
            width: 1,
          },
        },
        data: [
          { value: enabled, name: "启用", itemStyle: { color: "#67c23a" } },
          { value: disabled, name: "禁用", itemStyle: { color: "#909399" } },
        ],
      },
    ],
  } as echarts.EChartsCoreOption;
});

// 用户状态分布环形图
const userStatusChartOptions = computed(() => {
  const enabled = kpiData.value.userEnabled;
  const disabled = kpiData.value.userDisabled;

  return {
    tooltip: {
      trigger: "item",
      formatter: "{b}: {c} ({d}%)",
    },
    legend: {
      orient: "vertical",
      right: "right",
      itemWidth: 12,
      itemHeight: 12,
      formatter: (name: string) => {
        if (name === "启用") {
          return `启用：${formatNumberWithSeparator(enabled)}人`;
        } else if (name === "禁用") {
          return `禁用：${formatNumberWithSeparator(disabled)}人`;
        }
        return name;
      },
      data: [
        { name: "启用", icon: "rect" },
        { name: "禁用", icon: "rect" },
      ],
    },
    series: [
      {
        name: "用户状态",
        type: "pie",
        radius: ["50%", "70%"],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: "#fff",
          borderWidth: 2,
        },
        label: {
          show: true,
          formatter: "{b}\n{d}%",
          position: "outside",
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 16,
            fontWeight: "bold",
          },
        },
        labelLine: {
          show: true,
          length: 15,
          length2: 10,
          lineStyle: {
            width: 1,
          },
        },
        data: [
          { value: enabled, name: "启用", itemStyle: { color: "#67c23a" } },
          { value: disabled, name: "禁用", itemStyle: { color: "#909399" } },
        ],
      },
    ],
  } as echarts.EChartsCoreOption;
});

// 设备状态分布饼图
const deviceStatusChartOptions = computed(() => {
  const online = deviceOverView.online || 0;
  const offline = deviceOverView.offline || 0;
  const disabled = deviceOverView.disabled || 0;
  const activated = deviceOverView.activated || 0;

  return {
    tooltip: {
      trigger: "item",
      formatter: "{b}: {c} ({d}%)",
    },
    legend: {
      orient: "vertical",
      right: "right",
      itemWidth: 12,
      itemHeight: 12,
      formatter: (name: string) => {
        const statusMap: Record<string, number> = {
          在线: online,
          离线: offline,
          未投运: activated,
          禁用: disabled,
        };
        const count = statusMap[name] || 0;
        return `${name} ${formatNumberWithSeparator(count)}`;
      },
      data: [
        { name: "在线", icon: "rect" },
        { name: "离线", icon: "rect" },
        { name: "未投运", icon: "rect" },
        { name: "禁用", icon: "rect" },
      ],
    },
    series: [
      {
        name: "设备状态",
        type: "pie",
        radius: "60%",
        itemStyle: {
          borderRadius: 10,
          borderColor: "#fff",
          borderWidth: 2,
        },
        label: {
          formatter: "{b}: {d}%",
        },
        data: [
          { value: online, name: "在线", itemStyle: { color: "#67c23a" } },
          { value: offline, name: "离线", itemStyle: { color: "#909399" } },
          { value: activated, name: "未投运", itemStyle: { color: "#4080ff" } },
          { value: disabled, name: "禁用", itemStyle: { color: "#f56c6c" } },
        ],
      },
    ],
  } as echarts.EChartsCoreOption;
});

// 系统访问趋势折线图
const accessTrendChartOptions = computed(() => {
  return {
    tooltip: {
      trigger: "axis",
    },
    grid: {
      left: "3%",
      right: "4%",
      bottom: "3%",
      containLabel: true,
    },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: ["周一", "周二", "周三", "周四", "周五", "周六", "周日"],
    },
    yAxis: {
      type: "value",
      min: 0,
      max: 200,
      interval: 50,
    },
    series: [
      {
        name: "访问量",
        type: "line",
        smooth: true,
        itemStyle: {
          color: "#409eff",
        },
        areaStyle: {
          color: {
            type: "linear",
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: "rgba(64, 158, 255, 0.3)" },
              { offset: 1, color: "rgba(64, 158, 255, 0.1)" },
            ],
          },
        },
        data: [120, 190, 140, 70, 70, 120, 130],
      },
    ],
  } as echarts.EChartsCoreOption;
});

// 加载数据
const loadDashboardData = async () => {
  // TODO: 对接真实API
  // const data = await DashboardAPI.getStatistics();
  // kpiData.value = data;

  // 获取设备概览数据
  const viewRes = await DeviceAPI.overview();
  Object.assign(deviceOverView, viewRes);

  // 获取租户总数
  try {
    const tenantRes = await TenantAPI.getPage({
      page: 1,
      pageSize: 1,
    });
    kpiData.value.tenantTotal = tenantRes.totalCount || 0;
  } catch (error) {
    console.error("获取租户总数失败:", error);
  }

  // 获取用户统计数据
  try {
    // 获取用户总数
    const userTotalRes = await UserAPI.getPage({
      page: 1,
      pageSize: 1,
    });
    kpiData.value.userTotal = userTotalRes.totalCount || 0;

    // 获取启用的用户数量（enable: 1）
    const userEnabledRes = await UserAPI.getPage({
      page: 1,
      pageSize: 1,
      enable: 1,
    });
    kpiData.value.userEnabled = userEnabledRes.totalCount || 0;

    // 获取禁用的用户数量（enable: 0）
    const userDisabledRes = await UserAPI.getPage({
      page: 1,
      pageSize: 1,
      enable: 0,
    });
    kpiData.value.userDisabled = userDisabledRes.totalCount || 0;
  } catch (error) {
    console.error("获取用户统计数据失败:", error);
  }
};

onMounted(() => {
  loadDashboardData();
});
</script>

<style lang="scss" scoped>
.dashboard-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.kpi-card {
  height: 100%;
  transition: all 0.3s;
  &:hover {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    transform: translateY(-5px);
  }

  .kpi-content {
    display: flex;
    gap: 16px;
    align-items: flex-start;

    .kpi-icon {
      display: flex;
      flex-shrink: 0;
      align-items: center;
      justify-content: center;
      width: 64px;
      height: 64px;
      color: white;
      border-radius: 12px;
    }

    .kpi-info {
      flex: 1;
      min-width: 0;

      .kpi-title {
        margin-bottom: 8px;
        font-size: 14px;
        color: #909399;
      }

      .kpi-value {
        margin-bottom: 8px;
        font-size: 28px;
        font-weight: bold;
        color: #303133;
      }

      .kpi-detail {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        font-size: 12px;
        .sub-stat-item {
          color: #909399;
        }

        .detail-item {
          display: flex;
          align-items: center;

          .detail-label {
            margin-right: 4px;
            color: #909399;
          }

          .detail-value {
            font-weight: 500;

            &.enabled {
              color: #67c23a;
            }

            &.disabled {
              color: #909399;
            }

            &.online {
              color: #67c23a;
            }

            &.offline {
              color: #909399;
            }

            &.fault {
              color: #e6a23c;
            }
          }
        }
      }

      .kpi-resource {
        .resource-item {
          margin-bottom: 8px;
          font-size: 12px;

          .resource-label {
            color: #909399;
          }

          .resource-value {
            font-weight: 500;
            color: #303133;
          }
        }
      }
    }
  }
}

.card-header {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
}

// 图表行和列样式，使图表能够自适应高度
.chart-row {
  display: flex;
  flex: 1;
  align-items: stretch;
  min-height: 0;

  .chart-col {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
}

// 图表卡片占满剩余空间
.chart-card-full {
  display: flex;
  flex: 1;
  flex-direction: column;
  height: 100%;

  :deep(.el-card__body) {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    padding: 20px;
    overflow: hidden;
  }

  :deep(.el-card__header) {
    flex-shrink: 0;
  }
}

// 设备卡片样式（参考allDevice页面）
.online-value {
  color: #67c23a;
}

.offline-value {
  color: #ff9a2e;
}

.disconnect-value {
  color: #4080ff;
}

.danger-value {
  color: #f56c6c;
}

// :deep(.el-card__body) {
//   padding: 20px;
// }
</style>
