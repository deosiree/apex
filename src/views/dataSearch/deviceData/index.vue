<template>
  <div class="data-search">
    <el-card shadow="hover" class="h-full w-full" style="width: 100%; height: 100%">
      <div class="table-manage-container app-container">
        <!-- 搜索条件区域 -->
        <SearchFilter
          :tenant-options="tenantOptions"
          :device-options="deviceOptions"
          :projects-options="projectsOptions"
          :template-options="templateOptions"
          :selected-tenant="selectedTenant"
          :selected-device="selectedDevice"
          :selected-project="selectedProject"
          :selected-template="selectedTemplate"
          @update:selected-tenant="selectedTenant = $event"
          @update:selected-device="selectedDevice = $event"
          @update:selected-project="selectedProject = $event"
          @update:selected-template="selectedTemplate = $event"
          @tenant-change="handleTenantChange"
          @device-change="handleDeviceChange"
          @project-change="handleProjectChange"
          @template-change="handleTemplateChange"
          @search="handleSearch"
        />
        <div class="main-content">
          <!-- 左侧树形结构：关系库、历史库 用 DataTree，缓存库 用 DataTreeV2 -->
          <template v-if="selectedTemplateInfo?.type === TEMPLATE_TYPE_CDB">
            <!-- 缓存库：使用支持虚拟滚动的 DataTreeV2 -->
            <DataTreeV2
              ref="dataTreeV2Ref"
              :tree-data="treeData"
              :selected-node="selectedNode"
              :tree-props="treeProps"
              :search-total="cdbSearchTotal"
              :get-node-icon="getNodeIcon"
              :get-display-name="getDisplayName"
              :filter-node="filterNode"
              @node-click="handleNodeClick"
              @node-contextmenu="handleTreeNodeContextMenu"
              @search="handleCdbTreeSearch"
            />
          </template>
          <template v-else>
            <!-- 关系库、历史库：使用普通树组件 DataTree -->
            <DataTree
              :tree-data="treeData"
              :selected-node="selectedNode"
              :tree-props="treeProps"
              :get-node-icon="getNodeIcon"
              :get-display-name="getDisplayName"
              :filter-node="filterNode"
              @node-click="handleNodeClick"
              @node-contextmenu="handleTreeNodeContextMenu"
            />
          </template>
          <!-- 右侧内容区域 -->
          <div class="content-area h-full">
            <!-- Redis类型单文档展示（string、list、set、zset、hash） -->
            <RedisDataView
              v-if="currentRedisData"
              :redis-data="currentRedisData"
              @refresh="handleRefreshRedisData"
            />

            <!-- Tab页面 -->
            <div v-else-if="activeTabs.length > 0" class="tab-container">
              <el-tabs
                v-model="activeTabId"
                type="card"
                closable
                class="custom-tabs"
                @tab-remove="(name: string | number) => handleTabRemove(String(name))"
                @tab-click="handleTabClick"
              >
                <el-tab-pane
                  v-for="tab in activeTabs"
                  :key="tab.id"
                  :label="tab.name"
                  :name="tab.id"
                >
                  <!-- 打开表：el-table表格（支持多单元格选择） -->
                  <div v-if="tab.tabType === 'open'" class="open-table-wrapper">
                    <div class="table-header">
                      <div class="table-name">{{ getTableDisplayName(tab) }}</div>

                      <el-date-picker
                        v-if="selectedTemplateInfo?.type === 2"
                        v-model="dateRange"
                        type="datetimerange"
                        range-separator="至"
                        start-placeholder="开始时间"
                        end-placeholder="结束时间"
                        class="filter-select"
                        format="YYYY-MM-DD HH:mm:ss"
                        style="max-width: 400px"
                        @change="handleDateRangeChange"
                      />
                      <el-button
                        v-if="selectedTemplateInfo?.type === 2"
                        type="primary"
                        plain
                        size="small"
                        @click="handleTableSearch(tab)"
                      >
                        搜索
                      </el-button>
                    </div>
                    <div
                      class="custom-table-container"
                      @mousedown="handleTableMouseDown($event, tab.id)"
                      @mousemove="handleTableMouseMove($event, tab.id)"
                      @mouseup="handleTableMouseUp($event, tab.id)"
                      @mouseleave="handleTableMouseLeave(tab.id)"
                    >
                      <!-- 固定表头 -->
                      <TableHeader
                        :columns="getExcelColumns(tab.id)"
                        :tab-id="tab.id"
                        :has-data="(getTableOpenData(tab.id)?.length || 0) > 0"
                        table-type="open"
                        @header-ref="(el) => setHeaderRef(el, tab.id)"
                        @header-double-click="
                          (column, colIndex) => handleHeaderDoubleClick(column, tab.id, 'open')
                        "
                      />
                      <!-- 可滚动的表体 -->
                      <CustomDataTable
                        :tab-id="tab.id"
                        :table-data="getTableOpenData(tab.id)"
                        :columns="getExcelColumns(tab.id)"
                        :is-cell-selected="
                          (rowIndex: number, colIndex: number) =>
                            isCellSelected(tab.id, rowIndex, colIndex)
                        "
                        :is-row-selected="(rowIndex: number) => isRowSelected(tab.id, rowIndex)"
                        @cell-click="
                          (row, rowIndex, colKey) =>
                            handleCellClick({ row, $index: rowIndex }, tab.id, colKey)
                        "
                        @row-double-click="(row) => handleRowDoubleClick(row, tab.id, 'open')"
                        @body-ref="(el) => setBodyRef(el, tab.id)"
                        @scroll="(event) => handleCustomTableScroll(event, tab.id)"
                        @view-realtime-data="
                          (row, rowIndex, column) => handleViewRealtimeData(row, rowIndex, column)
                        "
                        @view-history-data="
                          (row, rowIndex, column) =>
                            handleViewHistoryData(row, rowIndex, column, tab.id)
                        "
                      />
                    </div>
                    <!-- 分页组件 -->
                    <div class="table-pagination">
                      <Pagination
                        v-if="openTablePagination[tab.id]"
                        v-model:total="openTablePagination[tab.id].total"
                        v-model:page="openTablePagination[tab.id].page"
                        v-model:limit="openTablePagination[tab.id].limit"
                        :page-sizes="[10, 20, 30, 50, 100]"
                        @pagination="() => handlePaginationChange(tab.id)"
                      />
                    </div>
                  </div>
                </el-tab-pane>
              </el-tabs>
            </div>
            <!-- 空状态 -->
            <div v-else class="empty-state">
              <el-empty description="请点击左边树节点进行查看" :image-size="100" />
            </div>
          </div>
        </div>
      </div>
    </el-card>
    <!-- 行信息弹窗 -->
    <RowInfoDialog
      v-model="rowInfoDialogVisible"
      :row-data="currentRowData"
      :primary-keys="currentRowPrimaryKeys"
    />
    <!-- 表头信息弹窗 -->
    <HeaderInfoDialog v-model="headerInfoDialogVisible" :header-data="currentHeaderData" />
    <!-- 数据查看弹窗 -->
    <DataViewDialog
      :visible="dataViewDialogVisible"
      :data-type="dataViewDialogType"
      :tsdb-params="dataViewTsdbParams"
      :redis-params="dataViewRedisParams"
      :open-table-header-map="openTableHeaderMap"
      @update:visible="dataViewDialogVisible = $event"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, reactive, nextTick, onUnmounted, watch } from "vue";
import { showNotification } from "@/utils/notification";
import { getFieldTypeName } from "@/utils/dataType";
import TenantAPI from "@/api/system/tenant.api";
import DeviceAPI from "@/api/device/device.api";
import Pagination from "@/components/Pagination/index.vue";
import CustomDataTable from "./components/CustomDataTable.vue";
import RowInfoDialog from "./components/RowInfoDialog.vue";
import HeaderInfoDialog from "./components/HeaderInfoDialog.vue";
import DataTree from "./components/DataTree.vue";
import DataTreeV2 from "./components/DataTreeV2.vue";
import DataViewDialog from "./components/DataViewDialog.vue";
import SearchFilter from "./components/SearchFilter.vue";
import RedisDataView from "./components/RedisDataView.vue";
import TableHeader from "./components/TableHeader.vue";
import type {
  TreeNode,
  ListItem,
  TabItem,
  TableField,
  SelectionRange,
  TablePagination,
} from "./types";

// ==================== 常量定义 ====================
/** 模板类型：关系数据库 */
const TEMPLATE_TYPE_RDB = 1;
/** 模板类型：时序数据库 */
const TEMPLATE_TYPE_TSDB = 2;
/** 模板类型：缓存库 */
const TEMPLATE_TYPE_CDB = 3;

/** Redis 数据类型 */
const REDIS_TYPES = {
  STRING: "string",
  LIST: "list",
  SET: "set",
  ZSET: "zset",
  HASH: "hash",
} as const;

/** 防双击点击间隔时间（毫秒） */
const CLICK_INTERVAL = 300;
/** 表格高度计算时的偏移量（像素） */
const TABLE_HEIGHT_OFFSET = 160;
/** 表格最小高度（像素） */
const TABLE_MIN_HEIGHT = 500;
/** 列宽计算的最小宽度（像素） */
const COLUMN_MIN_WIDTH = 135;
/** 列数阈值：超过此数量使用自适应宽度，否则平均分配 */
const COLUMN_COUNT_THRESHOLD = 4;
/** 默认分页大小 */
const DEFAULT_PAGE_SIZE = 30;
/** 租户列表分页大小 */
const TENANT_PAGE_SIZE = 200;
/** 设备列表分页大小 */
const DEVICE_PAGE_SIZE = 1000;
/** 缓存库：树查询默认分页参数 */
const CDB_TREE_DEFAULT_QUERY = {
  page: 1,
  pageSize: 1000,
  returnTotal: true,
} as const;

