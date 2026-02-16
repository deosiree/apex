<template>
  <div class="app-container flex flex-col menu">
    <el-card shadow="hover" class="data-table h-full">
      <div class="data-table__toolbar">
        <div class="data-table__toolbar--actions">菜单列表</div>
        <div class="data-table__toolbar--tools">
          <div class="action-buttons">
            <span class="version-label">版本：</span>
            <el-select
              v-model="currentVersion"
              placeholder="请选择版本"
              size="small"
              style="width: 100px"
              @change="handleVersionChange"
              @visible-change="handleVersionDropdownVisibleChange"
            >
              <el-option
                v-for="version in availableVersions"
                :key="version"
                :label="version"
                :value="version"
              />
            </el-select>
            <el-button icon="delete" type="danger" plain size="small" @click="handleDeleteVersion">
              删除版本
            </el-button>
            <el-input
              v-model="queryParams.keywords"
              placeholder="请输入关键字搜索"
              clearable
              class="search-input w-[150px]"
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
              <div class="i-svg:common-import w-[14px] h-[14px]"></div>
              导入
            </el-button>
            <el-button type="primary" size="small" plain @click="handleExport">
              <div class="i-svg:common-export w-[14px] h-[14px]"></div>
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
                <span>{{ rootMenu.menuName || rootMenu.name }}</span>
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
              <el-table-column
                label="版本"
                align="center"
                width="auto"
                prop="remark"
                min-width="120"
              />
              <el-table-column
                label="组件路径"
                align="left"
                width="auto"
                prop="component"
                min-width="200"
              />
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
                  <!-- 版本配置按钮 -->
                  <el-button
                    v-hasPerm="'sys:menu:edit'"
                    type="primary"
                    link
                    size="small"
                    icon="Document"
                    @click.stop="handleOpenVersionConfigDialog(scope.row)"
                  >
                    版本配置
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

    <!-- 版本配置对话框 -->
    <MenuVersionConfigDialog
      v-model="versionConfigDialog.visible"
      :menu-id="versionConfigDialog.menuId"
      :menu-name="versionConfigDialog.menuName"
      @success="handleVersionConfigSuccess"
      @version-created="handleVersionCreated"
      @close="handleCloseVersionConfigDialog"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from "vue";
import { useWindowSize } from "@vueuse/core";
import { Edit, Delete } from "@element-plus/icons-vue";
import { ElMessageBox } from "element-plus";
import { showNotification } from "@/utils/notification";
import MenuAPI, { MenuQuery, MenuForm, MenuVO } from "@/api/system/menu.api";
import { MenuTypeEnum } from "@/enums/system/menu.enum";

// @ts-ignore - Vue 3 script setup 组件自动导出，vue-tsc 类型检查问题
import MenuImportDialog from "./components/MenuImportDialog.vue";

// @ts-ignore - Vue 3 script setup 组件自动导出，vue-tsc 类型检查问题
import MenuFormDialog from "./components/MenuFormDialog.vue";

// @ts-ignore - Vue 3 script setup 组件自动导出，vue-tsc 类型检查问题
import PermissionConfigDialog from "./components/PermissionConfigDialog.vue";

// @ts-ignore - Vue 3 script setup 组件自动导出，vue-tsc 类型检查问题
import MenuVersionConfigDialog from "./components/MenuVersionConfigDialog.vue";
import VersionMappingAPI from "@/api/system/version-mapping.api";
import TenantAPI from "@/api/system/tenant.api";
import type { VersionMappingTableItem } from "@/api/system/version-mapping.api";
import { getNextVersionAfterDelete, compareVersions, normalizeVersion } from "@/utils/version";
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

