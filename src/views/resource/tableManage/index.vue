<template>
  <div class="table-manage-container app-container">
    <!-- 主内容区域 -->
    <div class="main-content">
      <Split style="width: 100%" class="flex" :gutter-size="16">
        <SplitArea :size="20" :min-size="280" min-w="280px">
          <!-- 左侧树形结构 -->
          <div class="sidebar h-full">
            <div class="tree-container">
              <!-- 树形组件头部 -->
              <div class="tree-header">
                <div class="search-container-11 flex">
                  <el-input
                    v-model="treeSearchKeyword"
                    placeholder="输入关键字进行过滤"
                    size="small"
                    clearable
                    class="flex-1 mr-2"
                    @input="handleTreeSearch"
                  >
                    <template #prefix>
                      <el-icon><Search /></el-icon>
                    </template>
                  </el-input>
                  <el-button type="default" size="small" title="全部展开" @click="handleExpandAll">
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
                  <el-button type="default" size="small" title="刷新" @click="refreshTreeData">
                    <el-icon><Refresh /></el-icon>
                  </el-button>
                </div>
              </div>

              <el-tree
                ref="treeRef"
                :data="treeData"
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
                      <span class="node-label">{{ getDisplayName(data) }}</span>
                    </div>
                    <div v-if="data.type === 'table'" class="node-actions">
                      <el-button
                        link
                        size="small"
                        title="删除"
                        @click.stop="handleDeleteTableNode(data)"
                      >
                        <el-icon><Delete /></el-icon>
                      </el-button>
                      <el-button
                        link
                        size="small"
                        title="重命名"
                        @click.stop="handleRenameTableNode(data)"
                      >
                        <el-icon><Edit /></el-icon>
                      </el-button>
                    </div>
                    <!-- 模式节点下面可以新增模型库 -->
                    <div v-else-if="data.type === 'schema'" class="node-actions">
                      <el-button
                        link
                        size="small"
                        title="新增"
                        @click.stop="handleAddDirNode(data)"
                      >
                        <el-icon><Plus /></el-icon>
                      </el-button>
                    </div>
                    <!--历史库第一层是数据库第二层直接是表，库节点也可以有新增按钮-->
                    <div
                      v-else-if="data.type === 'database' && data?.children[0]?.type != 'schema'"
                      class="node-actions"
                    >
                      <el-button
                        link
                        size="small"
                        title="新增表"
                        @click.stop="handleAddDirNode(data)"
                      >
                        <el-icon><Plus /></el-icon>
                      </el-button>
                    </div>
                  </div>
                </template>
              </el-tree>
              <!-- 节点编辑对话框 -->
              <el-dialog
                v-model="editTableDialogVisible"
                :title="isEditMode ? '修改表' : '新增表'"
                width="35%"
                :close-on-click-modal="false"
                :close-on-press-escape="false"
                draggable
              >
                <el-form
                  ref="editTableFormRef"
                  :model="editTableForm"
                  :rules="tableFormRules"
                  label-width="80px"
                >
                  <el-form-item label="名称" prop="name">
                    <el-input v-model="editTableForm.name" placeholder="英文名，例如: user" />
                  </el-form-item>
                  <el-form-item label="别名">
                    <el-input v-model="editTableForm.alias" placeholder="中文名，例如: 用户表" />
                  </el-form-item>
                  <el-form-item label="描述">
                    <el-input v-model="editTableForm.description" placeholder="描述" />
                  </el-form-item>
                  <el-form-item v-if="currentType === '2'" label="TAG标签">
                    <div class="w-full flex flex-wrap">
                      <div
                        v-for="(item, rIdx) in editTableForm.tagNames"
                        :key="`tag-row-${rIdx}`"
                        style="gap: 8px; width: 48%"
                        class="mb-[10px] mr-[10px]"
                      >
                        <div class="flex items-center w-full" style="gap: 8px">
                          <el-input
                            v-model="editTableForm.tagNames[rIdx]"
                            placeholder="仅支持英文与下划线"
                            class="w-full"
                          />
                          <el-icon
                            v-if="rIdx === editTableForm.tagNames.length - 1"
                            @click="addTag"
                          >
                            <Plus />
                          </el-icon>
                          <el-icon @click="removeTag(rIdx)"><Delete /></el-icon>
                        </div>
                      </div>
                    </div>
                  </el-form-item>
                </el-form>
                <template #footer>
                  <span class="dialog-footer">
                    <el-button @click="editTableDialogVisible = false">取消</el-button>
                    <el-button type="primary" @click="confirmEditTable">确定</el-button>
                  </span>
                </template>
              </el-dialog>
            </div>
          </div>
        </SplitArea>
        <SplitArea :size="80">
          <!-- 右侧内容区域 -->
          <div class="content-area h-full">
            <!-- Tab页面 -->
            <div v-if="activeTabs.length > 0" class="tab-container">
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
                  <!-- 表格内容 -->
                  <div class="table-editor">
                    <div class="table-header">
                      <div class="table-name">{{ getTableDisplayName(tab) }}</div>
                      <div class="table-actions">
                        <el-button type="default" @click="handleSave(tab)">
                          <div class="i-svg:save mr-5px w-[14px]"></div>
                          保存
                        </el-button>
                        <el-button type="default" @click="handleAddField(tab)">
                          <el-icon class="mr-5px"><Plus /></el-icon>
                          添加字段
                        </el-button>
                        <el-button
                          type="default"
                          :disabled="!canInsertField"
                          @click="handleInsertField(tab)"
                        >
                          <div class="i-svg:common-insert mr-5px w-[14px]"></div>
                          插入字段
                        </el-button>
                        <el-button
                          type="default"
                          :disabled="!canDeleteField"
                          @click="handleDeleteField(tab)"
                        >
                          <el-icon class="mr-5px"><Delete /></el-icon>
                          删除字段
                        </el-button>
                        <el-button type="default" :disabled="!canMoveUp" @click="handleMoveUp(tab)">
                          <div class="i-svg:moveup mr-5px w-[14px]"></div>
                          上移
                        </el-button>
                        <el-button
                          type="default"
                          :disabled="!canMoveDown"
                          @click="handleMoveDown(tab)"
                        >
                          <div class="i-svg:movedown mr-5px w-[14px]"></div>
                          下移
                        </el-button>
                      </div>
                    </div>
                    <div class="table-wrapper">
                      <el-table
                        ref="xGrid"
                        :key="`table-${tab.id}`"
                        :data="getTableData(tab.id)"
                        height="100%"
                        border
                        stripe
                        class="editable-table"
                        @selection-change="
                          (rows: any[]) => handleTableSelectionChange(rows, tab.id)
                        "
                      >
                        <!-- 选择列 -->
                        <el-table-column type="selection" width="55" />
                        <!-- 动态生成列 -->
                        <el-table-column
                          v-for="column in getTableColumns(tab.type)"
                          :key="column.field"
                          :prop="column.field"
                          :label="column.title"
                          :width="column.width"
                          :sortable="tab.type === 'model' && column.field === 'length'"
                          :sort-method="column.field === 'length' ? compareLength : undefined"
                        >
                          <template #default="scope">
                            <!-- 主键列 - 使用 checkbox -->
                            <el-checkbox
                              v-if="column.field === 'isKey'"
                              v-model="scope.row.isKey"
                              @change="
                                handleFieldEdit(
                                  scope.row,
                                  column.field,
                                  scope.row[column.field],
                                  tab.id
                                )
                              "
                            />
                            <!-- 是否为空列 - 使用 checkbox -->
                            <el-checkbox
                              v-else-if="column.field === 'isNullable'"
                              v-model="scope.row.isNullable"
                              @change="
                                handleFieldEdit(
                                  scope.row,
                                  column.field,
                                  scope.row[column.field],
                                  tab.id
                                )
                              "
                            />
                            <!-- 可编辑字段 -->
                            <template v-else-if="column.editRender">
                              <el-input
                                v-if="column.editRender.name === 'input'"
                                v-model="scope.row[column.field]"
                                @blur="
                                  handleFieldEdit(
                                    scope.row,
                                    column.field,
                                    scope.row[column.field],
                                    tab.id
                                  )
                                "
                              />
                              <el-select
                                v-else-if="column.editRender.name === 'select'"
                                v-model="scope.row[column.field]"
                                @change="
                                  handleFieldEdit(
                                    scope.row,
                                    column.field,
                                    scope.row[column.field],
                                    tab.id
                                  )
                                "
                              >
                                <el-option
                                  v-for="option in column.editRender.options"
                                  :key="option.value"
                                  :label="option.label"
                                  :value="option.value"
                                />
                              </el-select>
                              <span v-else>
                                {{ formatCellValue(scope.row[column.field], column) }}
                              </span>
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
                </el-tab-pane>
              </el-tabs>
            </div>

            <!-- 空状态 -->
            <div v-else class="empty-state">
              <el-empty description="请选择左侧的树节点进行编辑" />
            </div>
          </div>
        </SplitArea>
      </Split>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed, reactive } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { useRoute } from "vue-router";
