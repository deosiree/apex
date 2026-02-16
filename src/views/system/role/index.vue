<template>
  <div class="app-container role-manage">
    <el-card shadow="hover" class="bg-white bottom-container data-table h-full">
      <div class="data-table__toolbar flex flex-justify-between mb-[10px]">
        <div class="data-table__toolbar--actions">
          <div class="roleList">角色列表</div>
        </div>
        <div class="data-table__toolbar--actions">
          <el-button type="primary" size="small" icon="plus" plain @click="handleOpenDialog">
            新增
          </el-button>
          <!-- <el-button
            v-hasPerm="'sys:role:delete'"
            type="danger"
            size="small"
            :disabled="ids.length === 0"
            icon="delete"
            plain
            @click="handleDelete()"
          >
            删除
          </el-button> -->
        </div>
      </div>
      <div class="table-wrapper">
        <el-table
          ref="dataTableRef"
          v-loading="loading"
          :data="roleList"
          highlight-current-row
          border
          stripe
          class="data-table__content"
          style="max-height: 100%"
          @selection-change="handleSelectionChange"
        >
          <!--          <el-table-column type="selection" width="55" align="center" />-->
          <el-table-column label="角色名称" prop="roleName" width="auto"></el-table-column>
          <el-table-column
            label="角色描述"
            prop="description"
            width="auto"
            min-width="150"
          ></el-table-column>
          <!--        <el-table-column label="权限数量" prop="permCount" align="center"></el-table-column>-->
          <el-table-column
            label="用户数量"
            prop="userCount"
            align="center"
            width="auto"
          ></el-table-column>

          <el-table-column fixed="right" label="操作" min-width="150" width="auto" align="left">
            <template #default="scope">
              <!--            v-if="scope.row.roleName !== '超级管理员' && scope.row.roleName !== '运维管理员'"-->

              <el-button
                v-if="scope.row.roleName !== '超级管理员'"
                v-hasPerm="'sys:role:configPerm'"
                type="primary"
                size="small"
                link
                icon="Setting"
                @click="handleOpenAssignPermDialog(scope.row)"
              >
                权限配置
              </el-button>
              <el-button
                v-if="scope.row.roleName !== '超级管理员'"
                v-hasPerm="'sys:role:edit'"
                type="primary"
                size="small"
                link
                icon="edit"
                @click="handleOpenDialog(scope.row)"
              >
                编辑
              </el-button>
              <el-button
                v-if="scope.row.roleName !== '超级管理员'"
                type="primary"
                icon="bell"
                link
                size="small"
                @click="handleOpenSubscribe(scope.row)"
              >
                告警订阅
              </el-button>
              <el-button
                v-if="scope.row.roleName !== '超级管理员'"
                type="primary"
                icon="setting"
                link
                size="small"
                @click="handleOpenDeviceConfig(scope.row)"
              >
                设备配置
              </el-button>
              <el-button
                v-if="!isSpecialRoleName(scope.row.roleName)"
                v-hasPerm="'sys:role:delete'"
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
      </div>

      <Pagination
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
      width="35%"
      draggable
      class="min-width-dialog"
      :close-on-click-modal="false"
      @close="handleCloseDialog"
      @closed="handleClosedDialog"
    >
      <el-form ref="roleFormRef" :model="formData" :rules="rules" label-width="100px">
        <el-form-item label="角色名称" prop="roleName">
          <el-input
            v-model="formData.roleName"
            placeholder="请输入角色名称"
            maxlength="255"
            clearable
            :disabled="isEditingSpecialRole"
          />
        </el-form-item>

        <el-form-item label="描述" prop="description">
          <el-input
            v-model="formData.description"
            placeholder="请输入角色描述"
            maxlength="255"
            clearable
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button size="small" @click="handleCloseDialog">取 消</el-button>
          <el-button
            type="primary"
            size="small"
            :disabled="!formData.id && isSpecialRole"
            @click="handleSubmit"
          >
            确 定
          </el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 分配权限弹窗 -->
    <!-- <PermissionDialog
      v-model:visible="assignPermDialogVisible"
      v-model:selected-ids="selectedMenuIds"
      :role-name="checkedRole.roleName || ''"
      :role-id="checkedRole.roleId"
      :menu-options="menuPermOptions"
      @submit="handlePermissionSubmit"
    /> -->
    <PermissionDialogWithTree
      v-model:visible="assignPermDialogVisible"
      v-model:selected-ids="selectedMenuIds"
      :role-name="checkedRole.roleName || ''"
      :role-id="checkedRole.roleId"
      :menu-options="filteredMenuPermOptions"
      :required-menu-ids="requiredMenuIdsForCurrentRole"
      @submit="handlePermissionSubmit"
    />
    <!-- 告警订阅 -->
    <AlarmSubscribeDialog ref="subscribeDialogRef" />

    <!-- 角色设备配置（使用设备列表mock组件） -->
    <el-dialog
      v-model="deviceConfigDialogVisible"
      :title="`设备配置 - ${currentRoleForDevice?.roleName || ''}`"
      width="80%"
      top="5vh"
      destroy-on-close
      class="min-width-dialog"
    >
      <DeviceTablePanel v-model:selected-ids="selectedDeviceIdsForRole" />

      <template #footer>
        <div class="dialog-footer">
          <el-button size="small" @click="deviceConfigDialogVisible = false">取 消</el-button>
          <el-button type="primary" size="small" @click="handleConfirmDeviceConfig">
            确 定
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
// @ts-nocheck
// NOTE: 下面几个 .vue 组件在部分 TS 工具链下会出现“无默认导出”的误报，这里通过 ts-ignore 屏蔽类型检查问题。