// ==================== 响应式数据 ====================
/** 当前选中的树节点 */
const selectedNode = ref<TreeNode | null>(null);
/** 当前激活的标签页列表 */
const activeTabs = ref<TabItem[]>([]);
/** 当前激活的标签页ID */
const activeTabId = ref("");
/** DataTreeV2 组件引用 */
const dataTreeV2Ref = ref<InstanceType<typeof DataTreeV2>>();

/** 单文档展示的Redis类型数据（string、list、set、zset、hash） */
const currentRedisData = ref<TabItem | null>(null);
/** 缓存库搜索结果总数（用于 DataTreeV2 搜索框后缀展示） */
const cdbSearchTotal = ref<number | null>(null);

// ==================== 搜索条件相关 ====================
/** 选中的租户ID */
const selectedTenant = ref<string | number | undefined>();
/** 选中的设备ID */
const selectedDevice = ref<string | number | undefined>();
/** 选中的项目名称 */
const selectedProject = ref<string | undefined>();
/** 存储完整的模板信息（包含 name 和 type） */
const selectedTemplateInfo = ref<{ type: number; name: string } | undefined>();

/**
 * 计算属性：从 selectedTemplateInfo 中获取模板名称，用于绑定到选择器
 * 当设置模板名称时，会自动从 templateOptions 中查找对应的模板信息并更新 selectedTemplateInfo
 */
const selectedTemplate = computed({
  get: () => selectedTemplateInfo.value?.name,
  set: (value: string | undefined) => {
    if (value) {
      // 从 templateOptions 中查找对应的模板信息
      const template = templateOptions.value.find((item) => item.name === value);
      if (template) {
        selectedTemplateInfo.value = {
          type: template.type,
          name: template.name,
        };
      }
    } else {
      selectedTemplateInfo.value = undefined;
    }
  },
});

/** 项目模板映射：key 是项目名称，value 是模板信息对象数组（包含 name 和 type） */
const projectTemplateMap = ref<Record<string, Array<{ name: string; type: number }>>>({});

// ==================== 时间范围相关 ====================
/**
 * 获取当天时间范围（当天 00:00:00 到当前时间）
 * @returns [开始时间, 结束时间]
 */
const getTodayDateRange = (): [Date, Date] => {
  const today = new Date();
  const start = new Date(today);
  start.setHours(0, 0, 0, 0);
  const end = new Date(today);
  return [start, end];
};

/**
 * 获取时间范围的 localStorage key
 * 使用固定的 key，覆盖保存时间范围
 */
const getDateRangeStorageKey = (): string => {
  return "tsdb_date_range";
};

/**
 * 保存时间范围到 localStorage
 */
const saveDateRangeToStorage = (value: any) => {
  if (value && Array.isArray(value) && value.length === 2) {
    try {
      const storageKey = getDateRangeStorageKey();
      const dateRangeStr = JSON.stringify({
        start: value[0].getTime(),
        end: value[1].getTime(),
      });
      localStorage.setItem(storageKey, dateRangeStr);
    } catch (error) {
      console.error("保存时间范围到 localStorage 失败:", error);
    }
  }
};

/**
 * 从 localStorage 读取时间范围
 */
const loadDateRangeFromStorage = (): [Date, Date] | null => {
  try {
    const storageKey = getDateRangeStorageKey();
    const dateRangeStr = localStorage.getItem(storageKey);
    if (dateRangeStr) {
      const dateRange = JSON.parse(dateRangeStr);
      if (dateRange.start && dateRange.end) {
        return [new Date(dateRange.start), new Date(dateRange.end)];
      }
    }
  } catch (error) {
    console.error("从 localStorage 读取时间范围失败:", error);
  }
  return null;
};

/**
 * 初始化时间范围并设置对应的 startTime 和 endTime
 * 只从 localStorage 读取 tsdb_date_range，如果没有则不设置默认值
 * @returns 包含 dateRange、startTime、endTime 的对象
 */
const initDateRange = () => {
  // 从 localStorage 读取保存的时间范围
  const savedDateRange = loadDateRangeFromStorage();
  if (savedDateRange) {
    // 如果有保存的时间范围，使用它
    const start = new Date(savedDateRange[0]).toISOString();
    const end = new Date(savedDateRange[1]).toISOString();
    return {
      dateRange: savedDateRange,
      startTime: start,
      endTime: end,
    };
  } else {
    // 如果没有保存的时间范围，不设置默认值
    return {
      dateRange: null,
      startTime: "",
      endTime: "",
    };
  }
};

const initialDateRange = initDateRange();
/** 日期时间范围选择器的值 */
const dateRange = ref<any>(initialDateRange.dateRange);
/** 开始时间（ISO 8601 格式） */
const startTime = ref<string>(initialDateRange.startTime);
/** 结束时间（ISO 8601 格式） */
const endTime = ref<string>(initialDateRange.endTime);

// ==================== 选择器选项数据 ====================
/** 租户选项列表 */
const tenantOptions = ref<Array<{ label: string; value: string | number }>>([]);
/** 设备选项列表 */
const deviceOptions = ref<Array<{ label: string; value: string | number }>>([]);
/** 设备加载状态 */
const deviceLoading = ref<boolean>(false);

/** 项目选项列表 */
const projectsOptions = ref<Array<{ label: string; value: string | number }>>([]);
/** 模板选项列表（包含类型信息） */
const templateOptions = ref<Array<{ label: string; value: string; type: number; name: string }>>(
  []
);

// ==================== 工具函数 ====================
/**
 * 获取库类型名称
 * @param type 模板类型（1: 关系库, 2: 时序库, 3: 缓存库）
 * @returns 类型名称
 */
function getTemplateTypeName(type: number): string {
  const typeMap: Record<number, string> = {
    [TEMPLATE_TYPE_RDB]: "关系库",
    [TEMPLATE_TYPE_TSDB]: "时序库",
    [TEMPLATE_TYPE_CDB]: "缓存库",
  };
  return typeMap[type] || "未知类型";
}

/**
 * 判断是否为 Redis 类型节点
 * @param typeName 节点类型名称
 * @returns 是否为 Redis 类型
 */
function isRedisType(typeName: string | undefined): boolean {
  if (!typeName) return false;
  return Object.values(REDIS_TYPES).includes(typeName as any);
}

/**
 * 判断是否为表节点
 * @param type 节点类型
 * @returns 是否为表节点
 */
function isTableNode(type: string | undefined): boolean {
  return type === "表";
}

/**
 * 清空项目和模板相关状态
 * @param clearAll 是否清空所有状态（包括选项列表和映射）
 */
function clearProjectAndTemplateState(clearAll: boolean = false) {
  if (clearAll) {
    // 清空所有状态（包括选项列表和映射）
    projectsOptions.value = [];
    projectTemplateMap.value = {};
  }
  // 清空选择状态
  selectedProject.value = undefined;
  selectedTemplateInfo.value = undefined;
  templateOptions.value = [];
}

/**
 * 清理所有 tab 相关的数据（提取公共逻辑，避免重复代码）
 * @param tabIds 要清理的 tab ID 数组
 */
function cleanupAllTabData(tabIds: string[]) {
  tabIds.forEach((tabId) => {
    // 清理基础数据
    delete openTableDataMap.value[tabId];
    delete openTablePagination.value[tabId];
    delete openTableSelection.value[tabId];
    delete openTableSelectedRows.value[tabId];
    delete isSelecting.value[tabId];
    delete currentEditingCell.value[tabId];
    delete queryEditingCell.value[tabId];
    delete querySelectedRows.value[tabId];

    // 清理编辑相关的原始值
    Object.keys(editingOriginalValue.value).forEach((key) => {
      if (key.startsWith(`${tabId}-`)) {
        delete editingOriginalValue.value[key];
      }
    });

    // 清理查询编辑状态
    Object.keys(queryEditingOriginalValue.value).forEach((key) => {
      if (key.startsWith(`${tabId}-`)) {
        delete queryEditingOriginalValue.value[key];
      }
    });
  });
}

// ==================== API 调用函数 ====================
/**
 * 加载租户选项列表
 */
async function loadTenantOptions() {
  try {
    const res = await TenantAPI.getPage({ page: 1, pageSize: TENANT_PAGE_SIZE });
    if (res?.result) {
      tenantOptions.value = res.result.map((item) => ({
        label: item.tenantName || "",
        value: item.id || "",
      }));
    }
  } catch (error) {
    console.error("加载租户选项失败:", error);
  }
}

/**
 * 根据租户ID加载设备选项列表
 * @param tenantId 租户ID
 */
