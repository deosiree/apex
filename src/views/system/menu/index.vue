<template>
  <div class="app-container flex flex-col menu">
    <el-card shadow="hover" class="data-table h-full">
      <div class="data-table__toolbar">
        <div class="data-table__toolbar--actions">菜单列表</div>
        <div class="data-table__toolbar--tools">
          <div class="action-buttons">
            <el-input
              v-model="queryParams.keywords"
              placeholder="请输入关键字搜索"
              clearable
              class="search-input mr-12px"
              maxlength="20"
              @keyup.enter="handleQuery"
              @clear="handleQuery"
            />
            <el-button icon="search" type="primary" plain size="small" @click="handleQuery">
              搜索
            </el-button>
            <el-button type="primary" size="small" plain icon="plus" @click="handleOpenDialog('0')">
              新增
            </el-button>
            <el-button type="primary" size="small" plain @click="handleOpenImportDialog">
              <div class="i-svg:common-import mr-6px w-[14px] h-[14px]"></div>
              导入
            </el-button>
            <el-button type="primary" size="small" plain @click="handleExport">
              <div class="i-svg:common-export mr-6px w-[14px] h-[14px]"></div>
              导出
            </el-button>
          </div>
        </div>
      </div>

      <div class="table-wrapper">
        <el-tabs
          ref="tabsRef"
          v-model="activeTabId"
          type="card"
          class="menu-tabs"
          @tab-click="handleTabClick"
        >
          <el-tab-pane v-for="rootMenu in rootMenus" :key="rootMenu.id" :name="rootMenu.id || ''">
            <template #label>
              <span class="tab-label">
                <span>{{ (rootMenu as any).menuName || rootMenu.name }}</span>
                <el-dropdown
                  trigger="click"
                  @command="(command) => handleRootMenuAction(command, rootMenu)"
                >
                  <el-button link size="small" icon="Setting" class="tab-config-btn" @click.stop />
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="edit" :icon="Edit">编辑</el-dropdown-item>
                      <el-dropdown-item command="delete" :icon="Delete" divided>
                        删除
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </span>
            </template>
            <el-table
              ref="dataTableRef"
              v-loading="loading"
              row-key="id"
              :data="getMenuChildren(rootMenu.id)"
              default-expand-all
              :tree-props="{
                children: 'children',
                hasChildren: 'hasChildren',
              }"
              :max-height="tableMaxHeight"
              class="data-table__content"
              stripe
              border
              @row-click="handleRowClick"
            >
              <el-table-column label="菜单名称" min-width="150">
                <template #default="scope">
                  <div class="menu-name-cell">
                    <template v-if="scope.row.icon && scope.row.icon.startsWith('el-icon')">
                      <el-icon class="menu-name-icon">
                        <component :is="scope.row.icon.replace('el-icon-', '')" />
                      </el-icon>
                    </template>
                    <template v-else-if="scope.row.icon">
                      <div :class="`i-svg:${scope.row.icon}`" class="menu-name-icon" />
                    </template>
                    <template v-else>
                      <div class="menu-name-icon" />
                    </template>
                    <span class="menu-name-text">{{ scope.row.menuName }}</span>
                  </div>
                </template>
              </el-table-column>

              <el-table-column label="类型" align="center" width="80">
                <template #default="scope">
                  <span
                    v-if="scope.row.type === MenuTypeEnum.CATALOG"
                    class="menu-type-badge badge-catalog"
                  >
                    目录
                  </span>
                  <span
                    v-if="scope.row.type === MenuTypeEnum.MENU"
                    class="menu-type-badge badge-menu"
                  >
                    菜单
                  </span>
                  <span
                    v-if="scope.row.type === MenuTypeEnum.BUTTON"
                    class="menu-type-badge badge-button"
                  >
                    按钮
                  </span>
                </template>
              </el-table-column>
              <!--              <el-table-column label="路由名称" align="left" width="auto" prop="routeName" />-->

              <el-table-column
                label="路由路径"
                align="left"
                width="auto"
                prop="routePath"
                min-width="150"
              />
              <!--              <el-table-column label="组件路径" align="left" width="auto" prop="component" />-->
              <!--              <el-table-column-->
              <!--                label="跳转路径"-->
              <!--                align="left"-->
              <!--                width="auto"-->
              <!--                prop="redirect"-->
              <!--                min-width="120"-->
              <!--              />-->
              <!-- <el-table-column label="权限标识" align="center" min-width="220" prop="perm" /> -->
              <el-table-column label="排序" align="center" width="auto" prop="sort" />
              <el-table-column fixed="right" align="left" label="操作" min-width="200">
                <template #default="scope">
                  <!-- 编辑按钮 -->
                  <el-button
                    v-hasPerm="'sys:menu:edit'"
                    type="primary"
                    link
                    size="small"
                    icon="edit"
                    @click.stop="handleOpenDialog(undefined, scope.row.id)"
                  >
                    编辑
                  </el-button>
                  <!-- 添加子项按钮 - 仅目录类型显示 -->
                  <el-button
                    v-if="
                      Number(scope.row.type) === MenuTypeEnum.CATALOG ||
                      scope.row.type === MenuTypeEnum.CATALOG ||
                      scope.row.type === '0'
                    "
                    v-hasPerm="'sys:menu:add'"
                    type="primary"
                    link
                    size="small"
                    icon="plus"
                    @click.stop="handleOpenDialog(scope.row.id)"
                  >
                    添加子项
                  </el-button>
                  <!-- 权限配置按钮 - 仅菜单类型显示（MENU = 1） -->
                  <el-button
                    v-if="
                      Number(scope.row.type) === MenuTypeEnum.MENU ||
                      scope.row.type === MenuTypeEnum.MENU ||
                      scope.row.type === '1'
                    "
                    v-hasPerm="'sys:menu:edit'"
                    type="primary"
                    link
                    size="small"
                    icon="Setting"
                    @click.stop="handleOpenPermissionDialog(scope.row)"
                  >
                    权限配置
                  </el-button>
                  <!-- 删除按钮 -->
                  <el-button
                    v-hasPerm="'sys:menu:delete'"
                    type="danger"
                    link
                    size="small"
                    icon="delete"
                    @click.stop="handleDelete(scope.row.id)"
                  >
                    删除
                  </el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </div>
    </el-card>

    <!-- 菜单表单对话框 -->
    <MenuFormDialog
      v-model="dialog.visible"
      :title="dialog.title"
      :menu-options="menuOptions"
      :edit-data="dialog.editData"
      :parent-id="dialog.parentId"
      @success="handleFormSuccess"
      @close="handleCloseDialog"
    />

    <!-- 子权限配置对话框 -->
    <PermissionConfigDialog
      v-model="permissionDialog.visible"
      :parent-menu-id="permissionDialog.parentMenuId"
      :parent-menu-name="permissionDialog.parentMenuName"
      :permission-data="permissionTableData"
      @success="handlePermissionSuccess"
      @close="handleClosePermissionDialog"
    />

    <!-- 导入对话框 -->
    <MenuImportDialog v-model="importDialog.visible" @success="handleImportSuccess" />
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useWindowSize } from "@vueuse/core";
import { Edit, Delete } from "@element-plus/icons-vue";
import { ElMessageBox } from "element-plus";
import { showNotification } from "@/utils/notification";
import MenuAPI, { MenuQuery, MenuForm, MenuVO } from "@/api/system/menu.api";
import { MenuTypeEnum } from "@/enums/system/menu.enum";
import MenuImportDialog from "./components/MenuImportDialog.vue";
import MenuFormDialog from "./components/MenuFormDialog.vue";
import PermissionConfigDialog from "./components/PermissionConfigDialog.vue";
defineOptions({
  name: "SystemMenu",
  inheritAttrs: false,
});