// @ts-ignore
import PermissionDialogWithTree from "./components/PermissionDialogWithTree.vue";

// @ts-ignore
import Pagination from "@/components/Pagination/index.vue";

// @ts-ignore
import DeviceTablePanel from "@/components/DeviceManage/DeviceTablePanel.vue";
import type { PermNode, PermissionSubmitData } from "./components/types";
import RoleAPI, { RolePageVO, RolePageQuery } from "@/api/system/role.api";
import menuApi from "@/api/system/menu.api";
import { showNotification } from "@/utils/notification";
import { specialRoles, specialTreeRoot, roleRequiredMenus, roleExcludeMenus } from "@/constants";
defineOptions({
  name: "Role",
  inheritAttrs: false,
});
const roleFormRef = ref();
const loading = ref(false);
const ids = ref<number[]>([]);
const total = ref(0);

const queryParams = reactive<RolePageQuery>({
  page: 1,
  pageSize: 20,
});

// 角色表格数据
const roleList = ref<RolePageVO[]>();
// 菜单权限树（用于权限分配）
const menuPermOptions = ref<PermNode[]>([]);

// 弹窗
const dialog = reactive({
  title: "",
  visible: false,
});
// 角色表单
const formData = reactive({
  roleName: "",
  status: 1,
  description: "",
  id: "",
});
// 是否正在编辑特殊角色（用于限制角色名称编辑）
const isEditingSpecialRole = ref(false);

const rules = reactive({
  roleName: [{ required: true, message: "请输入角色名称", trigger: "blur" }],
});

// 判断当前编辑的角色是否是特殊角色
const isSpecialRole = computed(() => {
  return !!(formData.roleName && specialRoles.includes(formData.roleName));
});

// 判断当前分配权限的角色是否是特殊角色
const isAssignPermSpecialRole = computed(() => {
  return !!(checkedRole.value.roleName && specialRoles.includes(checkedRole.value.roleName));
});

/**
 * 将 API 返回的菜单数据转换为 PermNode 格式，统一使用 menuName
 * @param data 原始菜单数据（可能包含 name 属性）
 * @returns 转换后的 PermNode 数组
 */
function convertMenuDataToPermNode(data: any[]): PermNode[] {
  if (!Array.isArray(data)) return [];
  return data.map((item) => {
    const node: PermNode = {
      id: item.id,
      ID: item.ID || item.id,
      menuName: item.menuName || item.name, // 将 name 转换为 menuName
      type: item.type,
      children: item.children ? convertMenuDataToPermNode(item.children) : undefined,
    };
    return node;
  });
}

/**
 * 判断角色是否是特殊角色（不可删除）
 * @param roleName 角色名称
 * @returns 是否是特殊角色
 */
function isSpecialRoleName(roleName: string): boolean {
  return specialRoles.includes(roleName);
}