async function loadDeviceOptions(tenantId?: string | number) {
  if (!tenantId) {
    deviceOptions.value = [];
    return;
  }

  deviceLoading.value = true;

  try {
    // 第一次调用获取第一页数据和总数
    const firstRes = await DeviceAPI.get({
      page: 1,
      pageSize: DEVICE_PAGE_SIZE,
      productId: 0,
      status: [],
      tenantId: Number(tenantId),
    });
    const total = firstRes?.total || 0;

    if (firstRes?.list) {
      // 立即赋值第一页数据
      let allDevices = [...firstRes.list];
      deviceOptions.value = allDevices.map((item: any) => ({
        label: item.deviceName || item.deviceDesc,
        value: item.deviceKey || "",
      }));

      // 如果总数大于每页大小，循环加载剩余数据
      if (total > DEVICE_PAGE_SIZE) {
        const totalPages = Math.ceil(total / DEVICE_PAGE_SIZE);

        // 循环加载剩余页面（从第2页开始）
        for (let page = 2; page <= totalPages; page++) {
          try {
            const res = await DeviceAPI.get({
              page,
              pageSize: DEVICE_PAGE_SIZE,
              productId: 0,
              status: [],
              tenantId: Number(tenantId),
            });

            if (res?.list) {
              // 将新数据拼接到现有数据中
              allDevices = [...allDevices, ...res.list];
              deviceOptions.value = allDevices.map((item: any) => ({
                label: item.deviceName || item.deviceDesc,
                value: item.deviceKey || "",
              }));
            }
          } catch (pageError) {
            console.error(`加载第${page}页失败:`, pageError);
            // 继续加载下一页，不中断整体流程
          }
        }
      }
    }
  } catch (error) {
    console.error("加载设备选项失败:", error);
  } finally {
    deviceLoading.value = false;
  }
}

// 租户选择变化
function handleTenantChange(value: string | number | undefined) {
  selectedTenant.value = value;
  // 清空设备和模板选择
  selectedDevice.value = undefined;
  selectedTemplateInfo.value = undefined;
  deviceOptions.value = [];
  templateOptions.value = [];
  // 加载设备选项
  if (value) {
    loadDeviceOptions(value);
  }
}

/**
 * 当设备 / 项目 / 模板切换时，统一清空左侧树和右侧表格等视图状态
 */
function resetViewStateOnContextChange() {
  // 清空所有已打开的 tab 页面
  const allTabIds = activeTabs.value.map((tab) => tab.id);
  activeTabs.value = [];
  activeTabId.value = "";
  // 清空 Redis 单文档视图
  currentRedisData.value = null;
  // 清空左侧树相关状态
  selectedNode.value = null;
  treeData.value = [];
  cdbSearchTotal.value = null;
  // 清空表头字段映射，避免沿用旧结构
  openTableHeaderMap.value = {};
  // 清理所有 tab 相关的数据（公共逻辑）
  cleanupAllTabData(allTabIds);
}

// 设备选择变化
function handleDeviceChange(value: string | number | undefined) {
  selectedDevice.value = value;
  // 切换设备时，清空与旧设备相关的视图状态
  resetViewStateOnContextChange();
  // 同时清空项目和模板选择
  selectedProject.value = undefined;
  selectedTemplateInfo.value = undefined;
  templateOptions.value = [];
  // 加载新设备对应的项目和模板信息
  if (value) {
    loadProjectAndTemplateInfo(value);
  }
}

// 加载设备的项目和模板信息
async function loadProjectAndTemplateInfo(deviceId?: string | number) {
  if (!deviceId) {
    return;
  }
  try {
    const res = await DeviceAPI.getDeviceBindProjectAndTemplate({
      deviceId: String(deviceId),
    });
    // 所以需要遍历res.projects 里面的每个项目，每个项目都有templates 数组，数组里面的每个元素都是模板信息对象（包含 name 和 type）
    if (res?.projects && res.projects.length > 0) {
      // 构建项目选项
      projectsOptions.value = res.projects.map((item: any) => ({
        label: item.name,
        value: item.name,
      }));

      // 遍历每个项目，存储项目名称到模板信息对象数组的映射
      const templateMap: Record<string, Array<{ name: string; type: number }>> = {};
      res.projects.forEach((project: any) => {
        if (project.name && project.templates && Array.isArray(project.templates)) {
          // 存储完整的模板信息（包含 name 和 type）
          templateMap[project.name] = project.templates.map((template: any) => ({
            name: template.name || "",
            type: template.type || 0,
          }));
        }
      });
      projectTemplateMap.value = templateMap;

      // 清空当前选择和模板选项
      clearProjectAndTemplateState(false);
    } else {
      // 如果没有项目数据，清空相关状态
      clearProjectAndTemplateState(true);
    }
  } catch (error) {
    console.error("加载设备的项目和模板信息失败:", error);
    // 出错时清空相关状态
    clearProjectAndTemplateState(true);
  }
}

// 项目选择变化
function handleProjectChange(value: string | undefined) {
  selectedProject.value = value;
  // 切换项目时，同样清空树和表格等视图状态
  resetViewStateOnContextChange();
  // 切换项目时，重置模板选择
  selectedTemplateInfo.value = undefined;
  templateOptions.value = [];
  // 如果选择了项目，从映射中获取对应的模板列表
  if (value && projectTemplateMap.value[value]) {
    const templates = projectTemplateMap.value[value];
    // 直接从映射中获取模板信息（已经包含 name 和 type）
    templateOptions.value = templates.map((template) => {
      const typeName = getTemplateTypeName(template.type);
      return {
        label: `${template.name}（${typeName}）`,
        value: template.name,
        type: template.type,
        name: template.name,
      };
    });
  }
}

/**
 * 模板选择变化处理
 * @param value 选中的模板名称
 */
function handleTemplateChange(value: string | undefined) {
  // 使用计算属性的 setter 来更新 selectedTemplateInfo
  selectedTemplate.value = value;

  // 模板切换时，同样清空树和表格等视图状态
  resetViewStateOnContextChange();

  // 根据模板类型处理时间范围 - 切换模板时不重置时间范围
  if (!selectedTemplateInfo.value) {
    // 没有选择模板时，如果当前没有时间范围，只从 localStorage 读取
    if (!dateRange.value) {
      const savedDateRange = loadDateRangeFromStorage();
      if (savedDateRange) {
        dateRange.value = savedDateRange;
        handleDateRangeChange(savedDateRange);
      }
    }
    // 如果当前有时间范围，保持不变
  } else if (selectedTemplateInfo.value.type === TEMPLATE_TYPE_TSDB) {
    // 如果是时序数据库，保持当前时间范围不变
    // 如果当前没有时间范围，只从 localStorage 读取
    if (!dateRange.value) {
      const savedDateRange = loadDateRangeFromStorage();
      if (savedDateRange) {
        dateRange.value = savedDateRange;
        handleDateRangeChange(savedDateRange);
      }
    }
    // 如果当前有时间范围，保持不变
  } else {
    // 非时序数据库，清空时间范围
    dateRange.value = null;
    startTime.value = "";
    endTime.value = "";
  }
}

/**
 * 时间范围变化处理
 * @param value 日期时间范围数组 [开始时间, 结束时间]
 */
function handleDateRangeChange(value: any) {
  if (value && Array.isArray(value) && value.length === 2) {
    // 保存时间范围到 localStorage
    saveDateRangeToStorage(value);
    // 将时间转换为 ISO 8601 格式
    const start = new Date(value[0]).toISOString();
    const end = new Date(value[1]).toISOString();
    startTime.value = start;
    endTime.value = end;
  } else {
    startTime.value = "";
    endTime.value = "";
  }
}

// ==================== 表格数据相关 ====================
/** 表头字段映射：key 是表ID，value 是对应的字段数组 */
const openTableHeaderMap = ref<Record<string, any[]>>({});

/**
 * 执行搜索操作
 * 验证搜索条件，获取设备树数据，并自动打开第一个表节点
 */
async function handleSearch() {
  // 验证必填项
  if (!selectedTenant.value) {
    showNotification("请选择所属租户", { type: "warning" });
    return;
  }
  if (!selectedDevice.value) {
    showNotification("请选择设备", { type: "warning" });
    return;
  }
  if (!selectedProject.value) {
    showNotification("请选择项目", { type: "warning" });
    return;
  }
  if (!selectedTemplateInfo.value) {
    showNotification("请选择模板", { type: "warning" });
    return;
  }

  // 清空所有已打开的 tab 页面，因为搜索条件已切换
  const allTabIds = activeTabs.value.map((tab) => tab.id);
  activeTabs.value = [];
  activeTabId.value = "";

  // 清理所有 tab 相关的数据（使用提取的公共函数）
  cleanupAllTabData(allTabIds);

  // 清空 DataTreeV2 组件的搜索关键字
  if (dataTreeV2Ref.value) {
    dataTreeV2Ref.value.clearSearch();
  }

  // 获取设备树数据
  const tree = await DeviceAPI.getDeviceTreeByTemplateNameAndDeviceId({
    deviceId: String(selectedDevice.value),
    templateName: selectedTemplateInfo.value?.name || "",
    projectName: selectedProject.value || "",
  });

  // 存储树数据 - el-tree-v2 需要数组格式，确保是数组
  if (tree) {
    // 确保 treeData 是数组格式，el-tree-v2 需要数组
    treeData.value = [tree];
  } else {
    treeData.value = [];
  }
  // 解析并存储表头字段映射
  // tree.fieldsMap 存的是当前表的字段map，key是表ID，value包含fields数组
  if (tree && (tree as any).fieldsMap) {
    Object.entries((tree as any).fieldsMap).forEach(([key, value]: [string, any]) => {
      if (value && value.fields && Array.isArray(value.fields)) {
        openTableHeaderMap.value[key] = value.fields;
      }
    });
  }

  // 缓存库需要重新组织树结构（将 keyInfos 转换为树节点）
  if (selectedTemplateInfo.value.type === TEMPLATE_TYPE_CDB) {
    await loadCdbTreeByKeyPattern("");
  }

  // 默认自动打开第一个表节点，避免右侧表格为空
  await nextTick(() => {
    const firstTableNode = findFirstTableOrRedisNode(treeData.value);
    if (firstTableNode) {
      // 自动点击第一个表节点
      handleNodeClick(firstTableNode);
    }
  });
}

