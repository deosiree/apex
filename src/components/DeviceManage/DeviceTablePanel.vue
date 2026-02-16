<template>
  <el-card class="bg-white bottom-container data-table" shadow="hover">
    <div class="data-table__toolbar">
      <div class="data-table__toolbar--actions">
        <div class="deviceList">设备列表</div>
      </div>
      <div class="data-table__toolbar--tools">
        <div class="search-fields">
          <div class="device-status">
            <el-select
              v-model="queryParams.status"
              clearable
              multiple
              collapse-tags
              collapse-tags-tooltip
              placeholder="请选择设备状态"
            >
              <el-option
                v-for="(item, i) in DEVICE_STATUS_CONFIG"
                :key="i"
                :label="item.label"
                :value="i"
              />
            </el-select>
          </div>
          <el-input
            v-model="queryParams.keyword"
            placeholder="可通过设备名称/设备ID/机器码/设备描述进行查询"
            class="search-input mr-12px"
            maxlength="256"
            style="width: 330px"
            clearable
          />
        </div>
        <div class="action-buttons">
          <el-button type="primary" icon="search" plain size="small" @click="handleSearch">
            搜索
          </el-button>
          <!-- 角色设备配置场景仅展示筛选和选择功能，其它管理操作暂不开放 -->
          <ColumnFilter v-model="selectedColumns" :columns="tableColumns" />
        </div>
      </div>
    </div>
    <div class="table-wrapper">
      <el-table
        v-loading="loading"
        :data="pagedDeviceList"
        :row-key="(row) => row.id"
        highlight-current-row
        stripe
        :border="true"
        class="data-table__content deviceManage"
        style="max-height: 100%"
        @selection-change="handleSelectionChange"
        @sort-change="handleSortChange"
      >
        <template v-for="column in visibleColumns" :key="column.prop">
          <el-table-column
            v-if="column.prop === 'selection'"
            type="selection"
            width="55"
            :align="'center'"
          />
          <el-table-column
            v-else-if="column.prop === 'deviceName'"
            label="设备名称"
            prop="deviceName"
            sortable="custom"
          />
          <el-table-column
            v-else-if="column.prop === 'deviceKey'"
            :label="column.label"
            prop="deviceKey"
          />
          <el-table-column
            v-else-if="column.prop === 'machineCode'"
            :label="column.label"
            prop="machineCode"
            show-overflow-tooltip
          />
          <el-table-column
            v-else-if="column.prop === 'deviceDesc'"
            prop="deviceDesc"
            min-width="150"
            label="设备描述"
          />
          <el-table-column
            v-else-if="column.prop === 'deviceTypeName'"
            :label="column.label"
            prop="deviceTypeName"
          >
            <template #default="{ row }">
              {{ row.deviceTypeName + (row.version ? `（版本:${row.version}）` : "") }}
            </template>
          </el-table-column>
          <el-table-column
            v-else-if="column.prop === 'tenantName'"
            :label="column.label"
            prop="tenantName"
          />
          <el-table-column
            v-else-if="column.prop === 'status'"
            :label="column.label"
            prop="status"
            width="120"
            sortable="custom"
          >
            <template #default="{ row }">
              <el-tag
                v-if="DEVICE_STATUS_CONFIG[row.status]"
                :type="DEVICE_STATUS_CONFIG[row.status].type"
                size="small"
              >
                {{ DEVICE_STATUS_CONFIG[row.status].label }}
              </el-tag>
              <el-tag v-else type="info" size="small">未知状态</el-tag>
            </template>
          </el-table-column>
          <el-table-column
            v-else-if="column.prop === 'createTime'"
            :label="column.label"
            prop="createTime"
            sortable="custom"
            width="160"
          >
            <template #default="{ row }">
              <span v-if="row.createTime">{{ row.createTime }}</span>
              <span v-else class="no-data-tag">-</span>
            </template>
          </el-table-column>
          <el-table-column
            v-else-if="column.prop === 'lastOnlineTime'"
            :label="column.label"
            prop="lastOnlineTime"
            width="160"
          >
            <template #default="{ row }">
              <span v-if="row.lastOnlineTime">{{ row.lastOnlineTime }}</span>
              <span v-else class="no-data-tag">-</span>
            </template>
          </el-table-column>
          <el-table-column v-else-if="column.prop === 'address'" label="地区" prop="address" />
        </template>
      </el-table>
    </div>
    <Pagination
      v-if="total > 0"
      v-model:total="total"
      v-model:page="queryParams.page"
      v-model:limit="queryParams.pageSize"
      @pagination="handlePageChange"
    />
  </el-card>
