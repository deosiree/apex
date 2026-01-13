<template>
  <el-dialog
    v-model="dialogVisible"
    :title="'【' + roleName + '】权限配置'"
    width="40%"
    body-class="per-body"
    class="min-width-dialog"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <!-- 使用新的权限树组件 -->
    <PermissionTree
      ref="permissionTreeRef"
      :menu-options="menuOptions"
      :selected-ids="selectedIds"
      @update:selected-ids="handleSelectedIdsChange"
    />

    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="handleClose">取 消</el-button>
        <el-button type="primary" size="small" @click="handleSubmit">确 定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import type { PermNode, PermissionSubmitData } from "./types";
import PermissionTree from "./PermissionTree.vue";
import { computed, ref } from "vue";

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
/**
 * 处理选中ID变化
 * @param selectedIds 选中的权限ID列表
 */
function handleSelectedIdsChange(selectedIds: string[]): void {
  selectedMenuIds.value = selectedIds;
}

/**
 * 关闭对话框
 */
function handleClose(): void {
  // 清空所有选中与状态
  if (permissionTreeRef.value) {
    permissionTreeRef.value.clearAllStates();
    // 清空搜索框
    permissionTreeRef.value.clearSearchKeyword();
  }
  dialogVisible.value = false;
}

/**
 * 提交权限配置
 */
function handleSubmit(): void {
  if (props.roleId) {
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
  text-align: right;
}
</style>
