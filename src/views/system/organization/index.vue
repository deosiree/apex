<template>
  <div class="app-container org flex flex-col">
    <el-card shadow="hover" class="data-table h-full">
      <div class="data-table__toolbar">
        <div class="data-table__toolbar--actions">组织单位层级</div>
        <div class="data-table__toolbar--tools">
          <!-- 搜索区域 -->
          <div class="search-container-1">
            <el-input
              v-model="queryParams.keywords"
              placeholder="请输入组织名称"
              clearable
              class="search-input"
              @keyup.enter="handleQuery"
            />

            <el-select
              v-model="queryParams.category"
              placeholder="请选择组织层级"
              clearable
              class="search-select"
            >
              <el-option label="省公司" value="省公司" />
              <el-option label="运维班" value="运维班" />
              <el-option label="场站名称" value="场站名称" />
            </el-select>

            <el-select
              v-model="queryParams.status"
              placeholder="请选择启用状态"
              clearable
              class="search-select"
            >
              <el-option label="启用" :value="1" />
              <el-option label="禁用" :value="0" />
            </el-select>
            <el-button type="default" icon="search" @click="handleQuery">搜索</el-button>
            <el-button icon="refresh" @click="handleResetQuery">重置</el-button>
            <el-button type="default" icon="plus" @click="handleOpenDialog()">新增</el-button>
            <el-button
              type="default"
              icon="delete"
              :disabled="selectIds.length === 0"
              @click="handleDelete()"
            >
              删除
            </el-button>
          </div>
        </div>
      </div>
      <el-table
        v-loading="loading"
        :data="orgList"
        row-key="id"
        default-expand-all
        :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
        class="data-table__content"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column prop="name" label="组织单位层级" min-width="200" />
        <el-table-column prop="category" label="分类" width="120" align="center">
          <template #default="scope">
            <el-tag v-if="scope.row.category === '省公司'" type="warning">省公司</el-tag>
            <el-tag v-else-if="scope.row.category === '运维班'" type="success">运维班</el-tag>
            <el-tag v-else-if="scope.row.category === '场站名称'" type="primary">场站名称</el-tag>
            <el-tag v-else type="info">{{ scope.row.category }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="initials" label="组织首字母" width="120" align="center" />
        <el-table-column prop="sort" label="排序号" width="100" align="center" />
        <el-table-column prop="status" label="启用状态" width="220" align="center">
          <template #default="scope">
            <el-switch
              v-model="scope.row.status"
              :active-value="1"
              :inactive-value="0"
              active-text="启用"
              inactive-text="禁用"
              @change="handleStatusChange(scope.row)"
            />
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" min-width="150" />
        <el-table-column label="操作" fixed="right" align="center" width="400">
          <template #default="scope">
            <!--            v-hasPerm="['sys:org:edit']"-->
            <el-button
              type="primary"
              link
              size="small"
              icon="edit"
              @click.stop="handleOpenDialog(scope.row.parentId, scope.row.id)"
            >
              编辑
            </el-button>
            <!--            v-hasPerm="['sys:org:delete']"-->
            <el-button
              type="danger"
              link
              size="small"
              icon="delete"
              @click.stop="handleDelete(scope.row.id)"
            >
              删除
            </el-button>
            <!--            v-hasPerm="['sys:org:add']"-->
            <el-button
              type="primary"
              link
              size="small"
              icon="plus"
              @click.stop="handleOpenDialog(scope.row.id, undefined, 'sibling')"
            >
              新增平级单位
            </el-button>
            <!--            v-hasPerm="['sys:org:add']"-->
            <el-button
              type="primary"
              link
              size="small"
              icon="plus"
              @click.stop="handleOpenDialog(scope.row.id, undefined, 'child')"
            >
              新增下级单位
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog
      v-model="dialog.visible"
      :title="dialog.title"
      width="600px"
      @closed="handleCloseDialog"
    >
      <el-form
        ref="orgFormRef"
        :model="formData"
        :rules="rules"
        label-width="100px"
        draggable="true"
      >
        <el-form-item label="上级组织" prop="parentId">
          <el-tree-select
            v-model="formData.parentId"
            placeholder="选择上级组织"
            :data="orgOptions"
            filterable
            check-strictly
            :render-after-expand="false"
          />
        </el-form-item>
        <el-form-item label="组织名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入组织名称" />
        </el-form-item>
        <el-form-item label="组织分类" prop="category">
          <el-select v-model="formData.category" placeholder="请选择组织分类" style="width: 100%">
            <el-option label="省公司" value="省公司" />
            <el-option label="运维班" value="运维班" />
            <el-option label="场站名称" value="场站名称" />
          </el-select>
        </el-form-item>
        <el-form-item label="组织首字母" prop="initials">
          <el-input v-model="formData.initials" placeholder="请输入组织首字母" />
        </el-form-item>
        <el-form-item label="排序号" prop="sort">
          <el-input-number
            v-model="formData.sort"
            controls-position="right"
            style="width: 100%"
            :min="0"
          />
        </el-form-item>
        <el-form-item label="启用状态">
          <el-radio-group v-model="formData.status">
            <el-radio :value="1">启用</el-radio>
            <el-radio :value="0">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="formData.remark" type="textarea" :rows="3" placeholder="请输入备注" />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="handleSubmit">确 定</el-button>
          <el-button @click="handleCloseDialog">取 消</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
defineOptions({
  name: "Org",
  inheritAttrs: false,
});

import { ref, reactive, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import OrgAPI, { OrgVO, OrgForm, OrgQuery } from "@/api/system/org.api";

const queryFormRef = ref();
const orgFormRef = ref();

const loading = ref(false);
const selectIds = ref<string[]>([]);
const queryParams = reactive<OrgQuery>({});

const dialog = reactive({
  title: "",
  visible: false,
});

const orgList = ref<OrgVO[]>([]);
const orgOptions = ref<any[]>([]);
const formData = reactive<OrgForm>({
  name: "",
  category: "",
  initials: "",
  sort: 0,
  status: 1,
  remark: "",
  parentId: "0",
});

const rules = reactive({
  parentId: [{ required: true, message: "上级组织不能为空", trigger: "change" }],
  name: [{ required: true, message: "组织名称不能为空", trigger: "blur" }],
  category: [{ required: true, message: "组织分类不能为空", trigger: "change" }],
  initials: [{ required: true, message: "组织首字母不能为空", trigger: "blur" }],
  sort: [{ required: true, message: "排序号不能为空", trigger: "blur" }],
});

// 查询组织列表
function handleQuery() {
  // loading.value = true;
  OrgAPI.getList(queryParams).then((data) => {
    orgList.value = data;
    // loading.value = false;
  });
}

// 重置查询
function handleResetQuery() {
  queryFormRef.value.resetFields();
  handleQuery();
}

// 处理选中项变化
function handleSelectionChange(selection: any) {
  selectIds.value = selection.map((item: any) => item.id);
}

// 状态切换
function handleStatusChange(row: OrgVO) {
  const statusText = row.status === 1 ? "启用" : "禁用";
  ElMessage.success(`${statusText}成功`);
  // 这里可以调用API更新状态
  // OrgAPI.updateStatus(row.id, row.status);
}

/**
 * 打开组织弹窗
 *
 * @param parentId 父组织ID
 * @param orgId 组织ID
 * @param type 新增类型：sibling-平级，child-下级
 */
async function handleOpenDialog(parentId?: string, orgId?: string, type?: string) {
  // 加载组织下拉数据
  const data = await OrgAPI.getOptions();
  orgOptions.value = [
    {
      value: "0",
      label: "顶级组织",
      children: data,
    },
  ];

  dialog.visible = true;
  if (orgId) {
    dialog.title = "修改组织";
    OrgAPI.getFormData(orgId).then((data) => {
      Object.assign(formData, data);
    });
  } else {
    if (type === "sibling") {
      dialog.title = "新增平级单位";
      formData.parentId = parentId || "0";
    } else if (type === "child") {
      dialog.title = "新增下级单位";
      formData.parentId = parentId || "0";
    } else {
      dialog.title = "新增组织";
      formData.parentId = parentId || "0";
    }
  }
}

// 提交组织表单
function handleSubmit() {
  orgFormRef.value.validate((valid: any) => {
    if (valid) {
      loading.value = true;
      const orgId = formData.id;
      if (orgId) {
        OrgAPI.update(orgId, formData)
          .then(() => {
            ElMessage.success("修改成功");
            handleCloseDialog();
            handleQuery();
          })
          .finally(() => (loading.value = false));
      } else {
        OrgAPI.create(formData)
          .then(() => {
            ElMessage.success("新增成功");
            handleCloseDialog();
            handleQuery();
          })
          .finally(() => (loading.value = false));
      }
    }
  });
}

// 删除组织
function handleDelete(orgId?: string) {
  const orgIds = [orgId || selectIds.value].join(",");

  if (!orgIds) {
    ElMessage.warning("请勾选删除项");
    return;
  }

  ElMessageBox.confirm("确认删除已选中的数据项?", "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
    buttonSize: "small",
    closeOnClickModal: false,
  }).then(
    () => {
      loading.value = true;
      OrgAPI.deleteByIds(orgIds)
        .then(() => {
          ElMessage.success("删除成功");
          handleResetQuery();
        })
        .finally(() => (loading.value = false));
    },
    () => {
      ElMessage.info("已取消删除");
    }
  );
}

// 重置表单
function resetForm() {
  orgFormRef.value.resetFields();
  orgFormRef.value.clearValidate();

  formData.id = undefined;
  formData.parentId = "0";
  formData.name = "";
  formData.category = "";
  formData.initials = "";
  formData.sort = 0;
  formData.status = 1;
  formData.remark = "";
}

// 关闭弹窗
function handleCloseDialog() {
  dialog.visible = false;
  resetForm();
}

onMounted(() => {
  handleQuery();
});
</script>

<style lang="scss" scoped>
//.org {
//  .el-card__body {
//    height: 100% !important;
//  }
//}
/* 搜索区域响应式布局 */
.search-container {
  margin-bottom: 16px;
}

.search-form {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: flex-end;
}

.search-fields {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 16px;
}

/* 工具栏响应式布局 */
.data-table__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.data-table__toolbar--tools {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

/* 搜索区域样式 */
.search-container-1 {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: flex-end;
  .el-button + .el-button {
    margin-left: 0;
  }
}

.search-input,
.search-select {
  width: 180px;
  min-width: 120px;
}

.search-buttons {
  display: flex;
  gap: 8px;
}

.action-buttons {
  display: flex;
  gap: 8px;
}

/* 响应式断点 */
@media (max-width: 1200px) {
  .data-table__toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .data-table__toolbar--tools {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }

  .search-container {
    margin-right: 0;
    margin-bottom: 0;
  }
}

@media (max-width: 768px) {
  .search-container {
    flex-direction: column;
    align-items: stretch;
    margin-right: 0;
    margin-bottom: 0;
  }

  .search-input,
  .search-select {
    width: 100%;
    min-width: auto;
  }

  .data-table__toolbar--tools {
    flex-direction: column;
    align-items: stretch;
  }

  .search-buttons,
  .action-buttons {
    justify-content: center;
  }
}
</style>
