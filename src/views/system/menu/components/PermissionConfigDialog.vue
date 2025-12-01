<template>
  <el-dialog
    v-model="visible"
    :title="`${parentMenuName} - 权限配置（包含列表按钮等）`"
    width="60%"
    draggable
    @close="handleClose"
  >
    <div class="permission-dialog-content">
      <div class="permission-toolbar">
        <el-button
          v-hasPerm="'sys:menu:add'"
          type="primary"
          size="small"
          icon="plus"
          @click="handleAddPermission"
        >
          新增权限
        </el-button>
      </div>
      <el-table
        v-loading="loading"
        :data="tableData"
        border
        stripe
        :style="{ width: '100%' }"
        :max-height="400"
      >
        <el-table-column type="index" label="#" width="60" align="center" />
        <el-table-column label="权限名称" prop="menuName" min-width="150" />
        <el-table-column label="权限标识" prop="perm" min-width="200" />
        <el-table-column label="排序" prop="sort" width="100" align="center" />
        <el-table-column fixed="right" label="操作" width="150" align="center">
          <template #default="scope">
            <el-button
              v-hasPerm="'sys:menu:edit'"
              type="primary"
              link
              size="small"
              icon="edit"
              @click="handleEditPermission(scope.row)"
            >
              编辑
            </el-button>
            <el-button
              v-hasPerm="'sys:menu:delete'"
              type="danger"
              link
              size="small"
              icon="delete"
              @click="handleDeletePermission(scope.row.id)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="handleClose">关 闭</el-button>
      </div>
    </template>

    <!-- 权限编辑对话框 -->
    <el-dialog
      v-model="formDialog.visible"
      :title="formDialog.title"
      width="40%"
      draggable
      @close="handleCloseFormDialog"
    >
      <ElForm
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="100px"
        class="permission-form"
      >
        <el-form-item label="权限名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入权限名称" />
        </el-form-item>
        <el-form-item label="权限标识" prop="perm">
          <el-input v-model="formData.perm" placeholder="sys:user:add" />
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number
            v-model="formData.sort"
            style="width: 100%"
            controls-position="right"
            :min="0"
          />
        </el-form-item>
      </ElForm>

      <template #footer>
        <div class="dialog-footer">
          <el-button size="small" @click="handleCloseFormDialog">取 消</el-button>
          <el-button type="primary" size="small" @click="handleSubmitPermission">确 定</el-button>
        </div>
      </template>
    </el-dialog>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from "vue";
import { ElMessage, ElMessageBox, ElForm } from "element-plus";
import MenuAPI from "@/api/system/menu.api";
import type { MenuVO } from "@/api/system/menu.api";
import { MenuTypeEnum } from "@/enums/system/menu.enum";

const emit = defineEmits<{
  success: [];
  close: [];
}>();

const props = defineProps<{
  modelValue: boolean;
  parentMenuId?: string;
  parentMenuName?: string;
  permissionData?: MenuVO[];
}>();

const visible = defineModel<boolean>("modelValue", {
  required: true,
  default: false,
});

const loading = ref(false);
const tableData = ref<MenuVO[]>([]);
const formRef = ref<InstanceType<typeof ElForm>>();

const formDialog = reactive({
  visible: false,
  title: "新增权限",
  parentMenuId: "",
});

const formData = ref({
  id: undefined as string | undefined,
  name: "",
  perm: "",
  sort: 1,
});

const formRules = reactive({
  name: [{ required: true, message: "请输入权限名称", trigger: "blur" }],
  perm: [{ required: true, message: "请输入权限标识", trigger: "blur" }],
  sort: [{ required: true, message: "请输入排序", trigger: "blur" }],
});

// 监听permissionData变化，更新表格数据
watch(
  () => props.permissionData,
  (newData) => {
    if (newData) {
      tableData.value = newData;
    } else {
      tableData.value = [];
    }
  },
  { immediate: true, deep: true }
);

// 监听visible变化，重置数据
watch(visible, (newValue) => {
  if (!newValue) {
    tableData.value = [];
    formDialog.visible = false;
  }
});

/**
 * 新增权限
 */
function handleAddPermission() {
  formDialog.visible = true;
  formDialog.title = "新增权限";
  formDialog.parentMenuId = props.parentMenuId || "";
  formData.value = {
    id: undefined,
    name: "",
    perm: "",
    sort: tableData.value.length + 1,
  };
}

/**
 * 编辑权限
 * @param row 权限行数据
 */
function handleEditPermission(row: MenuVO) {
  formDialog.visible = true;
  formDialog.title = "编辑权限";
  formDialog.parentMenuId = props.parentMenuId || "";
  formData.value = {
    id: row.id,
    name: (row as any).menuName || row.name || "",
    perm: row.perm || "",
    sort: (row as any).sort || 1,
  };
}

/**
 * 删除权限
 * @param menuId 菜单ID
 */
function handleDeletePermission(menuId: string) {
  if (!menuId) {
    ElMessage.warning("请选择要删除的权限");
    return;
  }

  ElMessageBox.confirm("确认删除该权限?", "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  }).then(
    () => {
      loading.value = true;
      MenuAPI.deleteById({ ids: [menuId] })
        .then(() => {
          ElMessage.success("删除成功");
          emit("success");
        })
        .finally(() => {
          loading.value = false;
        });
    },
    () => {
      ElMessage.info("已取消删除");
    }
  );
}

/**
 * 提交权限表单
 */
function handleSubmitPermission() {
  formRef.value?.validate((isValid: boolean) => {
    if (isValid) {
      if (formData.value.id) {
        // 编辑
        MenuAPI.update({
          id: formData.value.id,
          parent_id: Number(formDialog.parentMenuId),
          menuName: formData.value.name,
          sort: formData.value.sort,
          type: MenuTypeEnum.BUTTON,
          perm: formData.value.perm,
        }).then(() => {
          ElMessage.success("修改成功");
          handleCloseFormDialog();
          emit("success");
        });
      } else {
        // 新增
        MenuAPI.create({
          parent_id: Number(formDialog.parentMenuId),
          menuName: formData.value.name,
          sort: formData.value.sort,
          type: MenuTypeEnum.BUTTON,
          perm: formData.value.perm,
        }).then(() => {
          ElMessage.success("新增成功");
          handleCloseFormDialog();
          emit("success");
        });
      }
    }
  });
}

/**
 * 关闭权限编辑对话框
 */
function handleCloseFormDialog() {
  formDialog.visible = false;
  formRef.value?.resetFields();
  formData.value = {
    id: undefined,
    name: "",
    perm: "",
    sort: 1,
  };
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
.permission-dialog-content {
  .permission-toolbar {
    margin-bottom: 16px;
  }
}

.permission-form {
  .el-form-item__content {
    width: 100%;
  }
  .el-input,
  .el-select,
  .el-input-number {
    width: 100%;
  }
}
</style>
