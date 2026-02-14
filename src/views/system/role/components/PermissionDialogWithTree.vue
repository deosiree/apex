<template>
  <el-dialog
    v-model="dialogVisible"
    :title="'【' + roleName + '】权限配置'"
    width="80%"
    body-class="per-body"
    class="min-width-dialog permission-config-dialog"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div class="permission-config-container">
      <!-- 搜索框和操作按钮 -->
      <div class="search-toolbar">
        <el-input
          v-model="searchKeyword"
          placeholder="请输入关键字进行搜索"
          clearable
          class="search-input"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <div class="toolbar-buttons">
          <el-button type="primary" plain size="small" @click="selectAllMenus">全选</el-button>
          <el-button type="primary" plain size="small" @click="clearAllMenus">清空</el-button>
        </div>
      </div>

      <!-- 左右布局 -->
      <div class="permission-layout">
        <!-- 左侧：菜单树 -->
        <div class="menu-tree-section">
          <div class="section-title">菜单配置</div>
          <div class="tree-wrapper">
            <el-tree
              ref="menuTreeRef"
              :key="treeKey"
              :data="processedMenuTree"
              :props="treeProps"
              :default-expand-all="true"
              show-checkbox
              node-key="id"
              :check-strictly="true"
              :filter-node-method="filterNode"
              :default-checked-keys="defaultCheckedMenuIds"
              @check="handleMenuCheck"
              @node-click="handleMenuNodeClick"
            >
              <template #default="{ data }">
                <span class="tree-node">
                  <span class="node-label-wrapper">
                    <span
                      v-if="data.type !== undefined"
                      class="node-type-badge"
                      :class="{
                        'badge-catalog': data.type === MenuTypeEnum.CATALOG,
                        'badge-menu': data.type === MenuTypeEnum.MENU,
                      }"
                    >
                      {{ data.type === MenuTypeEnum.CATALOG ? "目录" : "菜单" }}
                    </span>
                    <span class="node-label">{{ data.menuName || data.name || "" }}</span>
                    <span v-if="isMenuRequired(data)" class="required-badge">必选</span>
                  </span>
                </span>
              </template>
            </el-tree>
          </div>
        </div>

        <!-- 中间分隔线 -->
        <div class="divider"></div>

        <!-- 右侧：按钮权限配置 -->
        <div class="button-permission-section">
          <div class="section-title">按钮权限配置</div>
          <div class="button-permission-content">
            <div v-if="selectedMenuNode" class="button-permission-table">
              <el-table
                :data="buttonPermissionList"
                border
                stripe
                :max-height="400"
                @selection-change="handleButtonSelectionChange"
              >
                <el-table-column type="selection" width="55" align="center" />
                <el-table-column label="按钮名称" prop="menuName" min-width="150">
                  <template #default="{ row }">
                    <span class="button-name">
                      <span class="button-badge">按钮</span>
                      {{ row.menuName || row.name || "" }}
                    </span>
                  </template>
                </el-table-column>
                <el-table-column label="备注" prop="remark" min-width="200" show-overflow-tooltip>
                  <template #default="{ row }">
                    <span>{{ row.remark || "-" }}</span>
                  </template>
                </el-table-column>
              </el-table>
            </div>
            <div v-else class="empty-state">
              <el-empty description="请先选择左侧菜单" :image-size="80" />
            </div>
          </div>
        </div>
      </div>

      <!-- 底部信息显示 -->
      <div class="bottom-info">
        <div class="info-item">
          <span class="info-label">菜单:</span>
          <span class="info-value">{{ currentMenuPath || "-" }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">已选按钮:</span>
          <span class="info-value">{{ selectedButtonNames || "-" }}</span>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="handleClose">取 消</el-button>
        <el-button type="primary" size="small" @click="handleSubmit">确 定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from "vue";
import { Search } from "@element-plus/icons-vue";
import type { PermNode, PermissionSubmitData } from "./types";
import { MenuTypeEnum } from "@/enums/system/menu.enum";

/**
 * 权限对话框组件属性
 */
interface Props {
  visible: boolean;
  roleName: string;
  roleId?: string | number;
  menuOptions: PermNode[];
  selectedIds: string[];
  requiredMenuIds?: string[];
}

/**
 * 权限对话框组件事件
 */
interface Emits {
  (e: "update:visible", value: boolean): void;
  (e: "update:selectedIds", value: string[]): void;
  (e: "submit", data: PermissionSubmitData & { buttonIds?: number[] }): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 菜单树引用
const menuTreeRef = ref();
const treeKey = ref(0);

// 搜索关键词
const searchKeyword = ref("");

// 选中的菜单节点
const selectedMenuNode = ref<PermNode | null>(null);

// 按钮权限列表
const buttonPermissionList = ref<PermNode[]>([]);

// 选中的按钮权限ID列表
const selectedButtonIds = ref<string[]>([]);

// 树组件配置
const treeProps = {
  children: "children",
  label: "menuName",
  disabled: "disabled",
};

/**
 * 过滤菜单树，只保留目录和菜单类型（排除按钮类型）
 */
const filteredMenuTree = computed(() => {
  function filterNodes(nodes: PermNode[]): PermNode[] {
    return nodes
      .filter((node) => {
        const nodeType = node.type;
        // 只保留目录(0)和菜单(1)类型，排除按钮(2)类型
        return nodeType === MenuTypeEnum.CATALOG || nodeType === MenuTypeEnum.MENU;
      })
      .map((node) => {
        const filteredNode = { ...node };
        if (filteredNode.children && filteredNode.children.length > 0) {
          filteredNode.children = filterNodes(filteredNode.children);
        }
        return filteredNode;
      });
  }
  return filterNodes(props.menuOptions || []);
});

/**
 * 处理菜单树数据，确保每个节点都有唯一的ID，并为必选菜单添加禁用属性
 */
const processedMenuTree = computed(() => {
  function processNodes(nodes: PermNode[]): PermNode[] {
    return nodes.map((node, index) => {
      const processedNode = { ...node };

      // 确保每个节点都有唯一的ID
      if (!processedNode.id && !processedNode.ID) {
        processedNode.id = `temp_${Date.now()}_${index}`;
      }

      // 如果是必选菜单，添加 disabled 属性（禁用取消勾选）
      const nodeId = String(processedNode.id || processedNode.ID || "");
      if (props.requiredMenuIds && props.requiredMenuIds.includes(nodeId)) {
        (processedNode as any).disabled = true;
      }

      // 递归处理子节点
      if (processedNode.children && processedNode.children.length > 0) {
        processedNode.children = processNodes(processedNode.children);
      }

      return processedNode;
    });
  }

  return processNodes(filteredMenuTree.value);
});

// 计算属性 - 默认选中的菜单ID（必选菜单）
const defaultCheckedMenuIds = computed(() => {
  return props.requiredMenuIds || [];
});

/**
 * 判断菜单是否是必选的
 */
function isMenuRequired(data: PermNode): boolean {
  if (!props.requiredMenuIds || props.requiredMenuIds.length === 0) {
    return false;
  }
  const nodeId = String(data.id || data.ID || "");
  return props.requiredMenuIds.includes(nodeId);
}

/**
 * 处理菜单树节点选择变化
 */
function handleMenuCheck(
  data: PermNode,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  checked: { checkedNodes: PermNode[]; halfCheckedNodes: PermNode[] }
) {
  const nodeId = String(data.id || data.ID || "");

  // 如果尝试取消选择必选菜单，阻止并恢复选中状态
  if (isMenuRequired(data)) {
    nextTick(() => {
      if (menuTreeRef.value) {
        const currentChecked = menuTreeRef.value.getCheckedKeys() as string[];
        if (!currentChecked.includes(nodeId)) {
          menuTreeRef.value.setCheckedKeys([...currentChecked, nodeId], true);
        }
      }
    });
    return;
  }

  // 使用 check-strictly="true" 时，只处理当前节点的选中状态，不处理父子关联
  // 获取当前所有选中的节点
  const currentCheckedKeys = (menuTreeRef.value?.getCheckedKeys() as string[]) || [];
  const requiredKeys = props.requiredMenuIds || [];

  // 判断当前节点是否被选中
  const isCurrentlyChecked = currentCheckedKeys.includes(nodeId);

  // 更新选中列表：只包含当前选中的节点和必选节点
  let updatedCheckedKeys: string[];
  if (isCurrentlyChecked) {
    // 如果当前节点被选中，添加到列表
    updatedCheckedKeys = [...new Set([...currentCheckedKeys, ...requiredKeys])];
  } else {
    // 如果当前节点被取消选中，从列表中移除（但保留必选节点）
    updatedCheckedKeys = currentCheckedKeys.filter(
      (id) => id !== nodeId || requiredKeys.includes(id)
    );
    updatedCheckedKeys = [...new Set([...updatedCheckedKeys, ...requiredKeys])];
  }

  emit("update:selectedIds", updatedCheckedKeys);
}

/**
 * 从原始菜单数据中查找指定菜单节点（包含按钮权限）
 */
function findMenuNodeInOriginalData(menuId: string | number, nodes: PermNode[]): PermNode | null {
  const targetId = String(menuId);
  for (const node of nodes) {
    const nodeId = String(node.id || node.ID || "");
    if (nodeId === targetId) {
      return node;
    }
    if (node.children && node.children.length > 0) {
      const found = findMenuNodeInOriginalData(menuId, node.children);
      if (found) return found;
    }
  }
  return null;
}

/**
 * 处理菜单节点点击事件
 */
function handleMenuNodeClick(data: PermNode) {
  selectedMenuNode.value = data;

  // 从原始 menuOptions 中查找该菜单节点（包含按钮权限）
  const menuId = data.id || data.ID;
  if (!menuId) {
    buttonPermissionList.value = [];
    selectedButtonIds.value = [];
    return;
  }

  // 从原始数据中查找，因为 filteredMenuTree 已经过滤掉了按钮类型
  const originalMenuNode = findMenuNodeInOriginalData(menuId, props.menuOptions);

  // 获取该菜单下的按钮权限（类型为BUTTON的子节点）
  const buttonPermissions: PermNode[] = [];
  function collectButtonPermissions(nodes: PermNode[]) {
    if (!nodes || !Array.isArray(nodes)) return;
    nodes.forEach((node) => {
      if (node.type === MenuTypeEnum.BUTTON) {
        buttonPermissions.push(node);
      }
      if (node.children && node.children.length > 0) {
        collectButtonPermissions(node.children);
      }
    });
  }

  // 从原始节点中收集按钮权限
  if (originalMenuNode && originalMenuNode.children && originalMenuNode.children.length > 0) {
    collectButtonPermissions(originalMenuNode.children);
  }

  buttonPermissionList.value = buttonPermissions;

  // 初始化选中状态：如果菜单已选中，默认选中所有按钮权限
  const menuIdStr = String(menuId);
  const isMenuSelected = props.selectedIds.includes(menuIdStr);
  const isMenuRequired = props.requiredMenuIds?.includes(menuIdStr) || false;

  if (isMenuSelected || isMenuRequired) {
    // 如果是必选菜单或已选中的菜单，默认全选按钮权限
    selectedButtonIds.value = buttonPermissions
      .map((btn) => String(btn.id || btn.ID || ""))
      .filter(Boolean);
  } else {
    selectedButtonIds.value = [];
  }
}

/**
 * 处理按钮权限选择变化
 */
function handleButtonSelectionChange(selection: PermNode[]) {
  selectedButtonIds.value = selection
    .map((item) => String(item.id || item.ID || ""))
    .filter(Boolean);
}

/**
 * 全选菜单
 */
function selectAllMenus() {
  if (menuTreeRef.value) {
    const allKeys = getAllMenuNodeKeys(processedMenuTree.value);
    menuTreeRef.value.setCheckedKeys(allKeys);

    // 更新选中ID列表
    const checkedNodes = menuTreeRef.value.getCheckedNodes();
    const allMenuIds: string[] = [];
    function collectMenuIds(nodes: PermNode[]) {
      nodes.forEach((node) => {
        const nodeId = String(node.id || node.ID || "");
        if (nodeId) {
          allMenuIds.push(nodeId);
        }
        if (node.children && node.children.length > 0) {
          collectMenuIds(node.children);
        }
      });
    }
    collectMenuIds(checkedNodes);
    emit("update:selectedIds", [...new Set(allMenuIds)]);
  }
}

/**
 * 清空菜单选择（但保留必选菜单）
 */
function clearAllMenus() {
  const requiredKeys = props.requiredMenuIds || [];
  emit("update:selectedIds", [...requiredKeys]);
  if (menuTreeRef.value) {
    menuTreeRef.value.setCheckedKeys(requiredKeys as any);
  }
  selectedMenuNode.value = null;
  buttonPermissionList.value = [];
  selectedButtonIds.value = [];
}

/**
 * 获取所有菜单节点的key（不包括按钮类型）
 */
function getAllMenuNodeKeys(data: PermNode[]): (string | number)[] {
  const keys: (string | number)[] = [];

  function traverse(nodes: PermNode[]) {
    for (const node of nodes) {
      const nodeType = node.type;
      // 只收集目录和菜单类型，排除按钮类型
      if (nodeType === MenuTypeEnum.CATALOG || nodeType === MenuTypeEnum.MENU) {
        const nodeId = node.id || node.ID;
        if (nodeId) {
          keys.push(nodeId);
        }
      }
      if (node.children && node.children.length > 0) {
        traverse(node.children);
      }
    }
  }

  traverse(data);
  return keys;
}

/**
 * 树节点过滤方法
 */
function filterNode(value: string, data: PermNode): boolean {
  if (!value) return true;
  const keyword = value.toLowerCase().trim();
  if (!keyword) return true;

  const menuName = ((data.menuName || data.name || "") as string).toLowerCase();
  return menuName.includes(keyword);
}

/**
 * 获取当前菜单路径
 */
const currentMenuPath = computed(() => {
  if (!selectedMenuNode.value) return "";
  // 构建菜单路径（可以递归查找父节点）
  function getMenuPath(node: PermNode, path: string[] = []): string[] {
    const name = node.menuName || node.name || "";
    if (name) {
      path.unshift(name);
    }
    // 这里可以递归查找父节点，但需要完整的树结构
    // 简化处理：只显示当前菜单名称
    return path;
  }
  return getMenuPath(selectedMenuNode.value).join("/");
});

/**
 * 获取已选按钮名称
 */
const selectedButtonNames = computed(() => {
  if (selectedButtonIds.value.length === 0) return "-";
  const selectedButtons = buttonPermissionList.value.filter((btn) => {
    const btnId = String(btn.id || btn.ID || "");
    return selectedButtonIds.value.includes(btnId);
  });
  return selectedButtons.map((btn) => btn.menuName || btn.name || "").join("、");
});

// 计算属性
const dialogVisible = computed({
  get: () => props.visible,
  set: (value) => emit("update:visible", value),
});

// 监听搜索关键词变化，过滤树节点
watch(
  () => searchKeyword.value,
  (val) => {
    if (menuTreeRef.value) {
      menuTreeRef.value.filter(val);
    }
  }
);

// 监听选中ID变化（外部更新）
watch(
  () => props.selectedIds,
  (newIds) => {
    nextTick(() => {
      if (menuTreeRef.value) {
        // 只勾选菜单类型的节点
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const menuOnlyIds = newIds.filter((id) => {
          // 这里可以根据需要验证ID是否对应菜单类型
          return true;
        });
        menuTreeRef.value.setCheckedKeys(menuOnlyIds as any, true);
      }
    });
  },
  { deep: true }
);

// 监听菜单选项变化
watch(
  () => props.menuOptions,
  () => {
    treeKey.value++;
    nextTick(() => {
      if (menuTreeRef.value) {
        menuTreeRef.value.setCheckedKeys(props.selectedIds as any, true);
        // 如果当前选中的菜单节点存在，重新加载其按钮权限
        if (selectedMenuNode.value) {
          handleMenuNodeClick(selectedMenuNode.value);
        }
      }
    });
  },
  { immediate: true, deep: true }
);

// 监听选中ID变化，自动选中必选菜单的按钮权限
watch(
  () => props.selectedIds,
  (newIds) => {
    // 如果当前选中的菜单节点是必选菜单，自动选中其所有按钮权限
    if (selectedMenuNode.value) {
      const menuId = String(selectedMenuNode.value.id || selectedMenuNode.value.ID || "");
      const isMenuRequired = props.requiredMenuIds?.includes(menuId) || false;
      const isMenuSelected = newIds.includes(menuId);

      if (isMenuRequired || isMenuSelected) {
        // 自动选中所有按钮权限
        selectedButtonIds.value = buttonPermissionList.value
          .map((btn) => String(btn.id || btn.ID || ""))
          .filter(Boolean);
      }
    }
  },
  { deep: true }
);

// 监听对话框打开，自动选中必选菜单的按钮权限
watch(
  () => props.visible,
  (isVisible) => {
    if (isVisible && props.requiredMenuIds && props.requiredMenuIds.length > 0) {
      // 对话框打开时，为所有必选菜单自动选中其按钮权限
      nextTick(() => {
        // 这里会在菜单被点击时自动处理，不需要额外逻辑
      });
    }
  }
);

/**
 * 关闭对话框
 */
function handleClose(): void {
  searchKeyword.value = "";
  selectedMenuNode.value = null;
  buttonPermissionList.value = [];
  selectedButtonIds.value = [];
  dialogVisible.value = false;
}

/**
 * 提交权限配置
 */
function handleSubmit(): void {
  if (props.roleId) {
    // 确保必选菜单始终在提交的数据中
    let finalMenuIds = [...props.selectedIds];
    if (props.requiredMenuIds && props.requiredMenuIds.length > 0) {
      finalMenuIds = [...new Set([...finalMenuIds, ...props.requiredMenuIds])];
    }

    // 收集所有选中的按钮权限ID
    const allButtonIds: number[] = [];

    // 遍历所有选中的菜单，收集它们的按钮权限
    function collectButtonIds(menuIds: string[], nodes: PermNode[]) {
      nodes.forEach((node) => {
        const nodeId = String(node.id || node.ID || "");
        const nodeType = node.type;

        // 只处理目录和菜单类型，跳过按钮类型
        if (nodeType === MenuTypeEnum.CATALOG || nodeType === MenuTypeEnum.MENU) {
          if (menuIds.includes(nodeId)) {
            // 如果菜单被选中，收集其下的按钮权限
            if (node.children && node.children.length > 0) {
              node.children.forEach((child) => {
                if (child.type === MenuTypeEnum.BUTTON) {
                  const btnId = Number(child.id || child.ID || 0);
                  const btnIdStr = String(btnId);
                  // 如果按钮在选中列表中，或者菜单是必选的（默认全选按钮）
                  const isMenuRequired = props.requiredMenuIds?.includes(nodeId) || false;
                  if (btnId && (selectedButtonIds.value.includes(btnIdStr) || isMenuRequired)) {
                    allButtonIds.push(btnId);
                  }
                }
              });
            }
          }
        }

        // 递归处理子节点
        if (node.children && node.children.length > 0) {
          collectButtonIds(menuIds, node.children);
        }
      });
    }

    collectButtonIds(finalMenuIds.map(String), props.menuOptions);

    emit("submit", {
      roleId: props.roleId,
      menuIds: finalMenuIds.map((id) => parseInt(id, 10)),
      buttonIds: allButtonIds,
    });
  }
}
</script>

<style scoped lang="scss">
.permission-config-dialog {
  :deep(.el-dialog__body) {
    padding: 16px;
  }
}

.permission-config-container {
  display: flex;
  flex-direction: column;
  height: 600px;
}

.search-toolbar {
  display: flex;
  flex-shrink: 0;
  gap: 12px;
  align-items: center;
  margin-bottom: 16px;

  .search-input {
    flex: 1;
  }

  .toolbar-buttons {
    display: flex;
    gap: 8px;
  }
}

.permission-layout {
  display: flex;
  flex: 1;
  gap: 16px;
  min-height: 0;
}

.menu-tree-section,
.button-permission-section {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.section-title {
  flex-shrink: 0;
  margin-bottom: 12px;
  font-size: 14px;
  font-weight: 500;
  color: var(--el-text-color-primary);
}

.tree-wrapper {
  flex: 1;
  min-height: 0;
  padding: 8px;
  overflow-y: auto;
  border: 1px solid var(--el-border-color);
  border-radius: 4px;
}

.divider {
  flex-shrink: 0;
  width: 2px;
  background-color: var(--el-border-color);
}

.button-permission-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.button-permission-table {
  flex: 1;
  min-height: 0;
}

.empty-state {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
}

.bottom-info {
  display: flex;
  flex-shrink: 0;
  justify-content: space-between;
  padding-top: 12px;
  margin-top: 16px;
  border-top: 1px solid var(--el-border-color);

  .info-item {
    display: flex;
    gap: 8px;
    align-items: center;
    font-size: 13px;

    .info-label {
      color: var(--el-text-color-regular);
    }

    .info-value {
      font-weight: 500;
      color: var(--el-color-danger);
    }
  }
}

// 树节点样式
.tree-node {
  display: flex;
  align-items: center;

  .node-label-wrapper {
    display: inline-flex;
    gap: 6px;
    align-items: center;
  }

  .node-label {
    font-size: 14px;
    color: var(--el-text-color-primary);
  }

  .required-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 6px;
    margin-left: 6px;
    font-size: 10px;
    line-height: 1.2;
    color: #fff;
    white-space: nowrap;
    background-color: #f56c6c;
    border-radius: 4px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  }

  .node-type-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 6px;
    margin-right: 2px;
    font-size: 10px;
    line-height: 1.2;
    white-space: nowrap;
    border-radius: 4px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);

    &.badge-catalog {
      color: #fff;
      background-color: #67c23a;
    }

    &.badge-menu {
      color: #fff;
      background-color: #409eff;
    }
  }
}

.button-name {
  display: flex;
  gap: 6px;
  align-items: center;

  .button-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 6px;
    font-size: 10px;
    line-height: 1.2;
    color: #fff;
    white-space: nowrap;
    background-color: #e6a23c;
    border-radius: 4px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  }
}

// 树组件样式调整
:deep(.el-tree) {
  .el-tree-node__content {
    height: 32px;
    line-height: 32px;
  }

  .el-tree-node__label {
    font-size: 14px;
  }

  .el-checkbox {
    margin-right: 8px;
  }
}

// 滚动条样式
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;

  &:hover {
    background: #a8a8a8;
  }
}

.dialog-footer {
  text-align: right;
}
</style>