import { Plus, Delete, Search, Refresh, Edit } from "@element-plus/icons-vue";
import { DATA_TYPE_OPTIONS } from "@/constants";
import TemplateAPI from "@/api/resource/template.api";

// 类型定义
interface TreeNode {
  id: string;
  name: string;
  alias?: string;
  type: string;
  description: string;
  children?: TreeNode[];
  fields?: TableField[]; // 添加字段数据存储
  tagNames?: string[]; // 可选：表的标签集合
}

interface TabItem {
  id: string;
  name: string;
  type: "model" | "history";
  nodeId: string;
  alias?: string;
}

interface TableField {
  id: string | number;
  name: string;
  type: string;
  length?: string | number;
  isKey?: boolean;
  isNullable?: boolean;
  description: string;
}

// 响应式数据
const route = useRoute();
const treeRef = ref();
const treeSearchKeyword = ref("");
const selectedNode = ref<TreeNode | null>(null);
const activeTabs = ref<TabItem[]>([]);
const activeTabId = ref("");
// 按 tab 维护选中行
const selectedRowsMap = ref<Record<string, any[]>>({});
const currentSelectedRows = computed(() => {
  const key = activeTabId.value;
  return key ? selectedRowsMap.value[key] || [] : [];
});

// 树形数据
const treeData = ref<TreeNode[]>([]);

// 表格数据映射
const tableDataMap = ref<Record<string, TableField[]>>({});

// 存储API返回的原始模板数据，避免重复调用API
const templateDataCache = ref<any[]>([]);

// 树形组件属性
const treeProps = {
  children: "children",
  label: "name",
};