// 版本配置对话框
const versionConfigDialog = reactive<{
  visible: boolean;
  menuId?: string;
  menuName?: string;
}>({
  visible: false,
  menuId: undefined,
  menuName: undefined,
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

// 版本控制相关
const availableVersions = ref<string[]>([]);
const currentVersion = ref<string>("版本1.0");
const currentTenantId = ref<string>("1"); // 模拟当前租户ID，实际应该从登录信息获取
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
async function handleQuery() {
  loading.value = true;
  // 保存当前激活的Tab ID，用于判断是否需要切换
  const currentActiveTabId = activeTabId.value;
  // 不传递 keywords 到后端，所有数据都在前端过滤
  const requestParams: MenuQuery = {
    types: queryParams.types,
  };
  try {
    const data = await MenuAPI.getRoutes(requestParams);
    // 确保 data.result 是一个数组
    const menuData = Array.isArray(data?.result) ? data.result : Array.isArray(data) ? data : [];
    // 保存原始数据
    allMenuData.value = menuData;
    // 构建按钮权限map
    buttonPermissionMap.value = {};
    buildButtonPermissionMap(menuData, buttonPermissionMap.value);

    // 关键：如果有当前版本，获取当前版本的映射并过滤菜单项
    if (currentVersion.value) {
      try {
        const mappingsResponse = await VersionMappingAPI.getMappingsByVersion(currentVersion.value);
        const mappings = (mappingsResponse as any)?.result || mappingsResponse || [];
        // 更新菜单列表的显示（包括 remark 和 component，并过滤掉其他版本的菜单项）
        updateMenuListComponentPaths(mappings, currentVersion.value);
      } catch (error) {
        console.error("获取版本映射失败:", error);
        // 如果获取版本映射失败，仍然继续处理，但不进行版本过滤
      }
    }

    // 先过滤掉按钮类型的节点
    let filteredData = filterButtonNodes(allMenuData.value);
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
  } finally {
    loading.value = false;
  }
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
    remark: node.remark ?? "",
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

/**
 * 递归收集所有子菜单项（深度优先，最深层在前）
 * @param menuId 父菜单ID
 * @param menuTree 菜单树
 * @param result 结果数组（按深度排序，最深层在前）
 * @param depth 当前深度
 * @returns 所有子菜单项列表
 */
function collectAllChildren(
  menuId: string,
  menuTree: MenuVO[],
  result: MenuVO[] = [],
  depth: number = 0
): MenuVO[] {
  for (const menu of menuTree) {
    if (menu.parentId === menuId && menu.id) {
      // 先递归收集子菜单的子菜单
      collectAllChildren(menu.id, menuTree, result, depth + 1);
      // 然后添加当前菜单（这样最深层会在前面）
      result.push({ ...menu, _depth: depth } as MenuVO);
    }
    // 继续遍历子树
    if (menu.children && menu.children.length > 0) {
      collectAllChildren(menuId, menu.children, result, depth + 1);
    }
  }
  return result;
}

/**
 * 从 allMenuData 中移除菜单项（级联删除所有子项）
 * @param menuId 菜单ID
 * @param version 版本号（可选，如果提供则只移除该版本的菜单项）
 */
function removeMenuFromAllMenuData(menuId: string, version?: string) {
  // 收集所有需要删除的菜单ID（包括子项）
  const menuIdsToRemove = new Set<string>([menuId]);

  function collectChildren(menus: MenuVO[], parentId: string) {
    for (const menu of menus) {
      if (menu.parentId === parentId && menu.id) {
        menuIdsToRemove.add(menu.id);
        // 递归收集子项的子项
        if (menu.children && menu.children.length > 0) {
          collectChildren(menu.children, menu.id);
        }
      }
      // 继续遍历子树
      if (menu.children && menu.children.length > 0) {
        collectChildren(menu.children, parentId);
      }
    }
  }

  // 收集所有子项
  collectChildren(allMenuData.value, menuId);

  function removeRecursive(menus: MenuVO[]): MenuVO[] {
    return menus
      .filter((menu) => {
        if (!menu.id) return true;

        const shouldRemove = menuIdsToRemove.has(menu.id);

        // 如果指定了版本，只移除该版本的菜单项
        if (version && shouldRemove) {
          return normalizeVersion(menu.remark || "") === normalizeVersion(version);
        }

        // 否则完全移除
        return !shouldRemove;
      })
      .map((menu) => ({
        ...menu,
        children: menu.children ? removeRecursive(menu.children) : [],
      }));
  }

  allMenuData.value = removeRecursive(allMenuData.value);
  menuTableData.value = removeRecursive(menuTableData.value);
}

/**
 * 删除单个菜单项（带版本检查）
 * @param menuId 菜单ID
 * @param currentVersion 当前版本
 * @param isButton 是否为按钮权限
 */
/**
 * 收集菜单项及其所有子项在当前版本的版本映射ID
 * @param menuId 菜单ID
 * @param currentVersion 当前版本
 * @param allMenuData 所有菜单数据
 * @returns 版本映射ID列表
 */
async function collectVersionMappingIdsForMenuAndChildren(
  menuId: string,
  currentVersion: string,
  allMenuData: MenuVO[]
): Promise<string[]> {
  const mappingIds: string[] = [];

  // 收集所有需要删除的菜单ID（包括子项）
  const menuIdsToCheck = new Set<string>([menuId]);

  function collectChildren(menus: MenuVO[], parentId: string) {
    for (const menu of menus) {
      if (menu.parentId === parentId && menu.id) {
        menuIdsToCheck.add(menu.id);
        // 递归收集子项的子项
        if (menu.children && menu.children.length > 0) {
          collectChildren(menu.children, menu.id);
        }
      }
      // 继续遍历子树
      if (menu.children && menu.children.length > 0) {
        collectChildren(menu.children, parentId);
      }
    }
  }

  // 收集所有子项
  collectChildren(allMenuData, menuId);

  // 为每个菜单ID查询当前版本的版本映射
  for (const id of menuIdsToCheck) {
    try {
      const mappingsResponse = await VersionMappingAPI.getListByMenuId(id);
      const mappings = (mappingsResponse as any)?.result || mappingsResponse || [];
      const currentVersionMapping = mappings.find(
        (mapping: VersionMappingTableItem) =>
          normalizeVersion(mapping.version) === normalizeVersion(currentVersion)
      );
      if (currentVersionMapping?.id) {
        mappingIds.push(currentVersionMapping.id);
      }
    } catch (error) {
      console.error(`查询菜单 ${id} 的版本映射失败:`, error);
    }
  }

  return mappingIds;
}

async function deleteSingleMenuWithVersionCheck(menuId: string, currentVersion: string) {
  try {
    // 1. 检查是否有其他版本的版本映射
    // 注意：这里查询的是菜单项本身的所有版本映射，而不是基于当前菜单树的状态
    // 即使之前删除了某些版本的映射，只要菜单项本身还存在，就应该检查是否还有其他版本的映射
    const allMappingsResponse = await VersionMappingAPI.getListByMenuId(menuId);
    const allMappings = (allMappingsResponse as any)?.result || allMappingsResponse || [];

    // 过滤出其他版本的映射（排除当前版本）
    const otherVersionMappings = allMappings.filter(
      (mapping: VersionMappingTableItem) =>
        normalizeVersion(mapping.version) !== normalizeVersion(currentVersion)
    );

    // 判断是否有其他版本的映射
    // 关键：只有当 allMappings 中确实存在其他版本的映射时，才认为有其他版本
    // 如果 allMappings 只有当前版本的映射，或者为空，说明没有其他版本的映射
    const hasOtherVersions = otherVersionMappings.length > 0;

    // 调试日志：记录检查结果
    console.log(`[deleteSingleMenuWithVersionCheck] 菜单 ${menuId} 的版本映射检查:`, {
      currentVersion,
      allMappingsCount: allMappings.length,
      allMappingsVersions: allMappings.map((m: VersionMappingTableItem) => m.version),
      otherVersionsCount: otherVersionMappings.length,
      otherVersions: otherVersionMappings.map((m: VersionMappingTableItem) => m.version),
      hasOtherVersions,
      willDeleteCompletely: !hasOtherVersions,
    });

    if (hasOtherVersions) {
      // 1.1 只删除当前版本的映射（包括所有子项）
      // 收集菜单项及其所有子项在当前版本的版本映射ID
      const mappingIdsToDelete = await collectVersionMappingIdsForMenuAndChildren(
        menuId,
        currentVersion,
        allMenuData.value
      );

      if (mappingIdsToDelete.length > 0) {
        await VersionMappingAPI.deleteByIds({ ids: mappingIdsToDelete });
      }

      // 从 allMenuData 中移除当前版本的菜单项（级联删除所有子项）
      removeMenuFromAllMenuData(menuId, currentVersion);

      // 重新获取当前版本的所有映射，更新菜单列表
      const currentVersionMappingsResponse =
        await VersionMappingAPI.getMappingsByVersion(currentVersion);
      const currentVersionMappings =
        (currentVersionMappingsResponse as any)?.result || currentVersionMappingsResponse || [];
      updateMenuListComponentPaths(currentVersionMappings, currentVersion);

      console.log(`已删除菜单 ${menuId} 及其所有子项的当前版本 ${currentVersion} 映射`);
    } else {
      // 1.2 没有其他版本的映射，完全删除（包括所有子项）
      // 注意：这里需要确保真的没有其他版本的映射，而不是因为之前的删除操作导致查询不到
      // 收集菜单项及其所有子项的所有版本的版本映射ID
      const allMenuIdsToDelete = new Set<string>([menuId]);

      function collectChildren(menus: MenuVO[], parentId: string) {
        for (const menu of menus) {
          if (menu.parentId === parentId && menu.id) {
            allMenuIdsToDelete.add(menu.id);
            // 递归收集子项的子项
            if (menu.children && menu.children.length > 0) {
              collectChildren(menu.children, menu.id);
            }
          }
          // 继续遍历子树
          if (menu.children && menu.children.length > 0) {
            collectChildren(menu.children, parentId);
          }
        }
      }

      collectChildren(allMenuData.value, menuId);

      // 为每个菜单ID查询所有版本的版本映射
      const allMappingIds: string[] = [];
      for (const id of allMenuIdsToDelete) {
        try {
          const mappingsResponse = await VersionMappingAPI.getListByMenuId(id);
          const mappings = (mappingsResponse as any)?.result || mappingsResponse || [];
          const ids = mappings.map((m: VersionMappingTableItem) => m.id).filter(Boolean);
          allMappingIds.push(...ids);
        } catch (error) {
          console.error(`查询菜单 ${id} 的版本映射失败:`, error);
        }
      }

      // 再次确认：检查是否真的没有其他版本的映射
      // 如果 allMappings 只有当前版本的映射，说明确实没有其他版本，可以完全删除
      const onlyCurrentVersionMapping =
        allMappings.length === 1 &&
        normalizeVersion(allMappings[0].version) === normalizeVersion(currentVersion);

      if (!onlyCurrentVersionMapping && allMappings.length > 0) {
        // 如果还有其他版本的映射（虽然理论上不应该到这里），只删除当前版本的映射
        console.warn(
          `[deleteSingleMenuWithVersionCheck] 警告：菜单 ${menuId} 在检查时没有其他版本的映射，但在完全删除前发现还有映射，改为只删除当前版本的映射`
        );
        const currentVersionMapping = allMappings.find(
          (mapping: VersionMappingTableItem) =>
            normalizeVersion(mapping.version) === normalizeVersion(currentVersion)
        );
        if (currentVersionMapping?.id) {
          await VersionMappingAPI.deleteByIds({ ids: [currentVersionMapping.id] });
        }
        removeMenuFromAllMenuData(menuId, currentVersion);
        const currentVersionMappingsResponse =
          await VersionMappingAPI.getMappingsByVersion(currentVersion);
        const currentVersionMappings =
          (currentVersionMappingsResponse as any)?.result || currentVersionMappingsResponse || [];
        updateMenuListComponentPaths(currentVersionMappings, currentVersion);
        return;
      }

      // 删除所有版本的版本映射
      if (allMappingIds.length > 0) {
        await VersionMappingAPI.deleteByIds({ ids: allMappingIds });
      }

      // 删除菜单项本身（包括所有子项）
      await MenuAPI.deleteById({ ids: Array.from(allMenuIdsToDelete) });

      // 从 allMenuData 中移除菜单项（级联删除所有子项）
      removeMenuFromAllMenuData(menuId);

      // 重新获取当前版本的所有映射，更新菜单列表
      const currentVersionMappingsResponse =
        await VersionMappingAPI.getMappingsByVersion(currentVersion);
      const currentVersionMappings =
        (currentVersionMappingsResponse as any)?.result || currentVersionMappingsResponse || [];
      updateMenuListComponentPaths(currentVersionMappings, currentVersion);

      console.log(`已完全删除菜单 ${menuId} 及其所有子项`);
    }
  } catch (error) {
    console.error(`删除菜单 ${menuId} 失败:`, error);
    throw error;
  }
}

// 删除菜单
async function handleDelete(menuId: string) {
  if (!menuId) {
    showNotification("请勾选删除项", { type: "warning" });
    return;
  }

  try {
    // 1. 获取当前版本
    const currentVersionResponse = await TenantAPI.getCurrentTenantMenuVersion();
    const targetVersion: string =
      (currentVersionResponse as any)?.result || currentVersionResponse || currentVersion.value;

    // 2. 检查是否有子菜单（按钮权限跳过此步骤）
    let allChildren: MenuVO[] = [];
    const targetMenu = allMenuData.value.find((m) => m.id === menuId);
    const isButton = targetMenu?.type === MenuTypeEnum.BUTTON || Number(targetMenu?.type) === 2;

    if (!isButton) {
      allChildren = collectAllChildren(menuId, allMenuData.value);

      if (allChildren.length > 0) {
        // 2.1 有子菜单，询问是否一并删除
        const menuNames = allChildren.map((m) => (m as any).menuName || m.name || "").join("、");
        const confirmText = `该菜单项下存在 ${allChildren.length} 个子菜单：${menuNames}，是否要一并删除？`;

        try {
          await ElMessageBox.confirm(confirmText, "确认删除", {
            confirmButtonText: "确定",
            cancelButtonText: "取消",
            type: "warning",
          });

          // 用户确认，准备级联删除
          // 将当前菜单项也加入删除列表（放在最后）
          const allMenusToDelete = [
            ...allChildren,
            allMenuData.value.find((m) => m.id === menuId)!,
          ].filter(Boolean);

          // 显示总确认框，列出所有要删除的菜单项
          const allMenuNames = allMenusToDelete
            .map((m) => (m as any).menuName || m.name || "")
            .join("、");
          await ElMessageBox.confirm(
            `确认删除以下 ${allMenusToDelete.length} 个菜单项？\n${allMenuNames}\n删除后将无法恢复。`,
            "最终确认",
            {
              confirmButtonText: "确定删除",
              cancelButtonText: "取消",
              type: "warning",
            }
          );

          // 执行级联删除（从最深层开始，自底向上）
          loading.value = true;
          for (const menu of allMenusToDelete) {
            if (!menu.id) continue;
            const menuIsButton = menu.type === MenuTypeEnum.BUTTON || Number(menu.type) === 2;
            await deleteSingleMenuWithVersionCheck(menu.id, targetVersion, menuIsButton);
          }

          showNotification(`已删除 ${allMenusToDelete.length} 个菜单项`, { type: "success" });
          await handleQuery();
          return;
        } catch (error) {
          // 用户取消删除
          if (error !== "cancel") {
            console.error("删除失败:", error);
          }
          return;
        }
      }
    }

    // 3. 没有子菜单，直接删除当前菜单项
    // 显示确认框
    await ElMessageBox.confirm("确认删除该菜单项？删除后将无法恢复。", "确认删除", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
    });

    loading.value = true;
    await deleteSingleMenuWithVersionCheck(menuId, targetVersion, isButton);

    showNotification("删除成功", { type: "success" });
    await handleQuery();
  } catch (error) {
    if (error !== "cancel") {
      console.error("删除菜单失败:", error);
      showNotification("删除失败", { type: "error" });
    }
  } finally {
    loading.value = false;
  }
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
 * 优化：从版本映射表加载当前版本的按钮权限数据
 * @param parentId 父菜单ID
 */
async function loadPermissionData(parentId: string) {
  if (!parentId) {
    showNotification("父菜单ID不存在", { type: "warning" });
    return;
  }

  try {
    // 获取当前版本号
    const currentVersionResponse = await TenantAPI.getCurrentTenantMenuVersion();
    const versionFromResponse = (currentVersionResponse as any)?.result || currentVersionResponse;
    const targetVersion = versionFromResponse || currentVersion.value;

    // #region agent log
    fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location: "index.vue:848",
        message: "loadPermissionData开始，获取版本号",
        data: { parentId, currentVersionResponse, versionFromResponse, targetVersion },
        timestamp: Date.now(),
        runId: "run1",
        hypothesisId: "H4,H5",
      }),
    }).catch(() => {});
    // #endregion

    console.log(
      `[loadPermissionData] 加载权限数据 - parentId: ${parentId}, version: ${targetVersion}`
    );

    // 从版本映射表加载当前版本的按钮权限映射
    // #region agent log
    fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location: "index.vue:853",
        message: "调用getByParentId之前",
        data: { parentId, targetVersion },
        timestamp: Date.now(),
        runId: "run1",
        hypothesisId: "H4",
      }),
    }).catch(() => {});
    // #endregion
    const buttonMappingsResponse = await VersionMappingAPI.getByParentId(parentId, targetVersion);
    const buttonMappings = (buttonMappingsResponse as any)?.result || buttonMappingsResponse || [];

    // #region agent log
    fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location: "index.vue:855",
        message: "getByParentId返回结果",
        data: {
          buttonMappingsCount: buttonMappings.length,
          buttonMappings: buttonMappings.map((m: any) => ({
            menuId: m.menuId,
            version: m.version,
            parentId: m.parentId,
          })),
        },
        timestamp: Date.now(),
        runId: "run1",
        hypothesisId: "H1,H2,H3,H4,H5",
      }),
    }).catch(() => {});
    // #endregion

    console.log(
      `[loadPermissionData] 查询到的版本映射数量: ${buttonMappings.length}`,
      buttonMappings
    );

    // 将版本映射转换为 MenuVO 格式
    permissionTableData.value = buttonMappings.map(
      (mapping: VersionMappingTableItem) =>
        ({
          id: mapping.menuId,
          menuName: mapping.menuName || "",
          name: mapping.menuName || "",
          type: 2,
          parentId,
          perm: mapping.apiUrl || "",
          remark: targetVersion,
          sort: 1, // 默认排序，如果映射表中有sort字段可以使用
          children: [],
        }) as MenuVO
    );

    // #region agent log
    fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location: "index.vue:870",
        message: "permissionTableData已更新",
        data: {
          permissionTableDataLength: permissionTableData.value.length,
          permissionTableDataIds: permissionTableData.value.map((m: any) => m.id),
        },
        timestamp: Date.now(),
        runId: "run1",
        hypothesisId: "H6",
      }),
    }).catch(() => {});
    // #endregion

    console.log(`[loadPermissionData] 转换后的权限数据数量: ${permissionTableData.value.length}`);
  } catch (error) {
    console.error("加载权限数据失败:", error);
    // 降级：从map中获取数据
    permissionTableData.value = buttonPermissionMap.value[parentId] || [];
  }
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
 * @param newButton 新添加的按钮权限（可选）
 */