/**
 * 根据菜单名称查找菜单ID（递归查找）
 * @param nodes 菜单节点数组
 * @param menuName 菜单名称
 * @returns 菜单ID，如果未找到返回 null
 */
function findMenuIdByName(nodes: PermNode[], menuName: string): string | null {
  for (const node of nodes) {
    if (node.menuName === menuName) {
      return String(node.id || node.ID || "");
    }
    if (node.children && node.children.length > 0) {
      const found = findMenuIdByName(node.children, menuName);
      if (found) return found;
    }
  }
  return null;
}

/**
 * 根据菜单名称列表收集所有匹配的菜单ID（递归）
 * @param nodes 菜单节点数组
 * @param menuNames 菜单名称数组
 * @returns 匹配的菜单ID数组
 */
function getMenuIdsByNames(nodes: PermNode[], menuNames: string[]): string[] {
  if (!menuNames.length) return [];
  const ids: string[] = [];
  const nameSet = new Set(menuNames);
  function collect(nodes: PermNode[]) {
    for (const node of nodes) {
      if (node.menuName && nameSet.has(node.menuName) && (node.id ?? node.ID) != null) {
        ids.push(String(node.id ?? node.ID));
      }
      if (node.children?.length) collect(node.children);
    }
  }
  collect(nodes);
  return ids;
}

/**
 * 获取角色的必选菜单ID列表
 * @param roleName 角色名称
 * @returns 必选菜单ID数组
 */
function getRequiredMenuIds(roleName: string): string[] {
  const requiredMenuNames = roleRequiredMenus[roleName];
  if (!requiredMenuNames || requiredMenuNames.length === 0) {
    return [];
  }

  const requiredIds: string[] = [];
  for (const menuName of requiredMenuNames) {
    const menuId = findMenuIdByName(menuPermOptions.value, menuName);
    if (menuId) {
      requiredIds.push(menuId);
      // 对于"管理中心"、"运维中心"、"开发中心"，需要选中所有子菜单（可排除指定菜单，如系统管理员排除审计日志）
      if (specialTreeRoot.includes(menuName)) {
        const allChildIds = getAllChildMenuIds(menuPermOptions.value, menuName);
        const excludeNames = roleExcludeMenus[roleName];
        const excludedIds = excludeNames?.length
          ? getMenuIdsByNames(menuPermOptions.value, excludeNames)
          : [];
        requiredIds.push(...allChildIds.filter((id) => !excludedIds.includes(id)));
      }
      // 对于"审计日志"，需要包含它的所有父级菜单ID（安全管理和管理中心）
      else if (menuName === "审计日志") {
        const parentIds = getAllParentMenuIds(menuPermOptions.value, menuName);
        requiredIds.push(...parentIds);
      }
    }
  }
  return [...new Set(requiredIds)]; // 去重
}

/**
 * 查找菜单的所有父级菜单ID（从根到目标菜单的路径）
 * @param nodes 菜单节点数组
 * @param targetMenuName 目标菜单名称
 * @param parentPath 父级路径（用于递归）
 * @returns 所有父级菜单ID数组（不包括目标菜单本身）
 */
function getAllParentMenuIds(
  nodes: PermNode[],
  targetMenuName: string,
  parentPath: PermNode[] = []
): string[] {
  for (const node of nodes) {
    const currentPath = [...parentPath, node];

    if (node.menuName === targetMenuName) {
      // 找到目标菜单，返回所有父级的ID（不包括目标菜单本身）
      return parentPath
        .filter((parent) => parent.id)
        .map((parent) => String(parent.id || parent.ID || ""));
    }

    if (node.children && node.children.length > 0) {
      const parentIds = getAllParentMenuIds(node.children, targetMenuName, currentPath);
      if (parentIds.length > 0) {
        return parentIds;
      }
    }
  }
  return [];
}

/**
 * 获取指定菜单下的所有子菜单ID（递归）
 * @param nodes 菜单节点数组
 * @param parentMenuName 父菜单名称
 * @returns 所有子菜单ID数组（不包括父菜单本身）
 */