// 计算属性
const canDeleteField = computed(() => {
  return currentSelectedRows.value.length > 0;
});

const canInsertField = computed(() => {
  return currentSelectedRows.value.length === 1;
});

const canMoveUp = computed(() => {
  if (currentSelectedRows.value.length !== 1) return false;
  const currentTab = activeTabs.value.find((tab) => tab.id === activeTabId.value);
  if (!currentTab) return false;
  const currentData = tableDataMap.value[currentTab.id] || [];
  const selectedIndex = currentData.findIndex(
    (field: any) => field.id === currentSelectedRows.value[0].id
  );
  return selectedIndex > 0;
});

const canMoveDown = computed(() => {
  if (currentSelectedRows.value.length !== 1) return false;
  const currentTab = activeTabs.value.find((tab) => tab.id === activeTabId.value);
  if (!currentTab) return false;
  const currentData = tableDataMap.value[currentTab.id] || [];
  const selectedIndex = currentData.findIndex(
    (field: any) => field.id === currentSelectedRows.value[0].id
  );
  return selectedIndex < currentData.length - 1 && selectedIndex !== -1;
});

// 获取节点图标
const getNodeIcon = (data: any) => {
  const iconMap: Record<string, string> = {
    history: "influxDB",
    model: "postgres",
    table: "table",
    database: "database", // 目录节点图标
    schema: "schema",
  };
  return iconMap[data.type];
};

// 树节点过滤方法
const filterNode = (value: string, data: any) => {
  if (!value) return true;
  const keyword = value.toLowerCase();
  const nodeName = data.name?.toLowerCase() || "";
  return nodeName.includes(keyword);
};

// 处理树形搜索
const handleTreeSearch = () => {
  if (treeRef.value) {
    treeRef.value.filter(treeSearchKeyword.value);
  }
};

// 展开所有节点
const handleExpandAll = () => {
  if (treeRef.value) {
    expandAllNodes(treeRef.value);
  }
};

// 收起所有节点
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

// 处理树节点点击
const handleNodeClick = async (data: TreeNode) => {
  selectedNode.value = data;
  if (data.type === "table") {
    // 检查是否已经存在该tab
    const existingTab = activeTabs.value.find((tab) => tab.nodeId === data.id);
    if (existingTab) {
      activeTabId.value = existingTab.id;
      return;
    }
    // 创建新的tab
    const tabType = data.id.startsWith("model-") ? "model" : "history";
    const newTab: TabItem = {
      id: `tab-${Date.now()}`,
      name: data.name,
      type: tabType,
      nodeId: data.id,
      alias: data.alias,
    };

    activeTabs.value.push(newTab);
    activeTabId.value = newTab.id;

    // 初始化表格数据 - 从表节点中获取字段信息
    if (!tableDataMap.value[newTab.id]) {
      // 直接从表节点中获取字段数据
      const tableFields = data.fields || [];
      tableDataMap.value[newTab.id] = tableFields;
    }
  }
};

// 刷新树形数据
const refreshTreeData = async () => {
  const templateId = route.query.templateId as string;

  if (templateId) {
    const queryParams = {
      ids: [templateId],
      page: 1,
      type: 0,
      pageSize: 1000,
      returnTotal: true,
    };

    try {
      const res = await TemplateAPI.getTemplateList(queryParams);
      if (res.templates && Array.isArray(res.templates) && res.templates.length > 0) {
        templateDataCache.value = res.templates;
        const transformedData = transformTemplateDataToTree(res.templates);
        treeData.value = transformedData;
        ElMessage.success("数据刷新成功");
      }
    } catch (error) {
      console.error("刷新数据失败:", error);
      ElMessage.error("刷新数据失败");
    }
  }
};

// 将数字类型转换为字符串类型名称
const getFieldTypeName = (typeNumber: number): string => {
  const typeMap: Record<number, string> = {
    0: "UNKNOWN",
    1: "BOOL",
    2: "BYTE",
    3: "OCTET",
    4: "SHORT",
    5: "USHORT",
    6: "LONG",
    7: "ULONG",
    8: "LONGLONG",
    9: "ULONGLONG",
    10: "FLOAT",
    11: "DOUBLE",
    12: "STRING",
    13: "TIMESTAMP",
    14: "TIME",
    15: "RTIME",
    16: "STIME",
    17: "RSTIME",
    18: "DATE",
    19: "JSON",
  };
  return typeMap[typeNumber];
};

// 去掉表ID中的类型前缀，如 model- / history-
const stripTypePrefix = (id?: string) => (id ? id.replace(/^(model|history)-/, "") : "");

// 处理tab移除
const handleTabRemove = (tabId: string) => {
  const index = activeTabs.value.findIndex((tab) => tab.id === tabId);
  if (index > -1) {
    activeTabs.value.splice(index, 1);
    delete tableDataMap.value[tabId];

    if (activeTabId.value === tabId) {
      activeTabId.value = activeTabs.value.length > 0 ? activeTabs.value[0].id : "";
    }
  }
};