async function handlePermissionSuccess(newButton?: MenuVO) {
  // #region agent log
  fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      location: "index.vue:902",
      message: "handlePermissionSuccess开始",
      data: {
        newButton,
        parentMenuId: permissionDialog.parentMenuId,
        visible: permissionDialog.visible,
      },
      timestamp: Date.now(),
      runId: "run1",
      hypothesisId: "H4",
    }),
  }).catch(() => {});
  // #endregion

  // 重新查询数据以更新map和菜单树
  await handleQuery();

  // 获取当前版本的所有映射，更新菜单列表（确保删除的菜单项被正确过滤）
  try {
    const currentVersionResponse = await TenantAPI.getCurrentTenantMenuVersion();
    const targetVersion =
      (currentVersionResponse as any)?.result || currentVersionResponse || currentVersion.value;
    const currentVersionMappingsResponse =
      await VersionMappingAPI.getMappingsByVersion(targetVersion);
    const currentVersionMappings =
      (currentVersionMappingsResponse as any)?.result || currentVersionMappingsResponse || [];
    updateMenuListComponentPaths(currentVersionMappings, targetVersion);
  } catch (error) {
    console.error("更新菜单列表失败:", error);
  }

  // #region agent log
  fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      location: "index.vue:904",
      message: "handleQuery完成，准备加载权限数据",
      data: { parentMenuId: permissionDialog.parentMenuId, visible: permissionDialog.visible },
      timestamp: Date.now(),
      runId: "run1",
      hypothesisId: "H4",
    }),
  }).catch(() => {});
  // #endregion

  // 重新从版本映射表加载权限数据（确保新增的权限能显示出来）
  if (permissionDialog.parentMenuId && permissionDialog.visible) {
    await loadPermissionData(permissionDialog.parentMenuId);
  }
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
 * 打开版本配置对话框
 * @param row 当前菜单行数据
 */
