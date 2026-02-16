<template>
  <el-dialog
    v-model="visible"
    :title="dialogTitle"
    width="40%"
    draggable
    class="min-width-dialog-1"
    :close-on-click-modal="false"
    @closed="handleClose"
  >
    <ElForm
      ref="menuFormRef"
      :model="formData"
      :rules="rules"
      label-width="100px"
      class="menu-dialog-form"
    >
      <el-form-item v-if="showParentMenuSelect" label="父级菜单" prop="parentId">
        <el-tree-select
          v-model="formData.parentId"
          placeholder="选择上级菜单"
          :data="menuOptions"
          :props="treeSelectProps"
          filterable
          check-strictly
          :render-after-expand="false"
        />
      </el-form-item>

      <el-form-item label="名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入名称" maxlength="10" />
      </el-form-item>

      <el-form-item label="类型" prop="type">
        <el-radio-group
          v-model="formData.type"
          :disabled="isEditMode"
          @change="handleMenuTypeChange"
        >
          <el-radio :value="MenuTypeEnum.CATALOG">目录</el-radio>
          <el-radio :value="MenuTypeEnum.MENU">菜单</el-radio>
        </el-radio-group>
      </el-form-item>
      <!-- 路由名称：已隐藏，传给后台时默认传空字符串 -->
      <el-form-item v-if="false" label="路由名称" prop="routeName">
        <template #label>
          <div class="flex-y-center">
            路由名称
            <el-tooltip placement="bottom" effect="light">
              <template #content>建议全局唯一并使用驼峰。</template>
              <el-icon class="ml-1 cursor-pointer">
                <QuestionFilled />
              </el-icon>
            </el-tooltip>
          </div>
        </template>
        <el-input v-model="formData.routeName" placeholder="User" maxlength="64" />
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
                定义应用中不同页面对应的 URL 路径。例如：安全管理目录 /system
              </template>
              <el-icon class="ml-1 cursor-pointer">
                <QuestionFilled />
              </el-icon>
            </el-tooltip>
          </div>
        </template>
        <el-input v-if="formData.type == MenuTypeEnum.CATALOG" v-model="formData.routePath" />
        <el-input v-else v-model="formData.routePath" maxlength="64" />
      </el-form-item>

      <!-- <el-form-item v-if="formData.type == MenuTypeEnum.MENU" prop="component">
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
      </el-form-item> -->

      <el-form-item v-if="formData.type == MenuTypeEnum.MENU">
        <template #label>
          <div class="flex-y-center">
            路由参数
            <el-tooltip placement="bottom" effect="light">
              <template #content>组件页面使用 `useRoute().query.参数名` 获取路由参数值。</template>
              <el-icon class="ml-1 cursor-pointer">
                <QuestionFilled />
              </el-icon>
            </el-tooltip>
          </div>
        </template>

        <div v-if="!formData.params || formData.params.length === 0">
          <el-button
            type="success"
            size="small"
            plain
            @click="formData.params = [{ key: '', value: '' }]"
          >
            添加路由参数
          </el-button>
        </div>

        <div v-else>
          <div v-for="(item, index) in formData.params" :key="index" class="mb-[5px]">
            <el-input v-model="item.key" placeholder="参数名" style="width: 100px" maxlength="64" />

            <span class="mx-1">=</span>

            <el-input
              v-model="item.value"
              placeholder="参数值"
              style="width: 100px"
              maxlength="64"
            />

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

      <!-- 显示状态：已隐藏，默认传递 1 给后台 -->
      <el-form-item v-if="false" prop="visible" label="显示状态">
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

      <!-- 备注和组件路径已移除，版本切换统一通过菜单列表页面的全局版本下拉框进行 -->

      <!-- 权限标识 -->
      <el-form-item v-if="formData.type == MenuTypeEnum.BUTTON" label="权限标识" prop="perm">
        <el-input v-model="formData.perm" placeholder="sys:user:add" />
      </el-form-item>

      <el-form-item v-if="formData.type !== MenuTypeEnum.BUTTON" label="图标" prop="icon">
        <!-- 图标选择器 -->
        <icon-select v-model="formData.icon" style="width: 100%" />
      </el-form-item>

      <!-- <el-form-item v-if="formData.type == MenuTypeEnum.CATALOG" label="跳转路由">
        <el-input v-model="formData.redirect" placeholder="跳转路由" />
      </el-form-item> -->
    </ElForm>

    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="handleClose">取 消</el-button>
        <el-button type="primary" size="small" @click="handleSubmit">确 定</el-button>
      </div>
    </template>

    <!-- 父版本提示对话框已移除，版本切换统一通过菜单列表页面的全局版本下拉框进行 -->
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch, computed, nextTick } from "vue";
import { ElForm } from "element-plus";
import { showNotification } from "@/utils/notification";
import { QuestionFilled, CirclePlusFilled, DeleteFilled } from "@element-plus/icons-vue";
import MenuAPI from "@/api/system/menu.api";
import type { MenuForm } from "@/api/system/menu.api";
import VersionMappingAPI from "@/api/system/version-mapping.api";
import TenantAPI from "@/api/system/tenant.api";
import { MenuTypeEnum } from "@/enums/system/menu.enum";
// ParentVersionPromptDialog 已移除，版本切换统一通过菜单列表页面的全局版本下拉框进行