const loading = ref(false);
const dialog = reactive({
  title: "新增菜单",
  visible: false,
  editData: null as MenuForm | null,
  parentId: undefined as string | undefined,
});

// 子权限配置对话框
const permissionDialog = reactive({
  visible: false,
  parentMenuId: "",
  parentMenuName: "",
});

// 导入对话框
const importDialog = reactive({
  visible: false,
});

// 权限表格数据
const permissionTableData = ref<MenuVO[]>([]);

// 按钮权限数据缓存map，key为parentId，value为该父菜单下的所有按钮类型子菜单
const buttonPermissionMap = ref<Record<string, MenuVO[]>>({});

// 查询参数
const queryParams = reactive<MenuQuery>({
  types: [0, 1, 2] as any,
  keywords: "",
});
// 菜单表格数据
const menuTableData = ref<MenuVO[]>([]);
// 原始菜单数据（包含所有数据，用于构建Tab和查找）
const allMenuData = ref<MenuVO[]>([]);
// 根菜单列表（用于Tab页）
const rootMenus = ref<MenuVO[]>([]);
// 当前激活的Tab ID
const activeTabId = ref<string>("");
// 顶级菜单下拉选项
const menuOptions = ref();
const { height: windowHeight } = useWindowSize();
const tabsRef = ref();
// 计算表格最大高度：窗口高度 - 工具栏高度 - Tab头部高度 - 卡片padding - 其他边距
const tableMaxHeight = computed(() => {
  // 基础偏移：工具栏约60px，卡片padding约20px，其他边距约30px
  let offset = 180;
  // 动态获取Tab头部高度（如果存在）
  if (tabsRef.value?.$el) {
    const tabHeader = tabsRef.value.$el.querySelector(".el-tabs__header");
    if (tabHeader) {
      offset += tabHeader.offsetHeight || 50;
    } else {
      offset += 50; // 默认Tab头部高度
    }
  } else {
    offset += 50; // 默认Tab头部高度
  }
  return Math.max(windowHeight.value - offset, 320);
});

