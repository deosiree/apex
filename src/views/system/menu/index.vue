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
              size="small"
              @keyup.enter="handleQuery"
            />
            <el-button icon="search" type="primary" plain size="small" @click="handleQuery">
              搜索
            </el-button>
            <el-button type="primary" size="small" plain icon="plus" @click="handleOpenDialog('0')">
              新增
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
                    <span class="menu-name-text">{{ scope.row.menuName }}</span>
                  </div>
                </template>
              </el-table-column>

              <el-table-column label="类型" align="center" width="80">
                <template #default="scope">
                  <el-tag v-if="scope.row.type === MenuTypeEnum.CATALOG" type="warning">
                    目录
                  </el-tag>
                  <el-tag v-if="scope.row.type === MenuTypeEnum.MENU" type="success">菜单</el-tag>
                  <el-tag v-if="scope.row.type === MenuTypeEnum.BUTTON" type="primary">按钮</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="路由名称" align="left" width="auto" prop="routeName" />

              <el-table-column label="路由路径" align="left" width="auto" prop="routePath" />
              <el-table-column label="组件路径" align="left" width="auto" prop="component" />
              <el-table-column label="跳转路径" align="left" width="auto" prop="redirect" />
              <!-- <el-table-column label="权限标识" align="center" min-width="220" prop="perm" /> -->
              <el-table-column label="排序" align="center" width="auto" prop="sort" />
              <el-table-column fixed="right" align="left" label="操作" min-width="250">
                <template #default="scope">
                  <el-button
                    v-hasPerm="'sys:menu:edit'"
                    type="primary"
                    link
                    size="small"
                    @click.stop="handleOpenDialog(undefined, scope.row.id)"
                  >
                    编辑
                  </el-button>
                  <el-button
                    v-if="scope.row.type == MenuTypeEnum.CATALOG"
                    v-hasPerm="'sys:menu:add'"
                    type="primary"
                    link
                    size="small"
                    @click.stop="handleOpenDialog(scope.row.id)"
                  >
                    添加子菜单
                  </el-button>

                  <el-button
                    v-if="scope.row.type == MenuTypeEnum.MENU"
                    v-hasPerm="'sys:menu:edit'"
                    type="primary"
                    link
                    size="small"
                    @click.stop="handleOpenPermissionDialog(scope.row)"
                  >
                    权限配置
                  </el-button>

                  <el-button
                    v-hasPerm="'sys:menu:delete'"
                    type="danger"
                    link
                    size="small"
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

    <el-dialog
      v-model="dialog.visible"
      :title="dialog.title"
      width="40%"
      draggable
      @close="handleCloseDialog"
    >
      <el-form
        ref="menuFormRef"
        :model="formData"
        :rules="rules"
        label-width="100px"
        class="menu-dialog-form"
      >
        <el-form-item label="父级菜单" prop="parentId">
          <el-tree-select
            v-model="formData.parentId"
            placeholder="选择上级菜单"
            :data="menuOptions"
            :props="props"
            filterable
            check-strictly
            :render-after-expand="false"
          />
        </el-form-item>

        <el-form-item label="菜单名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入菜单名称" />
        </el-form-item>

        <el-form-item label="菜单类型" prop="type">
          <el-radio-group v-model="formData.type" @change="handleMenuTypeChange">
            <el-radio :value="MenuTypeEnum.CATALOG">目录</el-radio>
            <el-radio :value="MenuTypeEnum.MENU">菜单</el-radio>
            <el-radio :value="MenuTypeEnum.BUTTON">按钮</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="!(formData.type == MenuTypeEnum.BUTTON)" prop="routeName">
          <template #label>
            <div class="flex-y-center">
              路由名称
              <el-tooltip placement="bottom" effect="light">
                <template #content>
                  如果需要开启缓存，需保证页面 defineOptions 中的 name 与此处一致，建议使用驼峰。
                </template>
                <el-icon class="ml-1 cursor-pointer">
                  <QuestionFilled />
                </el-icon>
              </el-tooltip>
            </div>
          </template>
          <el-input v-model="formData.routeName" placeholder="User" />
        </el-form-item>

        <el-form-item
          v-if="formData.type == MenuTypeEnum.CATALOG || formData.type == MenuTypeEnum.MENU"
          prop="routePath"
        >
          <template #label>
            <div class="flex-y-center">
              路由路径
              <el-tooltip placement="bottom" effect="light">
                <template #content>
                  定义应用中不同页面对应的 URL 路径，目录需以 / 开头，菜单项不用。例如：安全管理目录
                  /system，安全管理下的用户管理菜单 user。
                </template>
                <el-icon class="ml-1 cursor-pointer">
                  <QuestionFilled />
                </el-icon>
              </el-tooltip>
            </div>
          </template>
          <el-input
            v-if="formData.type == MenuTypeEnum.CATALOG"
            v-model="formData.routePath"
            placeholder="system"
          />
          <el-input v-else v-model="formData.routePath" placeholder="/user" />
        </el-form-item>

        <el-form-item v-if="formData.type == MenuTypeEnum.MENU" prop="component">
          <template #label>
            <div class="flex-y-center">
              组件路径
              <el-tooltip placement="bottom" effect="light">
                <template #content>
                  组件页面完整路径，相对于 src/views/，如 system/user/index，缺省后缀 .vue
                </template>
                <el-icon class="ml-1 cursor-pointer">
                  <QuestionFilled />
                </el-icon>
              </el-tooltip>
            </div>
          </template>

          <el-input v-model="formData.component" placeholder="system/user/index">
            <template v-if="formData.type == MenuTypeEnum.MENU" #prepend>src/views/</template>
            <template v-if="formData.type == MenuTypeEnum.MENU" #append>.vue</template>
          </el-input>
        </el-form-item>

        <el-form-item v-if="formData.type == MenuTypeEnum.MENU">
          <template #label>
            <div class="flex-y-center">
              路由参数
              <el-tooltip placement="bottom" effect="light">
                <template #content>
                  组件页面使用 `useRoute().query.参数名` 获取路由参数值。
                </template>
                <el-icon class="ml-1 cursor-pointer">
                  <QuestionFilled />
                </el-icon>
              </el-tooltip>
            </div>
          </template>

          <div v-if="!formData.params || formData.params.length === 0">
            <el-button type="success" plain @click="formData.params = [{ key: '', value: '' }]">
              添加路由参数
            </el-button>
          </div>

          <div v-else>
            <div v-for="(item, index) in formData.params" :key="index" class="mb-[5px]">
              <el-input v-model="item.key" placeholder="参数名" style="width: 100px" />

              <span class="mx-1">=</span>

              <el-input v-model="item.value" placeholder="参数值" style="width: 100px" />

              <el-icon
                v-if="formData.params.indexOf(item) === formData.params.length - 1"
                class="ml-2 cursor-pointer color-[var(--el-color-success)]"
                style="vertical-align: -0.15em"
                @click="formData.params.push({ key: '', value: '' })"
              >
                <CirclePlusFilled />
              </el-icon>
              <el-icon
                class="ml-2 cursor-pointer color-[var(--el-color-danger)]"
                style="vertical-align: -0.15em"
                @click="formData.params.splice(formData.params.indexOf(item), 1)"
              >
                <DeleteFilled />
              </el-icon>
            </div>
          </div>
        </el-form-item>

        <el-form-item prop="visible" label="显示状态">
          <el-radio-group v-model="formData.visible">
            <el-radio :value="1">显示</el-radio>
            <el-radio :value="0">隐藏</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number
            v-model="formData.sort"
            style="width: 100%"
            controls-position="right"
            :min="0"
          />
        </el-form-item>

        <!-- 权限标识 -->
        <el-form-item v-if="formData.type == MenuTypeEnum.BUTTON" label="权限标识" prop="perm">
          <el-input v-model="formData.perm" placeholder="sys:user:add" />
        </el-form-item>

        <el-form-item v-if="formData.type !== MenuTypeEnum.BUTTON" label="图标" prop="icon">
          <!-- 图标选择器 -->
          <icon-select v-model="formData.icon" style="width: 100%" />
        </el-form-item>

        <el-form-item v-if="formData.type == MenuTypeEnum.CATALOG" label="跳转路由">
          <el-input v-model="formData.redirect" placeholder="跳转路由" />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button size="small" @click="handleCloseDialog">取 消</el-button>
          <el-button type="primary" size="small" @click="handleSubmit">确 定</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 子权限配置对话框 -->
    <el-dialog
      v-model="permissionDialog.visible"
      :title="`${permissionDialog.parentMenuName} - 权限配置（包含列表按钮等）`"
      width="60%"
      draggable
      @close="handleClosePermissionDialog"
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
          v-loading="permissionLoading"
          :data="permissionTableData"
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
          <el-button size="small" @click="handleClosePermissionDialog">关 闭</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 权限编辑对话框 -->
    <el-dialog
      v-model="permissionFormDialog.visible"
      :title="permissionFormDialog.title"
      width="40%"
      draggable
      @close="handleClosePermissionFormDialog"
    >
      <el-form
        ref="permissionFormRef"
        :model="permissionFormData"
        :rules="permissionRules"
        label-width="100px"
        class="permission-form"
      >
        <el-form-item label="权限名称" prop="name">
          <el-input v-model="permissionFormData.name" placeholder="请输入权限名称" />
        </el-form-item>
        <el-form-item label="权限标识" prop="perm">
          <el-input v-model="permissionFormData.perm" placeholder="sys:user:add" />
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number
            v-model="permissionFormData.sort"
            style="width: 100%"
            controls-position="right"
            :min="0"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button size="small" @click="handleClosePermissionFormDialog">取 消</el-button>
          <el-button type="primary" size="small" @click="handleSubmitPermission">确 定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useWindowSize } from "@vueuse/core";
