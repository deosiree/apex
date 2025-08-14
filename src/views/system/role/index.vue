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
          <div class="roleList">角色列表</div>
        </div>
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
        class="data-table__content"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="角色名称" prop="roleName"></el-table-column>
        <el-table-column label="角色描述" prop="description"></el-table-column>
        <el-table-column label="权限数量" prop="authorityNum" align="center"></el-table-column>
        <el-table-column label="用户数量" prop="userNum" align="center"></el-table-column>
        <el-table-column label="角色状态" align="center">
          <template #default="scope">
            <el-tag :type="scope.row.status == 1 ? 'success' : 'warning'">
              {{ scope.row.status == 1 ? "启用" : "禁用" }}
            </el-tag>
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
            <el-button
              type="primary"
              size="small"
              link
              icon="edit"
              @click="handleOpenDialog(scope.row)"
            >
              编辑
            </el-button>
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
      :size="drawerSize"
      draggable
      @close="handleCloseDialog"
      @closed="handleClosedDialog"
    >
      <el-form ref="roleFormRef" :model="formData" :rules="rules" label-width="100px">
        <el-form-item label="角色名称" prop="roleName">
          <el-input v-model="formData.roleName" placeholder="请输入角色名称" />
        </el-form-item>

        <el-form-item label="状态" prop="status">
          <el-switch
            v-model="formData.status"
            inline-prompt
            active-text="启用"
            inactive-text="禁用"
            :active-value="1"
            :inactive-value="0"
          />
        </el-form-item>

        <el-form-item label="描述" prop="description">
          <el-input v-model="formData.description" placeholder="请输入角色描述" />
        </el-form-item>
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
      :title="'【' + checkedRole.roleName + '】权限配置'"
      :size="drawerSize"
    >
      <div class="mb-3 color-#909399">
        超级管理员拥有系统所有权限
        <div class="float-right">
          <el-button size="small" type="default" @click="handleSelectAllInActiveTab">
            全选
          </el-button>
          <el-button size="small" type="default" @click="handleClearInActiveTab">清空</el-button>
        </div>
      </div>

      <el-tabs v-model="activePermTab" type="border-card">
        <el-tab-pane
          v-for="tab in menuPermOptions"
          :key="tab.ID || tab.id"
          :label="getNodeTitle(tab)"
          :name="String(tab.ID || tab.id)"
        >
          <div v-for="group in tab.children || []" :key="group.ID || group.id" class="mb-4">
            <el-checkbox
              :indeterminate="
                collectIds([group]).some((id) => selectedMenuIds.includes(id)) &&
                !collectIds([group]).every((id) => selectedMenuIds.includes(id))
              "
              :checked="
                collectIds([group]).every((id) => selectedMenuIds.includes(id)) &&
                collectIds([group]).length > 0
              "
              @change="
                (checked) => {
                  const ids = collectIds([group]);
                  if (checked) {
                    selectedMenuIds = Array.from(new Set([...selectedMenuIds, ...ids]));
                  } else {
                    selectedMenuIds = selectedMenuIds.filter((id) => !ids.includes(id));
                  }
                }
              "
            >
              {{ getNodeTitle(group) }}
            </el-checkbox>
            <el-checkbox-group v-model="selectedMenuIds" class="pl-15px mt-10px">
              <div class="flex flex-wrap gap-4">
                <el-checkbox
                  v-for="item in group.children || []"
                  :key="item.ID || item.id"
                  :label="item.ID || item.id"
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

const loading = ref(false);
const ids = ref<number[]>([]);
const total = ref(0);

const queryParams = reactive<RolePageQuery>({
  page: 1,
  pageSize: 10,
});