// 处理tab点击
const handleTabClick = (tab: any) => {
  activeTabId.value = tab.paneName;

  // 根据tab找到对应的树节点并设置为选中状态
  const currentTab = activeTabs.value.find((t) => t.id === tab.paneName);
  if (currentTab) {
    // 根据nodeId找到对应的树节点
    const findNodeById = (nodes: TreeNode[], nodeId: string): TreeNode | null => {
      for (const node of nodes) {
        if (node.id === nodeId) {
          return node;
        }
        if (node.children) {
          const found = findNodeById(node.children, nodeId);
          if (found) return found;
        }
      }
      return null;
    };

    const targetNode = findNodeById(treeData.value, currentTab.nodeId);
    if (targetNode) {
      selectedNode.value = targetNode;
    }
  }
};

// ===== 表节点内联操作（重命名 / 删除） =====
const getDisplayName = (node: TreeNode) => {
  const name = (node?.name || "").trim();
  const alias = (node?.alias || "").trim();
  return alias ? `${name}(${alias})` : name;
};

// 新增目录节点
const handleAddDirNode = (parentNode: TreeNode) => {
  isEditMode.value = false;
  editingNode.value = parentNode;
  editTableForm.id = "";
  editTableForm.name = "";
  editTableForm.alias = "";
  editTableForm.description = "";
  editTableForm.nodeType = "table"; // 默认选择目录
  editTableForm.tagNames = [""];
  editTableDialogVisible.value = true;
};

const editTableDialogVisible = ref(false);
const isEditMode = ref(false);
const editingNode = ref<TreeNode | null>(null);
const editTableForm = reactive<{
  id: string;
  name: string;
  alias: string;
  description: string;
  nodeType: string; // 新增：节点类型选择
  tagNames: string[];
}>({
  id: "",
  name: "",
  alias: "",
  description: "",
  nodeType: "table", // 默认选择表
  tagNames: [""],
});
const editTableFormRef = ref();

const addTag = () => {
  if (!Array.isArray(editTableForm.tagNames)) editTableForm.tagNames = [] as any;
  editTableForm.tagNames.push("");
};

const removeTag = (index: number) => {
  if (index >= 0 && index < editTableForm.tagNames.length) {
    editTableForm.tagNames.splice(index, 1);
    if (editTableForm.tagNames.length === 0) {
      editTableForm.tagNames.push("");
    }
  }
};

// 通用表单校验规则：名称必填且英文（字母开头，字母数字下划线）
const tableFormRules = reactive({
  name: [
    { required: true, message: "请输入英文名称", trigger: "blur" },
    {
      pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/,
      message: "仅限英文字母开头，包含字母数字下划线",
      trigger: ["blur", "change"],
    },
  ],
});

const handleRenameTableNode = (node: TreeNode) => {
  if (!node || node.type !== "table") return;
  console.log(node);
  isEditMode.value = true;
  editingNode.value = node;
  editTableForm.id = node.id;
  editTableForm.name = node.name || "";
  editTableForm.alias = node.alias || "";
  editTableForm.description = node.description || "";
  // 回填标签，若无则提供一个空输入位
  editTableForm.tagNames =
    (node as any).tagNames && (node as any).tagNames.length > 0 ? (node as any).tagNames : [""];
  editTableDialogVisible.value = true;
};
// 获取表名显示（别名不存在时不显示括号）
const getTableDisplayName = (tab: { name?: string; alias?: string }) => {
  if (!tab.alias || tab.alias.trim() === "") {
    return tab.name || "";
  }
  return `${tab.name}(${tab.alias})`;
};

//确认新增表
const confirmEditTable = async () => {
  if (!editTableFormRef.value || !editingNode.value) return;

  const isValid = await editTableFormRef.value.validate();
  if (!isValid) return;

  // 仅在点击确定时校验 TAG（英文与下划线）
  const normalizedTags = (editTableForm.tagNames || [])
    .map((t) => (t || "").trim())
    .filter((t) => t.length > 0);
  const tagPattern = /^[A-Za-z_]+$/;
  for (const t of normalizedTags) {
    if (!tagPattern.test(t)) {
      ElMessage.error("TAG 仅支持英文与下划线");
      return;
    }
  }

  try {
    const formData = {
      name: editTableForm.name.trim(),
      alias: editTableForm.alias.trim(),
      description: editTableForm.description.trim(),
      tagNames: normalizedTags,
    };

    if (isEditMode.value) {
      await handleEditTable(formData);
    } else {
      await handleAddTable(formData);
    }
  } catch (error) {
    console.error("操作失败:", error);
    ElMessage.error("操作失败，请重试");
  }
};

// 编辑表节点
const handleEditTable = async (formData: {
  name: string;
  alias: string;
  description: string;
  tagNames: string[];
}) => {
  const node = editingNode.value!;

  // 更新节点数据
  Object.assign(node, formData);

  // 更新对应的tab名称
  const tab = activeTabs.value.find((t) => t.nodeId === node.id);
  if (tab) {
    tab.name = node.name;
    tab.alias = node.alias;
  }

  // 更新
  const res = await TemplateAPI.updateTableInfoById({
    tableId: stripTypePrefix(node.id),
    name: formData.name,
    alias: formData.alias,
    description: formData.description,
    tagNames: formData.tagNames,
  });

  if (res) {
    ElMessage.success("修改成功");
    editTableDialogVisible.value = false;
  }
};

