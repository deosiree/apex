<template>
  <el-dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    width="70%"
    draggable
    append-to-body
    :close-on-click-modal="false"
    class="min-width-dialog"
    @close="handleClose"
  >
    <!-- 时序数据库：显示时间选择器和表格 -->
    <div v-if="dataType === 'tsdb'" class="tsdb-view">
      <div class="query-conditions">
        <el-form :model="queryForm">
          <el-form-item label="时间范围">
            <el-date-picker
              v-model="dateRange"
              type="datetimerange"
              range-separator="至"
              start-placeholder="开始时间"
              end-placeholder="结束时间"
              format="YYYY-MM-DD HH:mm:ss"
              style="max-width: 400px"
              @change="handleDateRangeChange"
            />
          </el-form-item>
          <el-form-item>
            <el-button
              type="primary"
              plain
              size="small"
              @click="() => handleQueryTsdb(1, tsdbPagination.pageSize)"
            >
              查询
            </el-button>
          </el-form-item>
        </el-form>
      </div>
      <div class="table-wrapper">
        <el-table
          v-loading="loading"
          :data="tsdbTableData"
          border
          style="width: 100%"
          max-height="500"
        >
          <el-table-column
            v-for="column in tsdbColumns"
            :key="column.prop"
            :prop="column.prop"
            :label="column.label"
            :fixed="column.fixed || false"
            min-width="150"
          />
        </el-table>
        <!-- 分页组件 -->
        <div class="table-pagination">
          <Pagination
            v-if="tsdbPagination.total > 0"
            v-model:total="tsdbPagination.total"
            v-model:page="tsdbPagination.page"
            v-model:limit="tsdbPagination.pageSize"
            :page-sizes="[10, 20, 50, 100]"
            @pagination="handleTsdbPaginationChange"
          />
        </div>
      </div>
    </div>

    <!-- 缓存库：显示 Redis 数据 -->
    <div v-else-if="dataType === 'redis'" class="redis-view">
      <Split style="width: 100%; height: 100%" class="flex" :gutter-size="10">
        <SplitArea :size="20" :min-size="280" min-w="280px">
          <!-- 左侧树形结构 -->
          <DataTree
            ref="dataTreeRef"
            :tree-data="redisTreeData"
            :selected-node="selectedTreeNode"
            :tree-props="treeProps"
            :get-node-icon="getNodeIcon"
            :get-display-name="getDisplayName"
            :filter-node="filterNode"
            @node-click="handleTreeNodeClick"
          />
        </SplitArea>
        <SplitArea :size="80">
          <!-- 右侧 Redis 数据内容 -->
          <RedisDataView
            :redis-data="redisDataAsTabItem"
            @refresh="handleRefreshRedisData"
            @copy-key="handleCopyKey"
            @copy-value="handleCopyValue"
          />
        </SplitArea>
      </Split>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="handleClose">关 闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, nextTick } from "vue";
import DeviceAPI from "@/api/device/device.api";
import { showNotification } from "@/utils/notification";
import Pagination from "@/components/Pagination/index.vue";
import DataTree from "./DataTree.vue";
import RedisDataView from "./RedisDataView.vue";
import type { TreeNode, TabItem } from "../types";

interface Props {
  visible: boolean;
  dataType: "tsdb" | "redis"; // 数据类型：时序数据库或缓存库
  // 时序数据库参数
  tsdbParams?: {
    dataId: string;
    deviceId?: string; // 设备ID
    columnName?: string; // 列名（从表格单元格获取）
    rowData?: any; // 行数据
    defaultDateRange?: [Date, Date] | null; // 默认时间范围
    filterStr?: string; // 过滤字符串，格式：字段名=字段值
  };
  // 缓存库参数
  redisParams?: {
    dataId: string;
    deviceId?: string; // 设备ID，用于获取树数据
    keyName: string; // Redis key
    columnName?: string; // 列名（从表格单元格获取）
    rowData?: any; // 行数据
    cdbKeyPattern?: string; // 缓存库 key 模式
  };
  //openTableHeaderMap 存的是表头的map
  openTableHeaderMap?: any;
}