function getAllChildMenuIds(nodes: PermNode[], parentMenuName: string): string[] {
  const childIds: string[] = [];

  function findParentAndCollectChildren(nodes: PermNode[]): PermNode | null {
    for (const node of nodes) {
      if (node.menuName === parentMenuName) {
        // 找到父菜单，收集其所有子菜单
        if (node.children && node.children.length > 0) {
          collectAllDescendants(node.children, childIds);
        }
        return node;
      }
      if (node.children && node.children.length > 0) {
        const found = findParentAndCollectChildren(node.children);
        if (found) return found;
      }
    }
    return null;
  }

  function collectAllDescendants(nodes: PermNode[], ids: string[]) {
    for (const node of nodes) {
      if (node.id) {
        ids.push(String(node.id || node.ID || ""));
      }
      if (node.children && node.children.length > 0) {
        collectAllDescendants(node.children, ids);
      }
    }
  }

  findParentAndCollectChildren(nodes);
  return childIds;
}

/**
 * 过滤菜单树节点
 * @param nodes 菜单节点数组
 * @param isSpecial 是否是特殊角色
 * @param parentIsSpecialRoot 父节点是否是特殊根节点（用于递归时判断）
 * @returns 过滤后的菜单节点数组
 */
function filterMenuTree(
  nodes: PermNode[],
  isSpecial: boolean,
  parentIsSpecialRoot: boolean = false
): PermNode[] {
  if (!Array.isArray(nodes) || nodes.length === 0) return [];

  return nodes
    .filter((node) => {
      if (!node) return false;
      const menuName = node.menuName || "";
      if (!menuName) return false;
      const isSpecialRoot = specialTreeRoot.includes(menuName);

      if (isSpecial) {
        // 特殊角色：保留 specialTreeRoot 中的节点，或者父节点是特殊根节点的子节点
        return isSpecialRoot || parentIsSpecialRoot;
      } else {
        // 非特殊角色：排除 specialTreeRoot 中的节点
        return !isSpecialRoot;
      }
    })
    .map((node) => {
      const menuName = node.menuName || "";
      const isSpecialRoot = specialTreeRoot.includes(menuName);
      // 递归处理子节点，传递当前节点是否是特殊根节点的信息
      const currentIsSpecialRoot = isSpecialRoot || parentIsSpecialRoot;

      if (node.children && Array.isArray(node.children) && node.children.length > 0) {
        const filteredChildren = filterMenuTree(node.children, isSpecial, currentIsSpecialRoot);
        return {
          ...node,
          children: filteredChildren.length > 0 ? filteredChildren : undefined,
        };
      }
      return node;
    });
}

// 根据角色类型过滤后的菜单权限树
const filteredMenuPermOptions = computed(() => {
  if (!menuPermOptions.value || menuPermOptions.value.length === 0) {
    return [];
  }
  return filterMenuTree(menuPermOptions.value, isAssignPermSpecialRole.value);
});

// 当前角色的必选菜单ID列表
const requiredMenuIdsForCurrentRole = computed(() => {
  const roleName = checkedRole.value.roleName || "";
  return getRequiredMenuIds(roleName);
});

// 选中的角色
interface CheckedRole {
  roleId?: string;
  roleName?: string;
}
const checkedRole = ref<CheckedRole>({});
const assignPermDialogVisible = ref(false);

// 分配权限 - 选中ID集合
const selectedMenuIds = ref<string[]>([]);

// 设备配置弹窗相关（原型，使用mock设备列表）
const deviceConfigDialogVisible = ref(false);
const selectedDeviceIdsForRole = ref<number[]>([]);
const currentRoleForDevice = ref<RolePageVO | null>(null);