// 新增表节点
const handleAddTable = async (formData: {
  name: string;
  alias: string;
  description: string;
  tagNames: string[];
}) => {
  if (editTableForm.nodeType !== "table") return;

  const res = await TemplateAPI.addTableByTemplateId({
    templateId: queryParams.ids[0],
    table: formData,
  });

  if (res) {
    const parent = editingNode.value!;
    const idPrefix = currentType.value === "1" ? "model" : "history";
    const newNode: TreeNode = {
      id: `${idPrefix}-${res.id}`,
      name: formData.name,
      alias: formData.alias,
      type: "table",
      description: formData.description,
    };

    parent.children = parent.children || [];
    parent.children.push(newNode);
    editTableDialogVisible.value = false;
  }
};

// 递归查找父节点与索引
const findNodeParentAndIndex = (
  nodes: TreeNode[],
  nodeId: string,
  parent: TreeNode | null = null
): { parent: TreeNode | null; index: number } | null => {
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.id === nodeId) return { parent, index: i };
    if (node.children) {
      const res = findNodeParentAndIndex(node.children, nodeId, node);
      if (res) return res;
    }
  }
  return null;
};

const handleDeleteTableNode = async (node: TreeNode) => {
  if (!node || node.type !== "table") return;
  try {
    await ElMessageBox.confirm(`确定删除表“${node.name}”吗？`, "删除确认", {
      confirmButtonText: "删除",
      cancelButtonText: "取消",
      type: "warning",
    });
    const res = findNodeParentAndIndex(treeData.value, node.id);
    if (res) {
      //先删除库里面的结构
      const result = await TemplateAPI.deleteTemplate({ ids: [stripTypePrefix(node.id)] });
      if (result) {
        //再从前端的树上删除
        const { parent, index } = res;
        if (parent && parent.children) parent.children.splice(index, 1);
        else treeData.value.splice(index, 1);
        // 关闭对应tab
        const idx = activeTabs.value.findIndex((t) => t.nodeId === node.id);
        if (idx > -1) {
          const removed = activeTabs.value.splice(idx, 1)[0];
          if (activeTabId.value === removed.id) activeTabId.value = activeTabs.value[0]?.id || "";
        }
        if (selectedNode.value?.id === node.id) selectedNode.value = null;
        ElMessage.success("删除成功");
      }
    }
  } catch {
    // ignore
  }
};

// 获取表格列配置
const getTableColumns = (type: "model" | "history") => {
  const baseColumns = [
    {
      field: "name",
      title: "名称",
      width: "auto",
      editRender: { name: "input" },
    },
    {
      field: "type",
      title: "类型",
      width: "auto",
      editRender: {
        name: "select",
        options: DATA_TYPE_OPTIONS,
      },
    },
    {
      field: "description",
      title: "字段描述",
      width: "auto",
      editRender: { name: "input" },
    },
  ];

  // 模型表特有列
  if (type === "model") {
    baseColumns.splice(
      2,
      0,
      {
        field: "length",
        title: "长度",
        width: "auto",
        editRender: { name: "input" },
      },
      {
        field: "isKey",
        title: "主键",
        width: "100",
        editRender: { name: "checkbox" },
      },
      {
        field: "isNullable",
        title: "是否为空",
        width: "100",
        editRender: { name: "checkbox" },
      }
    );
  }

  return baseColumns;
};

// 获取表格数据
const getTableData = (tabId: string) => {
  return tableDataMap.value[tabId] || [];
};

// 处理表格选择变化
const handleTableSelectionChange = (selection: any[], tabId: string) => {
  selectedRowsMap.value[tabId] = Array.isArray(selection) ? selection : [];
};

// 字段编辑处理
const handleFieldEdit = (row: any, field: string, value: any, tabId: string) => {
  const currentData = tableDataMap.value[tabId] || [];
  const fieldIndex = currentData.findIndex((f: any) => f.id === row.id);
  if (fieldIndex !== -1) {
    (currentData[fieldIndex] as any)[field] = value;
    tableDataMap.value[tabId] = [...currentData];
  }
};

// 长度列排序比较（按数值比较）
const compareLength = (a: any, b: any) => {
  const av = Number(a?.length ?? 0);
  const bv = Number(b?.length ?? 0);
  return av - bv;
};

// 格式化单元格值
const formatCellValue = (value: any, column: any) => {
  if (column.formatter) {
    return column.formatter({ cellValue: value });
  }
  return value;
};

// 添加字段
const handleAddField = (tab: TabItem) => {
  const newField: TableField = {
    id: Date.now() + Math.random(),
    name: "",
    type: "STRING",
    description: "",
  };

  // 模型表特有字段
  if (tab.type === "model") {
    (newField as any).length = 8;
    (newField as any).isKey = false;
    (newField as any).isNullable = false;
  }

  if (!tableDataMap.value[tab.id]) {
    tableDataMap.value[tab.id] = [];
  }
  tableDataMap.value[tab.id].push(newField);
  ElMessage.success("已添加 1 个字段");
};

// 删除字段
const handleDeleteField = (tab: TabItem) => {
  const currentTab = activeTabs.value.find((tab) => tab.id === activeTabId.value);
  const rows = currentSelectedRows.value;
  if (!currentTab || rows.length === 0) return;
  if (rows.length > 0) {
    const ids = rows.map((record: any) => record.id);
    const deletedCount = rows.length;

    tableDataMap.value[tab.id] = tableDataMap.value[tab.id].filter(
      (field) => !ids.includes(field.id)
    );

    selectedRowsMap.value[currentTab.id] = [];
    ElMessage.success(`已删除 ${deletedCount} 个字段`);
  } else {
    ElMessage.warning("请先选择要删除的字段");
  }
};