interface TableColumn {
  prop: string;
  label: string;
  fixed?: boolean;
}

interface RedisData {
  tabType: "string" | "hash" | "zset" | "list" | "set";
  stringKey: string;
  stringValue?: string;
  listItems?: Array<{
    id: string;
    value: string;
    key?: string;
    score?: number;
  }>;
  ttl: number | string;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  "update:visible": [value: boolean];
}>();

const dialogVisible = computed({
  get: () => props.visible,
  set: (value) => emit("update:visible", value),
});

const dialogTitle = computed(() => {
  if (props.dataType === "tsdb") {
    return "查看历史数据";
  } else {
    return "查看实时数据";
  }
});

const loading = ref(false);

// 时序数据库相关
const dateRange = ref<any>(null);
const queryForm = reactive({
  startTime: "",
  endTime: "",
});

const tsdbTableData = ref<any[]>([]);
const tsdbColumns = ref<TableColumn[]>([]);
// 时序数据库分页信息
const tsdbPagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0,
});

// 缓存库相关
const redisData = ref<RedisData>({
  tabType: "string",
  stringKey: "",
  stringValue: "",
  listItems: [],
  ttl: -1,
});

// 将 RedisData 转换为 TabItem 类型，供 RedisDataView 组件使用
const redisDataAsTabItem = computed<TabItem>(() => {
  return {
    id: redisData.value.stringKey || "",
    name: redisData.value.stringKey || "",
    type: redisData.value.tabType,
    tabType: redisData.value.tabType,
    stringKey: redisData.value.stringKey,
    stringValue: redisData.value.stringValue,
    listItems: redisData.value.listItems,
    ttl: redisData.value.ttl,
  };
});

// 缓存库树相关
const redisTreeData = ref<TreeNode[]>([]);
const selectedTreeNode = ref<TreeNode | null>(null);
const dataTreeRef = ref<InstanceType<typeof DataTree>>();

// 树形组件属性
const treeProps = {
  children: "children",
  label: "name",
};

// 获取节点图标
const getNodeIcon = (data: TreeNode) => {
  const iconMap: Record<string, string> = {
    表: "table",
    数据库: "tenant-bind-source",
    模式: "schema",
    字段: "table-fields",
    缓存数据库: "redis",
    关系数据库: "postgres",
    时序数据库: "influxdb",
    string: "common-s-filled",
    zset: "common-z-filled",
    set: "common-e-filled",
    list: "common-l-filled",
    hash: "common-h-filled",
  };
  return iconMap[data.typeName || data.type] || "directory";
};

// 获取节点显示名称
const getDisplayName = (node: TreeNode) => {
  if (node?.typeName && node?.keyName) {
    return node.keyName;
  }
  const name = (node?.name || "").trim();
  if (node.description) {
    return `${name} (${node.description})`;
  }
  return name;
};

// 树节点过滤方法
const filterNode = (value: string, data: TreeNode) => {
  if (!value) return true;
  const keyword = value.toLowerCase().trim();
  if (!keyword) return true;

  const nodeName = (data.name || "").toLowerCase();
  const keyName = (data.keyName || "").toLowerCase();
  const description = (data.description || "").toLowerCase();

  return nodeName.includes(keyword) || keyName.includes(keyword) || description.includes(keyword);
};

