<template>
  <div class="app-container flex flex-col">
    <!-- 搜索区域 -->
    <div class="search-container">
      <el-form ref="queryFormRef" :model="queryParams" :inline="true">
        <el-form-item prop="keywords" label="关键字">
          <el-input
            v-model="queryParams.keywords"
            placeholder="角色名称"
            clearable
            @keyup.enter="handleQuery"
          />
        </el-form-item>

        <el-form-item class="search-buttons">
          <el-button type="default" icon="search" @click="handleQuery">搜索</el-button>
          <el-button icon="refresh" @click="handleResetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-card shadow="hover" class="data-table">
      <div class="data-table__toolbar">
        <div class="data-table__toolbar--actions">
          <el-button type="default" icon="plus" @click="handleOpenDialog">新增</el-button>
          <el-button
            type="default"
            :disabled="ids.length === 0"
            icon="delete"
            @click="handleDelete()"
          >
            删除
          </el-button>
        </div>
      </div>

      <el-table
        ref="dataTableRef"
        v-loading="loading"
        :data="roleList"
        highlight-current-row
        border
        stripe
        :editable="true"
        class="data-table__content"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="角色名称" prop="roleName">
          <template #default="scope">
            <el-input v-model="scope.row.roleName" type="text" />
          </template>
        </el-table-column>
        <el-table-column label="描述" prop="description">
          <template #default="scope">
            <el-input v-model="scope.row.description" type="text" />
          </template>
        </el-table-column>

        <el-table-column label="状态" align="center">
          <template #default="scope">
            <!--            <el-tag v-if="scope.row.status === 1" type="success">正常</el-tag>-->
            <!--            <el-tag v-else type="info">禁用</el-tag>-->
            <el-switch
              v-model="scope.row.status"
              inline-prompt
              active-text="正常"
              inactive-text="禁用"
            />
          </template>
        </el-table-column>
        <el-table-column fixed="right" label="操作" width="220">
          <template #default="scope">
            <el-button
              type="primary"
              size="small"
              link
              icon="position"
              @click="handleOpenAssignPermDialog(scope.row)"
            >
              分配权限
            </el-button>
            <!--            <el-button-->
            <!--              type="primary"-->
            <!--              size="small"-->
            <!--              link-->
            <!--              icon="edit"-->
            <!--              @click="handleOpenDialog(scope.row)"-->
            <!--            >-->
            <!--              编辑-->
            <!--            </el-button>-->
            <el-button
              type="danger"
              size="small"
              link
              icon="delete"
              @click="handleDelete(scope.row.id)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination
        v-if="total > 0"
        v-model:total="total"
        v-model:page="queryParams.page"
        v-model:limit="queryParams.pageSize"
        @pagination="fetchData"
      />
    </el-card>

    <!-- 角色表单弹窗 -->
    <el-dialog
      v-model="dialog.visible"
      :title="dialog.title"
      width="500px"
      draggable
      @close="handleCloseDialog"
    >
      <el-form ref="roleFormRef" :model="formData" :rules="rules" label-width="100px">
        <el-form-item label="角色名称" prop="roleName">
          <el-input v-model="formData.roleName" placeholder="请输入角色名称" />
        </el-form-item>

        <el-form-item label="描述" prop="description">
          <el-input v-model="formData.description" placeholder="请输入角色描述" />
        </el-form-item>

        <!--        <el-form-item label="数据权限" prop="dataScope">-->
        <!--          <el-select v-model="formData.dataScope">-->
        <!--            <el-option :key="1" label="全部数据" :value="1" />-->
        <!--            <el-option :key="2" label="部门及子部门数据" :value="2" />-->
        <!--            <el-option :key="3" label="本部门数据" :value="3" />-->
        <!--            <el-option :key="4" label="本人数据" :value="4" />-->
        <!--          </el-select>-->
        <!--        </el-form-item>-->

        <!--        <el-form-item label="状态" prop="status">-->
        <!--          <el-radio-group v-model="formData.status">-->
        <!--            <el-radio :value="1">正常</el-radio>-->
        <!--            <el-radio :value="0">停用</el-radio>-->
        <!--          </el-radio-group>-->
        <!--        </el-form-item>-->
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="handleSubmit">确 定</el-button>
          <el-button @click="handleCloseDialog">取 消</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 分配权限弹窗 -->
    <el-dialog
      v-model="assignPermDialogVisible"
      :title="'【' + checkedRole.roleName + '】权限分配'"
      :size="drawerSize"
    >
      <div class="flex-x-between">
        <el-input v-model="permKeywords" clearable class="w-[150px]" placeholder="菜单权限名称">
          <template #prefix>
            <Search />
          </template>
        </el-input>

        <div class="flex-center ml-5">
          <el-button type="primary" size="small" plain @click="togglePermTree">
            <template #icon>
              <Switch />
            </template>
            {{ isExpanded ? "收缩" : "展开" }}
          </el-button>
          <!--          <el-checkbox-->
          <!--            v-model="parentChildLinked"-->
          <!--            class="ml-5"-->
          <!--            @change="handleparentChildLinkedChange"-->
          <!--          >-->
          <!--            父子联动-->
          <!--          </el-checkbox>-->

          <!--          <el-tooltip placement="bottom">-->
          <!--            <template #content>-->
          <!--              如果只需勾选菜单权限，不需要勾选子菜单或者按钮权限，请关闭父子联动-->
          <!--            </template>-->
          <!--            <el-icon class="ml-1 color-[&#45;&#45;el-color-primary] inline-block cursor-pointer">-->
          <!--              <QuestionFilled />-->
          <!--            </el-icon>-->
          <!--          </el-tooltip>-->
        </div>
      </div>

      <el-tree
        ref="permTreeRef"
        show-checkbox
        :data="menuPermOptions"
        :filter-node-method="handlePermFilter"
        :check-strictly="false"
        class="mt-5"
        default-expand-all
        node-key="ID"
      >
        <template #default="{ data }">
          {{ data.meta.title }}
        </template>
      </el-tree>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="handleAssignPermSubmit">确 定</el-button>
          <el-button @click="assignPermDialogVisible = false">取 消</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { useAppStore } from "@/store/modules/app.store";
