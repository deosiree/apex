<template>
  <div class="database-manager app-container">
    <!-- 主内容区域 -->
    <div class="main-content">
      <Split style="width: 100%" class="flex">
        <SplitArea :size="25" :min-size="280" min-w="280px">
          <!-- 左侧连接树 -->
          <div class="sidebar h-full">
            <div class="connection-tree">
              <!-- 树形组件头部 -->
              <div class="tree-header">
                <!-- 搜索框 -->
                <div class="search-container-1 flex">
                  <el-input
                    v-model="treeSearchKeyword"
                    placeholder="输入关键字进行过滤"
                    size="small"
                    clearable
                    @input="handleTreeSearch"
                  >
                    <template #prefix>
                      <el-icon><Search /></el-icon>
                    </template>
                  </el-input>
                  <div class="tree-actions flex">
                    <el-button
                      type="default"
                      size="small"
                      title="全部展开"
                      @click="handleExpandAll"
                    >
                      <div class="i-svg:unfold"></div>
                    </el-button>
                    <el-button
                      type="default"
                      size="small"
                      title="全部收起"
                      @click="handleCollapseAll"
                    >
                      <div class="i-svg:fold"></div>
                    </el-button>
                    <el-button type="default" size="small" title="刷新" @click="getTreeData">
                      <el-icon><Refresh /></el-icon>
                    </el-button>
                  </div>
                </div>
              </div>

              <el-tree
                ref="treeRef"
                :data="connectionData"
                :props="treeProps"
                node-key="id"
                :expand-on-click-node="false"
                :default-expand-all="true"
                :filter-node-method="filterNode"
                @node-click="handleNodeClick"
              >
                <template #default="{ data }">
                  <div class="tree-node" :class="{ active: selectedNode?.id === data.id }">
                    <div class="node-content">
                      <div
                        :class="`i-svg:${getNodeIcon(data)} mr-5px`"
                        style="width: 18px; height: 18px"
                      />
                      <span class="node-label">{{ data.name }}</span>
                      <!-- 数据库类型标签 - 只在 instance 类型时显示 -->
                      <el-tag
                        v-if="data.type === 'instance'"
                        type="primary"
                        size="small"
                        class="ml-8px"
                      >
                        {{ data.instanceType === "HISDB" ? "历史库" : "关系库" }}
                      </el-tag>
                    </div>
                    <div class="node-actions">
                      <!-- 使用配置对象动态渲染按钮 -->
                      <template v-for="(button, index) in getNodeActions(data)" :key="index">
                        <el-button link @click.stop="button.handler(data)">
                          <el-icon><component :is="button.icon" /></el-icon>
                        </el-button>
                      </template>
                    </div>
                  </div>
                </template>
              </el-tree>
            </div>
          </div>
        </SplitArea>
        <SplitArea :size="75">
          <!-- 右侧内容区域 -->
          <div class="content-area h-full">
            <!-- 表格编辑区域 -->
            <div v-if="currentTable" class="table-editor">
              <!-- 视图切换按钮 -->
              <div class="view-switch">
                <div class="view-switch-left">
                  <!-- 表名显示区域 -->
                  <div class="table-header">
                    <div class="table-name-display">
                      {{ currentTable.name }}
                      <el-button
                        link
                        size="small"
                        class="close-button"
                        title="关闭表格"
                        @click="handleCloseTable"
                      >
                        <el-icon><Close /></el-icon>
                      </el-button>
                    </div>
                  </div>
                </div>
                <div class="view-switch-right" style="display: none">
                  <el-button-group>
                    <el-button
                      :type="!isDataView ? 'primary' : 'default'"
                      size="small"
                      @click="switchToFieldDesign"
                    >
                      设计表
                    </el-button>
                    <el-button
                      :type="isDataView ? 'primary' : 'default'"
                      size="small"
                      style="display: none"
                      @click="switchToDataView"
                    >
                      查看数据
                    </el-button>
                  </el-button-group>
                </div>
              </div>
              <!-- 有数据或字段设计模式时显示表格 -->
              <div class="table-container">
                <div class="button-wrapper">
                  <template v-if="!isDataView">
                    <el-button type="default" size="small" @click="handleSave">
                      <el-icon class="mr-5px"><Check /></el-icon>
                      保存
                    </el-button>
                    <el-button type="default" size="small" @click="handleAddField">
                      <el-icon class="mr-5px"><Plus /></el-icon>
                      添加字段
                    </el-button>
                    <el-button
                      type="default"
                      size="small"
                      :disabled="!canInsertField"
                      @click="handleInsertField"
                    >
                      <el-icon class="mr-5px"><Plus /></el-icon>
                      插入字段
                    </el-button>
                    <el-button
                      type="default"
                      size="small"
                      :disabled="!canDeleteField"
                      @click="handleDeleteField"
                    >
                      <el-icon class="mr-5px"><Delete /></el-icon>
                      删除字段
                    </el-button>
                    <el-button
                      type="default"
                      size="small"
                      :disabled="!canMoveUp"
                      @click="handleMoveUp"
                    >
                      <el-icon class="mr-5px"><ArrowUp /></el-icon>
                      上移
                    </el-button>
                    <el-button
                      type="default"
                      size="small"
                      :disabled="!canMoveDown"
                      @click="handleMoveDown"
                    >
                      <el-icon class="mr-5px"><ArrowDown /></el-icon>
                      下移
                    </el-button>
                  </template>
                  <template v-if="isDataView">
                    <el-button type="default" @click="handleAddRow">
                      <el-icon class="mr-5px"><Plus /></el-icon>
                      添加行
                    </el-button>
                    <el-button type="default" @click="handleDeleteRow">
                      <el-icon class="mr-5px"><Delete /></el-icon>
                      删除行
                    </el-button>
                    <el-button type="default" @click="handleSaveData">
                      <el-icon class="mr-5px"><Check /></el-icon>
                      保存
                    </el-button>
                  </template>
                </div>
                <el-table
                  ref="xGrid"
                  :key="tableKey"
                  :data="gridOptions.data"
                  :height="400"
                  style="flex: 1"
                  border
                  stripe
                  @selection-change="handleTableEvents.selectionChange"
                  @cell-contextmenu="handleCellContextMenu"
                >
                  <!-- 选择列 -->
                  <el-table-column type="selection" width="55" />
                  <!-- 动态生成列 -->
                  <el-table-column
                    v-for="column in gridOptions.columns"
                    :key="column.field"
                    :prop="column.field"
                    :label="column.title"
                    :width="column.width"
                  >
                    <template #default="scope">
                      <!-- 是否为空列 - 使用 checkbox -->
                      <el-checkbox
                        v-if="column.field === 'isNullable'"
                        v-model="scope.row.isNullable"
                        @change="
                          handleFieldEdit(
                            scope.row,
                            column.field,
                            scope.row[column.field as string]
                          )
                        "
                      />
                      <!-- 是否主键列 - 使用 checkbox -->
                      <el-checkbox
                        v-else-if="column.field === 'isKey'"
                        v-model="scope.row.isKey"
                        @change="
                          handleFieldEdit(
                            scope.row,
                            column.field,
                            scope.row[column.field as string]
                          )
                        "
                      />
                      <!-- 字段设计模式 - 可编辑 -->
                      <template v-else-if="!isDataView && column.editRender">
                        <el-input
                          v-if="column.editRender.name === 'input'"
                          v-model="scope.row[column.field]"
                          size="small"
                          @blur="handleFieldEdit(scope.row, column.field, scope.row[column.field])"
                        />
                        <el-select
                          v-else-if="column.editRender.name === 'select'"
                          v-model="scope.row[column.field]"
                          size="small"
                          @change="
                            handleFieldEdit(scope.row, column.field, scope.row[column.field])
                          "
                        >
                          <el-option
                            v-for="option in column.editRender.options"
                            :key="option.value"
                            :label="option.label"
                            :value="option.value"
                          />
                        </el-select>
                        <span v-else>{{ formatCellValue(scope.row[column.field], column) }}</span>
                      </template>

                      <!-- 数据查看模式 - 可编辑 -->
                      <template v-else-if="isDataView && column.editRender">
                        <el-input
                          v-if="column.editRender.name === 'input'"
                          v-model="scope.row[column.field]"
                          size="small"
                          @blur="handleDataEdit(scope.row, column.field, scope.row[column.field])"
                        />
                        <el-select
                          v-else-if="column.editRender.name === 'select'"
                          v-model="scope.row[column.field]"
                          size="small"
                          @change="handleDataEdit(scope.row, column.field, scope.row[column.field])"
                        >
                          <el-option
                            v-for="option in column.editRender.options"
                            :key="option.value"
                            :label="option.label"
                            :value="option.value"
                          />
                        </el-select>
                        <span v-else>{{ formatCellValue(scope.row[column.field], column) }}</span>
                      </template>
                      <!-- 默认显示 -->
                      <template v-else>
                        {{ formatCellValue(scope.row[column.field], column) }}
                      </template>
                    </template>
                  </el-table-column>
                </el-table>
              </div>
            </div>

            <!-- 空状态 -->
            <div v-if="!currentTable" class="empty-state">
              <el-empty description="请选择左侧的树节点进行编辑" />
            </div>
          </div>
        </SplitArea>
      </Split>
    </div>
  </div>

  <!-- 表格右键菜单 -->
  <div
    v-show="tableContextMenuVisible"
    class="table-context-menu"
    :style="{ left: tableContextMenuPosition.x + 'px', top: tableContextMenuPosition.y + 'px' }"
    @click.stop
  >
    <div class="context-menu-item" @click="handleCopyCell">
      <el-icon><DocumentCopy /></el-icon>
      复制
    </div>
    <div class="context-menu-item" @click="handlePasteCell">
      <el-icon><DocumentAdd /></el-icon>
      粘贴
    </div>
    <div class="context-menu-item" @click="handleCopyRow">
      <el-icon><DocumentCopy /></el-icon>
      复制行
    </div>
    <div class="context-menu-item" @click="handlePasteRow">
      <el-icon><DocumentAdd /></el-icon>
      粘贴行
    </div>
  </div>

  <NewInstanceDialog
    v-model:visible="newInstanceDialogVisible"
    :database-options="initialDatabaseOptions"
    @confirm="handleNewConnectionConfirm"
    @cancel="handleNewConnectionCancel"
  />

  <NewDatabaseDialog
    v-model:visible="newDatabaseDialogVisible"
    @confirm="handleNewDatabaseConfirm"
    @cancel="handleNewDatabaseCancel"
  />

  <NewSchemaDialog
    v-model:visible="newSchemaDialogVisible"
    :database-name="currentDatabaseForSchema?.name"
    @confirm="handleNewSchemaConfirm"
    @cancel="handleNewSchemaCancel"
  />
  <NewTableDialog
    v-model:visible="newTableDialogVisible"
    :database-name="currentDatabaseForTable?.name"
    :parent-type="currentDatabaseForTable?.type === 'schema' ? 'schema' : 'database'"
    @confirm="handleNewTableConfirm"
    @cancel="handleNewTableCancel"
  />
  <EditNodeDialog
    v-model:visible="editNodeDialogVisible"
    :node="currentNodeForEdit"
    @confirm="handleEditConfirm"
    @cancel="handleEditCancel"
  />
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import { ElMessage, ElMessageBox, ElNotification } from "element-plus";
import {
  Check,
  Plus,
  Delete,
  ArrowUp,
  ArrowDown,
  DocumentCopy,
  DocumentAdd,
  Search,
  Close,
} from "@element-plus/icons-vue";
import {
  NewInstanceDialog,
  NewDatabaseDialog,
  NewSchemaDialog,
  NewTableDialog,
  EditNodeDialog,
} from "./components";
import DataManageAPI from "@/api/dataManage/dataManage.api";
import dataManageApi from "@/api/dataManage/dataManage.api";
import { DATA_TYPE_OPTIONS } from "@/constants";