// 选择表格的行菜单ID
const selectedMenuId = ref<string | undefined>();

/**
 * 递归过滤掉按钮类型的节点
 * @param items 菜单项数组
 * @returns 过滤后的菜单项数组
 */
function filterButtonNodes(items: MenuVO[]): MenuVO[] {
  return items
    .filter((item) => {
      // 过滤掉按钮类型（BUTTON = 2），支持数字和字符串类型
      const itemType = Number(item.type);
      const typeStr = String(item.type);
      return itemType !== MenuTypeEnum.BUTTON && typeStr !== "2";
    })
    .map((item) => {
      const filteredItem = { ...item };
      if (item.children && item.children.length > 0) {
        filteredItem.children = filterButtonNodes(item.children);
      }
      return filteredItem;
    });
}

/**
 * 根据关键字递归过滤菜单树
 * @param items 菜单项数组
 * @param keyword 搜索关键字
 * @returns 过滤后的菜单项数组
 */
function filterMenuByKeyword(items: MenuVO[], keyword: string): MenuVO[] {
  if (!keyword || !keyword.trim()) {
    return items;
  }
  const lowerKeyword = keyword.toLowerCase().trim();

  return items
    .map((item) => {
      // 兼容 menuName 和 name 字段
      const menuName = ((item as any).menuName || item.name || "").toLowerCase();
      const routeName = (item.routeName || "").toLowerCase();
      const routePath = (item.routePath || "").toLowerCase();
      const component = (item.component || "").toLowerCase();

      // 检查当前节点是否匹配
      const isMatch =
        menuName.includes(lowerKeyword) ||
        routeName.includes(lowerKeyword) ||
        routePath.includes(lowerKeyword) ||
        component.includes(lowerKeyword);

      // 递归过滤子节点
      let filteredChildren: MenuVO[] = [];
      if (item.children && item.children.length > 0) {
        filteredChildren = filterMenuByKeyword(item.children, keyword);
      }

      // 如果当前节点匹配或有匹配的子节点，则保留该节点
      if (isMatch || filteredChildren.length > 0) {
        const filteredItem = { ...item };
        filteredItem.children = filteredChildren;
        return filteredItem;
      }

      return null;
    })
    .filter((item): item is MenuVO => item !== null);
}

/**
 * 构建按钮权限数据map
 * @param items 菜单项数组
 * @param map 按钮权限map
 */
function buildButtonPermissionMap(items: MenuVO[], map: Record<string, MenuVO[]>) {
  for (const item of items) {
    // 如果是按钮类型，添加到对应父菜单的map中
    // 支持数字和字符串类型的 type 字段
    const itemType = Number(item.type);
    const typeStr = String(item.type || "");
    const isButton = itemType === MenuTypeEnum.BUTTON || typeStr === "2";

    if (isButton && item.parentId) {
      const parentId = String(item.parentId);
      if (!map[parentId]) {
        map[parentId] = [];
      }
      map[parentId].push(item);
    }
    // 递归处理子节点
    if (item.children && item.children.length > 0) {
      buildButtonPermissionMap(item.children, map);
    }
  }
}