/**
 * 加载缓存库的树数据（根据 keyPattern 从后端搜索）
 * @param keyPattern Redis key 模糊匹配模式，例如 "abc*"
 * @param append 是否在原有 children 后追加（默认 false：直接替换）
 */
async function loadCdbTreeByKeyPattern(keyPattern: string, append = false) {
  if (
    !selectedTemplateInfo.value ||
    selectedTemplateInfo.value.type !== TEMPLATE_TYPE_CDB ||
    !selectedDevice.value ||
    !treeData.value[0]
  ) {
    return;
  }

  const treeHuancun = await DeviceAPI.getCdbData({
    deviceId: String(selectedDevice.value),
    data_id: String(treeData.value[0].id),
    page: CDB_TREE_DEFAULT_QUERY.page,
    pageSize: CDB_TREE_DEFAULT_QUERY.pageSize,
    returnTotal: CDB_TREE_DEFAULT_QUERY.returnTotal,
    keyPattern,
  });

  // 更新搜索总数（用于左侧树搜索框后缀展示）
  cdbSearchTotal.value =
    treeHuancun && typeof (treeHuancun as any).total === "number"
      ? (treeHuancun as any).total
      : null;

  // 递归处理节点，将节点的 keyInfos 转换为树节点并合并到 children 中
  const processNode = (node: any, parentId: string, index: number = 0): TreeNode[] => {
    const nodeName = node.name || "";
    const children = node.children || [];
    const keyInfos = node.keyInfos || [];

    // 将 keyInfos 转换为树节点，过滤掉 name 为空的
    const keyInfoNodes: TreeNode[] = keyInfos
      .filter((keyInfo: any) => keyInfo.name || keyInfo.keyName)
      .map((keyInfo: any, keyIndex: number) => ({
        id: `keyInfo_${node.id || parentId}_${keyIndex}`,
        name: keyInfo.name || keyInfo.keyName || "",
        keyName: keyInfo.keyName,
        type: keyInfo.typeName,
        typeName: keyInfo.typeName,
        description: "",
      }));

    // 递归处理 children 中的每个子节点，并扁平化结果（跳过 name 为空的节点）
    const processedChildren: TreeNode[] = [];
    children.forEach((child: any, childIndex: number) => {
      const childResults = processNode(child, node.id || parentId, childIndex);
      processedChildren.push(...childResults);
    });

    // 如果当前节点 name 为空，直接返回其子节点（提升子节点到父级）
    if (!nodeName) {
      return [...processedChildren, ...keyInfoNodes];
    }

    // 如果节点 name 不为空，创建节点并包含子节点
    const processedNode: TreeNode = {
      id: node.id || `node_${parentId}_${index}`,
      name: nodeName,
      type: node.type || "",
      description: node.description || "",
    };

    // 合并处理后的 children 和 keyInfos
    if (processedChildren.length > 0 || keyInfoNodes.length > 0) {
      processedNode.children = [...processedChildren, ...keyInfoNodes];
    }

    return [processedNode];
  };

  // 处理 keyTree 结构（可能是 keyTree 属性，也可能是直接返回的结构）
  const keyTreeData = treeHuancun?.keyTree || treeHuancun;
  if (keyTreeData) {
    const children = keyTreeData.children || [];
    const keyInfos = keyTreeData.keyInfos || [];

    // 将 keyInfos 转换为树节点，过滤掉 name 为空的
    const keyInfoNodes: TreeNode[] = keyInfos
      .filter((keyInfo: any) => keyInfo.name || keyInfo.keyName)
      .map((keyInfo: any, keyIndex: number) => ({
        id: `keyInfo_${treeData.value[0].id}_${keyIndex}`,
        name: keyInfo.name || keyInfo.keyName || "",
        keyName: keyInfo.keyName,
        type: keyInfo.typeName,
        typeName: keyInfo.typeName,
      }));

    // 递归处理 children 中的每个子节点（processNode 现在返回数组，需要扁平化）
    const processedChildren: TreeNode[] = [];
    children.forEach((child: any, childIndex: number) => {
      const childResults = processNode(child, treeData.value[0].id, childIndex);
      processedChildren.push(...childResults);
    });

    // 根据 append 参数决定是追加还是直接替换
    const existingChildren = append ? treeData.value[0].children || [] : [];
    treeData.value[0].children = [...existingChildren, ...processedChildren, ...keyInfoNodes];
  }
}

/**
 * 缓存库左侧树搜索：调用后端接口按关键字搜索 key（关键字后加 *）
 * @param keyword 搜索关键字
 */
async function handleCdbTreeSearch(keyword: string) {
  if (!selectedTemplateInfo.value || selectedTemplateInfo.value.type !== TEMPLATE_TYPE_CDB) return;

  const trimmed = keyword.trim();
  const pattern = trimmed ? `*${trimmed}*` : "";

  await loadCdbTreeByKeyPattern(pattern, false);
}

/**
 * 递归查找第一个表节点或 Redis 类型节点
 * @param nodes 树节点数组
 * @returns 找到的第一个表节点或 Redis 节点，未找到返回 null
 */
function findFirstTableOrRedisNode(nodes: TreeNode[]): TreeNode | null {
  for (const node of nodes) {
    // 如果当前节点是表节点或 Redis 类型节点，直接返回
    if (isTableNode(node.type) || isRedisType(node.typeName)) {
      return node;
    }
    // 如果有子节点，递归查找
    if (node.children && node.children.length > 0) {
      const found = findFirstTableOrRedisNode(node.children);
      if (found) {
        return found;
      }
    }
  }
  return null;
}
// ==================== 树形数据 ====================
/** 树形数据 */
const treeData = ref<TreeNode[]>([]);

// ==================== 表格数据相关 ====================
/** 打开表的数据映射：key 是左边树的id，value 是对应的表格数据数组 */
const openTableDataMap = ref<Record<string, any[]>>({});
/** 打开表的分页信息映射：key 是表ID，value 是分页信息 */
const openTablePagination = ref<Record<string, TablePagination>>({});
/** 表格最大高度（像素） */
const tableMaxHeight = ref<number>(TABLE_MIN_HEIGHT);
/** 表头 DOM 引用映射：key 是 tab ID，value 是表头元素 */
const headerRefs = ref<Record<string, HTMLElement>>({});
/** 表体 DOM 引用映射：key 是 tab ID，value 是表体元素 */
const bodyRefs = ref<Record<string, HTMLElement>>({});

// ==================== 表格选择与编辑相关 ====================
/** 打开表的选中行索引（每个 tab 对应选中的行索引数组） */
const openTableSelectedRows = ref<Record<string, number[]>>({});
/** 打开表的选择状态（每个tab的选择范围） */
const openTableSelection = ref<Record<string, SelectionRange | null>>({});
/** 是否正在选择（每个 tab 的选择状态） */
const isSelecting = ref<Record<string, boolean>>({});
/** 当前正在编辑的单元格（每个 tab 的编辑状态） */
const currentEditingCell = ref<Record<string, { rowIndex: number; colKey: string } | null>>({});
/** 编辑前的原始值（用于撤销编辑） */
const editingOriginalValue = ref<Record<string, any>>({});
/** 查询结果表格编辑状态 */
const queryEditingCell = ref<Record<string, { rowIndex: number; colKey: string } | null>>({});
/** 查询结果表格编辑前的原始值 */
const queryEditingOriginalValue = ref<Record<string, any>>({});
/** 查询结果表格选中的行（每个 tab 对应选中的行数组） */
const querySelectedRows = ref<Record<string, any[]>>({});

// ==================== 弹窗相关 ====================
/** 行信息弹窗是否可见 */
const rowInfoDialogVisible = ref(false);
/** 当前行数据 */
const currentRowData = ref<Record<string, any>>({});
/** 存储主键字段名集合 */
const currentRowPrimaryKeys = ref<Set<string>>(new Set());

/** 表头信息弹窗是否可见 */
const headerInfoDialogVisible = ref(false);
/** 当前表头数据 */
const currentHeaderData = ref<Record<string, any>>({});

/** 数据查看弹窗是否可见 */
const dataViewDialogVisible = ref(false);
/** 数据查看弹窗类型 */
const dataViewDialogType = ref<"tsdb" | "redis">("tsdb");
/** 时序数据库查看参数 */
const dataViewTsdbParams = ref<
  | {
      dataId: string;
      columnName?: string;
      rowData?: any;
      deviceId?: string;
      defaultDateRange?: [Date, Date] | null;
      filterStr?: string; // 过滤字符串，格式：字段名=字段值
    }
  | undefined
>(undefined);
/** Redis 数据查看参数 */
const dataViewRedisParams = ref<
  | {
      dataId: string;
      deviceId?: string;
      keyName: string;
      columnName?: string;
      rowData?: any;
      cdbKeyPattern?: string; // 缓存库 key 模式
    }
  | undefined
>(undefined);

// ==================== 右键菜单 ====================
/** 右键菜单状态 */
const contextMenu = reactive({
  visible: false,
  x: 0,
  y: 0,
  node: null as TreeNode | null,
});

// ==================== 树形组件配置 ====================
/** 树形组件属性配置 */
const treeProps = {
  children: "children",
  label: "name",
};
/**
 * 获取树节点图标
 * @param data 节点数据
 * @returns 图标名称
 */