// 类型定义
interface TableField {
  id: string | number;
  name: string;
  type: string;
  length: string | number;
  isKey: boolean;
  isNullable: boolean;
  description: string;
}

// API返回的字段数据结构
// interface ApiField {
//   id: string;
//   name?: string;
//   type: number;
//   length: number;
//   isKey?: boolean;
//   isNullable?: boolean;
//   description?: string;
// }

interface TreeNode {
  id: string;
  name: string;
  type: string;
  instanceType?: string;
  description: string;
  children?: TreeNode[];
}

/** 当前选中的树节点 */
const selectedNode = ref<TreeNode | null>(null);

/** 当前正在编辑的表格节点 */
const currentTable = ref<TreeNode | null>(null);

/** 控制显示模式：true为数据查看，false为字段设计 */
const isDataView = ref(false);

// 表格右键菜单相关
/** 表格右键菜单是否可见 */
const tableContextMenuVisible = ref(false);

/** 表格右键菜单位置坐标 */
const tableContextMenuPosition = ref({ x: 0, y: 0 });

/** 当前右键点击的单元格信息 */
const currentContextCell = ref<{ row: any; column: any; cell: any } | null>(null);

/** 剪贴板数据，用于复制粘贴功能 */
const clipboardData = ref<{
  type: "cell" | "row";
  data: any;
  field?: string;
} | null>(null);

/** 新建连接对话框是否可见 */
const newInstanceDialogVisible = ref(false);

/** 新建数据库对话框是否可见 */
const newDatabaseDialogVisible = ref(false);

/** 新建模式对话框是否可见 */
const newSchemaDialogVisible = ref(false);

/** 新建表对话框是否可见 */
const newTableDialogVisible = ref(false);

/** 编辑节点对话框是否可见 */
const editNodeDialogVisible = ref(false);

// 树形组件相关变量
/** 树形组件的引用 */
const treeRef = ref();

/** 树形搜索关键字 */
const treeSearchKeyword = ref("");

// 节点引用变量 - 用于记录当前操作的上下文
/** 当前要添加数据库的实例节点 */
const currentInstanceForDatabase = ref<TreeNode | null>(null);

/** 当前要添加模式的数据库节点 */
const currentDatabaseForSchema = ref<TreeNode | null>(null);

/** 当前要添加表的数据库节点 */
const currentDatabaseForTable = ref<TreeNode | null>(null);

/** 当前要编辑的节点 */
const currentNodeForEdit = ref<TreeNode | null>(null);

// 数据存储
/** 为每个表格维护独立的字段数据映射表 */
const tableFieldsMap = ref<Record<string, TableField[]>>({});

/** 为每个表格维护独立的数据映射表 */
const tableDataMap = ref<Record<string, any[]>>({});

/** 连接树数据 */
const connectionData = ref<TreeNode[]>([]);

/** 初始数据库类型选项 */
const initialDatabaseOptions = [
  { label: "关系库", value: "1" },
  { label: "历史库", value: "2" },
];

/** 树形组件的属性配置 */
const treeProps = {
  children: "children",
  label: "name",
};

/** 表格配置选项，包含列定义和数据 */
const gridOptions = computed(() => {
  if (!currentTable.value) {
    return { columns: [], data: [] };
  }

  const fields = tableFieldsMap.value[currentTable.value.id] || [];
  const columns = generateFieldColumns(fields);
  const data = tableDataMap.value[currentTable.value.id] || [];

  return { columns, data };
});

/** 表格事件处理器集合 */
const handleTableEvents = {
  /**
   * 表格多选勾选变更时同步选中行
   * @param selection 当前选中行数组
   */
  selectionChange: (selection: any[]) => {
    selectedRows.value = Array.isArray(selection) ? selection : [];
  },
};

// 获取当前表格的字段数据
const currentTableFields = computed(() => {
  if (!currentTable.value) return [];
  return tableFieldsMap.value[currentTable.value.id] || [];
});

// 获取当前表格的数据
const currentTableData = computed(() => {
  if (!currentTable.value) return [];
  return tableDataMap.value[currentTable.value.id] || [];
});

const xGrid = ref<any>();

// 生成数据类型选项
const generateDataTypeOptions = () => {
  return DATA_TYPE_OPTIONS;
};