defineOptions({
  name: "MenuFormDialog",
});

const emit = defineEmits<{
  success: [];
  close: [];
}>();

const props = defineProps<{
  modelValue: boolean;
  title?: string;
  menuOptions?: any[];
  editData?:
    | (Partial<MenuForm> & {
        type?: number;
        alwaysShow?: number;
        keepAlive?: number;
        params?: Array<{ key: string; value: string }>;
      })
    | null;
  parentId?: string;
}>();

const visible = defineModel<boolean>("modelValue", {
  required: true,
  default: false,
});

const menuFormRef = ref<InstanceType<typeof ElForm>>();

const treeSelectProps = {
  label: "name",
  children: "children",
  value: "id",
};

// 初始菜单表单数据
const initialMenuFormData: Partial<MenuForm> & {
  type?: number;
  alwaysShow?: number;
  keepAlive?: number;
  params?: Array<{ key: string; value: string }>;
} = {
  id: undefined,
  parentId: "0",
  visible: 1,
  sort: 1,
  type: MenuTypeEnum.CATALOG,
  routeName: "", // 路由名称默认为空字符串
  alwaysShow: 1,
  keepAlive: 1,
  params: [],
};

// 菜单表单数据
const formData = ref<
  Partial<MenuForm> & {
    type?: number;
    alwaysShow?: number;
    keepAlive?: number;
    params?: Array<{ key: string; value: string }>;
  }
>({ ...initialMenuFormData });

// 标记是否是编辑模式，用于控制是否自动计算排序值
const isEditMode = computed(() => {
  return !!(props.editData || formData.value.id);
});

// 备注和组件路径相关状态已移除，版本切换统一通过菜单列表页面的全局版本下拉框进行

// 备注和组件路径相关函数已移除，版本切换统一通过菜单列表页面的全局版本下拉框进行

// 判断是否是顶级菜单（parentId 为 "0" 或 0）
const isTopLevelMenu = computed(() => {
  const parentId = formData.value.parentId;
  if (parentId === undefined || parentId === null) {
    return false;
  }
  return String(parentId) === "0";
});

// 是否显示父级菜单选择器（编辑顶级菜单时不显示）
const showParentMenuSelect = computed(() => {
  // 新增模式：始终显示
  if (!isEditMode.value) {
    return true;
  }
  // 编辑模式：只有非顶级菜单才显示
  return !isTopLevelMenu.value;
});

// 动态计算对话框标题
const dialogTitle = computed(() => {
  const mode = isEditMode.value ? "编辑" : "新增";
  const typeName = formData.value.type === MenuTypeEnum.CATALOG ? "目录" : "菜单";
  return `${mode}${typeName}`;
});

/**
 * 递归查找指定parentId下的所有子菜单
 * @param menus 菜单列表
 * @param parentId 父菜单ID
 * @returns 子菜单列表
 */
function findChildrenByParentId(menus: any[], parentId: string | number): any[] {
  const result: any[] = [];
  const parentIdStr = String(parentId);

  function traverse(items: any[]) {
    for (const item of items) {
      if (String(item.id) === parentIdStr) {
        // 找到父菜单，返回其children
        if (item.children && Array.isArray(item.children)) {
          result.push(...item.children);
        }
        return;
      }
      // 递归查找子菜单
      if (item.children && Array.isArray(item.children)) {
        traverse(item.children);
      }
    }
  }

  traverse(menus);
  return result;
}

/**
 * 计算指定parentId下的最大sort值，并返回下一个排序值
 * @param parentId 父菜单ID
 * @returns 下一个排序值
 */