</template>

<script setup lang="ts">
// @ts-nocheck
// NOTE: 由于部分工具链对 .vue 默认导出类型解析有限，这里使用 ts-ignore 避免类型检查误报。

// @ts-ignore
import ColumnFilter from "@/components/ColumnFilter/ColumnFilter.vue";

// @ts-ignore
import Pagination from "@/components/Pagination/index.vue";
import { DEVICE_STATUS_CONFIG } from "@/api/device/device.api";

interface DeviceItem {
  id: number;
  deviceName: string;
  deviceKey: string;
  machineCode: string;
  deviceDesc: string;
  deviceTypeName: string;
  version?: string;
  tenantName: string;
  status: number;
  createTime: string;
  lastOnlineTime?: string;
  address: string;
}

interface QueryParams {
  page: number;
  pageSize: number;
  keyword: string;
  status: number[];
  sortKey: string;
  sortOrder: "" | "asc" | "desc";
}

const props = defineProps<{
  /** 选中的设备 ID 列表，用于角色设备配置场景 */
  selectedIds?: number[];
}>();

const emit = defineEmits<{
  (e: "update:selectedIds", value: number[]): void;
}>();

const loading = ref(false);

const queryParams = reactive<QueryParams>({
  page: 1,
  pageSize: 10,
  keyword: "",
  status: [],
  sortKey: "",
  sortOrder: "",
});

const allDeviceList = ref<DeviceItem[]>(createMockDevices());

const selectedIds = ref<number[]>(props.selectedIds || []);

const tableColumns = ref([
  { prop: "selection", label: "选择", required: true },
  { prop: "deviceName", label: "设备名称", visible: true },
  { prop: "deviceKey", label: "设备ID", visible: true },
  { prop: "machineCode", label: "机器码", visible: false },
  { prop: "deviceDesc", label: "设备描述", visible: true },
  { prop: "deviceTypeName", label: "设备型号", visible: true },
  { prop: "tenantName", label: "租户名", visible: true },
  { prop: "status", label: "设备状态", visible: true },
  { prop: "createTime", label: "创建时间", visible: true },
  { prop: "lastOnlineTime", label: "最后心跳时间", visible: false },
  { prop: "address", label: "地区", visible: false },
]);

const selectedColumns = ref<string[]>([]);

const visibleColumns = computed(() => {
  return tableColumns.value.filter(
    (column) => selectedColumns.value.includes(column.prop) || column.required
  );
});

const filteredDeviceList = computed(() => {
  let list = [...allDeviceList.value];

  if (queryParams.status.length) {
    const set = new Set(queryParams.status);
    list = list.filter((item) => set.has(item.status));
  }

  if (queryParams.keyword.trim()) {
    const kw = queryParams.keyword.trim().toLowerCase();
    list = list.filter((item) => {
      return (
        item.deviceName.toLowerCase().includes(kw) ||
        item.deviceKey.toLowerCase().includes(kw) ||
        item.machineCode.toLowerCase().includes(kw) ||
        (item.deviceDesc || "").toLowerCase().includes(kw)
      );
    });
  }

  if (queryParams.sortKey && queryParams.sortOrder) {
    const key = queryParams.sortKey as keyof DeviceItem;
    const factor = queryParams.sortOrder === "asc" ? 1 : -1;
    list = list.slice().sort((a, b) => {
      const av = a[key];
      const bv = b[key];
      if (av === bv) return 0;
      if (av == null) return -1 * factor;
      if (bv == null) return 1 * factor;
      if (typeof av === "number" && typeof bv === "number") {
        return (av - bv) * factor;
      }
      return String(av).localeCompare(String(bv)) * factor;
    });
  }

  return list;
});