// 生成字段设计模式的列配置
const generateFieldColumns = () => {
  // 基础列配置
  const baseColumns = [
    {
      field: "name",
      title: "名称",
      width: 200,
      editRender: { name: "input" },
    },
    {
      field: "type",
      title: "类型",
      width: 150,
      editRender: {
        name: "select",
        options: generateDataTypeOptions(),
        immediate: true,
        autofocus: true,
      },
    },
    {
      field: "description",
      title: "字段描述",
      width: 200,
      editRender: { name: "input" },
    },
  ];

  // 关系库表特有的列配置
  const rdbSpecificColumns = [
    {
      field: "length",
      title: "长度",
      width: 100,
      editRender: { name: "input" },
    },
    {
      field: "isNullable",
      title: "是否为空",
      width: 100,
    },
    {
      field: "isKey",
      title: "是否主键",
      width: 100,
    },
  ];

  // 检查是否为关系库表
  const isRDBTable = currentTable.value?.id?.startsWith("RDB");

  // 构建最终列配置
  const columns: any = [...baseColumns];

  if (isRDBTable) {
    columns.push(...rdbSpecificColumns);
  }

  return columns;
};

/**
 * 根据节点类型获取对应的操作按钮配置
 * @param node 树节点
 * @returns 操作按钮数组
 */
function getNodeActions(node: any) {
  const actionMap = {
    connections: [
      { icon: "Plus", handler: handleAddConnection },
      { icon: "Delete", handler: handleDeleteConnections },
    ],

    instance: [
      { icon: "Plus", handler: handleAddDatabaseToInstance },
      { icon: "Delete", handler: handleDeleteInstance },
      { icon: "Edit", handler: handleEditInstance },
    ],
    database: [
      { icon: "Plus", handler: handleAddToDatabaseNode },
      { icon: "Delete", handler: handleDeleteDatabase },
      { icon: "Edit", handler: handleEditDatabase },
    ],
    schema: [
      { icon: "Plus", handler: handleAddTableToSchema },
      { icon: "Delete", handler: handleDeleteSchema },
      { icon: "Edit", handler: handleEditSchema },
    ],
    table: [
      { icon: "Delete", handler: handleDeleteTable },
      { icon: "Edit", handler: handleEditTable },
    ],
  };
  return actionMap[node.type as keyof typeof actionMap] || [];
}

/**
 * 切换到字段设计模式
 */
const switchToFieldDesign = () => {
  isDataView.value = false;
};

/**
 * 切换到数据查看模式
 */
const switchToDataView = () => {
  isDataView.value = true;
};

/**
 * 处理树节点点击事件
 * @param data 被点击的树节点
 */
const handleNodeClick = async (data: TreeNode) => {
  try {
    selectedNode.value = data;

    if (data.type === "table") {
      // 左键点击表格节点查看数据
      currentTable.value = data;
      isDataView.value = false;

      try {
        const res = await DataManageAPI.getFieldsById({ id: data.id });
        if (res && res.fields?.fields && res.fields.fields.length > 0) {
          tableFieldsMap.value[data.id] = res.fields.fields;
          tableDataMap.value[data.id] = res.fields.fields;
        }
      } catch (error) {
        console.error("获取字段数据失败:", error);
        // 初始化空数据
        tableFieldsMap.value[data.id] = [];
        tableDataMap.value[data.id] = [];
      }
    } else {
      ElNotification({
        title: "提示",
        message: `请点击 "${data.name}" 下的表节点来查看和编辑表结构`,
        type: "info",
      });
    }
  } catch (error) {
    console.error("处理树节点点击事件失败:", error);
    ElMessage.error("操作失败，请重试");
  }
};

/**
 * 关闭当前表格
 */
const handleCloseTable = () => {
  currentTable.value = null;
  isDataView.value = false;
};

/**
 * 删除表格
 * @param node 要删除的表格节点
 */
const handleDeleteTable = (node: TreeNode) => {
  if (node && node.type === "table") {
    ElMessageBox.confirm(`确定要删除表 "${node.name}" 吗？`, "确认删除", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
    })
      .then(async () => {
        try {
          await dataManageApi.deleteResource({ id: node.id });
          //删除的表格打开着
          if (currentTable.value && currentTable.value.id === node.id) {
            currentTable.value = null;
            isDataView.value = false;
          }
          removeTableFromTree(node);
          delete tableFieldsMap.value[node.id];
          delete tableDataMap.value[node.id];
          ElMessage.success("表删除成功");
        } catch {
          ElMessage.error("表删除失败，请重试");
        }
      })
      .catch(() => {
        // 用户取消删除
      });
  }
};

/**
 * 新建数据库确认处理
 * @param name 数据库名称
 */
const handleNewDatabaseConfirm = async (data: { databaseName: string; description: string }) => {
  if (!currentInstanceForDatabase.value) {
    ElMessage.error("实例信息丢失，请重新操作");
    return;
  }
  const parentId = currentInstanceForDatabase.value.id;

  try {
    const res = await dataManageApi.createDatabase({
      name: data.databaseName,
      description: data.description,
      parentId: currentInstanceForDatabase.value.id,
    });
    // 创建新的数据库节点
    const newDatabase: TreeNode = {
      id: res.id,
      name: data.databaseName,
      type: "database",
      description: data.description,
      children: [],
    };
    // 在树结构中查找并添加
    findAndAddToParentNode(connectionData.value, parentId, newDatabase);
    ElMessage.success("新建数据库成功");
    currentInstanceForDatabase.value = null;
    newDatabaseDialogVisible.value = false;
  } catch (error) {
    console.error("创建数据库失败:", error);
    ElMessage.error("新建数据库失败，请重试");
  }
};

/**
 * 新建数据库取消处理
 */
const handleNewDatabaseCancel = () => {
  newDatabaseDialogVisible.value = false;
  currentInstanceForDatabase.value = null;
};

/**
 * 处理数据库节点添加子项操作
 * @param node 数据库节点
 */
const handleAddToDatabaseNode = (node: TreeNode) => {
  if (node && node.type === "database") {
    // 查找父级实例，判断实例类型
    const findParentInstance = (): TreeNode | null => {
      // 遍历树结构查找父级实例
      const findInTree = (nodes: TreeNode[]): TreeNode | null => {
        for (const nodeItem of nodes) {
          if (nodeItem.type === "instance") {
            if (nodeItem.children) {
              const hasDatabase = nodeItem.children.some(
                (child) => child.id === node.id || (child.children && findInTree(child.children))
              );
              if (hasDatabase) return nodeItem;
            }
          }
          if (nodeItem.children) {
            const result = findInTree(nodeItem.children);
            if (result) return result;
          }
        }
        return null;
      };

      // 从连接数据中查找
      return findInTree(connectionData.value);
    };

    const parentInstance = findParentInstance();

    if (parentInstance && parentInstance.instanceType === "HISDB") {
      // 时序数据库：直接添加表
      handleAddTableToDatabase(node);
    } else if (parentInstance && parentInstance.instanceType === "RDB") {
      handleAddSchemaToDatabase(node);
    } else {
      // 默认按关系型数据库处理
      handleAddSchemaToDatabase(node);
    }
  } else {
    console.log("传入的节点不是数据库类型:", node);
  }
};

/**
 * 在数据库下直接添加表
 * @param node 数据库节点
 */
const handleAddTableToDatabase = (node: TreeNode) => {
  if (node && node.type === "database") {
    // 保存当前数据库引用，用于后续创建表
    currentDatabaseForTable.value = node;
    // 打开新建表对话框
    newTableDialogVisible.value = true;
  } else {
    console.log("无法打开对话框：传入的节点类型不正确:", node);
  }
};

/**
 * 在数据库下添加模式
 * @param node 数据库节点
 */
const handleAddSchemaToDatabase = (node: TreeNode) => {
  if (node && node.type === "database") {
    // 保存当前数据库引用，用于后续创建模式
    currentDatabaseForSchema.value = node;
    // 打开新建模式对话框
    newSchemaDialogVisible.value = true;
  } else {
    console.log("无法打开对话框：传入的节点类型不正确:", node);
  }
};

/**
 * 新建模式确认处理
 * @param name 模式名称
 */