function calculateNextSort(parentId: string | number | undefined): number {
  if (parentId === undefined || parentId === null) {
    return 1;
  }

  if (!props.menuOptions || !Array.isArray(props.menuOptions) || props.menuOptions.length === 0) {
    return 1;
  }

  // 如果是顶级菜单（parentId为"0"），查找顶级菜单下的子菜单
  const parentIdStr = String(parentId);
  let children: any[] = [];

  if (parentIdStr === "0") {
    // 顶级菜单，查找menuOptions中id为"0"的节点的children
    const topMenu = props.menuOptions.find((item) => String(item.id) === "0");
    if (topMenu && topMenu.children && Array.isArray(topMenu.children)) {
      children = topMenu.children;
    }
  } else {
    // 非顶级菜单，递归查找
    children = findChildrenByParentId(props.menuOptions, parentId);
  }

  // 计算最大sort值
  if (children.length === 0) {
    return 1;
  }

  const sortValues = children
    .map((child) => {
      const sort = child.sort;
      if (typeof sort === "number") {
        return sort;
      } else if (typeof sort === "string") {
        const num = Number(sort);
        return isNaN(num) ? 0 : num;
      }
      return 0;
    })
    .filter((val) => val >= 0); // 过滤掉无效值

  if (sortValues.length === 0) {
    return 1;
  }

  const maxSort = Math.max(...sortValues);
  return maxSort + 1;
}

// 表单验证规则（动态计算，编辑顶级菜单时 parentId 不是必填）
const rules = computed(() => {
  return {
    parentId: showParentMenuSelect.value
      ? [{ required: true, message: "请选择父级菜单", trigger: "blur" }]
      : [],
    name: [{ required: true, message: "请输入名称", trigger: "blur" }],
    type: [{ required: true, message: "请选择类型", trigger: "blur" }],
    routeName: [], // 路由名称已隐藏，不需要验证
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
    // component: [{ required: true, message: "请输入组件路径", trigger: "blur" }],
    visible: [{ required: true, message: "请选择显示状态", trigger: "change" }],
    perm: [{ required: true, message: "请输入权限码", trigger: "blur" }],
  };
});

// 监听editData变化，回填表单
watch(
  () => props.editData,
  async (newData) => {
    if (newData) {
      // 编辑模式：直接设置表单数据，不触发排序计算
      Object.assign(formData.value, newData);

      // 备注和组件路径相关逻辑已移除
    } else {
      resetForm();
    }
  },
  { immediate: true, deep: true }
);

// 监听parentId变化（从props传入）
watch(
  () => props.parentId,
  (newParentId) => {
    // 只在新增模式下处理
    if (newParentId && !isEditMode.value) {
      formData.value.parentId = newParentId;
      // 自动计算排序值（仅在新增模式下）
      formData.value.sort = calculateNextSort(newParentId);
    }
  },
  { immediate: true }
);

// 监听formData.parentId变化（用户手动选择父级菜单时），自动计算排序值（仅在新增模式下）
watch(
  () => formData.value.parentId,
  (newParentId, oldParentId) => {
    // 只在新增模式下自动计算排序值，且parentId确实发生了变化（避免初始化时触发）
    if (!isEditMode.value && newParentId && newParentId !== oldParentId) {
      // 使用 setTimeout 确保 menuOptions 已经更新
      setTimeout(() => {
        // 再次检查是否是编辑模式，避免异步执行时状态已改变
        if (!isEditMode.value) {
          const nextSort = calculateNextSort(newParentId);
          formData.value.sort = nextSort;
        }
      }, 0);
    }
  }
);

// 监听menuOptions变化，如果当前有parentId且是新增模式，重新计算排序值
watch(
  () => props.menuOptions,
  () => {
    // 只在新增模式下且已有parentId时重新计算
    if (!isEditMode.value && formData.value.parentId) {
      setTimeout(() => {
        // 再次检查是否是编辑模式，避免异步执行时状态已改变
        if (!isEditMode.value) {
          const nextSort = calculateNextSort(formData.value.parentId);
          formData.value.sort = nextSort;
        }
      }, 0);
    }
  },
  { deep: true }
);

// 监听visible变化，重置表单
watch(visible, async (newValue) => {
  if (newValue) {
    if (props.editData) {
      // 编辑模式：回填数据
      formData.value = { ...props.editData };

      // 备注和组件路径相关逻辑已移除
      // 等待 DOM 更新后清除验证状态，避免一打开就显示验证错误
      await nextTick();
      menuFormRef.value?.clearValidate();
    } else {
      // 新增模式：重置表单
      resetForm();
      if (props.parentId) {
        formData.value.parentId = props.parentId;
        // 自动计算排序值
        formData.value.sort = calculateNextSort(props.parentId);
      } else {
        // 如果没有指定parentId，默认使用"0"（顶级菜单）
        formData.value.parentId = "0";
        formData.value.sort = calculateNextSort("0");
      }
    }
  } else {
    resetForm();
  }
});

