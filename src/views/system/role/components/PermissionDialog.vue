<template>
  <el-dialog
    v-model="dialogVisible"
    :title="'【' + roleName + '】权限配置'"
    :size="drawerSize"
    body-class="per-body"
    @close="handleClose"
  >
    <div class="mb-3 color-#909399 flex justify-between items-center">
      <span>超级管理员拥有系统所有权限</span>
      <div class="flex items-center gap-2">
        <el-button type="default" @click="handleSelectAllInActiveTab">全选</el-button>
        <el-button type="default" @click="handleClearInActiveTab">清空</el-button>
      </div>
    </div>
    <el-tabs v-model="activePermTab" type="border-card">
      <el-tab-pane
        v-for="tab in menuPermOptions"
        :key="tab.id"
        :label="getNodeTitle(tab)"
        :name="String(tab.id)"
      >
        <div v-for="group in tab.children || []" :key="group.id" class="mb-4">
          <el-checkbox
            v-model="parentCheckboxStates[String(group.id)]"
            :indeterminate="getGroupIndeterminate(group)"
            @change="(checked) => handleParentCheckboxChange(group, checked)"
          >
            {{ getNodeTitle(group) }}
          </el-checkbox>
          <el-checkbox-group
            v-model="selectedMenuIds"
            class="pl-15px mt-10px"
            @change="() => handleChildCheckboxChange(group)"
          >
            <div class="flex flex-wrap gap-2">
              <el-checkbox
                v-for="item in group.children || []"
                :key="item.id"
                :value="String(item.id)"
              >
                {{ getNodeTitle(item) }}
              </el-checkbox>
            </div>
          </el-checkbox-group>
          <el-divider class="mt-3" />
        </div>
      </el-tab-pane>
    </el-tabs>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">取 消</el-button>
        <el-button type="primary" @click="handleSubmit">确 定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { useAppStore } from "@/store/modules/app.store";
import { DeviceEnum } from "@/enums/settings/device.enum";
import type { PermNode, PermissionSubmitData } from "./types";

// 定义组件属性
interface Props {
  visible: boolean;
  roleName: string;
  roleId?: string | number;
  menuOptions: PermNode[];
  selectedIds: string[];
}