function handleOpenVersionConfigDialog(row: MenuVO) {
  if (!row.id) {
    showNotification("菜单ID不存在", { type: "warning" });
    return;
  }

  const menuName = ((row as any).menuName || row.name || "") as string;
  versionConfigDialog.visible = true;
  versionConfigDialog.menuId = row.id;
  versionConfigDialog.menuName = menuName;
}

/**
 * 加载可用版本列表
 */
async function loadAvailableVersions() {
  try {
    // #region agent log
    fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location: "index.vue:1338",
        message: "开始加载版本列表",
        data: { timestamp: Date.now() },
        timestamp: Date.now(),
        runId: "run1",
        hypothesisId: "H1",
      }),
    }).catch(() => {});
    // #endregion

    const response = await VersionMappingAPI.getAllVersions();
    const versions = (response as any)?.result || response || [];
    // 确保版本列表是数组且已排序（使用版本号排序，不是字典序）
    if (Array.isArray(versions)) {
      // 使用版本号排序函数进行排序
      const sortedVersions = [...versions].sort((a, b) => {
        return compareVersions(a || "", b || "");
      });
      availableVersions.value = sortedVersions; // 创建新数组以触发响应式更新

      // #region agent log
      fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location: "index.vue:1348",
          message: "版本列表加载完成",
          data: { versionsCount: sortedVersions.length, versions: sortedVersions },
          timestamp: Date.now(),
          runId: "run1",
          hypothesisId: "H1",
        }),
      }).catch(() => {});
      // #endregion

      console.log("版本列表已更新:", availableVersions.value);
    } else {
      availableVersions.value = [];
    }
  } catch (error) {
    console.error("加载版本列表失败:", error);
    availableVersions.value = [];
  }
}