const total = computed(() => filteredDeviceList.value.length);

const pagedDeviceList = computed<DeviceItem[]>(() => {
  const start = (queryParams.page - 1) * queryParams.pageSize;
  const end = start + queryParams.pageSize;
  const list = filteredDeviceList.value;
  return list.slice(start, end);
});

watch(
  () => props.selectedIds,
  (val) => {
    if (val) {
      selectedIds.value = [...val];
    }
  }
);

watch(
  selectedIds,
  (val) => {
    emit("update:selectedIds", val);
  },
  { deep: true }
);

const handleSelectionChange = (selection: DeviceItem[]) => {
  selectedIds.value = selection.map((item) => item.id);
};

const handleSortChange = ({ prop, order }: { prop: string; order: string }) => {
  queryParams.sortKey = order ? prop : "";
  queryParams.sortOrder = order === "ascending" ? "asc" : order === "descending" ? "desc" : "";
};

const handleSearch = () => {
  queryParams.page = 1;
};

const handlePageChange = () => {
  // 这里无需额外逻辑，分页参数已通过 v-model 双向绑定
};

const initSelectedColumns = () => {
  const storageKey = "device_table_panel_columns";
  const savedColumns = localStorage.getItem(storageKey);

  if (savedColumns) {
    selectedColumns.value = JSON.parse(savedColumns);
  } else {
    selectedColumns.value = tableColumns.value
      .filter((column) => !column.required && column.visible !== false)
      .map((column) => column.prop);
  }
};

watch(
  selectedColumns,
  (newVal) => {
    const storageKey = "device_table_panel_columns";
    localStorage.setItem(storageKey, JSON.stringify(newVal));
  },
  { deep: true }
);

onMounted(() => {
  initSelectedColumns();
});

function createMockDevices(): DeviceItem[] {
  const types = [
    { name: "配电终端", versions: ["v1.0.0", "v1.1.0"] },
    { name: "站端网关", versions: ["v2.0.0", "v2.1.3"] },
    { name: "采集终端", versions: ["v1.5.3"] },
  ];
  const tenants = ["南区运维中心", "北区运维中心", "测试租户A", "未分配"];
  const addresses = [
    "江苏省-南京市-鼓楼区",
    "江苏省-苏州市-吴中区",
    "广东省-深圳市-南山区",
    "广东省-广州市-天河区",
    "浙江省-杭州市-西湖区",
  ];

  const list: DeviceItem[] = [];
  const now = Date.now();

  for (let i = 1; i <= 30; i++) {
    const type = types[i % types.length];
    const version = type.versions[i % type.versions.length];
    const status = i <= 10 ? 0 : i <= 25 ? 1 : 2;
    const createdAt = new Date(now - i * 86400000);
    const lastOnline =
      status === 1
        ? new Date(now - (i % 5) * 3600000).toISOString().slice(0, 19).replace("T", " ")
        : "";

    list.push({
      id: i,
      deviceName: `测试设备-${i}`,
      deviceKey: `SY_DEV_${String(i).padStart(4, "0")}`,
      machineCode: `MC-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
      deviceDesc: i % 3 === 0 ? `这是第 ${i} 台模拟设备，用于角色设备配置原型` : "",
      deviceTypeName: type.name,
      version,
      tenantName: tenants[i % tenants.length],
      status,
      createTime: createdAt.toISOString().slice(0, 19).replace("T", " "),
      lastOnlineTime: lastOnline || "",
      address: addresses[i % addresses.length],
    });
  }

  return list;
}
</script>

<style scoped lang="scss">
.bottom-container {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  :deep(.el-card__body) {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
  }
}

.data-table__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
}

.data-table__toolbar--tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}

.search-fields {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  .device-status {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 250px;
    font-size: 14px;
  }
}

.search-input {
  width: 220px;
  min-width: 160px;
}

.action-buttons {
  display: flex;
  align-items: center;
}

.table-wrapper {
  display: flex;
  flex: 1;
  flex-direction: column;
  height: calc(100% - 85px);
}
</style>