import { Edit, Delete } from "@element-plus/icons-vue";
import MenuAPI, { MenuQuery, MenuForm, MenuVO } from "@/api/system/menu.api";
import { MenuTypeEnum } from "@/enums/system/menu.enum";
defineOptions({
  name: "SystemMenu",
  inheritAttrs: false,
});

const menuFormRef = ref();
const props = {
  label: "name",
  children: "children",
  value: "id",
};
const loading = ref(false);
const dialog = reactive({
  title: "新增菜单",
  visible: false,
});

// 子权限配置对话框
const permissionDialog = reactive({
  visible: false,
  parentMenuId: "",
  parentMenuName: "",
});

// 权限表格数据
const permissionTableData = ref<MenuVO[]>([]);
const permissionLoading = ref(false);

// 按钮权限数据缓存map，key为parentId，value为该父菜单下的所有按钮类型子菜单
const buttonPermissionMap = ref<Record<string, MenuVO[]>>({});

// 权限表单对话框
const permissionFormDialog = reactive({
  visible: false,
  title: "新增权限",
  parentMenuId: "",
});

// 权限表单数据
const permissionFormData = ref<{
  id?: string;
  name: string;
  perm: string;
  sort: number;
}>({
  id: undefined,
  name: "",
  perm: "",
  sort: 1,
});