// 角色表格数据
const roleList = ref<RolePageVO[]>();
// 菜单权限树（用于权限分配）
type PermNode = {
  id?: number | string;
  ID?: number | string;
  name?: string;
  meta?: { title?: string };
  children?: PermNode[];
};
const menuPermOptions = ref<PermNode[]>([
  {
    id: "1",
    name: "安全管理",
    meta: {
      title: "安全管理",
    },
    children: [
      {
        id: "2",
        name: "用户管理",
        meta: {
          title: "用户管理",
        },
        children: [
          {
            id: "3",
            name: "查看用户",
            meta: {
              title: "查看用户",
            },
          },
          {
            id: "4",
            name: "新增用户",
            meta: {
              title: "新增用户",
            },
          },
        ],
      },
      {
        id: "3",
        name: "编辑用户",
        meta: {
          title: "编辑用户",
        },
      },
    ],
  },
  {
    id: "4",
    name: "系统设置",
    meta: {
      title: "系统设置",
    },
    children: [
      {
        id: "5",
        name: "查看设置",
        meta: {
          title: "查看设置",
        },
      },
      {
        id: "6",
        name: "修改设置",
        meta: {
          title: "修改设置",
        },
      },
    ],
  },
]);

// 弹窗
const dialog = reactive({
  title: "",
  visible: false,
});

const drawerSize = computed(() => (appStore.device === DeviceEnum.DESKTOP ? "600px" : "90%"));

// 角色表单
const formData = reactive({
  roleName: "",
  status: 1,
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

// 分配权限 - 选中ID集合
const selectedMenuIds = ref<number[]>([]);
// 当前标签
const activePermTab = ref<string>("");

function getNodeTitle(node: any) {
  return node.meta?.title || node.name || "";
}

function getNodeId(node: PermNode): number | null {
  const raw = node.ID ?? node.id;
  if (raw === undefined || raw === null) return null;
  const num = Number(raw);
  return Number.isNaN(num) ? null : num;
}

function collectIds(nodes: PermNode[] | undefined): number[] {
  if (!Array.isArray(nodes)) return [];
  const ids: number[] = [];
  const walk = (n: PermNode) => {
    const id = getNodeId(n);
    if (id !== null) ids.push(id);
    if (Array.isArray(n.children)) n.children.forEach(walk);
  };
  nodes.forEach(walk);
  return ids;
}

function findActiveTabNode(): PermNode | undefined {
  return menuPermOptions.value.find(
    (n) => String(n.ID ?? n.id ?? "") === String(activePermTab.value)
  );
}

function handleSelectAllInActiveTab() {
  const tab = findActiveTabNode();
  if (!tab) return;
  const ids = collectIds(tab.children);
  const set = new Set<number>([...selectedMenuIds.value, ...ids]);
  selectedMenuIds.value = Array.from(set);
}

function handleClearInActiveTab() {
  const tab = findActiveTabNode();
  if (!tab) return;
  const ids = new Set(collectIds(tab.children));
  selectedMenuIds.value = selectedMenuIds.value.filter((id) => !ids.has(id));
}

// 获取数据
function fetchData() {
  loading.value = true;
  RoleAPI.getPage(queryParams)
    .then((data) => {
      roleList.value = data.result ?? [];
      total.value = data.totalCount ?? 0;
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
  if (row.id) {
    dialog.title = "修改角色";
    formData.roleName = row.roleName;
    formData.status = row.status || 1;
    formData.description = row.description || "";
  } else {
    dialog.title = "新增角色";
    // 重置表单数据
    formData.roleName = "";
    formData.status = 1;
    formData.description = "";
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
}
function handleClosedDialog() {
  roleFormRef.value.resetFields();
  roleFormRef.value.clearValidate();
}

// 删除角色
function handleDelete(roleId?: number) {
  const roleIds = roleId !== undefined ? [roleId] : ids.value;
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
      RoleAPI.deleteByIds({ ids: roleIds })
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
  const roleId = row.id;
  if (roleId) {
    assignPermDialogVisible.value = true;
    loading.value = true;

    checkedRole.value.roleId = roleId;
    checkedRole.value.roleName = row.roleName;

    // 获取所有的菜单
    const res = await MenuAPI.getOptions();
    if (Array.isArray(res.list)) {
      menuPermOptions.value = res.list;
      // 默认激活第一个标签
      if (res.list.length > 0) {
        const first = res.list[0];
        activePermTab.value = String(first.ID || first.id);
      }
    }

    // 回显角色已拥有的菜单
    RoleAPI.getRoleMenuIds(roleId)
      .then((res) => {
        const { data } = res;
        // 直接使用勾选ID集合
        selectedMenuIds.value = Array.isArray(data) ? data : [];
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
    const checkedMenuIds: number[] = selectedMenuIds.value;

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

onMounted(() => {
  handleQuery();
});
</script>
