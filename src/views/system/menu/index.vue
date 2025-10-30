<template>
  <div class="app-container flex flex-col menu">
    <el-card shadow="hover" class="data-table h-full">
      <div class="data-table__toolbar">
        <div class="data-table__toolbar--actions">菜单列表</div>
        <div class="data-table__toolbar--tools">
          <el-input
            v-model="queryParams.keywords"
            placeholder="请输入关键字搜索"
            clearable
            class="search-input mr-12px"
            @keyup.enter="handleQuery"
          />
          <el-button type="default" icon="search" @click="handleQuery">搜索</el-button>
          <el-button type="default" icon="plus" @click="handleOpenDialog('0')">新增</el-button>
        </div>
      </div>

      <div class="h-94%">
        <el-table
          ref="dataTableRef"
          v-loading="loading"
          row-key="id"
          :data="menuTableData"
          default-expand-all
          :tree-props="{
            children: 'children',
            hasChildren: 'hasChildren',
          }"
          height="100%"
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
              <el-tag v-if="scope.row.type === MenuTypeEnum.CATALOG" type="warning">目录</el-tag>
              <el-tag v-if="scope.row.type === MenuTypeEnum.MENU" type="success">菜单</el-tag>
              <el-tag v-if="scope.row.type === MenuTypeEnum.BUTTON" type="primary">按钮</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="路由名称" align="left" width="auto" prop="routeName" />
          <el-table-column label="路由路径" align="left" width="auto" prop="routePath" />
          <el-table-column label="组件路径" align="left" width="auto" prop="component" />
          <el-table-column label="权限标识" align="center" min-width="220" prop="perm" />
          <el-table-column label="排序" align="center" width="auto" prop="sort" />
          <el-table-column fixed="right" align="center" label="操作" width="260">
            <template #default="scope">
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
              <el-button
                v-if="scope.row.type == MenuTypeEnum.CATALOG || scope.row.type == MenuTypeEnum.MENU"
                v-hasPerm="'sys:menu:add'"
                type="primary"
                link
                size="small"
                icon="plus"
                @click.stop="handleOpenDialog(scope.row.id)"
              >
                添加子菜单
              </el-button>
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
      </div>
    </el-card>

    <el-dialog
      v-model="dialog.visible"
      :title="dialog.title"
      :size="drawerSize"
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
          <el-input v-else v-model="formData.routePath" placeholder="user" />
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
            <div v-for="(item, index) in formData.params" :key="index">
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

        <!--        <el-form-item-->
        <!--          v-if="formData.type === MenuTypeEnum.CATALOG || formData.type === MenuTypeEnum.MENU"-->
        <!--        >-->
        <!--          <template #label>-->
        <!--            <div class="flex-y-center">-->
        <!--              始终显示-->
        <!--              <el-tooltip placement="bottom" effect="light">-->
        <!--                <template #content>-->
        <!--                  选择"是"，即使目录或菜单下只有一个子节点，也会显示父节点。-->
        <!--                  <br />-->
        <!--                  选择"否"，如果目录或菜单下只有一个子节点，则只显示该子节点，隐藏父节点。-->
        <!--                  <br />-->
        <!--                  如果是叶子节点，请选择"否"。-->
        <!--                </template>-->
        <!--                <el-icon class="ml-1 cursor-pointer">-->
        <!--                  <QuestionFilled />-->
        <!--                </el-icon>-->
        <!--              </el-tooltip>-->
        <!--            </div>-->
        <!--          </template>-->

        <!--          <el-radio-group v-model="formData.alwaysShow">-->
        <!--            <el-radio :value="1">是</el-radio>-->
        <!--            <el-radio :value="0">否</el-radio>-->
        <!--          </el-radio-group>-->
        <!--        </el-form-item>-->

        <!--        <el-form-item v-if="formData.type === MenuTypeEnum.MENU" label="缓存页面">-->
        <!--          <el-radio-group v-model="formData.keepAlive">-->
        <!--            <el-radio :value="1">开启</el-radio>-->
        <!--            <el-radio :value="0">关闭</el-radio>-->
        <!--          </el-radio-group>-->
        <!--        </el-form-item>-->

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
          <el-button type="primary" @click="handleSubmit">确 定</el-button>
          <el-button @click="handleCloseDialog">取 消</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { useAppStore } from "@/store/modules/app.store";
import { DeviceEnum } from "@/enums/settings/device.enum";

import MenuAPI, { MenuQuery, MenuForm, MenuVO } from "@/api/system/menu.api";
import { MenuTypeEnum } from "@/enums/system/menu.enum";

defineOptions({
  name: "SysMenu",
  inheritAttrs: false,
});

const appStore = useAppStore();

// const queryFormRef = ref();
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

const drawerSize = computed(() => (appStore.device === DeviceEnum.DESKTOP ? "600px" : "90%"));
// 查询参数
const queryParams = reactive<MenuQuery>({
  types: [0, 1, 2] as any,
});
// 菜单表格数据
const menuTableData = ref<MenuVO[]>([]);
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
// 表单验证规则
const rules = reactive({
  parentId: [{ required: true, message: "请选择父级菜单", trigger: "blur" }],
  name: [{ required: true, message: "请输入菜单名称", trigger: "blur" }],
  type: [{ required: true, message: "请选择菜单类型", trigger: "blur" }],
  routeName: [{ required: true, message: "请输入路由名称", trigger: "blur" }],
  routePath: [{ required: true, message: "请输入路由路径", trigger: "blur" }],
  component: [{ required: true, message: "请输入组件路径", trigger: "blur" }],
  visible: [{ required: true, message: "请选择显示状态", trigger: "change" }],
  perm: [{ required: true, message: "请输入权限码", trigger: "blur" }],
});

// 选择表格的行菜单ID
const selectedMenuId = ref<string | undefined>();

// 查询菜单
function handleQuery() {
  loading.value = true;
  MenuAPI.getRoutes(queryParams)
    .then((data) => {
      menuTableData.value = data.result;
    })
    .finally(() => {
      loading.value = false;
    });
}

// 重置查询
// function handleResetQuery() {
//   queryFormRef.value.resetFields();
//   handleQuery();
// }

// 行点击事件
function handleRowClick(row: MenuVO) {
  selectedMenuId.value = row.id;
}
const processMenuData = (result: any) => {
  if (!result?.result || !Array.isArray(result.result)) {
    console.warn("菜单数据格式不正确或为空");
    return [];
  }

  try {
    const list = result.result
      .map((item: any) => {
        // 基础数据校验
        if (!item?.id || !item?.menuName) {
          console.warn("菜单项数据不完整:", item);
          return null;
        }

        return {
          id: item.id,
          name: item.menuName,
          children: Array.isArray(item.children)
            ? item.children
                .filter((child: any) => child?.id && child?.menuName) // 过滤无效子项
                .map((child: any) => ({
                  id: child.id,
                  name: child.menuName,
                }))
            : [],
        };
      })
      .filter(Boolean); // 过滤掉 null 项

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
            params: Array.isArray(node.params) ? node.params : [],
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
        }).then(() => {
          ElMessage.success("修改成功");
          handleCloseDialog();
          handleQuery();
        });
      } else {
        console.log(formData.value, "formData.value");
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

onMounted(() => {
  handleQuery();
});
</script>

<style lang="scss">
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

.search-input {
  width: 360px;
  min-width: 200px;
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
</style>