// 获取数据
async function fetchData() {
  loading.value = true;
  try {
    const data: any = await RoleAPI.getPage(queryParams);

    // 处理不同的数据结构：
    // 1. 如果 data 有 result 属性且 result 有 list（嵌套结构）
    // 2. 如果 data 直接有 list 属性（扁平结构）
    // 3. 如果 data 本身就是数组
    if (data && typeof data === "object") {
      if (data.result && typeof data.result === "object" && !Array.isArray(data.result)) {
        // 嵌套结构：{ result: { total: 5, list: [...] } }
        roleList.value = Array.isArray(data.result.list) ? data.result.list : [];
        total.value = data.result.total ?? data.result.totalCount ?? 0;
      } else if (Array.isArray((data as any).list)) {
        // 扁平结构：{ list: [...], total: 5 }
        roleList.value = (data as any).list;
        total.value = (data as any).total ?? (data as any).totalCount ?? 0;
      } else if (Array.isArray(data)) {
        // 直接是数组
        roleList.value = data;
        total.value = data.length;
      } else {
        // 其他情况，尝试从 result 获取
        roleList.value = Array.isArray((data as any).result) ? (data as any).result : [];
        total.value = (data as any).totalCount ?? (data as any).total ?? 0;
      }
    } else {
      roleList.value = [];
      total.value = 0;
    }
  } catch (error) {
    console.error("获取角色列表失败:", error);
    roleList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }

  // 获取所有的菜单
  try {
    const res = await menuApi.getRoutes({ types: [0, 1, 2] });
    const rawData = Array.isArray(res.result) ? res.result : Array.isArray(res) ? res : [];
    // 将 API 返回的数据中的 name 转换为 menuName，统一使用 menuName
    menuPermOptions.value = convertMenuDataToPermNode(rawData);
  } catch (error) {
    console.error("获取菜单列表失败:", error);
  }
}

// 查询（重置页码后获取数据）
function handleQuery() {
  queryParams.page = 1;
  fetchData();
}

// 重置查询
function handleResetQuery() {
  queryParams.page = 1;
  fetchData();
}

// 行复选框选中
function handleSelectionChange(selection: any) {
  ids.value = selection.map((item: any) => item.id);
}

// 打开角色设备配置弹窗（mock）
function handleOpenDeviceConfig(row: RolePageVO) {
  currentRoleForDevice.value = row;
  // 模拟角色已绑定的设备：根据角色ID简单取几条设备ID，便于演示
  const base = Number(row.id || 0) % 5;
  const mockIds = [1 + base, 2 + base, 3 + base].filter((id) => id <= 30);
  selectedDeviceIdsForRole.value = mockIds;
  deviceConfigDialogVisible.value = true;
}

// 打开角色弹窗
function handleOpenDialog(row?: any) {
  dialog.visible = true;
  if (row.id) {
    dialog.title = `【${row.roleName}】修改角色`;
    // 编辑模式：记录是否为特殊角色，特殊角色不允许修改名称
    isEditingSpecialRole.value = specialRoles.includes(row.roleName);
    formData.roleName = row.roleName;
    formData.status = row.status || 1;
    formData.description = row.description || "";
    formData.id = row.id;
  } else {
    dialog.title = `新增角色`;
    // 新增模式：不限制角色名称编辑
    isEditingSpecialRole.value = false;
    // 重置表单数据
    formData.roleName = "";
    formData.status = 1;
    formData.description = "";
    formData.id = "";
  }
}