const handleNewSchemaConfirm = async (data: { name: string; description: string }) => {
  if (!currentDatabaseForSchema.value) {
    ElMessage.error("数据库信息丢失，请重新操作");
    return;
  }
  const parentId = currentDatabaseForSchema.value.id;
  try {
    // 先调用API创建模式
    const res = await dataManageApi.createSchema({
      parentId,
      name: data.name,
      description: data.name,
    });

    if (!res) {
      ElMessage.error("创建模式失败，请重试");
      return;
    }

    // 创建新的模式节点
    const newSchema: TreeNode = {
      id: res.id,
      name: data.name,
      type: "schema",
      description: data.description,
      children: [],
    };

    // 在树结构中查找并添加
    findAndAddToParentNode(connectionData.value, parentId, newSchema);

    ElMessage.success("新建模式成功");
    currentDatabaseForSchema.value = null;
    newSchemaDialogVisible.value = false;
  } catch (error) {
    console.error("创建模式失败:", error);
    ElMessage.error("新建模式失败，请重试");
  }
};

/**
 * 新建模式取消处理
 */
const handleNewSchemaCancel = () => {
  newSchemaDialogVisible.value = false;
  currentDatabaseForSchema.value = null;
};

// 新建表相关函数 - 新建表要区分关系库和历史库，两者的字段是不一样的
const handleNewTableConfirm = async (data: { name: string; description: string }) => {
  if (!currentDatabaseForTable.value) {
    ElMessage.error("父节点信息丢失，请重新操作");
    return;
  }

  try {
    let newTable: TreeNode | null = null;
    const parentNode = currentDatabaseForTable.value;

    // 根据父节点类型选择对应的API创建表
    if (parentNode.type === "schema") {
      // 在模式下创建关系库表
      const res = await dataManageApi.createRDBTable({
        parentId: parentNode.id,
        name: data.name,
        description: data.description,
      });

      if (!res || !res.id) {
        ElMessage.error("创建关系库表失败，请重试");
        return;
      }

      newTable = {
        id: res.id,
        name: data.name,
        type: "table",
        description: data.description,
      };
    } else if (parentNode.type === "database") {
      // 在数据库下创建历史库表
      const res = await dataManageApi.createHisTable({
        parentId: parentNode.id,
        name: data.name,
        description: data.description,
      });

      if (!res || !res.id) {
        ElMessage.error("创建历史库表失败，请重试");
        return;
      }

      newTable = {
        id: res.id,
        name: data.name,
        type: "table",
        description: data.description,
      };
    } else {
      ElMessage.error("不支持的父节点类型，无法创建表");
      return;
    }

    // 确保newTable已成功创建
    if (!newTable) {
      ElMessage.error("创建表节点失败，请重试");
      return;
    }

    // 在树结构中查找并添加新表节点
    const addResult = findAndAddToParentNode(connectionData.value, parentNode.id, newTable);

    if (!addResult) {
      ElMessage.warning("表创建成功，但添加到树结构失败，请刷新页面查看");
    }

    // 设置当前表格为新建的表
    currentTable.value = newTable;
    isDataView.value = false;

    // 初始化新表的字段数据
    tableFieldsMap.value[newTable.id] = [];
    tableDataMap.value[newTable.id] = [];

    ElMessage.success("新建表成功，请设计表结构");

    // 清理状态并关闭对话框
    currentDatabaseForTable.value = null;
    newTableDialogVisible.value = false;
  } catch (error) {
    console.error("创建表失败:", error);
    ElMessage.error("新建表失败，请重试");
  }
};

const handleNewTableCancel = () => {
  newTableDialogVisible.value = false;
  currentDatabaseForTable.value = null;
};

// 编辑相关函数
const handleEditInstance = (node: TreeNode) => {
  currentNodeForEdit.value = node;
  editNodeDialogVisible.value = true;
};

const handleEditDatabase = (node: TreeNode) => {
  currentNodeForEdit.value = node;
  editNodeDialogVisible.value = true;
};

const handleEditSchema = (node: TreeNode) => {
  currentNodeForEdit.value = node;
  editNodeDialogVisible.value = true;
};

const handleEditTable = (node: TreeNode) => {
  currentNodeForEdit.value = node;
  editNodeDialogVisible.value = true;
};

// 编辑确认和取消处理
const handleEditConfirm = async (data: {
  name: string;
  description: string;
  instanceType?: string | number;
  type?: string;
}) => {
  if (!currentNodeForEdit.value) {
    ElMessage.error("节点信息丢失，请重新操作");
    return;
  }

  // 统一更新入口：根据类型路由到对应接口
  let updater: ((payload: any) => Promise<any>) | null = null;
  console.log(data);
  if (data.type === "instance") {
    updater = dataManageApi.updateInstance;
  } else if (data.type === "database") {
    updater = dataManageApi.updateDatabase;
  } else if (data.type === "schema") {
    updater = dataManageApi.updateSchema;
  } else if (data.type === "table") {
    // 表需要类型选择不同的更新方法
    if (currentNodeForEdit.value.id.startsWith("HISDB")) {
      updater = dataManageApi.updateHisTable; // 历史库表
    } else if (currentNodeForEdit.value.id.startsWith("RDB")) {
      updater = dataManageApi.updateRDBTable; // 关系库表
    }
  }

  if (!updater) {
    ElMessage.error("不支持的节点类型");
    return;
  }
  const nodeId = currentNodeForEdit.value.id;
  const basePayload: any = {
    name: data.name,
    description: data.description,
    id: nodeId,
  };

  // 实例需要携带数值化的 type
  if (data.type === "instance") {
    basePayload.type = data.instanceType === "HISDB" ? 2 : 1;
  }

  try {
    await updater(basePayload);
    // 前端直接更新树结构中的节点
    if (nodeId) {
      const updates: Partial<TreeNode> = {
        name: data.name,
        description: data.description,
      };

      // 如果是实例，还需要更新实例类型
      if (data.type === "instance" && data.instanceType) {
        updates.instanceType = data.instanceType === "HISDB" ? "HISDB" : "RDB";
      }
      const updateResult = findAndUpdateNode(connectionData.value, nodeId, updates);

      if (!updateResult) {
        console.warn("未找到要更新的节点，可能的原因：节点ID不匹配或树结构已变化");
      }
    }

    currentNodeForEdit.value = null;
    ElMessage.success("编辑成功");
  } catch (error) {
    console.error("更新失败:", error);
    ElMessage.error("编辑失败，请重试");
  }
};

const handleEditCancel = () => {
  editNodeDialogVisible.value = false;
  currentNodeForEdit.value = null;
};

// 模式相关操作函数
const handleAddTableToSchema = (node: TreeNode) => {
  if (node && node.type === "schema") {
    // 保存当前模式引用，用于后续创建表
    currentDatabaseForTable.value = node;
    // 打开新建表对话框
    newTableDialogVisible.value = true;
  }
};

const handleDeleteSchema = (node: TreeNode) => {
  if (node && node.type === "schema") {
    ElMessageBox.confirm(`确定要删除模式 "${node.name}" 吗？`, "确认删除", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
    })
      .then(async () => {
        try {
          await dataManageApi.deleteResource({ id: node.id });
          removeNodeFromTree(node);
          ElMessage.success("模式删除成功");
        } catch {
          ElMessage.error("模式删除失败，请重试");
        }
      })
      .catch(() => {
        // 用户取消删除
      });
  }
};

/**
 * 在实例下添加数据库
 * @param node 实例节点
 */
const handleAddDatabaseToInstance = (node: TreeNode) => {
  if (node && node.type === "instance") {
    // 保存当前实例引用，用于后续创建数据库
    currentInstanceForDatabase.value = node;
    // 打开新建数据库对话框
    newDatabaseDialogVisible.value = true;
  }
};
const handleDeleteInstance = (node: TreeNode) => {
  if (node && node.type === "instance") {
    ElMessageBox.confirm(`确定要删除实例 "${node.name}" 吗？`, "确认删除", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
    })
      .then(async () => {
        try {
          await dataManageApi.deleteResource({ id: node.id });
          removeNodeFromTree(node);
          if (treeRef.value) {
            treeRef.value.filter(treeSearchKeyword.value);
          }
          ElMessage.success("实例删除成功");
        } catch {
          ElMessage.error("实例删除失败，请重试");
        }
      })
      .catch(() => {
        // 用户取消删除
      });
  }
};

const handleDeleteDatabase = (node: TreeNode) => {
  if (node && node.type === "database") {
    ElMessageBox.confirm(`确定要删除数据库 "${node.name}" 吗？`, "确认删除", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
    })
      .then(async () => {
        try {
          await dataManageApi.deleteResource({ id: node.id });
          removeNodeFromTree(node);
          ElMessage.success("数据库删除成功");
        } catch {
          ElMessage.error("数据库删除失败，请重试");
        }
      })
      .catch(() => {
        // 用户取消删除
      });
  }
};