/**
 * 获取根菜单列表（parentId为"0"或undefined的菜单）
 */
function getRootMenus(menus: MenuVO[]): MenuVO[] {
  return menus.filter((menu) => !menu.parentId || menu.parentId === "0");
}

/**
 * 根据父菜单ID获取子菜单列表
 * @param parentId 父菜单ID
 */
function getMenuChildren(parentId: string | undefined): MenuVO[] {
  if (!parentId) return [];
  // 直接从menuTableData中查找对应的根菜单，返回其children
  const rootMenu = menuTableData.value.find((menu) => menu.id === parentId);
  return rootMenu?.children || [];
}

// 查询菜单
function handleQuery() {
  loading.value = true;
  // 保存当前激活的Tab ID，用于判断是否需要切换
  const currentActiveTabId = activeTabId.value;
  // 不传递 keywords 到后端，所有数据都在前端过滤
  const requestParams: MenuQuery = {
    types: queryParams.types,
  };
  return MenuAPI.getRoutes(requestParams)
    .then((data) => {
      // 确保 data.result 是一个数组
      const menuData = Array.isArray(data?.result) ? data.result : Array.isArray(data) ? data : [];
      // 保存原始数据
      allMenuData.value = menuData;
      // 构建按钮权限map
      buttonPermissionMap.value = {};
      buildButtonPermissionMap(menuData, buttonPermissionMap.value);
      // 先过滤掉按钮类型的节点
      let filteredData = filterButtonNodes(menuData);
      // 如果有搜索关键字，进行前端过滤
      if (queryParams.keywords && queryParams.keywords.trim()) {
        filteredData = filterMenuByKeyword(filteredData, queryParams.keywords);
      }
      menuTableData.value = filteredData;
      // 获取根菜单列表
      rootMenus.value = getRootMenus(menuTableData.value);
      // 检查当前激活的Tab是否还存在
      const currentTabExists = rootMenus.value.some((menu) => menu.id === currentActiveTabId);
      // 如果当前激活的Tab不存在了，或者没有激活的Tab，激活第一个Tab
      if (rootMenus.value.length > 0) {
        if (!currentTabExists || !activeTabId.value) {
          activeTabId.value = rootMenus.value[0].id || "";
        }
      } else {
        activeTabId.value = "";
      }
    })
    .finally(() => {
      loading.value = false;
    });
}

/**
 * Tab点击事件
 */
function handleTabClick(tab: any) {
  activeTabId.value = tab.paneName;
}

/**
 * 根菜单操作（编辑/删除）
 * @param command 操作命令
 * @param rootMenu 根菜单数据
 */
function handleRootMenuAction(command: string, rootMenu: MenuVO) {
  if (command === "edit") {
    // 编辑根菜单
    if (rootMenu.id) {
      handleOpenDialog(undefined, rootMenu.id);
    }
  } else if (command === "delete") {
    // 删除根菜单
    if (rootMenu.id) {
      handleDelete(rootMenu.id);
      // handleQuery 会在删除成功后自动调用，并在其中处理Tab切换逻辑
    }
  }
}

// 行点击事件
function handleRowClick(row: MenuVO) {
  selectedMenuId.value = row.id;
}
/**
 * 递归处理菜单项，支持多级菜单
 * @param item 菜单项
 * @returns 处理后的菜单项或 null
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const processMenuItem = (item: any): any | null => {
  // 基础数据校验
  if (!item?.id || !item?.menuName) {
    console.warn("菜单项数据不完整:", item);
    return null;
  }

  const processedItem = {
    id: item.id,
    name: item.menuName,
    sort: item.sort ?? item.sortOrder ?? 1, // 保留排序字段，支持多种可能的字段名
    children: [] as any[],
  };

  // 递归处理子菜单
  if (Array.isArray(item.children) && item.children.length > 0) {
    processedItem.children = item.children
      .map((child: any) => processMenuItem(child)) // 递归处理子项
      .filter(Boolean); // 过滤掉 null 项
  }

  return processedItem;
};

/**
 * 处理单个菜单项（仅用于对话框，只保留目录类型）
 * @param item 菜单项
 * @returns 处理后的菜单项或 null
 */
