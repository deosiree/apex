<template>
  <div class="app-container">
    <el-card shadow="hover" class="data-table h-full bottom-container">
      <div class="data-table__toolbar">
        <div class="data-table__toolbar--actions">告警配置</div>
        <div class="data-table__toolbar--tools">
          <!-- 操作按钮区域 - 完整的查询表单 -->
          <div class="action-buttons">
            <div class="search-fields">
              <el-input
                v-model="queryParams.keyword"
                placeholder="请输入关键字查询"
                maxlength="64"
                clearable
                class="search-select"
                @keyup.enter="handleQuery"
                @clear="handleQuery"
              />
              <!-- 告警等级下拉框 -->
              <el-select
                v-model="queryParams.levels"
                filterable
                collapse-tags
                multiple
                placeholder="请选择告警等级"
                clearable
                class="search-select"
                @change="handleQuery"
                @clear="handleQuery"
              >
                <el-option
                  v-for="item in alarmLevels"
                  :key="item.id"
                  :label="item.levelName"
                  :value="item.id"
                />
              </el-select>
            </div>
            <el-button icon="search" size="small" plain type="primary" @click="handleQuery">
              搜索
            </el-button>
            <el-button
              size="small"
              icon="plus"
              plain
              type="primary"
              @click="dialogRef.open('add', null, 'toolbar')"
            >
              新增
            </el-button>
            <el-button
              icon="delete"
              size="small"
              type="danger"
              plain
              :disabled="!selectedRows.length"
              @click="handleBatchDelete"
            >
              删除
            </el-button>
          </div>
        </div>
      </div>
      <div class="table-wrapper">
        <el-table
          ref="tableRef"
          v-loading="loading"
          :data="tableData"
          row-key="id"
          :border="true"
          style="max-height: 100%"
          class="data-table__content w-full"
          :tooltip-options="{ popperClass: 'custom-tooltip-max-width' }"
          @selection-change="handleSelectionChange"
          @select="handleSelect"
          @select-all="handleSelectAll"
        >
          <el-table-column type="selection" width="50" />
          <el-table-column prop="name" label="名称" />
          <el-table-column prop="code" label="编码" />
          <el-table-column prop="description" label="描述" show-overflow-tooltip />
          <el-table-column prop="level" label="告警等级" width="100" :align="'center'">
            <template #default="{ row }">
              <el-tag v-if="!row.isGroup" :type="getLevelTagType(row.level)">
                {{ getLevelName(row.level) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="230">
            <template #default="{ row }">
              <el-button
                link
                type="primary"
                size="small"
                icon="edit"
                @click="dialogRef.open('edit', row, 'table')"
              >
                编辑
              </el-button>

              <el-button
                v-if="row.isGroup"
                link
                type="primary"
                size="small"
                icon="plus"
                @click="dialogRef.open('add', row, 'table')"
              >
                添加告警项
              </el-button>

              <el-button v-else link type="primary" size="small" @click="handleViewSubscribe(row)">
                <div class="i-svg:look-detail w-[12px] h-[12px]" style="margin-right: 4px"></div>
                订阅查看
              </el-button>

              <el-tooltip
                :disabled="!(row.isGroup && row.children?.length > 0)"
                content="请先删除该组下的所有告警项"
                placement="top"
              >
                <span class="ml-12px">
                  <el-button
                    link
                    type="danger"
                    size="small"
                    icon="delete"
                    :disabled="row.isGroup && row.children?.length > 0"
                    @click="handleDelete(row)"
                  >
                    删除
                  </el-button>
                </span>
              </el-tooltip>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <!-- 分页组件 -->
      <Pagination
        v-model:total="total"
        v-model:page="queryParams.page"
        v-model:limit="queryParams.pageSize"
        @pagination="fetchData"
      />
    </el-card>
    <AlarmFormDialog
      ref="dialogRef"
      :alarm-levels="alarmLevels"
      :alarm-groups="alarmGroups"
      @refresh="handleRefreshAll"
    />
    <SubscribeViewDialog ref="subscribeRef" />
  </div>
</template>
<script setup lang="ts">
import AlarmAPI from "@/api/system/alarm.api";
import { useAlarmDict } from "@/composables/useAlarmDict";
import { showNotification } from "@/utils/notification";
const { alarmLevels, alarmGroups, loadDictData, getLevelName, getLevelTagType } = useAlarmDict();
interface QueryParams {
  tenantId?: number;
  groupId?: number;
  groupCode: string;
  groupName: string;
  keyword: string;
  alarmName: string;
  levels: string[];
  page: 1;
  pageSize: 10;
}
const dialogRef = ref();
const queryParams = reactive<QueryParams>({
  groupCode: "",
  groupName: "",
  keyword: "",
  alarmName: "",
  levels: [],
  page: 1,
  pageSize: 10,
});
const loading = ref(false);
const total = ref(0);
const tableData = ref([]);
const tableRef = ref();
const selectedRows = ref<any[]>([]);
let isManualSelection = false; // 标记是否手动操作
const handleSelect = (selection: any[], row: any) => {
  if (isManualSelection) return;
  isManualSelection = true;
  try {
    // 判断当前行是 被勾选 还是 被取消勾选
    const isSelected = selection.some((item) => item.id === row.id);
    if (row.isGroup) {
      // --- 场景：点击的是告警组 ---
      if (isSelected) {
        // 勾选父组：添加父组和所有子项
        addToSelection(row);
        if (row.children && row.children.length > 0) {
          row.children.forEach((child: any) => {
            addToSelection(child);
          });
        }
      } else {
        // 取消父组：移除父组和所有子项
        removeFromSelection(row);
        if (row.children && row.children.length > 0) {
          row.children.forEach((child: any) => {
            removeFromSelection(child);
          });
        }
      }
    } else {
      // --- 场景：点击的是告警项 ---
      if (isSelected) {
        // 勾选子项：添加子项，并检查是否需要勾选父组
        addToSelection(row);
        // checkAndSelectParent(row.groupId);
      } else {
        // 取消子项：移除子项，并取消父组勾选
        removeFromSelection(row);
        const parentGroup = tableData.value.find((g: any) => g.rawId === row.groupId);
        if (parentGroup && isRowSelected(parentGroup)) {
          removeFromSelection(parentGroup);
        }
      }
    }

    // 更新表格的选中状态
    updateTableSelection();
  } finally {
    setTimeout(() => {
      isManualSelection = false;
    }, 0);
  }
};
const handleSelectAll = (selection: any[]) => {
  if (isManualSelection) return;
  isManualSelection = true;
  try {
    const isAllSelected = selection.length > 0;
    if (isAllSelected) {
      // 全选：添加所有行
      selectedRows.value = [];
      tableData.value.forEach((group: any) => {
        addToSelection(group);
        if (group.children && group.children.length > 0) {
          group.children.forEach((child: any) => {
            addToSelection(child);
          });
        }
      });
    } else {
      // 取消全选：清空所有
      selectedRows.value = [];
    }
    // 更新表格的选中状态
    updateTableSelection();
  } finally {
    setTimeout(() => {
      isManualSelection = false;
    }, 0);
  }
};

// 暂勿删
// const checkAndSelectParent = (groupId: number) => {
//   const parentGroup = tableData.value.find((g: any) => g.rawId === groupId);
//   if (!parentGroup || !(parentGroup as any).children) return;

//   // 检查：该组下是否所有子项都被选中
//   const allChildrenSelected = (parentGroup as any).children.every((child: any) =>
//     isRowSelected(child)
//   );

//   if (allChildrenSelected && !isRowSelected(parentGroup)) {
//     addToSelection(parentGroup);
//     updateTableSelection();
//   }
// };
/**
 * 所有的变更最终都会汇总到这里，用于给删除按钮判断 disabled
 */
const handleSelectionChange = (selection: any[]) => {
  if (!isManualSelection) {
    selectedRows.value = selection;
  }
};
/**
 * 将行添加到选中列表（去重）
 */
const addToSelection = (row: any) => {
  if (!isRowSelected(row)) {
    selectedRows.value.push(row);
  }
};

/**
 * 从选中列表中移除行
 */
const removeFromSelection = (row: any) => {
  const index = selectedRows.value.findIndex((item) => item.id === row.id);
  if (index > -1) {
    selectedRows.value.splice(index, 1);
  }
};

/**
 * 检查行是否已被选中
 */
const isRowSelected = (row: any) => {
  return selectedRows.value.some((item) => item.id === row.id);
};

/**
 * 更新表格的选中状态
 */
const updateTableSelection = () => {
  // 清空表格当前选中状态
  tableRef.value.clearSelection();

  // 重新设置选中状态
  selectedRows.value.forEach((row) => {
    tableRef.value.toggleRowSelection(row, true);
  });
};
const handleQuery = () => {
  queryParams.page = 1;
  fetchData();
};
// 单个删除逻辑
const handleDelete = (row: any) => {
  const typeText = row.isGroup ? "告警组" : "告警项";
  if (row.isGroup && row.children && row.children.length > 0) {
    ElMessageBox.alert(
      `告警组【${row.name}】下仍有 ${row.children.length} 个告警项，请先删除或迁移所有告警项后再删除该组。`,
      "无法删除",
      { type: "warning", buttonSize: "small" }
    );
    return;
  }
  ElMessageBox.confirm(`确认删除${typeText}：【${row.name}】?`, "警告", {
    type: "warning",
    buttonSize: "small",
  })
    .then(async () => {
      try {
        loading.value = true;
        if (row.isGroup) {
          await AlarmAPI.deleteGroupAndItem({ groupIDs: [row.rawId], itemIDs: [] });
        } else {
          await AlarmAPI.deleteGroupAndItem({ groupIDs: [], itemIDs: [row.rawId] });
        }
        showNotification("删除成功", { type: "success" });
        handleRefreshAll();
      } catch {
        return;
      } finally {
        loading.value = false;
      }
    })
    .catch(() => {});
};

const handleBatchDelete = () => {
  if (selectedRows.value.length === 0) return;
  // 过滤出选中的 组ID 和 项ID
  const groupIDs = selectedRows.value.filter((r) => r.isGroup).map((r) => r.rawId);
  const itemIDs = selectedRows.value.filter((r) => !r.isGroup).map((r) => r.rawId);
  ElMessageBox.confirm(
    `确认删除选中的 ${groupIDs.length} 个告警组和 ${itemIDs.length} 个告警项吗?`,
    "批量删除确认",
    { type: "warning", buttonSize: "small" }
  )
    .then(async () => {
      try {
        loading.value = true;
        await AlarmAPI.deleteGroupAndItem({
          groupIDs, // 对应后端参数
          itemIDs,
        });

        showNotification("批量删除成功", { type: "success" });
        handleRefreshAll();
      } catch {
        return;
      } finally {
        loading.value = false;
      }
    })
    .catch(() => {});
};
/**
 * 核心：定义全局刷新方法
 * 无论增、删、改，提交成功后都调用此方法
 */
const handleRefreshAll = async () => {
  await loadDictData();
  fetchData();
};
const fetchData = async () => {
  loading.value = true;
  try {
    const res = await AlarmAPI.list(queryParams);
    tableData.value = res.list.map((item: any) => {
      return {
        // 使用 group 的 ID 作为标识
        id: `g-${item.group.id}`,
        // 映射显示字段，这里将 groupName 映射到表格的某个列
        name: item.group.groupName,
        code: item.group.groupCode,
        description: item.group.description,
        enable: item.group.enable,
        isGroup: true,
        rawId: item.group.id, // 原始ID用于编辑
        // 将 items 映射为 children 字段
        children:
          item.items && item.items.length > 0
            ? item.items.map((sub: any) => ({
                ...sub,
                rawId: sub.id,
                groupId: item.group.id, // 子项保留所属父组ID用于回显
                name: sub.alarmName, // 映射到统一的显示字段
                code: sub.alarmCode,
                level: sub.defaultLevel,
                isGroup: false,
              }))
            : [],
      };
    });
    total.value = parseInt(res.total);
  } catch {
    return;
  } finally {
    loading.value = false;
  }
};
/*************************** 订阅查看 start ***************************/
const subscribeRef = ref();
const handleViewSubscribe = (row: any) => {
  // 传递行数据，以及等级的显示名称和样式类型
  subscribeRef.value.open(row, {
    name: getLevelName(row.level),
    type: getLevelTagType(row.level),
  });
};
/*************************** 订阅查看 end ***************************/
onMounted(async () => {
  handleRefreshAll();
});
</script>
<style scoped lang="scss">
.search-container {
  padding-bottom: 16px;
  margin-bottom: 16px;
}
.action-buttons {
  display: flex;
  align-items: center;
}
.search-fields {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: flex-end;
  margin-right: 12px;
}
.search-select {
  width: 160px;
}
.search-input {
  width: 200px;
  min-width: 150px;
}
.app-container {
  display: flex;
  flex-direction: column;
  height: 100%;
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
  .table-wrapper {
    display: flex;
    flex: 1;
    flex-direction: column;
    height: calc(100% - 86px);
  }
}
</style>