// 监听弹窗打开，初始化数据
watch(
  () => props.visible,
  async (visible) => {
    if (visible) {
      if (props.dataType === "tsdb") {
        // 初始化时间选择器 - 优先使用 localStorage 中保存的时间范围
        let initialDateRange: [Date, Date] | null = null;
        // 1. 优先从 localStorage 读取上次选择的时间范围
        const savedDateRange = loadDateRangeFromStorage();
        if (savedDateRange) {
          initialDateRange = savedDateRange;
        }
        // 2. 如果没有保存的时间范围，使用传入的默认时间范围
        else if (props.tsdbParams?.defaultDateRange) {
          initialDateRange = props.tsdbParams.defaultDateRange;
        }
        // 3. 如果都没有，使用默认最近1小时
        else {
          const now = new Date();
          const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
          initialDateRange = [oneHourAgo, now];
        }

        // 设置时间范围并触发变化处理
        dateRange.value = initialDateRange;
        handleDateRangeChange(initialDateRange);

        // 自动查询
        await nextTick(() => {
          handleQueryTsdb();
        });
      } else if (props.dataType === "redis" && props.redisParams) {
        // 先加载树数据
        await handleLoadRedisTree();
      }
    } else {
      // 关闭时清空数据
      dateRange.value = null;
      queryForm.startTime = "";
      queryForm.endTime = "";
      tsdbTableData.value = [];
      tsdbColumns.value = [];
      tsdbPagination.page = 1;
      tsdbPagination.pageSize = 10;
      tsdbPagination.total = 0;
      redisTreeData.value = [];
      selectedTreeNode.value = null;
      redisData.value = {
        tabType: "string",
        stringKey: "",
        stringValue: "",
        listItems: [],
        ttl: -1,
      };
      // 清空树组件的搜索输入框
      if (dataTreeRef.value) {
        dataTreeRef.value.clearSearch();
      }
    }
  }
);

// 获取时间范围的 localStorage key
// 使用固定的 key，覆盖保存时间范围
const getDateRangeStorageKey = () => {
  return "tsdb_date_range";
};

// 保存时间范围到 localStorage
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

// 从 localStorage 读取时间范围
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

// 时间范围变化处理
function handleDateRangeChange(value: any) {
  if (value && Array.isArray(value) && value.length === 2) {
    // 保存时间范围到 localStorage
    saveDateRangeToStorage(value);
    // 将时间转换为 ISO 8601 格式
    const start = new Date(value[0]).toISOString();
    const end = new Date(value[1]).toISOString();
    queryForm.startTime = start;
    queryForm.endTime = end;
  } else {
    queryForm.startTime = "";
    queryForm.endTime = "";
  }
}

// 查询时序数据库数据
const handleQueryTsdb = async (page?: number, pageSize?: number) => {
  if (!props.tsdbParams) return;

  if (!queryForm.startTime || !queryForm.endTime) {
    showNotification("请选择起始时间和结束时间", { type: "warning" });
    return;
  }

  // 如果传入了分页参数，使用传入的参数；否则使用当前分页状态
  const currentPage = page !== undefined ? page : tsdbPagination.page;
  const currentPageSize = pageSize !== undefined ? pageSize : tsdbPagination.pageSize;

  // 更新分页状态
  tsdbPagination.page = currentPage;
  tsdbPagination.pageSize = currentPageSize;

  // 第一页时 returnTotal 为 true，后续为 false
  const returnTotal = currentPage === 1;

  loading.value = true;
  try {
    const response = await DeviceAPI.getTsdbData({
      dataId: props.tsdbParams.dataId,
      deviceId: props.tsdbParams?.deviceId || "",
      startTime: queryForm.startTime,
      endTime: queryForm.endTime,
      page: currentPage,
      pageSize: currentPageSize,
      returnTotal,
      filterStr: props.tsdbParams?.filterStr || "",
    });

    if (response?.datas && Array.isArray(response.datas) && response.datas.length > 0) {
      // 展平数据：合并 fieldsMap、tagsMap 和 timestamp
      tsdbTableData.value = response.datas.map((item: any) => {
        return {
          timestamp: item.timestamp,
          ...item?.fieldsMap,
          ...item?.tagsMap,
        };
      });

      // 使用 openTableHeaderMap 中的表头配置，确保 timestamp 作为第一列
      const headerMap = props.openTableHeaderMap?.[props.tsdbParams.dataId];
      if (headerMap && Array.isArray(headerMap)) {
        // 构建表头配置，timestamp 固定为第一列
        tsdbColumns.value = [
          { prop: "timestamp", label: "timestamp", fixed: true },
          ...headerMap.map((header: any) => ({
            prop: header.key || header.name,
            label: header.label || header.name || header.key,
            fixed: header.fixed || false,
          })),
        ];
      } else {
        // 如果没有表头配置，从数据中提取列，确保 timestamp 为第一列
        const firstRow = tsdbTableData.value[0];
        if (firstRow) {
          const otherColumns = Object.keys(firstRow).filter((key) => key !== "timestamp");
          tsdbColumns.value = [
            { prop: "timestamp", label: "timestamp", fixed: true },
            ...otherColumns.map((key) => ({
              prop: key,
              label: key,
              fixed: false,
            })),
          ];
        } else {
          tsdbColumns.value = [];
        }
      }
      // 只有在返回总数时才更新，否则保持之前的总数
      if (returnTotal && response.total !== undefined) {
        tsdbPagination.total = response.total;
      }
    } else {
      tsdbTableData.value = [];
      tsdbColumns.value = [];
      if (returnTotal) {
        tsdbPagination.total = 0;
      }
    }
  } catch (error: any) {
    console.error("查询时序数据失败:", error);
  } finally {
    loading.value = false;
  }
};