const processMenuItemForDialog = (item: any): any | null => {
  // 基础数据校验
  if (!item?.id || !item?.menuName) {
    console.warn("菜单项数据不完整:", item);
    return null;
  }

  // 只处理目录类型（type=0 或 MenuTypeEnum.CATALOG）
  if (item.type !== MenuTypeEnum.CATALOG && item.type !== 0) {
    return null;
  }

  const processedItem = {
    id: item.id,
    name: item.menuName,
    sort: item.sort ?? item.sortOrder ?? 1,
    children: [] as any[],
  };

  // 递归处理子菜单
  if (Array.isArray(item.children) && item.children.length > 0) {
    processedItem.children = item.children
      .map((child: any) => processMenuItemForDialog(child)) // 递归处理子项
      .filter(Boolean); // 过滤掉 null 项
  }

  return processedItem;
};

/**
 * 从已有的菜单数据生成 menuOptions（用于下拉选择）
 * 只包含目录类型（type=0）的菜单
 * @param menuData 菜单数据
 * @param includeTopLevel 是否包含"顶级菜单"选项，新增时为true，编辑时为false
 */
function buildMenuOptionsFromData(menuData: MenuVO[], includeTopLevel: boolean = true): any[] {
  const list = menuData.map((item: any) => processMenuItemForDialog(item)).filter(Boolean);

  if (includeTopLevel) {
    // 新增模式：包含"顶级菜单"选项
    if (list.length > 0) {
      return [
        {
          id: "0",
          name: "顶级菜单",
          children: list,
        },
      ];
    }
    return [
      {
        id: "0",
        name: "顶级菜单",
        children: [],
      },
    ];
  } else {
    // 编辑模式：不包含"顶级菜单"，直接返回目录列表
    return list;
  }
}

/**
 * 递归在树结构中查找指定 id 的菜单节点
 * @param {any[]} nodes 树形菜单列表
 * @param {string} id 目标菜单ID
 * @returns {any | null} 命中的菜单节点或 null
 */
function findMenuById(nodes: any[], id: string): any | null {
  if (!Array.isArray(nodes)) return null;
  for (const node of nodes) {
    if (node?.id?.toString() === id.toString()) return node;
    if (node?.children?.length) {
      const hit = findMenuById(node.children, id);
      if (hit) return hit;
    }
  }
  return null;
}

/**
 * 将后端菜单节点映射为表单模型并回填
 * @param {any} node 菜单节点（后端字段）
 */
function backfillFormFromNode(node: any): MenuForm {
  if (!node) return {} as MenuForm;
  return {
    id: node.id?.toString(),
    parentId: (node.parentId ?? "0")?.toString(),
    name: node.menuName ?? node.name ?? "",
    type: node.type,
    routeName: node.routeName ?? "",
    routePath: node.routePath ?? "",
    component: node.component ?? "",
    perm: node.perm ?? "",
    icon: node.icon ?? "",
    visible: Number(node.enable ?? node.visible ?? 1),
    sort: node.sort ?? 1,
    redirect: node.redirect ?? "",
    keepAlive: typeof node.keepAlive === "number" ? node.keepAlive : node.keepAlive ? 1 : 0,
    alwaysShow: typeof node.alwaysShow === "number" ? node.alwaysShow : node.alwaysShow ? 1 : 0,
    params: node.params ? JSON.parse(node.params) : [],
  };
}

/**
 * 打开表单弹窗
 *
 * @param parentId 父菜单ID
 * @param menuId 菜单ID
 */