/**
 * 处理版本下拉框可见性变化
 * 当下拉框打开时，重新查询版本列表，确保显示最新版本
 * @param visible 下拉框是否可见
 */
async function handleVersionDropdownVisibleChange(visible: boolean) {
  // #region agent log
  fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      location: "index.vue:1360",
      message: "版本下拉框可见性变化",
      data: {
        visible,
        currentVersionsCount: availableVersions.value.length,
        currentVersions: availableVersions.value,
      },
      timestamp: Date.now(),
      runId: "run1",
      hypothesisId: "H1",
    }),
  }).catch(() => {});
  // #endregion

  // 当下拉框打开时（visible 为 true），重新查询版本列表
  if (visible) {
    await loadAvailableVersions();
  }
}

/**
 * 加载当前租户的版本号
 */
async function loadCurrentVersion() {
  try {
    const response = await TenantAPI.getCurrentTenantMenuVersion();
    currentVersion.value = (response as any)?.result || response || "版本1.0";
  } catch (error) {
    console.error("加载当前版本失败:", error);
    currentVersion.value = "版本1.0";
  }
}

/**
 * 版本切换处理
 */
async function handleVersionChange(newVersion: string) {
  if (!newVersion) return;

  try {
    // 1. 更新租户配置
    await TenantAPI.updateTenantMenuVersion(currentTenantId.value, newVersion);

    // 2. 重新加载菜单数据（关键：确保从后端获取最新的菜单数据）
    await handleQuery();

    // 3. 获取新版本的所有菜单映射
    const mappingsResponse = await VersionMappingAPI.getMappingsByVersion(newVersion);
    const mappings = (mappingsResponse as any)?.result || mappingsResponse || [];

    // 4. 更新菜单列表的显示（包括 remark 和 component，并过滤掉其他版本的菜单项）
    updateMenuListComponentPaths(mappings, newVersion);

    // 5. 批量更新所有菜单的 remark 和 component 到后端
    await updateAllMenusToVersion(mappings, newVersion);

    // 6. 如果权限配置对话框已打开，重新加载权限数据
    if (permissionDialog.visible && permissionDialog.parentMenuId) {
      loadPermissionData(permissionDialog.parentMenuId);
    }

    showNotification(`已切换到 ${newVersion}`, { type: "success" });
  } catch (error) {
    console.error("版本切换失败:", error);
    showNotification("版本切换失败", { type: "error" });
  }
}