const getNodeIcon = (data: any) => {
  // 优先检查特殊标记
  if (data?.isKey && data?.isKey === true) {
    return "table-key";
  }
  if (data?.isIndex && data?.isIndex === true) {
    return "isIndex";
  }
  if (data?.isTag && data?.isTag === true) {
    return "tagName";
  }
  // 根据节点类型显示图标
  const iconMap: Record<string, string> = {
    表: "table",
    数据库: "tenant-bind-source",
    模式: "schema",
    字段: "table-fields",
    缓存数据库: "redis",
    关系数据库: "postgres",
    时序数据库: "influxdb",
    [REDIS_TYPES.STRING]: "common-s-filled",
    [REDIS_TYPES.ZSET]: "common-z-filled",
    [REDIS_TYPES.SET]: "common-e-filled",
    [REDIS_TYPES.LIST]: "common-l-filled",
    [REDIS_TYPES.HASH]: "common-h-filled",
  };
  return iconMap[data.type] || "directory";
};

/**
 * 树节点过滤方法（支持多字段模糊匹配）
 * @param value 搜索关键词
 * @param data 节点数据
 * @returns 是否匹配
 */
const filterNode = (value: string, data: any) => {
  if (!value) return true;
  const keyword = value.toLowerCase().trim();
  if (!keyword) return true;

  // 搜索节点名称、keyName（Redis 类型的 key）、描述、别名
  const nodeName = (data.name || "").toLowerCase();
  const keyName = (data.keyName || "").toLowerCase();
  const description = (data.description || "").toLowerCase();
  const alias = (data.alias || "").toLowerCase();

  // 模糊匹配：只要任一字段包含关键词就显示
  return (
    nodeName.includes(keyword) ||
    keyName.includes(keyword) ||
    description.includes(keyword) ||
    alias.includes(keyword)
  );
};

/**
 * 加载表格数据
 * @param data 树节点数据
 * @param page 页码（从1开始）
 * @param pageSize 每页大小
 */
async function loadTableData(
  data: TreeNode,
  page: number = 1,
  pageSize: number = DEFAULT_PAGE_SIZE
) {
  if (!selectedTemplateInfo.value || !selectedDevice.value) {
    showNotification("请先选择设备和模板", { type: "warning" });
    return;
  }

  const templateType = selectedTemplateInfo.value.type;
  const dataId = data.id;

  // 获取当前tab的分页信息，如果没有则初始化
  if (!openTablePagination.value[data.id]) {
    openTablePagination.value[data.id] = {
      page,
      limit: pageSize,
      total: 0,
    };
  } else {
    openTablePagination.value[data.id].page = page;
    openTablePagination.value[data.id].limit = pageSize;
  }

  // 根据页码决定是否返回总数：page >= 2 时传 false，其他情况传 true（优化性能）
  const returnTotal = page < 2;

  // 基础请求参数（所有接口共有）
  const baseParams = {
    dataId,
    page,
    pageSize,
    returnTotal,
  };

  try {
    let response: any;
    switch (templateType) {
      case TEMPLATE_TYPE_RDB: // 关系数据库
        response = await DeviceAPI.getRdbData(baseParams);
        break;
      case TEMPLATE_TYPE_TSDB: // 时序数据库
        if (!startTime.value || !endTime.value) {
          showNotification("时序数据库需要选择时间范围", { type: "warning" });
          return;
        }
        response = await DeviceAPI.getTsdbData({
          ...baseParams,
          start_time: startTime.value,
          end_time: endTime.value,
        });
        break;
      case TEMPLATE_TYPE_CDB: // 缓存库
        response = await DeviceAPI.getCdbData(baseParams);
        break;
      default:
        showNotification("未知的模板类型", { type: "warning" });
        return;
    }

    // 将返回的数据存储到 openTableDataMap
    let tableData: any[] = [];
    let total = 0;

    if (response?.datas && Array.isArray(response.datas)) {
      tableData = response.datas.map((item: any) => {
        return {
          ...item?.fieldsMap,
          ...item?.values,
          timestamp: item.timestamp,
          ...item?.tagsMap,
        };
      });
      // 只有在返回总数时才更新，否则保持之前的总数
      if (returnTotal) {
        total = response.total || 0;
      } else {
        // 如果不是第一页，保持之前的总数
        total = openTablePagination.value[data.id]?.total || 0;
      }
    }
    openTableDataMap.value[data.id] = tableData;
    // 更新分页信息
    if (openTablePagination.value[data.id]) {
      openTablePagination.value[data.id].total = total;
    }

    // 数据加载完成后，同步表头和表体宽度，并重新计算表格高度
    await nextTick(() => {
      syncCustomTableWidth(data.id);
      calculateTableHeight();
    });
  } catch (error: any) {
    console.error("加载表格数据失败:", error);
    // showNotification(error?.message || "加载表格数据失败", { type: "error" });
    openTableDataMap.value[data.id] = [];
    if (openTablePagination.value[data.id]) {
      openTablePagination.value[data.id].total = 0;
    }
  }
}

/**
 * 处理分页变化（与 deviceManage 一致：不传参，直接读 openTablePagination 当前值，由 Pagination 组件在切换条数时置 page 为 1）
 */
function handlePaginationChange(tabId: string) {
  const tab = activeTabs.value.find((t) => t.id === tabId);
  if (!tab) return;

  const node = findNodeById(treeData.value, tabId);
  if (!node) return;

  const pag = openTablePagination.value[tabId];
  if (!pag) return;

  loadTableData(node, pag.page, pag.limit);
}

// ==================== 防双击逻辑 ====================
/** 上次点击的时间戳 */
let lastClickTime = 0;
/** 上次点击的节点ID */
let lastClickNodeId: string | null = null;

/**
 * 处理树节点点击事件
 * 根据节点类型执行不同的操作：
 * - Redis string 类型：打开单文档展示界面
 * - Redis list/set/zset/hash 类型：打开列表编辑界面
 * - 表节点：打开表格界面
 * @param data 树节点数据
 */
const handleNodeClick = async (data: TreeNode) => {
  const now = Date.now();
  const timeSinceLastClick = now - lastClickTime;

  // 防双击：如果是短时间内点击同一个节点，忽略这次点击
  if (timeSinceLastClick < CLICK_INTERVAL && lastClickNodeId === data.id) {
    return;
  }
  // 更新记录
  lastClickTime = now;
  lastClickNodeId = data.id;

  selectedNode.value = data;

  // 处理 Redis string 类型：打开单文档展示界面
  if (data.typeName === REDIS_TYPES.STRING && data.keyName) {
    await handleOpenString(data);
    return;
  }

  // 重新点击树节点时，优先从 localStorage 读取，如果没有则使用今天的日期
  if (selectedTemplateInfo.value) {
    const savedDateRange = loadDateRangeFromStorage();
    const dateRangeToUse = savedDateRange || getTodayDateRange();
    dateRange.value = dateRangeToUse;
    handleDateRangeChange(dateRangeToUse);
  }

  // 处理其他 Redis 类型（list、set、zset、hash）：打开列表编辑界面
  if (
    (data.typeName === REDIS_TYPES.LIST ||
      data.typeName === REDIS_TYPES.SET ||
      data.typeName === REDIS_TYPES.ZSET ||
      data.typeName === REDIS_TYPES.HASH) &&
    data.keyName
  ) {
    await handleOpenListType(data);
    return;
  }

  // 点击其他类型节点时，清除单文档展示数据
  currentRedisData.value = null;
  // 点击节点默认打开表
  await handleOpenTable(data);
};

/**
 * 处理树节点右键菜单
 * @param event 鼠标事件
 * @param data 树节点数据
 */
const handleTreeNodeContextMenu = (event: MouseEvent, data: TreeNode) => {
  if (data.type !== "table") return;

  contextMenu.visible = true;
  contextMenu.x = event.clientX;
  contextMenu.y = event.clientY;
  contextMenu.node = data;

  // 点击其他地方关闭菜单（使用 setTimeout 确保事件处理顺序正确）
  const closeMenu = () => {
    contextMenu.visible = false;
    document.removeEventListener("click", closeMenu);
  };
  setTimeout(() => {
    document.addEventListener("click", closeMenu);
  }, 0);
};

/**
 * 打开 Redis string 类型编辑界面（单文档展示）
 * @param data 树节点数据
 */
const handleOpenString = async (data: TreeNode) => {
  if (!data || data.typeName !== REDIS_TYPES.STRING || !data.keyName) return;
  contextMenu.visible = false;

  // 获取 string 的值和 TTL
  let stringValue = "";
  let ttl = "";
  try {
    const res = await DeviceAPI.getRedisKeyValue({
      keyNames: [data.keyName],
      dataId: treeData.value[0].id,
    });
    const { valueMap } = res;
    if (valueMap && data.keyName && valueMap[data.keyName]) {
      stringValue = valueMap[data.keyName]?.stringValue?.value || "";
      ttl = valueMap[data.keyName]?.ttl;
    }
  } catch (error) {
    console.error("获取string值失败:", error);
  }

  // 设置单文档展示数据
  currentRedisData.value = {
    id: data.id,
    name: data.keyName || data.name,
    type: data.typeName || REDIS_TYPES.STRING,
    tabType: "string",
    stringKey: data.keyName,
    stringValue,
    stringDataId: treeData.value[0].id,
    ttl,
  };
};

/**
 * 打开 list/set/zset/hash 类型编辑界面
 * @param data 树节点数据
 */