const permissionFormRef = ref();

// 权限表单验证规则
const permissionRules = reactive({
  name: [{ required: true, message: "请输入权限名称", trigger: "blur" }],
  perm: [{ required: true, message: "请输入权限标识", trigger: "blur" }],
  sort: [{ required: true, message: "请输入排序", trigger: "blur" }],
});

// 查询参数
const queryParams = reactive<MenuQuery>({
  types: [0, 1, 2] as any,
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
// 初始菜单表单数据
const initialMenuFormData = ref<MenuForm>({
  id: undefined,
  parentId: "0",
  visible: 1,
  sort: 1,
  type: MenuTypeEnum.MENU, // 默认菜单
  alwaysShow: 1,
  keepAlive: 1,
  params: [],
});
// 菜单表单数据
const formData = ref({ ...initialMenuFormData.value });
const { height: windowHeight } = useWindowSize();
const tabsRef = ref();
// 计算表格最大高度：窗口高度 - 工具栏高度 - Tab头部高度 - 卡片padding - 其他边距
const tableMaxHeight = computed(() => {
  // 基础偏移：工具栏约60px，卡片padding约20px，其他边距约30px
  let offset = 220;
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
// 表单验证规则
const rules = reactive({
  parentId: [{ required: true, message: "请选择父级菜单", trigger: "blur" }],
  name: [{ required: true, message: "请输入菜单名称", trigger: "blur" }],
  type: [{ required: true, message: "请选择菜单类型", trigger: "blur" }],
  routeName: [{ required: true, message: "请输入路由名称", trigger: "blur" }],
  routePath: [
    { required: true, message: "请输入路由路径", trigger: "blur" },
    {
      validator: (rule: any, value: string, callback: any) => {
        if (!value) {
          callback();
          return;
        }
        // 路由路径必须以 / 开头
        if (!value.startsWith("/")) {
          callback(new Error("路由路径必须以 / 开头"));
          return;
        }
        callback();
      },
      trigger: "blur",
    },
  ],
  component: [{ required: true, message: "请输入组件路径", trigger: "blur" }],
  visible: [{ required: true, message: "请选择显示状态", trigger: "change" }],
  perm: [{ required: true, message: "请输入权限码", trigger: "blur" }],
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
    .filter((item) => item.type !== MenuTypeEnum.BUTTON)
    .map((item) => {
      const filteredItem = { ...item };
      if (item.children && item.children.length > 0) {
        filteredItem.children = filterButtonNodes(item.children);
      }
      return filteredItem;
    });
}

/**
 * 构建按钮权限数据map
 * @param items 菜单项数组
 * @param map 按钮权限map
 */
function buildButtonPermissionMap(items: MenuVO[], map: Record<string, MenuVO[]>) {
  for (const item of items) {
    // 如果是按钮类型，添加到对应父菜单的map中
    if (item.type === MenuTypeEnum.BUTTON && item.parentId) {
      const parentId = item.parentId;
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
  return MenuAPI.getRoutes(queryParams)
    .then((data) => {
      // 保存原始数据
      allMenuData.value = data.result;
      // 构建按钮权限map
      buttonPermissionMap.value = {};
      buildButtonPermissionMap(data.result, buttonPermissionMap.value);
      // 过滤掉按钮类型的节点
      menuTableData.value = filterButtonNodes(data.result);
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
const processMenuItem = (item: any): any | null => {
  // 基础数据校验
  if (!item?.id || !item?.menuName) {
    console.warn("菜单项数据不完整:", item);
    return null;
  }

  const processedItem = {
    id: item.id,
    name: item.menuName,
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

const processMenuData = (result: any) => {
  if (!result?.result || !Array.isArray(result.result)) {
    console.warn("菜单数据格式不正确或为空");
    return [];
  }

  try {
    const list = result.result.map((item: any) => processMenuItem(item)).filter(Boolean); // 过滤掉 null 项

    return list;
  } catch (error) {
    console.error("处理菜单数据时发生错误:", error);
    return [];
  }
};
/**
 * 打开表单弹窗
 *
 * @param parentId 父菜单ID
 * @param menuId 菜单ID
 */
function handleOpenDialog(parentId?: string, menuId?: string) {
  dialog.visible = true;
  MenuAPI.getRoutes({ types: [0, 1] })
    .then((result) => {
      const list = processMenuData(result);
      if (list.length > 0) {
        menuOptions.value = [
          {
            id: "0",
            name: "顶级菜单",
            children: list,
          },
        ];
      } else {
        // 如果没有有效数据，设置默认值
        menuOptions.value = [
          {
            id: "0",
            name: "顶级菜单",
            children: [],
          },
        ];
        console.warn("未获取到有效的菜单数据");
      }
    })
    .then(() => {
      dialog.visible = true;
      if (menuId) {
        dialog.title = "编辑菜单";
        /**
         * 递归在树结构中查找指定 id 的菜单节点
         * @param {any[]} nodes 树形菜单列表
         * @param {string} id 目标菜单ID
         * @returns {any | null} 命中的菜单节点或 null
         */
        const findMenuById = (nodes: any[], id: string): any | null => {
          if (!Array.isArray(nodes)) return null;
          for (const node of nodes) {
            if (node?.id?.toString() === id.toString()) return node;
            if (node?.children?.length) {
              const hit = findMenuById(node.children, id);
              if (hit) return hit;
            }
          }
          return null;
        };

        /**
         * 将后端菜单节点映射为表单模型并回填
         * @param {any} node 菜单节点（后端字段）
         */
        const backfillFormFromNode = (node: any) => {
          if (!node) return;
          formData.value = {
            id: node.id?.toString(),
            parentId: (node.parentId ?? "0")?.toString(),
            name: node.menuName ?? node.name ?? "",
            type: node.type,
            routeName: node.routeName ?? "",
            routePath: node.routePath ?? "",
            component: node.component ?? "",
            perm: node.perm ?? node.perm ?? "",
            icon: node.icon ?? "",
            visible: Number(node.enable ?? node.visible ?? 1),
            sort: node.sort ?? 1,
            redirect: node.redirect ?? "",
            keepAlive: typeof node.keepAlive === "number" ? node.keepAlive : node.keepAlive ? 1 : 0,
            alwaysShow:
              typeof node.alwaysShow === "number" ? node.alwaysShow : node.alwaysShow ? 1 : 0,
            params: node.params ? JSON.parse(node.params) : [],
          };
        };

        const currentTree = menuTableData.value as any[];
        const target = findMenuById(currentTree, menuId);
        if (target) {
          backfillFormFromNode(target);
        } else {
          console.warn("在当前菜单树中未找到要编辑的节点: ", menuId);
        }
      } else {
        dialog.title = "新增菜单";
        formData.value.parentId = parentId?.toString();
      }
    });
}

// 菜单类型切换
function handleMenuTypeChange() {
  if (formData.value.type !== initialMenuFormData.value.type) {
    if (formData.value.type === MenuTypeEnum.MENU) {
      // 目录切换到菜单时，清空组件路径
      if (initialMenuFormData.value.type === MenuTypeEnum.CATALOG) {
        formData.value.component = "";
      } else {
        // 其他情况，保留原有的组件路径
        formData.value.routePath = initialMenuFormData.value.routePath;
        formData.value.component = initialMenuFormData.value.component;
      }
    }
  }
}

/**
 * 提交表单
 */
function handleSubmit() {
  menuFormRef.value.validate((isValid: boolean) => {
    if (isValid) {
      const menuId = formData.value.id;
      if (menuId) {
        //修改时父级菜单不能为当前菜单
        if (formData.value.parentId == menuId) {
          ElMessage.error("父级菜单不能为当前菜单");
          return;
        }
        MenuAPI.update({
          id: menuId,
          parent_id: Number(formData.value.parentId),
          menuName: formData.value.name,
          sort: formData.value.sort,
          route_path: formData.value.routePath,
          type: formData.value.type,
          icon: formData.value.icon,
          redirect: formData.value.redirect,
          component: formData.value.component,
          route_name: formData.value.routeName,
          enable: Number(formData.value.visible),
          perm: formData.value.perm,
          params: JSON.stringify(formData.value.params),
        }).then(() => {
          ElMessage.success("修改成功");
          handleCloseDialog();
          handleQuery();
        });
      } else {
        const requestData = {
          parent_id: Number(formData.value.parentId),
          menuName: formData.value.name,
          sort: formData.value.sort,
          route_path: formData.value.routePath,
          type: formData.value.type,
          icon: formData.value.icon,
          redirect: formData.value.redirect,
          component: formData.value.component,
          route_name: formData.value.routeName,
          enable: Number(formData.value.visible),
          perm: formData.value.perm,
          params: JSON.stringify(formData.value.params),
        };
        MenuAPI.create(requestData).then(() => {
          ElMessage.success("新增成功");
          handleCloseDialog();
          handleQuery();
        });
      }
    }
  });
}

// 删除菜单
function handleDelete(menuId: string) {
  if (!menuId) {
    ElMessage.warning("请勾选删除项");
    return false;
  }

  ElMessageBox.confirm("确认删除已选中的数据项?", "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  }).then(
    () => {
      loading.value = true;
      MenuAPI.deleteById({ ids: [menuId] })
        .then(() => {
          ElMessage.success("删除成功");
          handleQuery();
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

function resetForm() {
  menuFormRef.value.resetFields();
  menuFormRef.value.clearValidate();
  formData.value = {
    id: undefined,
    parentId: "0",
    visible: 1,
    sort: 1,
    type: MenuTypeEnum.MENU, // 默认菜单
    alwaysShow: 0,
    keepAlive: 1,
    params: [],
  };
}

// 关闭弹窗
function handleCloseDialog() {
  dialog.visible = false;
  resetForm();
}

/**
 * 打开子权限配置对话框
 * @param row 当前菜单行数据
 */
function handleOpenPermissionDialog(row: MenuVO) {
  if (!row.id) {
    ElMessage.warning("菜单ID不存在");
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
    ElMessage.warning("父菜单ID不存在");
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
 * 新增权限
 */
function handleAddPermission() {
  permissionFormDialog.visible = true;
  permissionFormDialog.title = "新增权限";
  permissionFormDialog.parentMenuId = permissionDialog.parentMenuId;
  permissionFormData.value = {
    id: undefined,
    name: "",
    perm: "",
    sort: permissionTableData.value.length + 1,
  };
}

/**
 * 编辑权限
 * @param row 权限行数据
 */
function handleEditPermission(row: MenuVO) {
  permissionFormDialog.visible = true;
  permissionFormDialog.title = "编辑权限";
  permissionFormDialog.parentMenuId = permissionDialog.parentMenuId;
  permissionFormData.value = {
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
      permissionLoading.value = true;
      MenuAPI.deleteById({ ids: [menuId] })
        .then(() => {
          ElMessage.success("删除成功");
          // 重新查询数据以更新map
          handleQuery().then(() => {
            loadPermissionData(permissionDialog.parentMenuId);
          });
        })
        .finally(() => {
          permissionLoading.value = false;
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
  permissionFormRef.value.validate((isValid: boolean) => {
    if (isValid) {
      const menuId = permissionFormData.value.id;
      if (menuId) {
        // 编辑
        MenuAPI.update({
          id: menuId,
          parent_id: Number(permissionFormDialog.parentMenuId),
          menuName: permissionFormData.value.name,
          sort: permissionFormData.value.sort,
          type: MenuTypeEnum.BUTTON,
          perm: permissionFormData.value.perm,
        }).then(() => {
          ElMessage.success("修改成功");
          handleClosePermissionFormDialog();
          // 重新查询数据以更新map
          handleQuery().then(() => {
            loadPermissionData(permissionDialog.parentMenuId);
          });
        });
      } else {
        // 新增
        MenuAPI.create({
          parent_id: Number(permissionFormDialog.parentMenuId),
          menuName: permissionFormData.value.name,
          sort: permissionFormData.value.sort,
          type: MenuTypeEnum.BUTTON,
          perm: permissionFormData.value.perm,
        }).then(() => {
          ElMessage.success("新增成功");
          handleClosePermissionFormDialog();
          // 重新查询数据以更新map
          handleQuery().then(() => {
            loadPermissionData(permissionDialog.parentMenuId);
          });
        });
      }
    }
  });
}

/**
 * 关闭权限表单对话框
 */
function handleClosePermissionFormDialog() {
  permissionFormDialog.visible = false;
  permissionFormRef.value?.resetFields();
  permissionFormRef.value?.clearValidate();
  permissionFormData.value = {
    id: undefined,
    name: "",
    perm: "",
    sort: 1,
  };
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
  width: 16px;
  height: 16px;
}

.menu-name-text {
  line-height: 1;
}

.menu {
  .el-card__body {
    height: 100% !important;
  }
}

/* 统一弹窗表单内输入控件宽度 */
.menu-dialog-form {
  .el-form-item__content {
    width: 100%;
  }
  .el-input,
  .el-select,
  .el-tree-select,
  .el-cascader,
  .el-input-number,
  .el-date-editor,
  .el-textarea {
    width: 100%;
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
</style>
