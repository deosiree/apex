<template>
  <el-dialog
    v-model="visible"
    title="版本修改提示"
    width="500px"
    draggable
    append-to-body
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div class="parent-version-prompt-content">
      <div class="prompt-message">
        <p>
          当前菜单
          <strong>【{{ currentMenuName }}】</strong>
          的父菜单
          <strong>【{{ parentMenuName }}】</strong>
          当前版本为
          <strong>【{{ parentVersion }}】</strong>
          。
        </p>
        <p class="mt-12px">请选择处理方式：</p>
        <ul class="option-list">
          <li>
            <strong>更新版本</strong>
            ：将父菜单
            <strong>【{{ parentMenuName }}】</strong>
            更新为新版本，并在新版本基础上修改当前菜单
          </li>
          <li>
            <strong>修改版本</strong>
            ：在父菜单
            <strong>【{{ parentMenuName }}】</strong>
            的当前版本（{{ parentVersion }}）基础上修改当前菜单
          </li>
        </ul>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="handleCancel">取 消</el-button>
        <el-button size="small" type="primary" @click="handleUpdateVersion">更新版本</el-button>
        <el-button size="small" type="primary" @click="handleModifyVersion">修改版本</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
const emit = defineEmits<{
  update: []; // 更新版本
  modify: []; // 修改版本
  cancel: []; // 取消
  close: [];
}>();

defineProps<{
  modelValue: boolean;
  currentMenuName?: string;
  parentMenuName?: string;
  parentVersion?: string;
}>();

const visible = defineModel<boolean>("modelValue", {
  required: true,
  default: false,
});

/**
 * 更新版本
 */
function handleUpdateVersion() {
  emit("update");
  handleClose();
}

/**
 * 修改版本
 */
function handleModifyVersion() {
  emit("modify");
  handleClose();
}

/**
 * 取消
 */
function handleCancel() {
  emit("cancel");
  handleClose();
}

/**
 * 关闭对话框
 */
function handleClose() {
  visible.value = false;
  emit("close");
}
</script>

<style lang="scss" scoped>
.parent-version-prompt-content {
  .prompt-message {
    line-height: 1.8;

    strong {
      color: var(--el-color-primary);
    }

    .option-list {
      padding-left: 20px;
      margin-top: 12px;

      li {
        margin-bottom: 8px;
        line-height: 1.6;
      }
    }
  }
}
</style>