const handleOpenListType = async (data: TreeNode) => {
  if (
    !data ||
    (data.typeName !== REDIS_TYPES.LIST &&
      data.typeName !== REDIS_TYPES.SET &&
      data.typeName !== REDIS_TYPES.ZSET &&
      data.typeName !== REDIS_TYPES.HASH) ||
    !data.keyName
  ) {
    return;
  }
  contextMenu.visible = false;

  try {
    const res = await DeviceAPI.getRedisKeyValue({
      keyNames: [data.keyName],
      dataId: treeData.value[0].id,
    });
    const { valueMap } = res;
    let listItems: ListItem[] = [];
    let ttl: string | number = "";

    if (valueMap && data.keyName && valueMap[data.keyName]) {
      const valueData = valueMap[data.keyName];
      ttl = valueData.ttl || "";

      // 根据不同类型处理数据
      switch (data.typeName) {
        case REDIS_TYPES.ZSET:
          // zset: { zsetValue: { items: [{ member, score }] } }
          if (valueData.zsetValue?.items) {
            listItems = valueData.zsetValue.items.map((item: any, index: number) => ({
              id: `zset_${index}`,
              value: item.member || "",
              score: item.score,
            }));
          }
          break;
        case REDIS_TYPES.HASH:
          // hash: { hashValue: { kv: { field:0, field:1, ... } } }
          if (valueData.hashValue?.kv) {
            const kv = valueData.hashValue.kv;
            listItems = Object.entries(kv).map(([key, value], index) => ({
              id: `hash_${index}`,
              value: String(value),
              key: String(key),
            }));
          }
          break;
        case REDIS_TYPES.LIST:
          if (valueData.listValue.values && Array.isArray(valueData.listValue.values)) {
            listItems = valueData.listValue.values.map((value: any, index: number) => ({
              id: `list_${index}`,
              value: String(value),
            }));
          }
          break;
        case REDIS_TYPES.SET:
          if (valueData.setValue.members && Array.isArray(valueData.setValue.members)) {
            listItems = valueData.setValue.members.map((member: any, index: number) => ({
              id: `set_${index}`,
              value: String(member),
            }));
          }
          break;
      }
    }

    currentRedisData.value = {
      id: data.id,
      name: data.keyName || data.name,
      type: data.typeName || "",
      listItems,
      ttl,
      tabType: (data.typeName as "hash" | "zset" | "list" | "set") || "set",
      stringKey: data.keyName,
      listDataId: treeData.value[0].id,
      filterMode: "全文匹配",
    };
  } catch (error) {
    console.error("获取数据失败:", error);
    showNotification("获取数据失败", { type: "error" });
  }
};

/**
 * 打开表（创建新的 tab 并加载表格数据）
 * @param data 树节点数据
 */
const handleOpenTable = async (data: TreeNode) => {
  if (!data || !isTableNode(data.type)) return;
  contextMenu.visible = false;
  // 先关闭所有已存在的tab（每次只打开一个）
  activeTabs.value.forEach((tab) => {
    cleanupTabData(tab.id);
  });
  activeTabs.value = [];
  currentRedisData.value = null;
  // 创建新的打开表tab
  const newTab: TabItem = {
    id: data.id,
    name: data.name,
    type: data.type,
    tabType: "open",
  };
  activeTabs.value.push(newTab);
  activeTabId.value = newTab.id;
  // 加载表格数据（时序数据库需要先选择时间范围，所以不自动加载）
  if (selectedTemplateInfo.value && selectedTemplateInfo.value.type !== TEMPLATE_TYPE_TSDB) {
    await loadTableData(data);
  }
};

/**
 * 处理表格页面内的搜索（时序数据库专用）
 * @param tab 标签页数据
 */
const handleTableSearch = async (tab: TabItem) => {
  // 验证是否为时序数据库
  if (!selectedTemplateInfo.value || selectedTemplateInfo.value.type !== TEMPLATE_TYPE_TSDB) {
    return;
  }

  // 验证时间范围
  if (!dateRange.value || !startTime.value || !endTime.value) {
    showNotification("请选择时间范围", { type: "warning" });
    return;
  }

  // 根据 tab.id 找到对应的节点
  const node = findNodeById(treeData.value, tab.id);
  if (!node) {
    showNotification("未找到对应的表节点", { type: "warning" });
    return;
  }

  // 加载表格数据
  await loadTableData(node);
};
/**
 * 刷新 Redis 数据（重新加载当前节点数据）
 */
const handleRefreshRedisData = async () => {
  if (!currentRedisData.value || !selectedNode.value) {
    return;
  }
  // 重置防双击逻辑，允许立即刷新
  lastClickTime = 0;
  lastClickNodeId = null;
  // 重新调用 handleNodeClick，效果和点击左边树节点一样
  await handleNodeClick(selectedNode.value);
};

/**
 * 清理单个 tab 相关的数据
 * @param tabId 标签页ID
 */
const cleanupTabData = (tabId: string) => {
  delete openTableDataMap.value[tabId];
  delete openTablePagination.value[tabId];
  delete openTableSelection.value[tabId];
  delete openTableSelectedRows.value[tabId];
  delete isSelecting.value[tabId];
  delete currentEditingCell.value[tabId];
  // 清理编辑相关的原始值
  Object.keys(editingOriginalValue.value).forEach((key) => {
    if (key.startsWith(`${tabId}-`)) {
      delete editingOriginalValue.value[key];
    }
  });
  // 清理查询编辑状态
  delete queryEditingCell.value[tabId];
  delete querySelectedRows.value[tabId];
  Object.keys(queryEditingOriginalValue.value).forEach((key) => {
    if (key.startsWith(`${tabId}-`)) {
      delete queryEditingOriginalValue.value[key];
    }
  });
};

/**
 * 处理 tab 移除事件
 * @param tabId 要移除的标签页ID
 */
const handleTabRemove = (tabId: string) => {
  const index = activeTabs.value.findIndex((tab) => tab.id === tabId);
  if (index > -1) {
    activeTabs.value.splice(index, 1);
    cleanupTabData(tabId);

    // 如果移除的是当前激活的 tab，切换到第一个 tab
    if (activeTabId.value === tabId) {
      activeTabId.value = activeTabs.value.length > 0 ? activeTabs.value[0].id : "";
    }
  }
};

/**
 * 处理 tab 点击事件
 * @param tab tab 对象（包含 paneName 属性）
 */
const handleTabClick = (tab: any) => {
  activeTabId.value = tab.paneName;

  // 根据tab找到对应的树节点并设置为选中状态
  const currentTab = activeTabs.value.find((t) => t.id === tab.paneName);
  if (currentTab) {
    // 使用已定义的 findNodeById 函数查找节点
    const targetNode = findNodeById(treeData.value, currentTab.id);
    if (targetNode) {
      selectedNode.value = targetNode;
    }
  }
};

// ==================== 显示相关函数 ====================
/**
 * 获取树节点的显示名称
 * keyInfo 节点优先使用 keyName，有描述的节点会显示描述
 * @param node 树节点数据
 * @returns 显示名称
 */
const getDisplayName = (node: TreeNode) => {
  // keyInfo 节点优先使用 keyName
  if (node?.type === "keyInfo" && node?.keyName) {
    return node.keyName;
  }
  const name = (node?.name || "").trim();
  // 有描述的加上括号展示设备描述，没有就只展示名字
  if (node.description) {
    return `${name} (${node.description})`;
  }
  return name;
};

/**
 * 获取打开表的数据
 * @param tabId 标签页ID
 * @returns 表格数据数组
 */
const getTableOpenData = (tabId: string) => {
  return openTableDataMap.value[tabId] || [];
};

/**
 * 计算表格最大高度（统一计算，根据屏幕自适应）
 */
const calculateTableHeight = () => {
  // 查找当前激活的 tab 容器
  const tabContainer = document.querySelector(".tab-container");
  if (!tabContainer) {
    // 元素不存在时（如初始化时还没有 tab），使用默认值
    return;
  }
  const maxHeight = tabContainer.getBoundingClientRect().height - TABLE_HEIGHT_OFFSET;
  tableMaxHeight.value = Math.max(maxHeight, TABLE_MIN_HEIGHT);
};

/**
 * 设置表头 DOM 引用
 * @param el 表头元素
 * @param tabId 标签页ID
 */
const setHeaderRef = (el: HTMLElement | null, tabId: string) => {
  if (el) {
    headerRefs.value[tabId] = el;
  } else {
    delete headerRefs.value[tabId];
  }
};

/**
 * 设置表体 DOM 引用
 * @param el 表体元素
 * @param tabId 标签页ID
 */
const setBodyRef = (el: HTMLElement | null, tabId: string) => {
  if (el) {
    bodyRefs.value[tabId] = el;
    // 初始化时同步列宽
    nextTick(() => {
      syncCustomTableWidth(tabId);
    });
  } else {
    delete bodyRefs.value[tabId];
  }
};

/**
 * 处理自定义表格滚动，同步表头和表体的水平滚动
 * @param event 滚动事件
 * @param tabId 标签页ID
 */
const handleCustomTableScroll = (event: Event, tabId: string) => {
  const bodyWrapper = event.target as HTMLElement;
  const scrollLeft = bodyWrapper.scrollLeft;

  // 同步表头的水平滚动
  const headerWrapper = headerRefs.value[tabId];
  if (headerWrapper) {
    headerWrapper.scrollLeft = scrollLeft;
  }
};

/**
 * 确保表头和表体宽度一致，并且每列宽度对齐（原生表格）
 * 根据列数采用不同的布局策略：
 * - 列数 > COLUMN_COUNT_THRESHOLD：使用自适应宽度，允许横向滚动
 * - 列数 <= COLUMN_COUNT_THRESHOLD：平均分配列宽，内容可换行
 * @param tabId 标签页ID
 */