function handleOpenDialog(parentId?: string, menuId?: string) {
  // 判断是否是编辑模式（有 menuId 则为编辑模式）
  const isEditMode = !!menuId;

  // 优先使用已有的 allMenuData（原始数据，包含所有菜单），避免重复调用 API
  if (allMenuData.value && allMenuData.value.length > 0) {
    // 使用原始数据生成 menuOptions（确保包含所有目录类型的菜单）
    // 新增时包含"顶级菜单"，编辑时不包含
    menuOptions.value = buildMenuOptionsFromData(allMenuData.value, !isEditMode);

    // 设置对话框状态
    if (menuId) {
      dialog.title = "编辑菜单";
      // 使用原始数据查找要编辑的菜单
      const currentTree = allMenuData.value as any[];
      const target = findMenuById(currentTree, menuId);
      if (target) {
        dialog.editData = backfillFormFromNode(target);
      } else {
        console.warn("在当前菜单树中未找到要编辑的节点: ", menuId);
        dialog.editData = null;
      }
    } else {
      dialog.title = "新增菜单";
      dialog.editData = null;
      dialog.parentId = parentId?.toString();
    }
    dialog.visible = true;
  } else {
    // 如果 allMenuData 为空，才调用 API（这种情况应该很少）
    dialog.visible = true;
    MenuAPI.getRoutes({ types: [0, 1] }).then((result) => {
      // 使用原始数据构建 menuOptions（buildMenuOptionsFromData 内部会处理）
      const rawData = result?.result || [];
      // 新增时包含"顶级菜单"，编辑时不包含
      menuOptions.value = buildMenuOptionsFromData(rawData, !isEditMode);

      // 设置对话框状态
      if (menuId) {
        dialog.title = "编辑菜单";
        const currentTree = rawData as any[];
        const target = findMenuById(currentTree, menuId);
        if (target) {
          dialog.editData = backfillFormFromNode(target);
        } else {
          console.warn("在当前菜单树中未找到要编辑的节点: ", menuId);
          dialog.editData = null;
        }
      } else {
        dialog.title = "新增菜单";
        dialog.editData = null;
        dialog.parentId = parentId?.toString();
      }
    });
  }
}

/**
 * 表单提交成功回调
 */
function handleFormSuccess() {
  handleQuery();
}

// 删除菜单
function handleDelete(menuId: string) {
  if (!menuId) {
    showNotification("请勾选删除项", { type: "warning" });
    return false;
  }

  ElMessageBox.confirm("确认删除已选中的数据项?", "警告", {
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
        handleQuery();
      })
      .finally(() => {
        loading.value = false;
      });
  });
}

/**
 * 关闭对话框
 */
/**
 * 关闭对话框
 */
function handleCloseDialog() {
  dialog.visible = false;
  dialog.editData = null;
  dialog.parentId = undefined;
}

/**
 * 打开子权限配置对话框
 * @param row 当前菜单行数据
 */
function handleOpenPermissionDialog(row: MenuVO) {
  if (!row.id) {
    showNotification("菜单ID不存在", { type: "warning" });
    return;
  }
  permissionDialog.visible = true;
  permissionDialog.parentMenuId = row.id;
  permissionDialog.parentMenuName = (row as any).menuName || row.name || "";
  loadPermissionData(row.id);
}

/**
 * 加载权限数据（按钮类型的子菜单）
 * @param parentId 父菜单ID
 */
function loadPermissionData(parentId: string) {
  if (!parentId) {
    showNotification("父菜单ID不存在", { type: "warning" });
    return;
  }
  // 直接从map中获取数据，无需调用API
  permissionTableData.value = buttonPermissionMap.value[parentId] || [];
}

/**
 * 关闭子权限配置对话框
 */
function handleClosePermissionDialog() {
  permissionDialog.visible = false;
  permissionTableData.value = [];
}

/**
 * 权限配置成功回调
 */
function handlePermissionSuccess() {
  // 重新查询数据以更新map
  handleQuery().then(() => {
    if (permissionDialog.parentMenuId) {
      loadPermissionData(permissionDialog.parentMenuId);
    }
  });
}

/**
 * 打开导入对话框
 */
function handleOpenImportDialog() {
  importDialog.visible = true;
}

/**
 * 导入成功回调
 */
function handleImportSuccess() {
  handleQuery();
}

/**
 * 导出菜单
 */