// 处理时序数据库分页变化
const handleTsdbPaginationChange = (pagination: { page: number; limit: number }) => {
  handleQueryTsdb(pagination.page, pagination.limit);
};

// 加载缓存库树数据
const handleLoadRedisTree = async () => {
  //没有deviceId 或者外面没有传过来值
  if (!props.redisParams || !props.redisParams.deviceId) {
    return;
  }

  loading.value = true;
  try {
    // 获取缓存库树数据
    const treeHuancun = await DeviceAPI.getCdbData({
      deviceId: String(props.redisParams.deviceId),
      data_id: String(props.redisParams.dataId),
      keyPattern: props?.redisParams?.cdbKeyPattern,
      rdbFieldValue: props?.redisParams?.rowData[props?.redisParams?.columnName || ""],
    });

    // 递归处理节点，将节点的 keyInfos 转换为树节点
    const processNode = (node: any, parentId: string, index: number = 0): TreeNode[] => {
      const nodeName = node.name || "";
      const children = node.children || [];
      const keyInfos = node.keyInfos || [];

      // 将 keyInfos 转换为树节点
      const keyInfoNodes: TreeNode[] = keyInfos
        .filter((keyInfo: any) => keyInfo.name || keyInfo.keyName)
        .map((keyInfo: any, keyIndex: number) => ({
          id: `keyInfo_${node.id || parentId}_${keyIndex}`,
          name: keyInfo.name || keyInfo.keyName || "",
          keyName: keyInfo.keyName,
          type: "keyInfo",
          typeName: keyInfo.typeName,
          description: "",
        }));

      // 递归处理 children
      const processedChildren: TreeNode[] = [];
      children.forEach((child: any, childIndex: number) => {
        const childResults = processNode(child, node.id || parentId, childIndex);
        processedChildren.push(...childResults);
      });

      // 如果节点 name 为空，直接返回其子节点
      if (!nodeName) {
        return [...processedChildren, ...keyInfoNodes];
      }

      // 创建节点
      const processedNode: TreeNode = {
        id: node.id || `node_${parentId}_${index}`,
        name: nodeName,
        type: node.type || "",
        description: node.description || "",
      };

      if (processedChildren.length > 0 || keyInfoNodes.length > 0) {
        processedNode.children = [...processedChildren, ...keyInfoNodes];
      }

      return [processedNode];
    };

    // 处理 keyTree 结构
    const keyTreeData = treeHuancun?.keyTree || treeHuancun;
    if (keyTreeData) {
      const children = keyTreeData.children || [];
      const keyInfos = keyTreeData.keyInfos || [];

      // 将 keyInfos 转换为树节点
      const keyInfoNodes: TreeNode[] = keyInfos
        .filter((keyInfo: any) => keyInfo.name || keyInfo.keyName)
        .map((keyInfo: any, keyIndex: number) => ({
          id: `keyInfo_${props.redisParams!.dataId}_${keyIndex}`,
          name: keyInfo.name || keyInfo.keyName || "",
          keyName: keyInfo.keyName,
          type: "keyInfo",
          typeName: keyInfo.typeName,
          description: "",
        }));

      // 递归处理 children
      const processedChildren: TreeNode[] = [];
      children.forEach((child: any, childIndex: number) => {
        const childResults = processNode(child, props.redisParams!.dataId, childIndex);
        processedChildren.push(...childResults);
      });

      // 构建根节点
      const rootNode: TreeNode = {
        id: props.redisParams.dataId,
        name: keyTreeData.name || "缓存库",
        type: "缓存数据库",
        description: "",
        children: [...processedChildren, ...keyInfoNodes],
      };

      redisTreeData.value = [rootNode];

      // 默认选中第一个叶子节点（keyInfo 类型）
      await nextTick(() => {
        // 递归查找第一个 keyInfo 节点（叶子节点）
        const findFirstKeyInfoNode = (nodes: TreeNode[]): TreeNode | null => {
          for (const node of nodes) {
            // 如果当前节点是 keyInfo 类型（叶子节点），直接返回
            if (node.type === "keyInfo" && node.keyName) {
              return node;
            }
            // 如果有子节点，递归查找
            if (node.children && node.children.length > 0) {
              const found = findFirstKeyInfoNode(node.children);
              if (found) {
                return found;
              }
            }
          }
          return null;
        };

        // 从 redisTreeData 中查找第一个 keyInfo 节点
        if (redisTreeData.value && redisTreeData.value.length > 0) {
          const firstKeyInfoNode = findFirstKeyInfoNode(redisTreeData.value);
          if (firstKeyInfoNode) {
            // 自动点击第一个 keyInfo 节点
            handleTreeNodeClick(firstKeyInfoNode);
          }
        }
      });
    }
  } catch (error: any) {
    console.error("获取缓存库树数据失败:", error);
  } finally {
    loading.value = false;
  }
};

