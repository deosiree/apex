<template>
  <el-dialog
    v-model="visible"
    :title="`【${parentMenuName}】权限配置`"
    width="50%"
    draggable
    append-to-body
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div class="permission-dialog-content">
      <div class="permission-toolbar">
        <el-button
          v-hasPerm="'sys:menu:add'"
          type="primary"
          size="small"
          icon="plus"
          plain
          @click="handleAddPermission"
        >
          新增权限
        </el-button>
        <el-button
          v-hasPerm="'sys:menu:delete'"
          type="danger"
          size="small"
          icon="delete"
          plain
          :disabled="selectedIds.length === 0"
          @click="handleBatchDelete"
        >
          批量删除
        </el-button>
      </div>
      <el-table
        v-loading="loading"
        :data="tableData"
        border
        stripe
        :style="{ width: '100%' }"
        :max-height="400"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column label="权限名称" prop="menuName" min-width="150" />
        <el-table-column label="接口URL" min-width="180" align="left">
          <template #default="{ row }">
            <span v-if="row.perm" class="api-perm-text">
              {{ row.perm }}
            </span>
            <span v-else class="text-gray-400">-</span>
          </template>
        </el-table-column>
        <el-table-column label="备注" prop="remark" min-width="150" show-overflow-tooltip />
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
        <el-button size="small" type="primary" @click="handleClose">关 闭</el-button>
      </div>
    </template>

    <!-- 权限编辑对话框 -->
    <el-dialog
      v-model="formDialog.visible"
      :title="formDialog.title"
      width="40%"
      append-to-body
      draggable
      :close-on-click-modal="false"
      @close="handleCloseFormDialog"
      @closed="handleFormDialogClosed"
    >
      <ElForm
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="100px"
        class="permission-form"
      >
        <el-form-item label="权限名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入权限名称" maxlength="10" />
        </el-form-item>
        <!-- <el-form-item label="权限标识" prop="perm">
          <el-input v-model="formData.perm" placeholder="如：sys:user:add" maxlength="50" />
        </el-form-item> -->
        <el-form-item label="排序" prop="sort">
          <el-input-number
            v-model="formData.sort"
            style="width: 100%"
            controls-position="right"
            :min="0"
          />
        </el-form-item>
        <el-form-item label="关联接口" prop="perm">
          <div class="api-urls-field">
            <div v-if="formData.permList.length > 0" class="api-urls-tags">
              <el-tag
                v-for="(url, idx) in formData.permList"
                :key="idx"
                closable
                size="small"
                class="api-url-tag"
                @close="handleRemovePerm(idx)"
              >
                {{ url }}
              </el-tag>
            </div>
            <el-button type="primary" size="small" plain icon="Plus" @click="handleOpenApiSelector">
              选择接口
            </el-button>
          </div>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input
            v-model="formData.remark"
            type="textarea"
            :rows="2"
            placeholder="请输入备注"
            maxlength="200"
            show-word-limit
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

    <!-- 接口选择器 -->
    <ApiSelectorDialog
      v-model="apiSelectorVisible"
      :selected-urls="formData.permList"
      @confirm="handleApiSelected"
    />
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from "vue";
import { ElMessageBox, ElForm } from "element-plus";
import { showNotification } from "@/utils/notification";
import MenuAPI from "@/api/system/menu.api";
import type { MenuVO } from "@/api/system/menu.api";
import { MenuTypeEnum } from "@/enums/system/menu.enum";
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { QuestionFilled } from "@element-plus/icons-vue";
import ApiSelectorDialog from "./ApiSelectorDialog.vue";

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
const selectedIds = ref<string[]>([]);
const formRef = ref<InstanceType<typeof ElForm>>();

const formDialog = reactive({
  visible: false,
  title: "新增权限",
  parentMenuId: "",
});

const formData = ref({
  id: undefined as string | undefined,
  name: "",
  sort: 1,
  perm: "", // 权限标识/接口URL，格式如 system/user/add，多个用逗号分隔
  permList: [] as string[], // 用于界面展示的列表
  remark: "",
});

const apiSelectorVisible = ref(false);

const formRules = reactive({
  name: [{ required: true, message: "请输入权限名称", trigger: "blur" }],
  // perm: [{ required: true, message: "请输入权限标识", trigger: "blur" }],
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
    selectedIds.value = [];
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
    sort: tableData.value.length + 1,
    perm: "",
    permList: [],
    remark: "",
  };
}

function handleOpenApiSelector() {
  apiSelectorVisible.value = true;
}

function handleApiSelected(urls: string[]) {
  formData.value.permList = [...urls];
  formData.value.perm = urls.join(",");
}

function handleRemovePerm(index: number) {
  formData.value.permList = formData.value.permList.filter((_, i) => i !== index);
  formData.value.perm = formData.value.permList.join(",");
}

/**
 * 编辑权限
 * @param row 权限行数据
 */
function handleEditPermission(row: MenuVO) {
  formDialog.visible = true;
  formDialog.title = "编辑权限";
  formDialog.parentMenuId = props.parentMenuId || "";
  const perm = (row as any).perm || "";
  const permList = perm
    ? perm
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean)
    : [];
  formData.value = {
    id: row.id,
    name: (row as any).menuName || row.name || "",
    sort: (row as any).sort || 1,
    perm,
    permList,
    remark: (row as any).remark || "",
  };
}

/**
 * 表格多选变化
 */
function handleSelectionChange(selection: MenuVO[]) {
  selectedIds.value = selection.map((item) => item.id).filter((id): id is string => !!id);
}

/**
 * 批量删除权限
 */
function handleBatchDelete() {
  if (selectedIds.value.length === 0) {
    showNotification("请选择要删除的权限", { type: "warning" });
    return;
  }

  ElMessageBox.confirm(`确认删除选中的 ${selectedIds.value.length} 个权限?`, "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
    buttonSize: "small",
    closeOnClickModal: false,
  }).then(() => {
    loading.value = true;
    MenuAPI.deleteById({ ids: selectedIds.value })
      .then(() => {
        showNotification("删除成功", { type: "success" });
        selectedIds.value = [];
        emit("success");
      })
      .finally(() => {
        loading.value = false;
      });
  });
}

/**
 * 删除权限
 * @param menuId 菜单ID
 */
function handleDeletePermission(menuId: string) {
  if (!menuId) {
    showNotification("请选择要删除的权限", { type: "warning" });
    return;
  }

  ElMessageBox.confirm("确认删除该权限?", "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
    buttonSize: "small",
    closeOnClickModal: false,
  }).then(() => {
    loading.value = true;
    MenuAPI.deleteById({ ids: [menuId] })
      .then(() => {
        showNotification("删除成功", { type: "success" });
        emit("success");
      })
      .finally(() => {
        loading.value = false;
      });
  });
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
          remark: formData.value.remark,
        }).then(() => {
          showNotification("修改成功", { type: "success" });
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
          remark: formData.value.remark,
        }).then(() => {
          showNotification("新增成功", { type: "success" });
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
}

/**
 * 权限编辑对话框完全关闭后清空表单
 */
function handleFormDialogClosed() {
  formRef.value?.resetFields();
  formData.value = {
    id: undefined,
    name: "",
    sort: 1,
    perm: "",
    permList: [],
    remark: "",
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
    display: flex;
    gap: 8px;
    justify-content: flex-end;
    margin-bottom: 8px;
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

.api-urls-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  .api-urls-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    .api-url-tag {
      max-width: 240px;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
}

.api-perm-text {
  font-size: 13px;
}
</style>