// 插入字段
const handleInsertField = (tab: TabItem) => {
  const rows = selectedRowsMap.value[tab.id] || [];
  if (rows.length === 1) {
    const currentData = tableDataMap.value[tab.id] || [];
    const selectedIndex = currentData.findIndex((field: any) => field.id === rows[0].id);

    if (selectedIndex !== -1) {
      const newField: TableField = {
        id: Date.now() + Math.random(),
        name: "",
        type: "STRING",
        description: "",
      };

      // 模型表特有字段
      if (tab.type === "model") {
        (newField as any).length = 8;
        (newField as any).isKey = false;
        (newField as any).isNullable = false;
      }

      currentData.splice(selectedIndex, 0, newField);
      tableDataMap.value[tab.id] = [...currentData];
      selectedRowsMap.value[tab.id] = [newField];
      ElMessage.success("字段插入成功");
    }
  } else {
    ElMessage.warning("请先选择一个字段进行插入");
  }
};

// 上移字段
const handleMoveUp = (tab: TabItem) => {
  const rows = selectedRowsMap.value[tab.id] || [];
  if (rows.length === 1) {
    const currentData = tableDataMap.value[tab.id] || [];
    const selectedIndex = currentData.findIndex((field: any) => field.id === rows[0].id);

    if (selectedIndex > 0) {
      const temp = currentData[selectedIndex];
      currentData[selectedIndex] = currentData[selectedIndex - 1];
      currentData[selectedIndex - 1] = temp;
      tableDataMap.value[tab.id] = [...currentData];
      selectedRowsMap.value[tab.id] = [temp];
      ElMessage.success("字段上移成功");
    } else {
      ElMessage.warning("已经是第一个字段，无法上移");
    }
  } else {
    ElMessage.warning("请先选择一个字段进行移动");
  }
};

// 下移字段
const handleMoveDown = (tab: TabItem) => {
  const rows = selectedRowsMap.value[tab.id] || [];
  if (rows.length === 1) {
    const currentData = tableDataMap.value[tab.id] || [];
    const selectedIndex = currentData.findIndex((field: any) => field.id === rows[0].id);

    if (selectedIndex < currentData.length - 1 && selectedIndex !== -1) {
      const temp = currentData[selectedIndex];
      currentData[selectedIndex] = currentData[selectedIndex + 1];
      currentData[selectedIndex + 1] = temp;
      tableDataMap.value[tab.id] = [...currentData];
      selectedRowsMap.value[tab.id] = [temp];
      ElMessage.success("字段下移成功");
    } else {
      ElMessage.warning("已经是最后一个字段，无法下移");
    }
  } else {
    ElMessage.warning("请先选择一个字段进行移动");
  }
};

// 保存表格
const handleSave = async (tab: TabItem) => {
  const tableData = tableDataMap.value[tab.id] || [];
  // 校验规则
  const validationErrors: string[] = [];

  tableData.forEach((field, index) => {
    const rowNumber = index + 1;

    if (!field.name || field.name.trim() === "") {
      validationErrors.push(`第${rowNumber}行：字段名称不能为空`);
    }

    if (tab.type === "model" && field.length !== undefined && field.length !== null) {
      const length = Number(field.length);
      if (isNaN(length) || length <= 0) {
        validationErrors.push(`第${rowNumber}行：字段长度必须大于0`);
      }
    }
  });

  if (validationErrors.length > 0) {
    await ElMessageBox.alert(`请修正以下错误：\n\n${validationErrors.join("\n")}`, "校验失败", {
      confirmButtonText: "确定",
      type: "warning",
    });
    return;
  }
  //把当前数据直接保存到模板里面
  const res = await TemplateAPI.updateFieldsById({
    tableId: stripTypePrefix(selectedNode.value?.id),
    fields: tableDataMap.value[activeTabId.value].map((item) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { id: _id, ...rest } = item;
      return rest;
    }),
  });
  if (res) {
    ElMessage.success("表结构保存成功");
    const currentTab = activeTabs.value.find((tab) => tab.id === activeTabId.value);
    if (currentTab && selectedNode.value) {
      // 更新树节点中的字段数据
      selectedNode.value.fields = tableDataMap.value[activeTabId.value];
      console.log("已更新树节点字段数据:", selectedNode.value.fields);
    }
  }
};