/**
 * 重置表单
 */
function resetForm() {
  menuFormRef.value?.resetFields();
  menuFormRef.value?.clearValidate();
  formData.value = { ...initialMenuFormData };
  // 确保路由名称为空字符串
  formData.value.routeName = "";
}

/**
 * 菜单类型切换
 */
function handleMenuTypeChange() {
  //切换目录的时候dialog.title需要变换
}

/**
 * 提交表单
 */
function handleSubmit() {
  menuFormRef.value?.validate((isValid: boolean) => {
    if (isValid) {
      if (formData.value.type === MenuTypeEnum.BUTTON) {
        showNotification("顶级菜单不能添加按钮");
        return;
      }
      // 确保 visible 始终为 1
      const visibleValue = 1;
      // 如果是顶级菜单（不显示父级菜单选择器），parent_id 设置为 0
      const parentId = showParentMenuSelect.value ? Number(formData.value.parentId) : 0;
      // 路由名称默认传空字符串
      const routeNameValue = "";
      const menuId = formData.value.id;
      if (menuId) {
        //修改时父级菜单不能为当前菜单
        if (showParentMenuSelect.value && formData.value.parentId == menuId) {
          showNotification("父级菜单不能为当前菜单", { type: "error" });
          return;
        }
        MenuAPI.update({
          id: menuId,
          parent_id: parentId,
          menuName: formData.value.name,
          sort: formData.value.sort,
          route_path: formData.value.routePath,
          type: formData.value.type,
          icon: formData.value.icon,
          redirect: formData.value.redirect,
          component: formData.value.component,
          route_name: routeNameValue,
          enable: visibleValue,
          perm: formData.value.perm,
          params: JSON.stringify(formData.value.params),
          remark: "", // 备注字段已移除，版本切换统一通过菜单列表页面的全局版本下拉框进行
        }).then(() => {
          showNotification("修改成功", { type: "success" });
          handleClose();
          emit("success");
        });
      } else {
        const requestData = {
          parent_id: parentId,
          menuName: formData.value.name,
          sort: formData.value.sort,
          route_path: formData.value.routePath,
          type: formData.value.type,
          icon: formData.value.icon,
          redirect: formData.value.redirect,
          component: formData.value.component,
          route_name: routeNameValue,
          enable: visibleValue,
          perm: formData.value.perm,
          params: JSON.stringify(formData.value.params),
          remark: "", // 备注字段已移除，版本切换统一通过菜单列表页面的全局版本下拉框进行
        };
        MenuAPI.create(requestData).then(async (response: any) => {
          showNotification("新增成功", { type: "success" });

          // 如果是新增按钮权限，创建当前版本的版本映射
          if (formData.value.type === MenuTypeEnum.BUTTON) {
            try {
              // 获取当前租户使用的版本号
              const currentVersionResponse = await TenantAPI.getCurrentTenantMenuVersion();
              const version =
                (currentVersionResponse as any)?.result || currentVersionResponse || "版本1.0";

              // 获取新增的菜单ID
              const newMenuId = (response as any)?.data?.id || (response as any)?.result?.id;

              if (newMenuId && formData.value.perm) {
                // 创建按钮权限的版本映射
                await VersionMappingAPI.create({
                  menuId: String(newMenuId),
                  menuName: formData.value.name || "",
                  version,
                  apiUrl: formData.value.perm,
                  type: MenuTypeEnum.BUTTON,
                  parentId: String(parentId),
                });
              } else {
                // 如果无法获取ID，延迟创建版本映射（等待父组件刷新菜单列表）
                // 这里通过emit success通知父组件刷新，然后在父组件中处理
                console.warn("无法获取新增菜单ID，版本映射将在菜单列表刷新后创建");
              }
            } catch (error) {
              console.error("创建按钮权限版本映射失败:", error);
              // 不阻止菜单创建，只记录错误
            }
          }

          handleClose();
          emit("success");
        });
      }
    }
  });
}

/**
 * 关闭对话框
 */
function handleClose() {
  visible.value = false;
  emit("close");
}
</script>

<style lang="scss" scoped></style>