/**
 * 在树结构中查找指定ID的父节点，并将新节点添加到其children中
 * @param nodes 要搜索的节点数组
 * @param parentId 父节点的ID
 * @param newNode 要添加的新节点
 * @returns 是否成功添加
 */
const findAndAddToParentNode = (
  nodes: TreeNode[],
  parentId: string,
  newNode: TreeNode
): boolean => {
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].id === parentId) {
      // 找到父节点，添加新节点
      if (!nodes[i].children) {
        nodes[i].children = [];
      }
      (nodes[i].children as TreeNode[]).push(newNode);
      return true;
    }
    // 递归查找子节点
    if (nodes[i].children && Array.isArray(nodes[i].children)) {
      if (findAndAddToParentNode(nodes[i].children as TreeNode[], parentId, newNode)) {
        return true;
      }
    }
  }
  return false;
};

/**
 * 在树结构中查找并更新指定ID的节点
 * @param nodes 要搜索的节点数组
 * @param nodeId 要更新的节点ID
 * @param updates 要更新的属性
 * @returns 是否成功更新
 */
const findAndUpdateNode = (
  nodes: TreeNode[],
  nodeId: string,
  updates: Partial<TreeNode>
): boolean => {
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].id === nodeId) {
      // 找到节点，更新属性
      Object.assign(nodes[i], updates);
      return true;
    }

    // 递归查找子节点
    if (nodes[i].children && Array.isArray(nodes[i].children)) {
      const children = nodes[i].children as TreeNode[];
      console.log(`递归查找子节点，节点 ${i} 有 ${children.length} 个子节点`);
      if (findAndUpdateNode(children, nodeId, updates)) {
        return true;
      }
    }
  }
  return false;
};

/**
 * 查找指定节点的父级实例节点
 * @param node 要查找父级实例的节点
 * @returns 父级实例节点，如果没找到返回null
 */
// const findParentInstance = (node: TreeNode | null): TreeNode | null => {
//   if (!node) return null;
//
//   // 递归查找父级实例
//   const findInTree = (nodes: TreeNode[], targetId: string): TreeNode | null => {
//     for (const nodeItem of nodes) {
//       if (nodeItem.type === "instance") {
//         // 检查这个实例是否包含目标节点
//         if (nodeItem.children) {
//           const hasTarget = nodeItem.children.some(
//             (child) =>
//               child.id === targetId || (child.children && findInTree(child.children, targetId))
//           );
//           if (hasTarget) return nodeItem;
//         }
//       }
//       // 递归查找子节点
//       if (nodeItem.children) {
//         const result = findInTree(nodeItem.children, targetId);
//         if (result) return result;
//       }
//     }
//     return null;
//   };
//
//   return findInTree(connectionData.value, node.id);
// };

// 辅助函数
const removeTableFromTree = (tableNode: TreeNode) => {
  // 递归查找并删除表节点
  const removeFromChildren = (nodes: TreeNode[]): boolean => {
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i].id === tableNode.id) {
        nodes.splice(i, 1);
        return true;
      }
      if (nodes[i].children && removeFromChildren(nodes[i].children!)) {
        return true;
      }
    }
    return false;
  };

  removeFromChildren(connectionData.value);
};

const removeNodeFromTree = (node: TreeNode) => {
  // 递归查找并删除节点
  const removeFromChildren = (nodes: TreeNode[]): boolean => {
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i].id === node.id) {
        nodes.splice(i, 1);
        return true;
      }
      if (nodes[i].children && removeFromChildren(nodes[i].children!)) {
        return true;
      }
    }
    return false;
  };
  removeFromChildren(connectionData.value);
};

/**
 * 树节点过滤方法 - 使用 Element Plus 内置搜索
 * @param value 搜索关键字
 * @param data 节点数据
 * @returns 是否显示该节点
 */
const filterNode = (value: string, data: any) => {
  if (!value) return true;

  const keyword = value.toLowerCase();
  const nodeName = data.name?.toLowerCase() || "";
  const nodeDesc = data.description?.toLowerCase() || "";

  return nodeName.includes(keyword) || nodeDesc.includes(keyword);
};

/**
 * 处理树形搜索 - 触发 Element Plus 内置搜索
 */
const handleTreeSearch = () => {
  // 直接调用 el-tree 的 filter 方法
  if (treeRef.value) {
    treeRef.value.filter(treeSearchKeyword.value);
  }
};

const handleExpandAll = () => {
  if (treeRef.value) {
    expandAllNodes(treeRef.value);
  }
};

const handleCollapseAll = () => {
  if (treeRef.value) {
    collapseAllNodes(treeRef.value);
  }
};

// 展开所有节点
const expandAllNodes = (treeRef: any) => {
  const expandNode = (node: any) => {
    if (node.childNodes && node.childNodes.length > 0) {
      treeRef.store.nodesMap[node.data.id].expanded = true;
      node.childNodes.forEach(expandNode);
    }
  };

  if (treeRef.store.nodesMap) {
    Object.values(treeRef.store.nodesMap).forEach((node: any) => {
      if (node.childNodes && node.childNodes.length > 0) {
        expandNode(node);
      }
    });
  }
};

// 收起所有节点
const collapseAllNodes = (treeRef: any) => {
  if (treeRef.store.nodesMap) {
    Object.values(treeRef.store.nodesMap).forEach((node: any) => {
      if (node.childNodes && node.childNodes.length > 0) {
        node.expanded = false;
      }
    });
  }
};

const handleAddConnection = () => {
  newInstanceDialogVisible.value = true;
};

const handleDeleteConnections = () => {
  ElMessageBox.confirm("确定要删除所有实例吗？", "确认删除", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  })
    .then(() => {
      // 清空所有连接数据
      connectionData.value = [
        {
          id: "uuid-000",
          name: "数据库",
          type: "connections",
          instanceType: "connect",
          description: "",
          children: [],
        },
      ];
      ElMessage.success("所有实例已删除");
    })
    .catch(() => {
      // 用户取消删除
    });
};

const handleNewConnectionConfirm = async (data: {
  name: string;
  database: string;
  description: string;
}) => {
  try {
    // 先调用API创建实例
    const res = await dataManageApi.createInstance({
      name: data.name,
      type: Number(data.database),
      description: data.description,
    });

    if (!res) {
      ElMessage.error("创建实例失败，请重试");
      return;
    }

    // 创建新实例节点
    const newInstance: TreeNode = {
      id: res.id,
      name: data.name,
      type: "instance",
      description: data.description,
      children: [],
      instanceType: data.database === "1" ? "RDB" : "HISDB",
    };

    // 找到根节点（数据库节点）并添加新实例
    const rootNode = connectionData.value.find((node) => node.name === "数据库");
    if (rootNode) {
      findAndAddToParentNode(connectionData.value, rootNode.id, newInstance);
      newInstanceDialogVisible.value = false;
      ElMessage.success("新建实例成功");
    } else {
      ElMessage.error("根节点未找到，请刷新页面重试");
    }
  } catch (error) {
    console.error("创建实例失败:", error);
    ElMessage.error("新建实例失败，请重试");
  }
};

const handleNewConnectionCancel = () => {
  newInstanceDialogVisible.value = false;
};

// 数据操作相关函数
const handleAddRow = () => {
  if (!currentTable.value) return;

  const fields = currentTableFields.value;
  if (fields.length === 0) {
    ElMessage.warning("请先设计表字段");
    return;
  }

  const newRow: any = {
    id: currentTableData.value.length + 1,
  };

  // 根据字段定义生成新行数据
  fields.forEach((field) => {
    if (field.name !== "id") {
      newRow[field.name] = "";
    }
  });

  if (!tableDataMap.value[currentTable.value.id]) {
    tableDataMap.value[currentTable.value.id] = [];
  }
  tableDataMap.value[currentTable.value.id].push(newRow);

  ElMessage.success("添加新行成功");
};

