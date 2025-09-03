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
        <el-button type="default" @click="handleSelectAll">全选</el-button>
        <el-button type="default" @click="handleClear">清空</el-button>
      </div>
    </div>

    <!-- 使用新的权限树组件 -->
    <PermissionTree
      ref="permissionTreeRef"
      :menu-options="menuOptions"
      :selected-ids="selectedIds"
      @update:selected-ids="handleSelectedIdsChange"
    />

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
import PermissionTree from "./PermissionTree.vue";

/**
 * 权限对话框组件属性
 */
interface Props {
  visible: boolean;
  roleName: string;
  roleId?: string | number;
  menuOptions: PermNode[];
  selectedIds: string[];
}

/**
 * 权限对话框组件事件
 */
interface Emits {
  (e: "update:visible", value: boolean): void;
  (e: "update:selectedIds", value: string[]): void;
  (e: "submit", data: PermissionSubmitData): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const appStore = useAppStore();

// 权限树组件引用
const permissionTreeRef = ref();

// 计算属性
const dialogVisible = computed({
  get: () => props.visible,
  set: (value) => emit("update:visible", value),
});

const selectedMenuIds = computed({
  get: () => props.selectedIds,
  set: (value) => emit("update:selectedIds", value),
});

const drawerSize = computed(() => (appStore.device === DeviceEnum.DESKTOP ? "600px" : "90%"));

/**
 * 处理选中ID变化
 * @param selectedIds 选中的权限ID列表
 */
function handleSelectedIdsChange(selectedIds: string[]): void {
  selectedMenuIds.value = selectedIds;
}

/**
 * 全选所有权限
 */
function handleSelectAll(): void {
  if (permissionTreeRef.value) {
    permissionTreeRef.value.selectAllNodes();
  }
}

/**
 * 清空所有权限
 */
function handleClear(): void {
  if (permissionTreeRef.value) {
    permissionTreeRef.value.clearAllStates();
  }
}

/**
 * 关闭对话框
 */
function handleClose(): void {
  // 清空所有选中与状态
  if (permissionTreeRef.value) {
    permissionTreeRef.value.clearAllStates();
  }
  dialogVisible.value = false;
}

/**
 * 提交权限配置
 */
function handleSubmit(): void {
  if (props.roleId) {
    console.log(selectedMenuIds.value, "selectedMenuIds.value");
    emit("submit", {
      roleId: props.roleId,
      menuIds: selectedMenuIds.value.map((id) => parseInt(id, 10)),
    });
  }
}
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