// 处理树节点点击
const handleTreeNodeClick = async (data: TreeNode) => {
  if (!data.keyName) return;

  selectedTreeNode.value = data;
  await handleLoadRedisData(data.keyName);
};

// 加载缓存库数据
const handleLoadRedisData = async (keyName?: string) => {
  if (!props.redisParams) return;
  const targetKeyName = keyName;
  if (!targetKeyName) return;

  loading.value = true;
  try {
    const res = await DeviceAPI.getRedisKeyValue({
      keyNames: [targetKeyName],
      dataId: props.redisParams.dataId,
    });

    const { valueMap } = res;

    if (valueMap && targetKeyName && valueMap[targetKeyName]) {
      const valueData = valueMap[targetKeyName];
      const ttl = valueData.ttl || -1;

      // 判断数据类型
      if (valueData.stringValue) {
        // String 类型
        redisData.value = {
          tabType: "string",
          stringKey: targetKeyName,
          stringValue: valueData.stringValue.value || "",
          ttl,
        };
      } else if (valueData.listValue) {
        // List 类型
        const listItems =
          valueData.listValue.values?.map((value: any, index: number) => ({
            id: `list_${index}`,
            value: String(value),
          })) || [];
        redisData.value = {
          tabType: "list",
          stringKey: targetKeyName,
          listItems,
          ttl,
        };
      } else if (valueData.setValue) {
        // Set 类型
        const listItems =
          valueData.setValue.members?.map((member: any, index: number) => ({
            id: `set_${index}`,
            value: String(member),
          })) || [];
        redisData.value = {
          tabType: "set",
          stringKey: targetKeyName,
          listItems,
          ttl,
        };
      } else if (valueData.zsetValue) {
        // ZSet 类型
        const listItems =
          valueData.zsetValue.items?.map((item: any, index: number) => ({
            id: `zset_${index}`,
            value: item.member || "",
            score: item.score,
          })) || [];
        redisData.value = {
          tabType: "zset",
          stringKey: targetKeyName,
          listItems,
          ttl,
        };
      } else if (valueData.hashValue) {
        // Hash 类型
        const kv = valueData.hashValue.kv || {};
        const listItems = Object.entries(kv).map(([key, value], index) => ({
          id: `hash_${index}`,
          value: String(value),
          key: String(key),
        }));
        redisData.value = {
          tabType: "hash",
          stringKey: targetKeyName,
          listItems,
          ttl,
        };
      } else {
        showNotification("未知的 Redis 数据类型", { type: "warning" });
      }
    } else {
      showNotification("未找到对应的 Redis 数据", { type: "warning" });
    }
  } catch (error: any) {
    console.error("获取缓存数据失败:", error);
  } finally {
    loading.value = false;
  }
};