const syncCustomTableWidth = (tabId: string) => {
  nextTick(() => {
    const headerWrapper = headerRefs.value[tabId];
    const bodyWrapper = bodyRefs.value[tabId];

    if (headerWrapper && bodyWrapper) {
      const headerTable = headerWrapper.querySelector("table") as HTMLElement;
      const bodyTable = bodyWrapper.querySelector("table") as HTMLElement;
      if (headerTable && bodyTable) {
        // 获取表头和表体的所有列
        const headerCells = headerTable.querySelectorAll("th");
        const bodyCells = bodyTable.querySelectorAll("tbody tr:first-child td");
        // 确保列数一致
        if (headerCells.length === bodyCells.length && headerCells.length > 0) {
          const columnCount = headerCells.length;
          // 获取表体容器的实际可用宽度（不包括滚动条）
          const bodyClientWidth = bodyWrapper.clientWidth;

          if (columnCount > COLUMN_COUNT_THRESHOLD) {
            // 列数大于阈值，使用自适应算法：计算每列的最大宽度
            const columnWidths: number[] = [];

            headerCells.forEach((headerCell, index) => {
              const bodyCell = bodyCells[index] as HTMLElement;
              if (bodyCell) {
                // 获取实际渲染宽度
                const headerWidth = headerCell.getBoundingClientRect().width;
                const bodyWidth = bodyCell.getBoundingClientRect().width;
                // 使用较大的宽度，确保内容完整显示（最小宽度为 COLUMN_MIN_WIDTH）
                const maxWidth = Math.max(headerWidth, bodyWidth, COLUMN_MIN_WIDTH);
                columnWidths.push(maxWidth);
              }
            });

            // 应用计算出的宽度到所有列
            headerCells.forEach((headerCell, index) => {
              const bodyCell = bodyCells[index] as HTMLElement;
              if (bodyCell && columnWidths[index]) {
                const width = columnWidths[index];
                (headerCell as HTMLElement).style.width = `${width}px`;
                (headerCell as HTMLElement).style.minWidth = `${width}px`;
                (headerCell as HTMLElement).style.maxWidth = `${width}px`;
                bodyCell.style.width = `${width}px`;
                bodyCell.style.minWidth = `${width}px`;
                bodyCell.style.maxWidth = `${width}px`;
              }
            });

            // 确保表格总宽度一致
            const totalWidth = columnWidths.reduce((sum, width) => sum + width, 0);
            if (totalWidth > 0) {
              // 设置表头容器宽度等于表体容器的可用宽度，确保对齐
              headerWrapper.style.width = `${bodyClientWidth}px`;
              headerTable.style.width = `${totalWidth}px`;
              bodyTable.style.width = `${totalWidth}px`;

              // 大于4列时，允许横向滚动
              headerWrapper.style.overflowX = "";
              bodyWrapper.style.overflowX = "";
            }
          } else {
            // 列数小于等于4列，按照 el-table 方式平均分配
            // 清除所有列的固定宽度样式，让表格自然分配
            headerCells.forEach((headerCell) => {
              (headerCell as HTMLElement).style.width = "";
              (headerCell as HTMLElement).style.minWidth = "";
              (headerCell as HTMLElement).style.maxWidth = "";
            });
            bodyCells.forEach((bodyCell) => {
              (bodyCell as HTMLElement).style.width = "";
              (bodyCell as HTMLElement).style.minWidth = "";
              (bodyCell as HTMLElement).style.maxWidth = "";
            });

            // 设置表格宽度为容器宽度，让列平均分配
            headerWrapper.style.width = `${bodyClientWidth}px`;
            headerTable.style.width = `${bodyClientWidth}px`;
            bodyTable.style.width = `${bodyClientWidth}px`;

            // 隐藏横向滚动条
            headerWrapper.style.overflowX = "hidden";
            bodyWrapper.style.overflowX = "hidden";

            // 设置表格布局为 auto，让内容可以换行
            headerTable.style.tableLayout = "auto";
            bodyTable.style.tableLayout = "auto";

            // 平均分配列宽
            const averageWidth = bodyClientWidth / columnCount;
            headerCells.forEach((headerCell) => {
              (headerCell as HTMLElement).style.width = `${averageWidth}px`;
            });

            // 允许表体单元格内容换行
            const allBodyCells = bodyTable.querySelectorAll("tbody td");
            allBodyCells.forEach((bodyCell) => {
              const cell = bodyCell as HTMLElement;
              cell.style.width = `${averageWidth}px`;
              cell.style.whiteSpace = "normal";
              cell.style.wordBreak = "break-word";
              // 找到单元格内的文本容器，也允许换行
              const cellContent = cell.querySelector(".cell-content, .cell-text");
              if (cellContent) {
                (cellContent as HTMLElement).style.whiteSpace = "normal";
                (cellContent as HTMLElement).style.wordBreak = "break-word";
              }
            });
          }
        }
      }
    }
  });
};
/**
 * 监听窗口大小变化，重新计算表格高度和同步表头表体宽度
 */
const handleResize = () => {
  calculateTableHeight();
  // 重新同步所有活动 tab 的表头和表体宽度
  activeTabs.value.forEach((tab) => {
    if (tab.tabType === "open" && headerRefs.value[tab.id] && bodyRefs.value[tab.id]) {
      syncCustomTableWidth(tab.id);
    }
  });
};

/**
 * 获取表格列配置
 * @param tabId 标签页ID
 * @returns 列配置数组
 */
const getExcelColumns = (tabId: string) => {
  const tab = activeTabs.value.find((t) => t.id === tabId);
  if (!tab) return [];
  if (!openTableHeaderMap.value[tabId]) return [];

  return openTableHeaderMap.value[tabId].map((field: TableField) => {
    // 将 length 转换为 number | undefined
    let length: number | undefined;
    if (field.length !== undefined && field.length !== null) {
      length = typeof field.length === "string" ? Number(field.length) : field.length;
      // 如果转换失败（NaN），则设为 undefined
      if (isNaN(length)) {
        length = undefined;
      }
    }
    return {
      prop: field.name,
      name: field.name, // 字段名（第一行显示）
      type: getFieldTypeName(<number>field.dataType), // 类型（第二行显示）
      description: field.description, // 字段描述（用于 tooltip）
      isKey: field.isKey,
      isNullable: field.isNullable,
      isTag: field.isTag,
      hasMapping: field.hasMapping,
      cdbDataId: field.cdbDataId,
      cdbKeyPattern: field.cdbKeyPattern,
      tsdbDataId: field.tsdbDataId,
      tsdbFieldName: field.tsdbFieldName,
      length,
    };
  });
};

/**
 * 递归查找节点
 * @param nodes 树节点数组
 * @param nodeId 要查找的节点ID
 * @returns 找到的节点，未找到返回 null
 */
const findNodeById = (nodes: TreeNode[], nodeId: string): TreeNode | null => {
  for (const node of nodes) {
    if (node.id === nodeId) return node;
    if (node.children) {
      const found = findNodeById(node.children, nodeId);
      if (found) return found;
    }
  }
  return null;
};

/**
 * 获取单元格在表格中的位置（行和列索引）
 * @param event 鼠标事件
 * @returns 单元格位置（行和列索引），未找到返回 null
 */
const getCellPosition = (event: MouseEvent): { row: number; col: number } | null => {
  const target = event.target as HTMLElement;
  const cellContent = target.closest(".cell-content");
  if (!cellContent) return null;

  // 从data属性获取行和列索引
  const rowIndex = parseInt(cellContent.getAttribute("data-row-index") || "-1");
  const colIndex = parseInt(cellContent.getAttribute("data-col-index") || "-1");

  if (rowIndex === -1 || colIndex === -1) return null;

  return { row: rowIndex, col: colIndex };
};

/**
 * 处理表格鼠标按下事件（开始选择）
 * @param event 鼠标事件
 * @param tabId 标签页ID
 */
const handleTableMouseDown = (event: MouseEvent, tabId: string) => {
  const pos = getCellPosition(event);
  if (!pos) return;

  isSelecting.value[tabId] = true;
  openTableSelection.value[tabId] = {
    startRow: pos.row,
    startCol: pos.col,
    endRow: pos.row,
    endCol: pos.col,
  };
};

/**
 * 处理表格鼠标移动事件（更新选择范围）
 * @param event 鼠标事件
 * @param tabId 标签页ID
 */
const handleTableMouseMove = (event: MouseEvent, tabId: string) => {
  if (!isSelecting.value[tabId]) return;

  const pos = getCellPosition(event);
  if (!pos || !openTableSelection.value[tabId]) return;

  openTableSelection.value[tabId].endRow = pos.row;
  openTableSelection.value[tabId].endCol = pos.col;
};

/**
 * 处理表格鼠标释放事件（完成选择）
 * @param event 鼠标事件
 * @param tabId 标签页ID
 */
const handleTableMouseUp = (event: MouseEvent, tabId: string) => {
  if (!isSelecting.value[tabId]) return;
  isSelecting.value[tabId] = false;

  // 更新选中的行索引
  const selection = openTableSelection.value[tabId];
  if (!selection) return;

  const { startRow, endRow } = selection;
  const minRow = Math.min(startRow, endRow);
  const maxRow = Math.max(startRow, endRow);

  // 获取所有选中的行索引
  const selectedRows: number[] = [];
  for (let i = minRow; i <= maxRow; i++) {
    selectedRows.push(i);
  }

  openTableSelectedRows.value[tabId] = selectedRows;
};

/**
 * 处理表格鼠标离开事件（取消选择）
 * @param tabId 标签页ID
 */
const handleTableMouseLeave = (tabId: string) => {
  isSelecting.value[tabId] = false;
};

/**
 * 判断单元格是否被选中
 * @param tabId 标签页ID
 * @param rowIndex 行索引
 * @param colIndex 列索引
 * @returns 是否被选中
 */