const handleDeleteRow = () => {
  if (!currentTable.value) return;

  const selectRecords = selectedRows.value;
  if (selectRecords && selectRecords.length > 0) {
    const ids = selectRecords.map((record: any) => record.id);
    tableDataMap.value[currentTable.value.id] = tableDataMap.value[currentTable.value.id].filter(
      (row) => !ids.includes(row.id)
    );
    ElMessage.success(`删除 ${selectRecords.length} 行数据成功`);
  } else {
    ElMessage.warning("请先选择要删除的行");
  }
};

const handleSaveData = () => {
  ElMessage.success("数据保存成功");
};

/**
 * 保存表格结构
 */
const handleSave = async () => {
  if (!currentTable.value) return;

  // 获取表格数据
  const tableData = gridOptions.value.data;

  // 校验规则
  const validationErrors: string[] = [];

  // 遍历每个字段进行校验
  tableData.forEach((field, index) => {
    const rowNumber = index + 1;

    // 名称必填校验
    if (!field.name || field.name.trim() === "") {
      validationErrors.push(`第${rowNumber}行：字段名称不能为空`);
    }

    // 长度字段校验（只对关系库表）
    if (currentTable.value?.id.startsWith("RDB")) {
      if (field.length !== undefined && field.length !== null) {
        const length = Number(field.length);
        if (isNaN(length) || length <= 0) {
          validationErrors.push(`第${rowNumber}行：字段长度必须大于0`);
        }
      }
    }

    // 描述字段长度校验（可选）
    if (field.description && field.description.length > 200) {
      validationErrors.push(`第${rowNumber}行：字段描述不能超过200个字符`);
    }

    // 名称格式校验（可选）
    if (field.name && !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(field.name.trim())) {
      validationErrors.push(
        `第${rowNumber}行：字段名称只能包含字母、数字和下划线，且必须以字母或下划线开头`
      );
    }
  });

  // 如果有校验错误，显示错误信息并阻止保存
  if (validationErrors.length > 0) {
    ElMessageBox.alert(`请修正以下错误：\n\n${validationErrors.join("\n")}`, "校验失败", {
      confirmButtonText: "确定",
      type: "warning",
      dangerouslyUseHTMLString: false,
    });
    return;
  }

  console.log(currentTable.value);
  const fieldsWithoutId = gridOptions.value.data.map((field) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, ...fieldWithoutId } = field;
    return fieldWithoutId;
  });
  if (currentTable.value.id.startsWith("HISDB")) {
    await dataManageApi.updateHisTable({
      id: currentTable.value.id,
      hisdbFields: fieldsWithoutId,
      name: currentTable.value.name,
    });
    ElMessage.success("表格结构保存成功");
  } else if (currentTable.value.id.startsWith("RDB")) {
    await dataManageApi.updateRDBTable({
      id: currentTable.value.id,
      rdbFields: fieldsWithoutId,
      name: currentTable.value.name,
    });
    ElMessage.success("表格结构保存成功");
  }
};
// 添加表格刷新key
const tableKey = ref(0);
const handleAddField = () => {
  if (!currentTable.value) return;

  const cols = (gridOptions.value?.columns || []) as any[];
  if (!tableFieldsMap.value[currentTable.value.id]) {
    tableFieldsMap.value[currentTable.value.id] = [];
  }

  // 创建全新的对象，避免引用问题
  const newField: any = {
    id: Date.now() + Math.random(), // 确保唯一ID，避免时间戳重复 不加这个数据加两行之后后面一行的数据会影响前面
  };

  // 为每个字段创建独立的默认值
  cols.forEach((col) => {
    const key = col.field;
    if (!key || key === "id") return;

    // 根据字段类型设置默认值，确保每个值都是独立的
    if (key === "type") {
      newField[key] = "STRING";
    } else if (key === "length") {
      newField[key] = 8;
    } else if (key.startsWith("is")) {
      newField[key] = false;
    } else if (key === "description") {
      newField[key] = "";
    } else if (key === "name") {
      newField[key] = "";
    } else {
      newField[key] = "";
    }
  });

  // 保存当前表格ID的引用
  const currentTableId = currentTable.value.id;

  // 使用深拷贝确保数据独立性
  const newFieldCopy = JSON.parse(JSON.stringify(newField));

  // 添加到字段映射表
  tableFieldsMap.value[currentTableId].push(newFieldCopy as TableField);

  // 关键：同时更新 tableDataMap，这样 computed 才能检测到变化
  if (!tableDataMap.value[currentTableId]) {
    tableDataMap.value[currentTableId] = [];
  }
  tableDataMap.value[currentTableId] = [...tableFieldsMap.value[currentTableId]];

  // 强制刷新表格 - 使用key属性
  tableKey.value += 1;

  console.log("新字段:", newFieldCopy, tableKey);
  console.log("所有字段:", tableFieldsMap.value[currentTableId]);

  ElMessage.success("已添加 1 个字段");
};

const handleDeleteField = () => {
  if (!currentTable.value) return;

  const selectRecords = selectedRows.value;
  if (selectRecords && selectRecords.length > 0) {
    const ids = selectRecords.map((record: any) => record.id);
    const deletedCount = selectRecords.length;

    tableFieldsMap.value[currentTable.value.id] = tableFieldsMap.value[
      currentTable.value.id
    ].filter((field) => !ids.includes(field.id));

    // 立即更新表格数据，确保响应式
    gridOptions.value.data = [...tableFieldsMap.value[currentTable.value.id]];

    // 清空选择，避免操作已删除的字段
    selectedRows.value = [];

    ElMessage.success(`已删除 ${deletedCount} 个字段`);
  } else {
    ElMessage.warning("请先选择要删除的字段");
  }
};

const handleInsertField = () => {
  if (!currentTable.value) return;

  const selectRecords = selectedRows.value;
  if (selectRecords && selectRecords.length === 1) {
    const currentFields = tableFieldsMap.value[currentTable.value.id] || [];
    const selectedIndex = currentFields.findIndex((field) => field.id === selectRecords[0].id);
    if (selectedIndex !== -1) {
      // 根据当前表格的列配置动态生成新字段
      const cols = (gridOptions.value?.columns || []) as any[];
      const newField: any = {};

      cols.forEach((col) => {
        const key = col.field;
        if (!key || key === "id") return;
        if (key === "type") {
          newField[key] = "STRING";
        } else if (key === "length") {
          newField[key] = 8;
        } else if (key.startsWith("is")) {
          newField[key] = false;
        } else {
          newField[key] = "";
        }
      });

      currentFields.splice(selectedIndex, 0, newField);
      tableFieldsMap.value[currentTable.value.id] = [...currentFields];

      // 立即更新表格数据，确保响应式
      gridOptions.value.data = [...currentFields];

      // 自动选中新插入的字段，方便连续操作
      selectedRows.value = [newField];

      ElMessage.success("字段插入成功，已自动选中新字段");
    }
  } else {
    ElMessage.warning("请先选择一个字段进行插入");
  }
};

const handleMoveUp = () => {
  if (!currentTable.value) return;
  const selectRecords = selectedRows.value;
  if (selectRecords && selectRecords.length === 1) {
    const currentFields = tableFieldsMap.value[currentTable.value.id] || [];
    const selectedIndex = currentFields.findIndex((field) => field.id === selectRecords[0].id);
    if (selectedIndex > 0) {
      const temp = currentFields[selectedIndex];
      currentFields[selectedIndex] = currentFields[selectedIndex - 1];
      currentFields[selectedIndex - 1] = temp;
      tableFieldsMap.value[currentTable.value.id] = [...currentFields];

      // 立即更新表格数据，确保响应式
      gridOptions.value.data = [...currentFields];

      // 保持选中状态，方便连续操作
      selectedRows.value = [temp];

      ElMessage.success("字段上移成功");
    } else {
      ElMessage.warning("已经是第一个字段，无法上移");
    }
  } else {
    ElMessage.warning("请先选择一个字段进行移动");
  }
};