// 刷新缓存数据
const handleRefreshRedisData = () => {
  // 使用当前 redisData 的 stringKey 刷新数据
  if (redisData.value.stringKey) {
    handleLoadRedisData(redisData.value.stringKey);
  }
};

// 复制 key
const handleCopyKey = () => {
  const key = redisData.value.stringKey;
  if (key) {
    navigator.clipboard.writeText(key).then(() => {
      showNotification("Key 已复制到剪贴板", { type: "success" });
    });
  }
};

// 复制 value
const handleCopyValue = () => {
  const value = redisData.value.stringValue;
  if (value) {
    navigator.clipboard.writeText(value).then(() => {
      showNotification("Value 已复制到剪贴板", { type: "success" });
    });
  }
};

// 关闭弹窗
const handleClose = () => {
  dialogVisible.value = false;
};
</script>

<style lang="scss" scoped>
.tsdb-view {
  .query-conditions {
    display: flex;
    justify-content: flex-end;

    :deep(.el-form) {
      display: flex;
      gap: 12px;
      align-items: center;
      justify-content: flex-end;
      width: 100%;
    }

    :deep(.el-form-item) {
      margin-right: 0;
      margin-bottom: 12px;
    }
  }

  // 表格表头样式
  :deep(.el-table) {
    .el-table__header {
      th {
        padding: 8px 0 !important;
        font-size: 16px;
        font-weight: 580;
        color: #131313;
        background-color: #fafafa;
      }
    }
  }
}

.redis-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 500px;
  .topInput {
    :deep(.el-input__wrapper) {
      padding-left: 1px;
    }
  }

  :deep(.split-pane) {
    height: 100%;
  }

  :deep(.split-pane-wrapper) {
    height: 100%;
  }

  .string-editor-wrapper {
    .topInput {
      display: flex;
      gap: 8px;
      align-items: center;
      margin-bottom: 16px;
    }

    .string-tab-label {
      padding: 0 8px;
      font-size: 12px;
      color: #369fff;
      background-color: #c9eeff;
      border-radius: 2px;
    }

    .string-editor-field {
      .string-value-wrapper {
        position: relative;

        .string-editor-textarea {
          width: 100%;
        }

        .copy-value-btn {
          position: absolute;
          top: 8px;
          right: 8px;
        }
      }
    }
  }

  .listOrOther-editor-wrapper {
    .string-tab-label {
      padding: 0 8px;
      font-size: 12px;
      color: white;
      background: var(--el-color-primary);
      border-radius: 2px;
    }

    .list-editor-field {
      margin-top: 16px;
    }
  }
}

.dialog-footer {
  text-align: right;
}
</style>