function handleExport() {
  ElMessageBox.confirm("确认导出菜单数据?", "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "info",
    closeOnClickModal: false,
    buttonSize: "small",
  })
    .then(() => {
      loading.value = true;
      MenuAPI.menuExport({})
        .then((response: any) => {
          // responseType为blob时，response就是AxiosResponse，data是blob
          const fileData = response.data || response;
          // 生成带时间戳的文件名（使用北京时间）
          const now = new Date();
          const year = now.getFullYear();
          const month = String(now.getMonth() + 1).padStart(2, "0");
          const day = String(now.getDate()).padStart(2, "0");
          const hours = String(now.getHours()).padStart(2, "0");
          const minutes = String(now.getMinutes()).padStart(2, "0");
          const seconds = String(now.getSeconds()).padStart(2, "0");
          const timestamp = `${year}${month}${day}${hours}${minutes}${seconds}`;
          const fileName = `菜单数据_${timestamp}.xlsx`;
          const fileType =
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=utf-8";
          const blob =
            fileData instanceof Blob ? fileData : new Blob([fileData], { type: fileType });
          const downloadUrl = window.URL.createObjectURL(blob);
          const downloadLink = document.createElement("a");
          downloadLink.href = downloadUrl;
          downloadLink.download = fileName;
          document.body.appendChild(downloadLink);
          downloadLink.click();
          document.body.removeChild(downloadLink);
          window.URL.revokeObjectURL(downloadUrl);
          showNotification("导出成功", { type: "success" });
        })
        .catch((error) => {
          console.error("导出失败:", error);
          showNotification(error?.message || "导出失败", { type: "error" });
        })
        .finally(() => {
          loading.value = false;
        });
    })
    .catch(() => {
      showNotification("已取消导出", { type: "info" });
    });
}

onMounted(() => {
  handleQuery();
});
</script>

<style lang="scss" scoped>
.action-buttons {
  display: flex;
  align-items: center;
}
.menu-name-cell {
  display: inline-flex;
  gap: 8px;
  align-items: center;
}

.menu-name-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px !important;
  height: 14px !important;
}

.menu-name-text {
  line-height: 1;
}

.menu {
  .el-card__body {
    height: 100% !important;
  }
}

/* 工具栏响应式，避免拥挤时变形 */
.data-table__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
}

.data-table__toolbar--tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}

.table-wrapper {
  width: 100%;
  :deep(.el-table__expand-icon) {
    width: 12px !important;
  }
}

.search-input {
  width: 200px;
}

@media (max-width: 1200px) {
  .data-table__toolbar {
    flex-direction: column;
    align-items: stretch;
  }
  .data-table__toolbar--tools {
    justify-content: space-between;
  }
}

@media (max-width: 768px) {
  .data-table__toolbar--tools {
    flex-direction: column;
    align-items: stretch;
  }
  .search-input {
    width: 100%;
    min-width: auto;
  }
}
.h-full {
  width: 100%;
  height: 100%;
}

/* 菜单Tab页样式 */
.menu-tabs {
  .tab-config-btn {
    padding: 0;
    margin-left: 2px;
  }
  :deep(.el-tabs__header) {
    margin: 0 !important;
  }

  :deep(.el-tabs__content) {
    padding: 0;
  }

  .tab-label {
    display: inline-flex;
    align-items: center;
  }

  :deep(.el-tabs__item) {
    &:not(.is-active) {
      .tab-config-btn {
        color: var(--el-text-color-regular);

        &:hover {
          color: var(--el-color-primary);
        }
      }
    }

    &.is-active {
      background-color: var(--el-color-primary-light-9);
      .tab-config-btn {
        color: var(--el-color-primary);
      }
    }
    &:hover {
      .tab-config-btn {
        color: var(--el-color-primary);
      }
    }
  }
}

/* 子权限配置对话框样式 */
.permission-dialog-content {
  .permission-toolbar {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 8px;
  }
}

.permission-form {
  .el-form-item__content {
    width: 100%;
  }
  .el-input,
  .el-input-number {
    width: 100%;
  }
}

// 菜单类型标签样式（与权限树组件保持一致）
.menu-type-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 6px;
  font-size: 10px;
  line-height: 1.2;
  white-space: nowrap;
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);

  // 目录样式（绿色）
  &.badge-catalog {
    color: #fff;
    background-color: #67c23a;
  }

  // 菜单样式（蓝色）
  &.badge-menu {
    color: #fff;
    background-color: #409eff;
  }

  // 按钮样式（黄色）
  &.badge-button {
    color: #fff;
    background-color: #e6a23c;
  }
}
</style>