const currentType = ref("");
// 将API返回的模板数据转换为树形结构
const transformTemplateDataToTree = (templateData: any[]): TreeNode[] => {
  const result: TreeNode[] = [];

  // 按类型分组模板数据
  const modelTemplates = templateData.filter((template) => template.type === 1);
  const historyTemplates = templateData.filter((template) => template.type === 2);

  // 创建模型库根节点
  if (modelTemplates.length > 0) {
    currentType.value = "1";
    const modelRootNode: TreeNode = {
      id: "model-root",
      name: "关系库",
      alias: "",
      type: "model",
      description: "关系库",
      children: [],
    };

    modelTemplates.forEach((template) => {
      // 创建数据库节点
      const dbNode: TreeNode = {
        id: template.id,
        name: template.dbName,
        alias: template.alias,
        type: "database",
        description: template.description,
        children: [],
      };
      // 创建schema节点
      const schemaNode: TreeNode = {
        id: `${template.id}-schema`,
        name: template.schemaName,
        alias: "",
        type: "schema",
        description: `Schema: ${template.schemaName}`,
        children: [],
      };

      // 创建表节点
      if (template.tables && template.tables.length > 0) {
        template.tables.forEach((table: any) => {
          // 转换字段数据格式
          const fields: TableField[] = table.fields
            ? table.fields.map((field: any) => ({
                id: field.id,
                name: field.name,
                type: getFieldTypeName(field.type),
                length: field.length,
                isKey: field.isKey,
                isNullable: field.isNullable,
                description: field.description,
              }))
            : [];

          const tableNode: TreeNode = {
            id: `model-${table.id}`,
            name: table.name,
            alias: table.alias || "",
            type: "table",
            description: table.description || "",
            fields, // 保存字段数据到表节点
          };
          schemaNode.children!.push(tableNode);
        });
      }
      if (template.schemaName) {
        dbNode.children!.push(schemaNode);
      }

      modelRootNode.children!.push(dbNode);
    });
    result.push(modelRootNode);
  }

  // 创建历史库根节点
  if (historyTemplates.length > 0) {
    currentType.value = "2";
    const historyRootNode: TreeNode = {
      id: "history-root",
      name: "时序库",
      alias: "",
      type: "history",
      description: "时序库",
      children: [],
    };
    historyTemplates.forEach((template) => {
      // 创建数据库节点
      const dbNode: TreeNode = {
        id: template.id,
        name: template.dbName,
        alias: template.alias,
        type: "database",
        description: template.description,
        children: [],
      };
      // 创建表节点
      if (template.tables && template.tables.length > 0) {
        template.tables.forEach((table: any) => {
          // 转换字段数据格式
          const fields: TableField[] = table.fields
            ? table.fields.map((field: any) => ({
                id: field.id,
                name: field.name,
                type: getFieldTypeName(field.type),
                length: field.length,
                isKey: field.isKey,
                isNullable: field.isNullable,
                description: field.description,
              }))
            : [];

          const tableNode: TreeNode = {
            id: `history-${table.id}`,
            name: table.name,
            alias: table.alias || "",
            type: "table",
            description: table.description || "",
            tagNames: table.tagNames || [],
            fields, // 保存字段数据到表节点
          };
          dbNode.children!.push(tableNode);
        });
      }
      historyRootNode.children!.push(dbNode);
    });

    result.push(historyRootNode);
  }

  return result;
};
const queryParams = reactive({
  ids: [] as string[],
  page: 1,
  type: 0,
  pageSize: 1000,
  returnTotal: true,
});
onMounted(async () => {
  // 获取URL中的templateId参数
  const templateId = route.query.templateId as string;

  if (templateId) {
    // 构建查询参数
    const templateId = route.query.templateId;
    if (templateId) {
      queryParams.ids = [templateId as string];
    }
    try {
      // 调用TemplateAPI获取模板列表
      const res = await TemplateAPI.getTemplateList(queryParams);
      console.log("获取到的模板数据:", res);

      // 如果API返回了数据，使用转换函数转换为树形结构
      if (res.templates && Array.isArray(res.templates) && res.templates.length > 0) {
        // 缓存原始数据
        templateDataCache.value = res.templates;
        const transformedData = transformTemplateDataToTree(res.templates);
        treeData.value = transformedData;
        console.log("转换后的树形数据:", transformedData);
      } else {
        // 如果没有数据，使用默认的树形数据
        treeData.value = [];
      }
    } catch (error) {
      console.error("获取模板数据失败:", error);
      ElMessage.error("获取模板数据失败");
      // 出错时使用默认的树形数据
      treeData.value = [];
    }
  }
});
</script>

<style scoped lang="scss">
/* 分割线按钮样式 */
:deep(.gutter-horizontal) {
  position: relative;
  background: var(--sidebar-split-color);
  border-right: 1px solid var(--sidebar-split-color);
  border-left: 1px solid var(--sidebar-split-color);

  &::before {
    position: absolute;
    top: 50%;
    left: 50%;
    z-index: 10;
    width: 32px;
    height: 32px;
    cursor: pointer;
    content: "";
    background: var(--sidebar-background);
    border: 2px solid #fff;
    border-radius: 50%;
    box-shadow: 0 2px 8px rgba(64, 158, 255, 0.3);
    transform: translate(-50%, -50%);
    transition: all 0.3s ease;
  }

  &::after {
    position: absolute;
    top: 50%;
    left: 50%;
    z-index: 11;
    width: 16px;
    height: 16px;
    pointer-events: none;
    content: "";
    background-image: url("@/assets/icons/shensuo.svg");
    background-repeat: no-repeat;
    background-position: center;
    background-size: contain;
    filter: brightness(0) invert(1);
    transform: translate(-50%, -50%);
  }

  &:hover::before {
    background: var(--sidebar-background);
    box-shadow: 0 4px 12px rgba(64, 158, 255, 0.4);
    transform: translate(-50%, -50%) scale(1.1);
  }

  &:active::before {
    transform: translate(-50%, -50%) scale(0.95);
  }
}