import { DeviceEnum } from "@/enums/settings/device.enum";

import RoleAPI, { RolePageVO, RolePageQuery } from "@/api/system/role.api";
import MenuAPI from "@/api/system/menu.api";

defineOptions({
  name: "Role",
  inheritAttrs: false,
});

const appStore = useAppStore();

const queryFormRef = ref();
const roleFormRef = ref();
const permTreeRef = ref();

const loading = ref(false);
const ids = ref<number[]>([]);
const total = ref(0);

const queryParams = reactive<RolePageQuery>({
  page: 1,
  pageSize: 10,
});

// 角色表格数据
const roleList = ref<RolePageVO[]>();
// 菜单权限下拉
const menuPermOptions = ref([]);

// 弹窗
const dialog = reactive({
  title: "",
  visible: false,
});

const drawerSize = computed(() => (appStore.device === DeviceEnum.DESKTOP ? "600px" : "90%"));

// 角色表单
const formData = reactive({
  roleName: "",
  description: "",
});

const rules = reactive({
  roleName: [{ required: true, message: "请输入角色名称", trigger: "blur" }],
});

// 选中的角色
interface CheckedRole {
  roleId?: string;
  roleName?: string;
}
const checkedRole = ref<CheckedRole>({});
const assignPermDialogVisible = ref(false);

const permKeywords = ref("");
const isExpanded = ref(true);

// 获取数据
function fetchData() {
  loading.value = true;
  RoleAPI.getPage(queryParams)
    .then((data) => {
      roleList.value = data.list;
      total.value = data.total;
    })
    .finally(() => {
      loading.value = false;
    });
}