const isCellSelected = (tabId: string, rowIndex: number, colIndex: number): boolean => {
  const selection = openTableSelection.value[tabId];
  if (!selection) return false;

  const { startRow, startCol, endRow, endCol } = selection;
  const minRow = Math.min(startRow, endRow);
  const maxRow = Math.max(startRow, endRow);
  const minCol = Math.min(startCol, endCol);
  const maxCol = Math.max(startCol, endCol);

  return rowIndex >= minRow && rowIndex <= maxRow && colIndex >= minCol && colIndex <= maxCol;
};

/**
 * 判断行是否被选中
 * @param tabId 标签页ID
 * @param rowIndex 行索引
 * @returns 是否被选中
 */
const isRowSelected = (tabId: string, rowIndex: number): boolean => {
  const selectedRows = openTableSelectedRows.value[tabId] || [];
  return selectedRows.includes(rowIndex);
};

/**
 * 处理单元格单击编辑（打开表）
 * @param scope 作用域对象（包含 row 和 $index）
 * @param tabId 标签页ID
 * @param colKey 列键名
 */
const handleCellClick = async (scope: any, tabId: string, colKey: string) => {
  // 保存原始值（用于撤销编辑）
  const key = `${tabId}-${scope.$index}-${colKey}`;
  editingOriginalValue.value[key] = scope.row[colKey];

  // 进入编辑模式
  currentEditingCell.value[tabId] = {
    rowIndex: scope.$index,
    colKey,
  };

  // 等待DOM更新后聚焦输入框
  await nextTick();
  const cellContent = document.querySelector(
    `[data-row-index="${scope.$index}"][data-col-index] .cell-input`
  ) as HTMLElement;
  if (cellContent) {
    const input = cellContent.querySelector("input") as HTMLInputElement;
    if (input) {
      input.focus();
      input.select(); // 选中所有文本
    }
  }
};

/**
 * 处理表格行双击事件（打开行信息弹窗）
 * @param row 行数据
 * @param tabId 标签页ID
 * @param tableType 表格类型（open: 打开表, query: 查询结果表）
 */
const handleRowDoubleClick = (row: any, tabId: string, tableType: "open" | "query") => {
  // 获取列信息以便更好地展示
  let columns: any[] = [];

  if (tableType === "open") {
    // 打开表的列信息
    columns = getExcelColumns(tabId);
  }

  // 构建展示数据，使用列名作为标签
  const displayData: Record<string, any> = {};
  const primaryKeys = new Set<string>(); // 存储主键字段名

  if (columns.length > 0) {
    // 如果有列信息，使用列名作为标签，列属性作为键获取值
    columns.forEach((col) => {
      const propKey = col.prop || col.name;
      const label = col.name || propKey;
      const value = row[propKey];
      displayData[label] = value !== null && value !== undefined ? value : "-";
      // 如果是主键，记录到主键集合中
      if (col.isKey) {
        primaryKeys.add(label);
      }
    });
  } else {
    // 如果列信息为空，直接使用原始数据的键值对
    Object.keys(row).forEach((key) => {
      const value = row[key];
      displayData[key] = value !== null && value !== undefined ? value : "-";
    });
  }

  currentRowData.value = displayData;
  currentRowPrimaryKeys.value = primaryKeys;
  rowInfoDialogVisible.value = true;
};

/**
 * 处理查看实时数据（缓存库）
 * @param row 行数据
 * @param rowIndex 行索引
 * @param column 列信息
 */
const handleViewRealtimeData = (row: any, rowIndex: number, column: any) => {
  // 获取 dataId（从列信息中获取）
  const dataId = column?.cdbDataId;
  // 设置弹窗类型为 Redis
  dataViewDialogType.value = "redis";
  dataViewRedisParams.value = {
    dataId,
    deviceId: selectedDevice.value ? String(selectedDevice.value) : undefined,
    keyName: "",
    columnName: column.name || column.prop,
    rowData: row,
    cdbKeyPattern: column.cdbKeyPattern,
  };

  dataViewDialogVisible.value = true;
};

/**
 * 处理查看历史数据（时序数据库）
 * @param row 行数据
 * @param rowIndex 行索引
 * @param column 列信息
 * @param tabId 标签页ID
 */
const handleViewHistoryData = (row: any, rowIndex: number, column: any, tabId: string) => {
  console.log("查看历史数据，行数据：", row, "列信息：", column, "tabId：", tabId);
  // 获取 dataId
  const dataId = column?.tsdbDataId;
  // 构建过滤字符串：字段名=字段值（与 Redis 的 keyPattern 格式一致）
  const columnName = column.name || column.prop;
  const columnValue = row[columnName] || row[column.prop];
  const filterStr =
    columnName && columnValue !== undefined && columnValue !== null
      ? `${column.tsdbFieldName || columnName}='${columnValue}'`
      : undefined;

  // 时序数据库（历史数据也是时序数据库，只是时间范围不同）
  dataViewDialogType.value = "tsdb";
  dataViewTsdbParams.value = {
    dataId,
    columnName,
    rowData: row,
    deviceId: selectedDevice.value ? String(selectedDevice.value) : undefined,
    // 如果有 dateRange 值，传递作为默认值
    defaultDateRange: dateRange.value ? (dateRange.value as [Date, Date]) : undefined,
    // 传递过滤字符串
    filterStr,
  };

  dataViewDialogVisible.value = true;
};

/**
 * 处理表头双击事件（打开表头信息弹窗）
 * @param column 列信息
 * @param tabId 标签页ID
 * @param tableType 表格类型（open: 打开表, query: 查询结果表）
 */
const handleHeaderDoubleClick = (column: any, tabId: string, tableType: "open" | "query") => {
  const headerData: Record<string, any> = {
    name: column.name || "-",
    prop: column.prop || column.name || "-",
    type: column.type || "-",
    description: column.description || "-",
  };

  // 对于打开表，尝试从 openTableHeaderMap 获取更详细的字段信息
  if (tableType === "open") {
    const fields = openTableHeaderMap.value[tabId];
    if (fields && Array.isArray(fields)) {
      const field = fields.find(
        (f: TableField) => f.name === column.prop || f.name === column.name
      );
      if (field) {
        // 合并详细字段信息
        headerData.name = field.name || headerData.name;
        headerData.prop = field.name || headerData.prop;
        headerData.description = field.description || headerData.description;
        headerData.isKey = field.isKey || false;
        headerData.isNullable = field.isNullable !== undefined ? field.isNullable : true;
        headerData.isTag = field.isTag || false;
        headerData.length = field.length || undefined;
        headerData.dataType =
          field.dataType !== undefined ? getFieldTypeName(field.dataType) : undefined;
        // 如果类型为空，使用 dataType
        if (!headerData.type && headerData.dataType) {
          headerData.type = field.length
            ? `${headerData.dataType}(${field.length})`
            : headerData.dataType;
        }
      } else {
        // 如果没有找到详细字段信息，使用列信息中的属性
        headerData.isKey = column.isKey || false;
        headerData.isNullable = column.isNullable !== undefined ? column.isNullable : true;
        headerData.isTag = column.isTag || false;
      }
    } else {
      // 如果没有字段信息，使用列信息中的属性
      headerData.isKey = column.isKey || false;
      headerData.isNullable = column.isNullable !== undefined ? column.isNullable : true;
      headerData.isTag = column.isTag || false;
    }
  }

  currentHeaderData.value = headerData;
  headerInfoDialogVisible.value = true;
};

/**
 * 获取表名显示（别名不存在时不显示括号）
 * @param tab 标签页数据（包含 name 和 alias）
 * @returns 显示的表名
 */
const getTableDisplayName = (tab: { name?: string; alias?: string }) => {
  if (!tab.alias || tab.alias.trim() === "") {
    return tab.name || "";
  }
  return `${tab.name}(${tab.alias})`;
};

/**
 * 清空时间范围的本地存储
 */
const clearDateRangeStorage = () => {
  try {
    const storageKey = getDateRangeStorageKey();
    localStorage.removeItem(storageKey);
  } catch (error) {
    console.error("清除 localStorage 时间范围失败:", error);
  }
};

/**
 * 浏览器关闭/刷新前清理时间范围缓存
 */
const handleBeforeUnload = () => {
  clearDateRangeStorage();
};

// ==================== 生命周期钩子 ====================
/**
 * 监听 tab 切换，重新计算表格高度
 */
watch(
  () => activeTabId.value,
  () => {
    calculateTableHeight();
  }
);

/**
 * 组件挂载时的初始化操作
 */
onMounted(async () => {
  // 监听窗口大小变化
  window.addEventListener("resize", handleResize);
  // 监听浏览器关闭/刷新
  window.addEventListener("beforeunload", handleBeforeUnload);
  // 从 localStorage 读取时间范围（如果没有则不设置默认值）
  await nextTick(() => {
    const savedDateRange = loadDateRangeFromStorage();
    if (savedDateRange) {
      dateRange.value = savedDateRange;
      handleDateRangeChange(savedDateRange);
    }
  });

  // 加载租户选项
  await loadTenantOptions();
  // 初始计算表格高度（使用 nextTick 确保 DOM 已渲染）
  await nextTick(() => {
    calculateTableHeight();
  });
});

/**
 * 组件卸载时的清理操作
 */
onUnmounted(() => {
  window.removeEventListener("resize", handleResize);
  window.removeEventListener("beforeunload", handleBeforeUnload);
  // 清空 localStorage 中的时间范围 key
  clearDateRangeStorage();
});
</script>

<style scoped lang="scss">
@use "./index" as *;
</style>