// 定义组件事件
interface Emits {
  (e: "update:visible", value: boolean): void;
  (e: "update:selectedIds", value: string[]): void;
  (e: "submit", data: PermissionSubmitData): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const appStore = useAppStore();

// 计算属性
const dialogVisible = computed({
  get: () => props.visible,
  set: (value) => emit("update:visible", value),
});

const selectedMenuIds = computed({
  get: () => props.selectedIds,
  set: (value) => emit("update:selectedIds", value),
});

const menuPermOptions = computed<PermNode[]>(() => props.menuOptions || []);

const drawerSize = computed(() => (appStore.device === DeviceEnum.DESKTOP ? "600px" : "90%"));

// 当前标签
const activePermTab = ref<string>("");

// 父级复选框的独立选中状态
const parentCheckboxStates = ref<Record<string, boolean>>({});

// 设置默认激活第一个tab
const setDefaultActiveTab = () => {
  if (Array.isArray(menuPermOptions.value) && menuPermOptions.value.length > 0) {
    const first = menuPermOptions.value[0];
    activePermTab.value = String(first.id);
  }
};

// 工具函数
function getNodeTitle(node: any) {
  return node.menuName || "";
}
// 收集指定节点的所有权限ID（包括父级和子级）
function collectAllIds(nodes: PermNode[] | undefined): string[] {
  if (!Array.isArray(nodes)) return [];
  const ids: string[] = [];

  nodes.forEach((node) => {
    // 收集当前节点（父级）的ID
    const nodeId = String(node.id || node.ID || "");
    if (nodeId !== "") {
      ids.push(nodeId);
    }

    // 收集所有子节点的ID
    if (Array.isArray(node.children)) {
      node.children.forEach((child) => {
        const childId = String(child.id || child.ID || "");
        if (childId !== "") {
          ids.push(childId);
        }
      });
    }
  });
  return ids;
}

function findActiveTabNode(): PermNode | undefined {
  return menuPermOptions.value.find(
    (n) => String(n.ID ?? n.id ?? "") === String(activePermTab.value)
  );
}

// 事件处理函数
function handleSelectAllInActiveTab() {
  const tab = findActiveTabNode();
  if (!tab) return;
  // 收集当前tab下所有权限ID（包括父级和子级）
  const allIds = collectAllIds(tab.children);
  // 合并到已选中的ID中，去重
  const newSelectedIds = Array.from(new Set([...selectedMenuIds.value, ...allIds]));
  selectedMenuIds.value = newSelectedIds;

  // 直接设置所有父级复选框为选中状态
  if (tab.children) {
    tab.children.forEach((group) => {
      const groupId = String(group.id || group.ID || "");
      if (groupId !== "") {
        parentCheckboxStates.value[groupId] = true;
      }
    });
  }
}

function handleClearInActiveTab() {
  const tab = findActiveTabNode();
  if (!tab) return;
  // 收集当前tab下所有权限ID（包括父级和子级）
  const tabIds = collectAllIds(tab.children);

  // 从已选中的ID中移除当前tab的所有ID
  selectedMenuIds.value = selectedMenuIds.value.filter((id) => !tabIds.includes(id));

  // 直接设置所有父级复选框为未选中状态
  if (tab.children) {
    tab.children.forEach((group) => {
      const groupId = String(group.id || group.ID || "");
      if (groupId !== "") {
        parentCheckboxStates.value[groupId] = false;
      }
    });
  }
}

// 获取指定组的子级ID列表（只包含子级权限）
function getGroupChildIds(group: PermNode): string[] {
  const ids: string[] = [];
  // 只添加子级权限ID，不添加父级权限ID
  if (Array.isArray(group.children)) {
    group.children.forEach((child) => {
      const childId = String(child.id || child.ID || "");
      if (childId !== "") {
        ids.push(childId);
      }
    });
  }
  return ids;
}

// 获取指定组的所有ID列表（包括父级和子级）
function getGroupAllIds(group: PermNode): string[] {
  const ids: string[] = [];
  // 添加父级权限ID
  const groupId = String(group.id || group.ID || "");
  if (groupId !== "") {
    ids.push(groupId);
  }

  // 添加子级权限ID
  if (Array.isArray(group.children)) {
    group.children.forEach((child) => {
      const childId = String(child.id || child.ID || "");
      if (childId !== "") {
        ids.push(childId);
      }
    });
  }
  return ids;
}

// 统一ID类型转换函数
function normalizeId(id: number | string): string {
  return String(id);
}

// 检查ID是否在选中列表中
function isIdSelected(id: number | string): boolean {
  const normalizedId = normalizeId(id);
  return selectedMenuIds.value.includes(normalizedId);
}

// 获取组的半选状态
function getGroupIndeterminate(group: PermNode): boolean {
  const childIds = getGroupChildIds(group);
  if (childIds.length === 0) return false;

  const selectedCount = childIds.filter((id) => isIdSelected(id)).length;
  return selectedCount > 0 && selectedCount < childIds.length;
}

// 获取组的全选状态
function getGroupChecked(group: PermNode): boolean {
  const childIds = getGroupChildIds(group);
  if (childIds.length === 0) return false;
  return childIds.every((id) => isIdSelected(id));
}

// 处理父级复选框变化
function handleParentCheckboxChange(group: PermNode, checked: any) {
  const isChecked = Boolean(checked);
  const allIds = getGroupAllIds(group);
  if (isChecked) {
    // 全选：添加所有权限ID（包括父级和子级）
    const newSelectedIds = Array.from(new Set([...selectedMenuIds.value, ...allIds]));
    selectedMenuIds.value = newSelectedIds;
  } else {
    // 取消全选：移除所有权限ID（包括父级和子级）
    selectedMenuIds.value = selectedMenuIds.value.filter((id) => !allIds.includes(id));
  }
}

function handleChildCheckboxChange(group: PermNode) {
  const groupId = String(group.id);
  if (groupId !== "") {
    const isAllChildrenSelected = getGroupChecked(group);
    parentCheckboxStates.value[groupId] = isAllChildrenSelected;
  }
}

function handleClose() {
  // 清空所有选中与状态
  selectedMenuIds.value = [];
  parentCheckboxStates.value = {};
  activePermTab.value = "";
  dialogVisible.value = false;
}

function handleSubmit() {
  if (props.roleId) {
    emit("submit", {
      roleId: props.roleId,
      menuIds: selectedMenuIds.value.map((id) => parseInt(id, 10)),
    });
  }
}

// 监听visible变化，设置默认激活tab
watch(
  () => props.visible,
  (newVal) => {
    if (newVal) {
      setDefaultActiveTab();
      initializeParentCheckboxStates();
      nextTick(() => {});
    }
  }
);

// 初始化父级复选框状态
function initializeParentCheckboxStates() {
  parentCheckboxStates.value = {};

  menuPermOptions.value.forEach((tab) => {
    if (tab.children) {
      tab.children.forEach((group) => {
        const groupId = String(group.id || group.ID || "");
        if (groupId !== "") {
          // 根据子级权限的选中状态设置父级复选框状态
          const isAllChildrenSelected = getGroupChecked(group);
          parentCheckboxStates.value[groupId] = isAllChildrenSelected;
        }
      });
    }
  });
}

// 组件挂载时设置默认激活tab
onMounted(() => {
  if (props.visible) {
    setDefaultActiveTab();
    initializeParentCheckboxStates();
  }
});
</script>

<style scoped lang="scss">
.el-dialog__body {
  padding-top: 0 !important;
}
.dialog-footer {
  margin-top: 16px;
  text-align: right;
}
</style>