/**
 * 更新菜单列表的组件路径和版本号显示（包括菜单和按钮权限）
 * 优化：从版本映射表恢复缺失的按钮权限，确保版本切换时按钮权限能正确显示和隐藏
 */
function updateMenuListComponentPaths(mappings: VersionMappingTableItem[], newVersion: string) {
  // 步骤1：构建版本映射索引
  // 1.1 菜单映射：key为menuId，value为{ componentPath, type }
  const menuMappingMap = new Map<string, { componentPath?: string; type?: number }>();

  // 1.2 按钮权限映射索引：key为menuId，value为完整的映射信息
  const buttonMappingIndex = new Map<string, VersionMappingTableItem>();

  // 1.3 按钮权限按父菜单分组：parentId -> 按钮权限映射列表
  const buttonMappingsByParent = new Map<string, VersionMappingTableItem[]>();

  mappings.forEach((mapping) => {
    const menuId = String(mapping.menuId);
    if (mapping.type === 2) {
      // 按钮权限
      buttonMappingIndex.set(menuId, mapping);

      // 按父菜单分组
      if (mapping.parentId) {
        const parentId = String(mapping.parentId);
        if (!buttonMappingsByParent.has(parentId)) {
          buttonMappingsByParent.set(parentId, []);
        }
        buttonMappingsByParent.get(parentId)!.push(mapping);
      }
    } else {
      // 菜单（type=0目录, type=1菜单）
      menuMappingMap.set(menuId, { componentPath: mapping.componentPath, type: mapping.type });
    }
  });

  // 步骤2：递归处理菜单树，更新数据并恢复缺失的按钮权限
  function updateMenuItems(items: MenuVO[]): MenuVO[] {
    return items
      .map((item) => {
        if (!item.id) {
          return item;
        }

        const menuId = String(item.id);
        const itemType = Number(item.type);

        // 步骤2.1：处理按钮权限
        if (itemType === 2) {
          const buttonMapping = buttonMappingIndex.get(menuId);
          if (!buttonMapping) {
            // 在新版本中没有映射，过滤掉这个按钮权限
            return null;
          }
          // 更新按钮权限的 perm 和 remark
          (item as any).perm = buttonMapping.apiUrl || "";
          (item as any).remark = newVersion;
          return item;
        }

        // 步骤2.2：处理菜单（type=0目录, type=1菜单）
        // 2.2.1 检查菜单是否在当前版本的映射中
        const menuMapping = menuMappingMap.get(menuId);
        if (!menuMapping) {
          // 在当前版本中没有映射，过滤掉这个菜单项及其所有子项
          return null;
        }

        // 2.2.2 更新菜单信息
        if (menuMapping.componentPath) {
          (item as any).component = menuMapping.componentPath;
        }
        (item as any).remark = newVersion;

        // 2.2.3 递归处理子节点
        if (item.children && item.children.length > 0) {
          item.children = updateMenuItems(item.children);
        }

        // 步骤2.3：从版本映射表恢复缺失的按钮权限（关键步骤）
        const parentId = String(item.id);
        const buttonMappingsForParent = buttonMappingsByParent.get(parentId) || [];

        if (buttonMappingsForParent.length > 0) {
          // 2.3.1 构建现有按钮权限的ID集合
          const existingButtonIds = new Set<string>();
          if (item.children) {
            item.children.forEach((child) => {
              if (Number(child.type) === 2 && child.id) {
                existingButtonIds.add(String(child.id));
              }
            });
          }

          // 2.3.2 从版本映射表中查找缺失的按钮权限
          const missingButtons: MenuVO[] = [];
          buttonMappingsForParent.forEach((mapping) => {
            const buttonId = String(mapping.menuId);
            if (!existingButtonIds.has(buttonId)) {
              // 创建按钮权限对象（从版本映射表恢复）
              missingButtons.push({
                id: mapping.menuId,
                menuName: mapping.menuName || "",
                name: mapping.menuName || "",
                type: 2,
                parentId,
                perm: mapping.apiUrl || "",
                remark: newVersion,
                sort: 1, // 默认排序，如果映射表中有sort字段可以使用
                children: [],
              } as MenuVO);
            }
          });

          // 2.3.3 合并现有按钮权限和缺失的按钮权限
          if (missingButtons.length > 0) {
            if (!item.children) {
              item.children = [];
            }

            // 分离按钮权限和非按钮权限的子节点
            const buttonChildren = item.children.filter((child) => Number(child.type) === 2);
            const nonButtonChildren = item.children.filter((child) => Number(child.type) !== 2);

            // 合并按钮权限（现有 + 缺失），按sort字段排序
            const allButtons = [...buttonChildren, ...missingButtons].sort(
              (a, b) => (a.sort || 0) - (b.sort || 0)
            );

            // 重新组合：非按钮权限在前，按钮权限在后
            item.children = [...nonButtonChildren, ...allButtons];
          }
        }

        return item;
      })
      .filter((item): item is MenuVO => item !== null);
  }

  // 步骤3：更新原始菜单数据（包含按钮权限，用于构建 buttonPermissionMap）
  allMenuData.value = updateMenuItems(allMenuData.value);

  // 步骤4：更新菜单表格数据（过滤掉按钮权限，不显示在菜单列表中）
  menuTableData.value = filterButtonNodes(updateMenuItems(menuTableData.value));

  // 步骤5：重新构建按钮权限map（因为按钮权限可能已被过滤或恢复）
  buttonPermissionMap.value = {};
  buildButtonPermissionMap(allMenuData.value, buttonPermissionMap.value);
}