.table-manage-container {
  display: flex;
  flex-direction: column;
  height: calc(100% - 16px);
  padding: 16px;
  overflow: hidden;
  background-color: var(--el-bg-color-page);

  .main-content {
    display: flex;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  .sidebar {
    display: flex;
    flex-direction: column;
    background-color: var(--menu-background);

    .tree-container {
      flex: 1;
      padding: 8px;
      overflow-x: hidden;
      overflow-y: auto;

      .tree-header {
        margin-bottom: 16px;

        :where(.search-container-11) {
          margin-bottom: 12px;

          .el-input {
            /* stylelint-disable-next-line no-descending-specificity */
            .el-input__wrapper {
              border-radius: 6px;
            }
          }
        }
      }

      .tree-node {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        cursor: pointer;
        border: 1px solid transparent;
        border-radius: 4px;
        transition: all 0.2s ease;

        &.active {
          background-color: var(--el-tree-active-color);
          border-color: var(--el-color-primary);
        }

        .node-content {
          display: flex;
          flex: 1;
          align-items: center;

          .node-label {
            font-size: 14px;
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

    .tab-container {
      display: flex;
      flex: 1;
      flex-direction: column;
      overflow: hidden;

      .custom-tabs {
        display: flex;
        flex-direction: column;
        height: 100%;

        :deep(.el-tabs__header) {
          margin: 0 0 16px 0;
          border-bottom: 1px solid var(--el-border-color-lighter);

          .el-tabs__nav-wrap {
            padding: 0 16px;
          }

          .el-tabs__nav {
            border: none;
          }

          .el-tabs__item {
            padding: 8px 16px;
            margin-right: 4px;
            color: var(--el-text-color-regular);
            background-color: var(--el-fill-color-light);
            border: 1px solid var(--el-border-color);
            border-bottom: none;
            border-radius: 6px 6px 0 0;
            transition: all 0.3s ease;

            &:hover {
              color: var(--el-text-color-primary);
              background-color: var(--el-fill-color);
            }

            &.is-active {
              color: white;
              background-color: var(--el-color-primary);
              border-color: var(--el-color-primary);
            }

            .el-tabs__close {
              visibility: visible;
              margin-left: 8px;
              color: inherit;
              opacity: 1;
              transition: color 0.3s ease;

              &:hover {
                color: var(--el-color-danger);
              }
            }
          }
        }

        :deep(.el-tabs__content) {
          flex: 1;
          padding: 0 16px 16px 16px;
          overflow: hidden;
        }

        :deep(.el-tab-pane) {
          height: 100%;
          overflow: hidden;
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
  }

  .table-editor {
    display: flex;
    flex: 1;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    background-color: var(--el-bg-color);

    .table-header {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
      justify-content: space-between;
      padding: 16px;
      margin-bottom: 16px;
      background-color: var(--el-fill-color-lighter);
      border: 1px solid var(--el-border-color-lighter);
      border-radius: 8px;

      .table-name {
        display: flex;
        flex: 1 1 auto;
        align-items: center;
        min-width: 120px;
        font-size: 18px;
        font-weight: 600;
        color: var(--el-text-color-primary);

        &::before {
          margin-right: 8px;
          font-size: 16px;
          content: "📊";
        }
      }

      .table-actions {
        display: flex;
        flex: 0 0 auto;
        flex-wrap: wrap;
        gap: 8px;
      }
    }

    .table-wrapper {
      flex: 1;
      overflow: hidden;
      background-color: var(--el-bg-color);
      border: 1px solid var(--el-border-color-lighter);
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
    }

    :deep(.editable-table) {
      background-color: var(--el-bg-color);
      border-radius: 8px;

      .el-table__header {
        background-color: var(--el-fill-color-lighter);

        th {
          font-weight: 600;
          color: var(--el-text-color-primary);
          background-color: var(--el-fill-color-lighter);
          border-bottom: 2px solid var(--el-border-color);
        }
      }

      .el-table__body {
        tr {
          &:hover {
            background-color: var(--el-fill-color-light);
          }
        }

        td {
          padding: 12px 8px;
          color: var(--el-text-color-primary);
          background-color: var(--el-bg-color);
          border-bottom: 1px solid var(--el-border-color-lighter);
        }
      }

      .el-input,
      .el-select {
        width: 100%;

        /* stylelint-disable-next-line no-descending-specificity */
        .el-input__wrapper {
          border: 1px solid var(--el-border-color);
          border-radius: 4px;
          box-shadow: none;

          &:hover {
            border-color: var(--el-color-primary);
          }

          &.is-focus {
            border-color: var(--el-color-primary);
            box-shadow: 0 0 0 2px var(--el-color-primary-light-8);
          }
        }
      }

      .el-checkbox {
        .el-checkbox__input.is-checked .el-checkbox__inner {
          background-color: var(--el-color-primary);
          border-color: var(--el-color-primary);
        }
      }
    }
  }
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

.table-manage-container .editable-table {
  :deep(.el-input .el-input__wrapper) {
    border: none !important;
  }
  :deep(.el-table__body td) {
    padding: 2px 0 !important;
  }
  .el-table--default .el-table__cell {
    padding: 2px 0 !important;
  }
  :deep(.el-select .el-select__wrapper) {
    box-shadow: none !important;
  }
  :deep(.el-input .el-input__wrapper.is-focus) {
    box-shadow: none !important;
  }
}

.table-editor {
  // 小屏直接隐藏操作区，保留标题
  @media (max-width: 720px) {
    .table-header {
      .table-actions {
        display: none !important;
      }
    }
  }
}

// 目录提示文字样式
.dir-tip {
  font-size: 12px;
  color: #909399;
}
</style>