// 提交角色表单
function handleSubmit() {
  roleFormRef.value.validate((valid: any) => {
    if (valid) {
      if (dialog.title.includes("修改")) {
        RoleAPI.update(formData).then(() => {
          showNotification("修改成功", { type: "success" });
          handleCloseDialog();
          fetchData();
        });
      } else {
        RoleAPI.create(formData).then(() => {
          showNotification("新增成功", { type: "success" });
          handleCloseDialog();
          fetchData();
        });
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
  isEditingSpecialRole.value = false;
}

// 删除角色
function handleDelete(roleId?: number) {
  const roleIds = roleId !== undefined ? [roleId] : ids.value;
  if (!roleIds) {
    showNotification("请勾选删除项", { type: "warning" });
    return;
  }

  ElMessageBox.confirm("确认删除已选中的角色?", "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
    buttonSize: "small",
    closeOnClickModal: false,
  }).then(() => {
    RoleAPI.deleteByIds({ ids: roleIds }).then(() => {
      showNotification("删除成功", { type: "success" });
      handleResetQuery();
    });
  });
}

// 打开分配菜单权限弹窗
async function handleOpenAssignPermDialog(row: RolePageVO) {
  const roleId = row.id;
  if (!roleId) {
    showNotification("角色ID不存在", { type: "warning" });
    return;
  }

  checkedRole.value.roleId = roleId;
  checkedRole.value.roleName = row.roleName;

  // 先打开对话框，避免 API 调用失败时对话框不显示
  assignPermDialogVisible.value = true;

  try {
    // 回显角色已拥有的菜单
    const res = await RoleAPI.getCheckedMenuIds({ id: roleId });

    // 处理不同的数据结构
    let checkMenuIds: number[] = [];
    if (res && typeof res === "object") {
      // 如果 res 有 checkMenuIds 字段
      if (Array.isArray((res as any).checkMenuIds)) {
        checkMenuIds = (res as any).checkMenuIds;
      }
      // 如果 res 有 data 字段且是数组
      else if (Array.isArray((res as any).data)) {
        checkMenuIds = (res as any).data;
      }
      // 如果 res 本身就是数组
      else if (Array.isArray(res)) {
        checkMenuIds = res;
      }
    }

    let selectedIds = checkMenuIds.map((id) => String(id));

    // 获取角色的必选菜单ID，并自动添加到选中列表
    const requiredMenuIds = getRequiredMenuIds(row.roleName || "");
    if (requiredMenuIds.length > 0) {
      selectedIds = [...new Set([...selectedIds, ...requiredMenuIds])]; // 合并并去重
    }

    selectedMenuIds.value = selectedIds;
  } catch (error) {
    console.error("获取角色菜单权限失败:", error);
    // 即使获取失败，也显示对话框，只是没有回显数据
    selectedMenuIds.value = [];
    // 获取角色的必选菜单ID
    const requiredMenuIds = getRequiredMenuIds(row.roleName || "");
    if (requiredMenuIds.length > 0) {
      selectedMenuIds.value = [...requiredMenuIds];
    }
    showNotification("获取角色权限失败，请重试", { type: "warning" });
  } finally {
    loading.value = false;
  }
}

// 分配菜单权限提交
function handlePermissionSubmit(data: PermissionSubmitData) {
  const roleName = checkedRole.value.roleName || "";
  const requiredMenuIds = getRequiredMenuIds(roleName);

  // 确保必选菜单始终包含在提交的数据中（自动添加缺失的必选菜单）
  let finalMenuIds = [...data.menuIds];
  if (requiredMenuIds.length > 0) {
    const selectedIds = finalMenuIds.map((id) => String(id));
    const missingRequiredMenuIds = requiredMenuIds
      .map((id) => parseInt(id, 10))
      .filter((id) => !selectedIds.includes(String(id)));

    // 自动添加缺失的必选菜单
    if (missingRequiredMenuIds.length > 0) {
      finalMenuIds = [...finalMenuIds, ...missingRequiredMenuIds];
      const requiredMenuNames = roleRequiredMenus[roleName] || [];
      showNotification(`已自动添加必选菜单：${requiredMenuNames.join("、")}`, { type: "info" });
    }
  }

  loading.value = true;
  RoleAPI.updateRoleAuth({
    id: data.roleId,
    menuIds: finalMenuIds,
    buttonIds: data.buttonIds || [], // 包含按钮权限ID列表
  })
    .then(() => {
      showNotification("分配权限成功", { type: "success" });
      assignPermDialogVisible.value = false;
      // 分配权限后不重置分页，保持当前页
      fetchData();
    })
    .finally(() => {
      loading.value = false;
    });
}
/*************************** 告警订阅 start ***************************/
const subscribeDialogRef = ref();
const handleOpenSubscribe = (row: any) => {
  subscribeDialogRef.value.open("role", row);
};
/*************************** 告警订阅 end ***************************/

// 确认保存设备配置（mock，只做提示与关闭）
function handleConfirmDeviceConfig() {
  const roleName = currentRoleForDevice.value?.roleName || "";
  console.log("Mock 保存角色设备配置：", roleName, selectedDeviceIdsForRole.value);
  showNotification("已模拟保存设备配置（mock，无真实接口调用）", { type: "success" });
  deviceConfigDialogVisible.value = false;
}

onMounted(() => {
  handleQuery();
});
</script>
<style lang="scss" scoped>
.h-full {
  width: 100%;
  height: 100%;
}

.app-container {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.role-manage {
  :deep(.el-card__body) {
    display: flex;
    flex-direction: column;
    height: 100% !important;
    overflow: hidden;
  }
}

.bottom-container {
  display: flex;
  flex: 1;
  flex-direction: column;
  height: 100%;
}

.table-wrapper {
  display: flex;
  flex: 1;
  flex-direction: column;
  height: calc(100% - 106px);
}
</style>