const handleMoveDown = () => {
  if (!currentTable.value) return;

  const selectRecords = selectedRows.value;
  if (selectRecords && selectRecords.length === 1) {
    const currentFields = tableFieldsMap.value[currentTable.value.id] || [];
    const selectedIndex = currentFields.findIndex((field) => field.id === selectRecords[0].id);
    if (selectedIndex < currentFields.length - 1) {
      const temp = currentFields[selectedIndex];
      currentFields[selectedIndex] = currentFields[selectedIndex + 1];
      currentFields[selectedIndex + 1] = temp;
      tableFieldsMap.value[currentTable.value.id] = [...currentFields];

      // 立即更新表格数据，确保响应式
      gridOptions.value.data = [...currentFields];

      // 保持选中状态，方便连续操作
      selectedRows.value = [temp];

      ElMessage.success("字段下移成功");
    } else {
      ElMessage.warning("已经是最后一个字段，无法下移");
    }
  } else {
    ElMessage.warning("请先选择一个字段进行移动");
  }
};

// 选择变化处理
const selectedRows = ref<any[]>([]);

// 按钮状态控制的计算属性
const canInsertField = computed(() => {
  if (!currentTable.value) return false;
  return selectedRows.value.length === 1;
});

const canDeleteField = computed(() => {
  if (!currentTable.value) return false;
  return selectedRows.value.length > 0;
});

const canMoveUp = computed(() => {
  if (!currentTable.value || selectedRows.value.length !== 1) return false;
  const currentFields = tableFieldsMap.value[currentTable.value.id] || [];
  const selectedIndex = currentFields.findIndex(
    (field: any) => field.id === selectedRows.value[0].id
  );
  return selectedIndex > 0;
});

const canMoveDown = computed(() => {
  if (!currentTable.value || selectedRows.value.length !== 1) return false;
  const currentFields = tableFieldsMap.value[currentTable.value.id] || [];
  const selectedIndex = currentFields.findIndex(
    (field: any) => field.id === selectedRows.value[0].id
  );
  return selectedIndex < currentFields.length - 1 && selectedIndex !== -1;
});

// 字段编辑处理
const handleFieldEdit = (row: any, field: string, value: any) => {
  if (!currentTable.value) return;

  // 更新字段数据
  const currentFields = tableFieldsMap.value[currentTable.value.id] || [];
  const fieldIndex = currentFields.findIndex((f: any) => f.id === row.id);
  if (fieldIndex !== -1) {
    (currentFields[fieldIndex] as any)[field] = value;
    tableFieldsMap.value[currentTable.value.id] = [...currentFields];

    // 立即更新表格数据，确保响应式
    gridOptions.value.data = [...currentFields];
  }
};

// 数据编辑处理
const handleDataEdit = (row: any, field: string, value: any) => {
  if (!currentTable.value) return;
  // 更新数据
  const currentData = tableDataMap.value[currentTable.value.id] || [];
  const dataIndex = currentData.findIndex((d: any) => d.id === row.id);
  if (dataIndex !== -1) {
    currentData[dataIndex][field] = value;
    tableDataMap.value[currentTable.value.id] = [...currentData];
  }
};

// 格式化单元格值
const formatCellValue = (value: any, column: any) => {
  if (column.formatter) {
    return column.formatter({ cellValue: value });
  }
  return value;
};

const getNodeIcon = (data: any) => {
  const iconMap: Record<string, string> = {
    folder: "table",
    database: "database",
    schema: "datatable",
    table: "table",
    view: "datatable",
    function: "datatype",
    connections: "connect",
    instance: "influxDB",
  };
  if (data.type === "instance") {
    return data.instanceType === "RDB" ? "datatype" : "influxDB";
  }
  return iconMap[data.type];
};

// 表格右键菜单处理
const handleCellContextMenu = (row: any, column: any, cell: any, event: MouseEvent) => {
  event.preventDefault();
  event.stopPropagation();
  currentContextCell.value = { row, column, cell };
  // 确保右键菜单在视口范围内
  const menuWidth = 120; // 菜单宽度
  const menuHeight = 120; // 菜单高度
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  let x = event.clientX;
  let y = event.clientY;
  // 如果菜单会超出右边界，则向左偏移
  if (x + menuWidth > viewportWidth) {
    x = event.clientX - menuWidth;
  }
  // 如果菜单会超出下边界，则向上偏移
  if (y + menuHeight > viewportHeight) {
    y = event.clientY - menuHeight;
  }
  tableContextMenuPosition.value = { x, y };
  tableContextMenuVisible.value = true;
};

// 复制单元格
const handleCopyCell = () => {
  if (!currentContextCell.value) return;
  const { row, column } = currentContextCell.value;
  const value = row[column.property];
  clipboardData.value = {
    type: "cell",
    data: value,
    field: column.property,
  };
  // 复制到系统剪贴板
  navigator.clipboard
    .writeText(String(value))
    .then(() => {
      ElMessage.success("已复制到剪贴板");
    })
    .catch(() => {
      ElMessage.warning("复制失败，但已保存到内部剪贴板");
    });

  tableContextMenuVisible.value = false;
};

// 粘贴单元格
const handlePasteCell = () => {
  if (!currentContextCell.value || !clipboardData.value) return;
  const { row, column } = currentContextCell.value;
  if (clipboardData.value.type === "cell") {
    row[column.property] = clipboardData.value.data;
    // 更新数据
    if (isDataView.value) {
      handleDataEdit(row, column.property, clipboardData.value.data);
    } else {
      handleFieldEdit(row, column.property, clipboardData.value.data);
    }
    ElMessage.success("粘贴成功");
  }
  tableContextMenuVisible.value = false;
};

// 复制行

const handleCopyRow = () => {
  if (!currentContextCell.value) return;
  const { row } = currentContextCell.value;
  clipboardData.value = {
    type: "row",
    data: { ...row },
  };
  // 复制到系统剪贴板
  const rowData = JSON.stringify(row);
  navigator.clipboard
    .writeText(rowData)
    .then(() => {
      ElMessage.success("已复制行到剪贴板");
    })
    .catch(() => {
      ElMessage.warning("复制失败，但已保存到内部剪贴板");
    });
  tableContextMenuVisible.value = false;
};

// 粘贴行
const handlePasteRow = () => {
  if (!clipboardData.value || clipboardData.value.type !== "row") return;

  if (isDataView.value) {
    // 数据查看模式 - 添加新行
    if (!currentTable.value) return;

    const newRow = { ...clipboardData.value.data };
    newRow.id = Date.now(); // 生成新的ID

    if (!tableDataMap.value[currentTable.value.id]) {
      tableDataMap.value[currentTable.value.id] = [];
    }
    tableDataMap.value[currentTable.value.id].push(newRow);
    ElMessage.success("已粘贴新行");
  } else {
    // 字段设计模式 - 添加新字段
    if (!currentTable.value) return;

    const newField = { ...clipboardData.value.data };
    newField.id = Date.now(); // 生成新的ID

    if (!tableFieldsMap.value[currentTable.value.id]) {
      tableFieldsMap.value[currentTable.value.id] = [];
    }
    tableFieldsMap.value[currentTable.value.id].push(newField);

    ElMessage.success("已粘贴新字段");
  }

  tableContextMenuVisible.value = false;
};

/**
 * 获取树形数据
 */
async function getTreeData() {
  try {
    const res = await dataManageApi.getHisResourceTree();
    const res2 = await dataManageApi.getRelationResourceTree();
    if (res && Array.isArray(res.instances)) {
      const rootNode: TreeNode = {
        id: "uuid-000",
        name: "数据库",
        type: "connections",
        instanceType: "connect",
        description: "",
        children: [...res.instances, ...res2.instances],
      };
      // 更新连接数据
      connectionData.value = [rootNode];
    } else {
      console.warn("接口返回数据格式不正确:", res);
      // 使用默认数据
      const defaultRootNode: TreeNode = {
        id: "uuid-000",
        name: "数据库",
        type: "connections",
        instanceType: "connect",
        description: "",
        children: [],
      };
      connectionData.value = [defaultRootNode];
    }
  } catch (error) {
    console.error("获取树形数据失败:", error);
  }
}

/**
 * 更新指定实例节点及其子节点
 * @param instanceId 实例ID
 */