/**
 * 批量更新所有菜单和按钮权限的 remark、component 和 perm 到后端
 */
async function updateAllMenusToVersion(mappings: VersionMappingTableItem[], newVersion: string) {
  try {
    // 分离菜单映射和按钮权限映射
    const menuMappings = mappings.filter((m) => m.type !== 2);
    const buttonMappings = mappings.filter((m) => m.type === 2);

    // 创建更新数据的数组
    const updatePromises: Promise<any>[] = [];

    // 更新菜单的 component 和 remark
    menuMappings.forEach((mapping) => {
      updatePromises.push(
        MenuAPI.update({
          id: String(mapping.menuId),
          remark: newVersion,
          component: mapping.componentPath || "",
        })
      );
    });

    // 更新按钮权限的 perm 和 remark
    buttonMappings.forEach((mapping) => {
      updatePromises.push(
        MenuAPI.update({
          id: String(mapping.menuId),
          remark: newVersion,
          perm: mapping.apiUrl || "", // 多个URL用逗号分隔
        })
      );
    });

    // 批量更新
    await Promise.all(updatePromises);
  } catch (error) {
    console.error("批量更新菜单和按钮权限版本失败:", error);
    // 不阻止版本切换，只记录错误
  }
}

/**
 * 删除版本处理
 */
async function handleDeleteVersion() {
  if (!currentVersion.value) {
    showNotification("当前没有选中的版本", { type: "warning" });
    return;
  }

  try {
    // 1. 获取所有版本
    const allVersionsResponse = await VersionMappingAPI.getAllVersions();
    const allVersions = (allVersionsResponse as any)?.result || allVersionsResponse || [];

    // 2. 检查版本数量
    if (allVersions.length <= 1) {
      ElMessageBox.alert("当前只有1个版本，删除后将无法使用，禁止删除", "警告");
      return;
    }

    // 3. 确认删除
    await ElMessageBox.confirm(`确定要删除版本 ${currentVersion.value} 吗？`, "确认删除", {
      type: "warning",
    });

    // 4. 删除版本（删除该版本所有菜单的映射）
    await VersionMappingAPI.deleteVersion(currentVersion.value);

    // 5. 自动切换版本
    const nextVersion = getNextVersionAfterDelete(currentVersion.value, allVersions);

    // 6. 更新租户配置
    await TenantAPI.updateTenantMenuVersion(currentTenantId.value, nextVersion);

    // 7. 更新当前版本
    currentVersion.value = nextVersion;

    // 8. 刷新菜单列表
    await handleVersionChange(nextVersion);
    await handleQuery();

    showNotification(`版本已删除，已切换到 ${nextVersion}`, { type: "success" });
  } catch (error: any) {
    if (error === "cancel") {
      // 用户取消删除
      return;
    }
    console.error("删除版本失败:", error);
    showNotification("删除版本失败", { type: "error" });
  }
}

