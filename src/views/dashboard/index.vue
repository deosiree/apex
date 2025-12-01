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
              <div class="kpi-detail">
                <span class="detail-item">
                  <span class="detail-label">启用：</span>
                  <span class="detail-value enabled">{{ kpiData.tenantEnabled }}</span>
                </span>
                <span class="detail-item">
                  <span class="detail-label">禁用：</span>
                  <span class="detail-value disabled">{{ kpiData.tenantDisabled }}</span>
                </span>
              </div>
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
            <div class="kpi-info">
              <div class="kpi-title">设备总数</div>
              <div class="kpi-value">{{ kpiData.deviceTotal }}</div>
              <div class="kpi-detail">
                <span class="detail-item">
                  <span class="detail-label">在线：</span>
                  <span class="detail-value online">{{ kpiData.deviceOnline }}</span>
                </span>
                <span class="detail-item">
                  <span class="detail-label">离线：</span>
                  <span class="detail-value offline">{{ kpiData.deviceOffline }}</span>
                </span>
                <span class="detail-item">
                  <span class="detail-label">故障：</span>
                  <span class="detail-value fault">{{ kpiData.deviceFault }}</span>
                </span>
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
              <div class="i-svg:common-pie-chart w-[32px] h-[32px]" color="#67C23A"></div>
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
    <el-row :gutter="13" class="mb-[13px]">
      <!-- 租户状态分布 -->
      <el-col :span="12" :xs="24" :sm="24" :md="12">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">租户状态分布</div>
          </template>
          <ECharts :options="tenantStatusChartOptions" height="360px" />
        </el-card>
      </el-col>

      <!-- 用户状态分布 -->
      <el-col :span="12" :xs="24" :sm="24" :md="12">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">用户状态分布</div>
          </template>
          <ECharts :options="userStatusChartOptions" height="360px" />
        </el-card>
      </el-col>
    </el-row>

    <!-- 设备状态和访问趋势 -->
    <el-row :gutter="13">
      <!-- 设备状态分布 -->
      <el-col :span="12" :xs="24" :sm="24" :md="12">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">设备状态分布</div>
          </template>
          <ECharts :options="deviceStatusChartOptions" height="300px" />
        </el-card>
      </el-col>

      <!-- 系统访问趋势 -->
      <el-col :span="12" :xs="24" :sm="24" :md="12">
        <el-card shadow="hover">
          <template #header>
            <div class="card-header">系统访问趋势</div>
          </template>
          <ECharts :options="accessTrendChartOptions" height="300px" />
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

// KPI数据
const kpiData = ref({
  tenantTotal: 156,
  tenantEnabled: 142,
  tenantDisabled: 14,
  userTotal: 3248,
  userEnabled: 856,
  userDisabled: 2389,
  deviceTotal: 8924,
  deviceOnline: 7234,
  deviceOffline: 1470,
  deviceFault: 220,
  accessDevices: 100,
  maxAccessDevices: 200,
  accessPoints: "10K",
  maxAccessPoints: "1000W",
});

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
      data: [
        { name: "启用", icon: "rect" },
        { name: "禁用", icon: "rect" },
      ],
    },
    series: [
      {
        name: "用户状态",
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

// 设备状态分布饼图
const deviceStatusChartOptions = computed(() => {
  const online = kpiData.value.deviceOnline;
  const offline = kpiData.value.deviceOffline;
  const fault = kpiData.value.deviceFault;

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
        { name: "在线", icon: "rect" },
        { name: "离线", icon: "rect" },
        { name: "故障", icon: "rect" },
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
          { value: fault, name: "故障", itemStyle: { color: "#e6a23c" } },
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
};

onMounted(() => {
  loadDashboardData();
});
</script>

<style lang="scss" scoped>
.dashboard-container {
  height: 100%;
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
    align-items: center;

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
        margin-bottom: 12px;
        font-size: 28px;
        font-weight: bold;
        color: #303133;
      }

      .kpi-detail {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        font-size: 12px;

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

// :deep(.el-card__body) {
//   padding: 20px;
// }
</style>