// async function updateInstanceNode(instanceId: string) {
//   try {
//     // 获取历史库和关系库的树结构数据
//     const res = await dataManageApi.getHisResourceTree();
//     const res2 = await dataManageApi.getRelationResourceTree();
//
//     if (res && Array.isArray(res.instances) && res2 && Array.isArray(res2.instances)) {
//       // 合并所有实例
//       const allInstances = [...res.instances, ...res2.instances];
//
//       // 查找要更新的实例
//       const targetInstance = allInstances.find((instance) => instance.id === instanceId);
//
//       if (targetInstance) {
//         // 在现有树结构中查找并更新该实例
//         const updateInstanceInTree = (nodes: TreeNode[]): boolean => {
//           for (let i = 0; i < nodes.length; i++) {
//             if (nodes[i].id === instanceId) {
//               // 更新实例节点，保持原有的子节点引用
//               const originalInstance = nodes[i];
//               nodes[i] = {
//                 ...targetInstance,
//                 // 保持原有的子节点引用，避免丢失用户展开状态
//                 children: originalInstance.children,
//               };
//               return true;
//             }
//             if (
//               nodes[i].children &&
//               Array.isArray(nodes[i].children) &&
//               updateInstanceInTree(nodes[i].children as TreeNode[])
//             ) {
//               return true;
//             }
//           }
//           return false;
//         };
//
//         // 更新树结构中的实例节点
//         updateInstanceInTree(connectionData.value);
//       }
//     }
//   } catch (error) {
//     console.error("更新实例节点失败:", error);
//     // 如果更新失败，回退到全量更新
//     await getTreeData();
//   }
// }

// 监听数据变化，同步到表格
onMounted(() => {
  // 添加全局点击事件监听，关闭右键菜单
  document.addEventListener("click", () => {
    tableContextMenuVisible.value = false;
  });
  getTreeData();
});
</script>

<style lang="scss">
// 全局样式，确保没有页面级滚动条
html,
body {
  height: 100%;
  padding: 0;
  margin: 0;
  overflow: hidden;
}

.database-manager {
  display: flex;
  flex-direction: column;
  height: calc(100% - 16px);
  padding: 16px; // 覆盖全局的 padding
  overflow: hidden;
  background-color: var(--el-bg-color-page);
  .el-input__wrapper {
    box-shadow: none !important;
  }
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 50px;
  padding: 0 16px;
  background-color: #fff;
  border-bottom: 1px solid #e4e7ed;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);

  .toolbar-left,
  .toolbar-right {
    display: flex;
    gap: 8px;
  }
}

.main-content {
  display: flex;
  flex: 1;
  min-height: 0; // 确保flex子元素可以收缩
  overflow: hidden;
}

.sidebar {
  display: flex;
  flex-direction: column;
  background-color: var(--menu-background);

  .sidebar-header {
    padding: 16px;
    border-bottom: 1px solid #e4e7ed;

    h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      color: #303133;
    }
  }

  .connection-tree {
    flex: 1;
    padding: 8px;
    overflow-x: hidden;
    overflow-y: auto;

    .tree-header {
      margin-bottom: 16px;

      .search-container-1 {
        margin-bottom: 12px;

        .el-input {
          .el-input__wrapper {
            border-radius: 6px;
          }
        }
        .tree-actions {
          display: flex;
        }
      }
    }

    .tree-node {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      padding: 4px 8px;
      cursor: pointer;
      border: 1px solid transparent;
      border-radius: 4px;
      transition: all 0.2s ease;

      //&.active {
      //  .node-label {
      //    font-weight: 500;
      //  }
      //}

      .node-content {
        display: flex;
        flex: 1;
        align-items: center;

        .node-icon {
          margin-right: 8px;
          font-size: 16px;
          color: #909399;
        }

        .node-label {
          font-size: 14px;
        }

        .node-count {
          font-size: 12px;
          color: #909399;
        }
      }

      .node-actions {
        display: none;
        justify-content: flex-end;
        margin-left: auto; /* 将 margin-left: 10px 改为 auto，使其尽可能靠右 */
      }

      &:hover {
        .node-actions {
          display: flex;
        }
      }
    }
  }
}

.content-area {
  display: flex;
  flex: 1;
  flex-direction: column;
  overflow: hidden;
  background-color: var(--el-bg-color);
}

.content-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  background-color: #fafafa;
  border-bottom: 1px solid #e4e7ed;

  .header-left {
    h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      color: #303133;
    }
  }
}

.empty-state {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  background-color: var(--menu-background);
}

.context-menu {
  position: fixed;
  z-index: 9999;
  min-width: 120px;
  padding: 4px 0;
  background-color: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);

  .context-menu-item {
    display: flex;
    gap: 8px;
    align-items: center;
    padding: 8px 16px;
    font-size: 14px;
    color: #606266;
    cursor: pointer;
  }
}

.status-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 32px;
  padding: 0 16px;
  font-size: 12px;
  color: #606266;
  background-color: var(--menu-background);

  .status-left {
    .sql-query {
      font-family: "Courier New", monospace;
      color: #409eff;
    }
  }

  .status-right {
    font-weight: 500;
  }
}

.save-dialog-content,
.new-connection-dialog-content,
.new-database-dialog-content,
.new-schema-dialog-content {
  .form-item {
    display: flex;
    align-items: center;
    margin-bottom: 16px;

    label {
      width: 80px;
      margin-right: 12px;
      font-size: 14px;
      color: #606266;
    }

    .el-input,
    .el-select {
      flex: 1;
    }

    .connection-info {
      display: flex;
      flex: 1;
      gap: 8px;
      align-items: center;

      .connection-name {
        font-weight: 500;
        color: #303133;
      }
    }

    .database-info {
      display: flex;
      flex: 1;
      gap: 8px;
      align-items: center;

      .database-name {
        font-weight: 500;
        color: #303133;
      }
    }
  }
}

.dialog-footer {
  display: flex;
  align-items: center;

  .dialog-footer-right {
    display: flex;
    gap: 8px;
  }
}

.table-editor {
  display: flex;
  flex: 1;
  flex-direction: column;
  height: 100%;
  padding: 16px;
  overflow: hidden;
  background-color: var(--el-bg-color);

  .view-switch {
    display: flex;
    justify-content: space-between;
    margin-bottom: 16px;
    border-bottom: 1px solid var(--sidebar-background-2);
    .view-switch-left {
      position: relative;
      .table-name-display {
        display: flex;
        gap: 8px;
        align-items: center;
        padding: 2px 8px;
        font-size: 12px;
        color: var(--menu-background);
        background-color: var(--el-color-primary);
        border-color: var(--el-color-primary);
        border-radius: 2px;

        .close-button {
          padding: 0;
          margin-left: 4px;
          color: var(--menu-background);

          &:hover {
            color: #fff;
            border-radius: 2px;
          }
        }
      }
    }
    .view-switch-right {
      .el-button-group {
        .el-button {
          font-weight: 500;

          &.el-button--primary {
            background-color: var(--el-color-primary);
            border-color: var(--el-color-primary);
          }

          &.el-button--default {
            color: #606266;
            background-color: #fff;
            border-color: #dcdfe6;
          }
        }
      }
    }
  }

  // 表格容器
  .table-container {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
    background-color: var(--el-bg-color);
  }

  // 表格和按钮之间的间距

  :deep(.el-table) {
    background-color: var(--el-bg-color);

    .el-table__cell {
      padding: 8px;
      color: var(--el-text-color-primary);
      background-color: var(--el-bg-color);
    }

    .el-table__header {
      background-color: var(--el-fill-color-light);
    }

    .el-table__header th {
      color: var(--el-text-color-primary);
      background-color: var(--el-fill-color-light);
    }

    .el-input,
    .el-select {
      width: 100%;
    }
  }
}

.button-wrapper {
  margin-bottom: 16px;
  background-color: var(--el-bg-color);
}

// 自定义滚动条样式
:deep(.el-table__body-wrapper) {
  &::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: #f8f8f9;
    border-radius: 4px;
  }

  &::-webkit-scrollbar-thumb:hover {
    background: #e4e7ed;
  }
}

// 表格右键菜单样式
.table-context-menu {
  position: fixed;
  z-index: 9999;
  min-width: 120px;
  padding: 4px 0;
  font-size: 14px;
  background: white;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);

  .context-menu-item {
    display: flex;
    gap: 8px;
    align-items: center;
    padding: 8px 16px;
    color: #606266;
    cursor: pointer;
    transition: background-color 0.2s;

    &:hover {
      color: #409eff;
      background-color: #f5f7fa;
    }

    .el-icon {
      font-size: 16px;
    }
  }
}
</style>