/**
 * 关闭版本配置对话框
 */
function handleCloseVersionConfigDialog() {
  versionConfigDialog.visible = false;
  versionConfigDialog.menuId = undefined;
  versionConfigDialog.menuName = undefined;
}

/**
 * 版本配置保存成功回调
 * @param mappings 版本映射列表
 */
function handleVersionConfigSuccess(mappings: VersionMappingTableItem[]) {
  if (!versionConfigDialog.menuId) {
    return;
  }

  // 查找当前菜单数据
  const currentTree = allMenuData.value as any[];
  const target = findMenuById(currentTree, versionConfigDialog.menuId);

  if (!target) {
    showNotification("未找到菜单数据", { type: "warning" });
    return;
  }

  // 如果当前选中的版本不在新版本列表中，清空备注和组件路径
  const updateData: any = {
    id: versionConfigDialog.menuId,
  };

  if (target.remark) {
    const exists = mappings.some((m) => m.version === target.remark);
    if (!exists) {
      updateData.remark = "";
      updateData.component = "";

      // 更新菜单
      MenuAPI.update(updateData)
        .then(() => {
          showNotification("版本配置保存成功", { type: "success" });
          handleQuery();
          handleCloseVersionConfigDialog();
        })
        .catch((error) => {
          console.error("更新菜单失败:", error);
          showNotification("更新菜单失败", { type: "error" });
        });
      return;
    }
  }

  // 刷新菜单列表
  handleQuery();

  // 关闭对话框
  handleCloseVersionConfigDialog();
}

/**
 * 版本创建成功回调
 * @param newVersion 新创建的版本号
 */
async function handleVersionCreated(newVersion: string) {
  try {
    console.log("版本创建成功，新版本号:", newVersion);

    // 标准化新版本号用于比较
    const normalizedNewVersion = newVersion.match(/版本(\d+)\.(\d+)/)
      ? newVersion
      : newVersion.replace(/版本(\d+)/, "版本$1.0");

    // 立即刷新版本下拉框选项（不延迟，因为数据已经写入）
    await loadAvailableVersions();

    console.log("刷新后的版本列表:", availableVersions.value);

    // 验证新版本是否已出现在下拉框中（使用标准化版本号进行比较）
    const versionExists = availableVersions.value.some((v: string) => {
      // getAllVersions API 已经标准化了版本号，所以直接比较即可
      return v === normalizedNewVersion;
    });

    console.log(
      "新版本是否在下拉框中:",
      versionExists,
      "新版本:",
      newVersion,
      "标准化版本:",
      normalizedNewVersion
    );

    if (versionExists) {
      showNotification(`版本 ${newVersion} 已创建，可在版本下拉框中选择`, { type: "success" });
    } else {
      console.warn("新版本未出现在下拉框中，尝试再次刷新:", {
        newVersion,
        normalizedNewVersion,
        availableVersions: availableVersions.value,
      });

      // 再次尝试刷新（可能是时序问题或缓存问题）
      await new Promise((resolve) => setTimeout(resolve, 300));
      await loadAvailableVersions();

      const retryExists = availableVersions.value.some((v: string) => {
        return v === normalizedNewVersion;
      });

      if (retryExists) {
        showNotification(`版本 ${newVersion} 已创建，可在版本下拉框中选择`, { type: "success" });
      } else {
        console.error("新版本仍未出现在下拉框中:", {
          newVersion,
          normalizedNewVersion,
          availableVersions: availableVersions.value,
        });
        showNotification(`版本 ${newVersion} 已创建，但未出现在下拉框中，请手动刷新页面`, {
          type: "warning",
        });
      }
    }
  } catch (error) {
    console.error("刷新版本列表失败:", error);
    showNotification("刷新版本列表失败", { type: "error" });
  }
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

// 初始化：加载版本列表和当前版本
onMounted(async () => {
  await loadAvailableVersions();
  await loadCurrentVersion();
  // 加载当前版本的菜单映射并更新组件路径
  // 注意：handleVersionChange 内部会调用 handleQuery，所以不需要重复调用
  if (currentVersion.value) {
    await handleVersionChange(currentVersion.value);
  } else {
    // 如果没有当前版本，直接加载菜单数据
    await handleQuery();
  }
});
</script>

<style lang="scss" scoped>
.action-buttons {
  display: flex;
  flex-wrap: nowrap; // 防止换行
  gap: 6px; // 统一设置子元素之间的间隔
  align-items: center;

  // 移除 el-button 的默认 margin，统一使用 gap 控制间距
  :deep(.el-button),
  :deep(.el-select),
  :deep(.el-input) {
    margin: 0 !important;
  }

  // 版本标签样式，确保文本在同一行显示
  .version-label {
    flex-shrink: 0; // 防止被压缩
    white-space: nowrap; // 防止文本换行
  }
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