// 查询（重置页码后获取数据）
function handleQuery() {
  queryParams.page = 1;
  fetchData();
}

// 重置查询
function handleResetQuery() {
  queryFormRef.value.resetFields();
  queryParams.page = 1;
  fetchData();
}

// 行复选框选中
function handleSelectionChange(selection: any) {
  ids.value = selection.map((item: any) => item.id);
}

// 打开角色弹窗
function handleOpenDialog(row?: any) {
  dialog.visible = true;
  if (row.roleId) {
    dialog.title = "修改角色";
    formData.roleName = row.roleName;
    formData.description = row.description;
  } else {
    dialog.title = "新增角色";
  }
}

// 提交角色表单
function handleSubmit() {
  roleFormRef.value.validate((valid: any) => {
    if (valid) {
      loading.value = true;
      if (dialog.title.includes("修改")) {
        RoleAPI.update(formData)
          .then(() => {
            ElMessage.success("修改成功");
            handleCloseDialog();
            handleResetQuery();
          })
          .finally(() => (loading.value = false));
      } else {
        RoleAPI.create(formData)
          .then(() => {
            ElMessage.success({ type: "success", message: "新增成功" });
            handleCloseDialog();
            handleResetQuery();
          })
          .finally(() => (loading.value = false));
      }
    }
  });
}

// 关闭弹窗
function handleCloseDialog() {
  dialog.visible = false;

  roleFormRef.value.resetFields();
  roleFormRef.value.clearValidate();
}

// 删除角色
function handleDelete(roleId?: number) {
  const roleIds = roleId || ids.value;
  if (!roleIds) {
    ElMessage.warning("请勾选删除项");
    return;
  }

  ElMessageBox.confirm("确认删除已选中的数据项?", "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  }).then(
    () => {
      loading.value = true;
      RoleAPI.deleteByIds(roleIds)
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

// 打开分配菜单权限弹窗
async function handleOpenAssignPermDialog(row: RolePageVO) {
  const roleId = row.roleId;
  if (roleId) {
    assignPermDialogVisible.value = true;
    loading.value = true;

    checkedRole.value.roleId = roleId;
    checkedRole.value.roleName = row.roleName;

    // 获取所有的菜单
    const res = await MenuAPI.getOptions();
    if (Array.isArray(res.list)) {
      menuPermOptions.value = res.list;
    }

    // 回显角色已拥有的菜单
    RoleAPI.getRoleMenuIds(roleId)
      .then((res) => {
        const { data } = res;
        data.forEach((menuId: number) => permTreeRef.value!.setChecked(menuId, true, false));
      })
      .finally(() => {
        loading.value = false;
      });
  }
}

// 分配菜单权限提交
function handleAssignPermSubmit() {
  console.log(checkedRole.value, "role");
  const roleId = checkedRole.value.roleId;
  if (roleId) {
    const checkedMenuIds: number[] = permTreeRef
      .value!.getCheckedNodes(false, true)
      .map((node: any) => node.ID);

    loading.value = true;
    RoleAPI.update({
      roleId,
      menuIds: checkedMenuIds,
    })
      .then(() => {
        ElMessage.success("分配权限成功");
        assignPermDialogVisible.value = false;
        handleResetQuery();
      })
      .finally(() => {
        loading.value = false;
      });
  }
}

// 展开/收缩 菜单权限树
function togglePermTree() {
  isExpanded.value = !isExpanded.value;
  if (permTreeRef.value) {
    Object.values(permTreeRef.value.store.nodesMap).forEach((node: any) => {
      if (isExpanded.value) {
        node.expand();
      } else {
        node.collapse();
      }
    });
  }
}

// 权限筛选
watch(permKeywords, (val) => {
  permTreeRef.value!.filter(val);
});

function handlePermFilter(
  value: string,
  data: {
    [key: string]: any;
  }
) {
  if (!value) return true;
  return data.label.includes(value);
}

onMounted(() => {
  handleQuery();
});
</script>
