<template>
  <el-dialog
    v-model="visible"
    :title="`【${menuName}】版本配置`"
    width="60%"
    draggable
    append-to-body
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div class="version-config-dialog-content">
      <div class="version-config-toolbar">
        <el-button type="primary" size="small" icon="plus" plain @click="handleAddMinorVersion">
          新增小版本
        </el-button>
        <el-button type="success" size="small" icon="plus" plain @click="handleAddMajorVersion">
          新增大版本
        </el-button>
      </div>
      <el-table :data="versionMappings" border stripe :style="{ width: '100%' }" :max-height="400">
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column label="菜单名称" min-width="150" align="left">
          <template #default="{ row }">
            <span>{{ row.menuName || "-" }}</span>
          </template>
        </el-table-column>
        <el-table-column label="类型" width="80" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.type === 2" type="warning" size="small">按钮</el-tag>
            <el-tag v-else-if="row.type === 1" type="success" size="small">菜单</el-tag>
            <el-tag v-else-if="row.type === 0" type="info" size="small">目录</el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="版本" min-width="150" align="left">
          <template #default="{ row }">
            <span>{{ row.version || "-" }}</span>
          </template>
        </el-table-column>
        <el-table-column label="组件路径/接口URL" min-width="300" align="left">
          <template #default="{ row }">
            <!-- 菜单类型：显示组件路径 -->
            <template v-if="row.type !== 2">
              <el-input
                v-if="row.editing"
                v-model="row.componentPath"
                placeholder="请输入组件路径，如：system/user/v1/index"
                maxlength="200"
                @blur="handleValidateRow(row)"
              />
              <span v-else>{{ row.componentPath || "-" }}</span>
            </template>
            <!-- 按钮类型：显示接口URL -->
            <template v-else>
              <el-input
                v-if="row.editing"
                v-model="row.apiUrl"
                placeholder="请输入接口URL，多个用逗号分隔，如：system/user/add,system/user/create"
                maxlength="500"
                @blur="handleValidateRow(row)"
              />
              <span v-else>{{ row.apiUrl || "-" }}</span>
            </template>
          </template>
        </el-table-column>
        <el-table-column fixed="right" label="操作" width="180" align="center">
          <template #default="{ row, $index }">
            <template v-if="row.editing">
              <el-button
                type="primary"
                link
                size="small"
                icon="check"
                @click="handleSaveRow(row, $index)"
              >
                保存
              </el-button>
              <el-button
                type="info"
                link
                size="small"
                icon="close"
                @click="handleCancelEdit(row, $index)"
              >
                取消
              </el-button>
            </template>
            <template v-else>
              <el-button type="primary" link size="small" icon="edit" @click="handleEditRow(row)">
                编辑
              </el-button>
            </template>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button size="small" @click="handleClose">取 消</el-button>
        <el-button size="small" type="primary" @click="handleConfirm">确 定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { showNotification } from "@/utils/notification";
import VersionMappingAPI from "@/api/system/version-mapping.api";
import type { VersionMappingTableItem } from "@/api/system/version-mapping.api";
import TenantAPI from "@/api/system/tenant.api";
import {
  getNextMinorVersion,
  getNextMajorVersion,
  getMaxVersion,
  getInitialVersion,
  compareVersions,
} from "@/utils/version";

defineOptions({
  name: "MenuVersionConfigDialog",
});

const emit = defineEmits<{
  success: [mappings: VersionMappingTableItem[]];
  versionCreated: [newVersion: string]; // 新增版本时触发
  close: [];
}>();

const props = defineProps<{
  modelValue: boolean;
  menuId?: string;
  menuName?: string;
}>();

const visible = defineModel<boolean>("modelValue", {
  required: true,
  default: false,
});

// 版本映射数据（带编辑状态）
interface VersionMappingWithEdit extends VersionMappingTableItem {
  editing?: boolean;
  originalData?: VersionMappingTableItem; // 用于取消编辑时恢复
}

const versionMappings = ref<VersionMappingWithEdit[]>([]);

/**
 * 加载版本映射数据
 * 菜单项的版本配置中只显示菜单本身的版本映射，不显示按钮权限的版本映射
 * 按钮权限的版本配置在权限配置对话框中打开
 */
async function loadVersionMappings() {
  if (!props.menuId) {
    versionMappings.value = [];
    return;
  }

  try {
    // 确保 menuId 是字符串类型
    const menuIdStr = String(props.menuId);

    // 只加载当前菜单项/按钮权限本身的版本映射，不加载子按钮权限的版本映射
    const menuResponse = await VersionMappingAPI.getListByMenuId(menuIdStr);
    const menuMappings = (menuResponse as any)?.result || menuResponse || [];

    // 排序：按版本号升序（使用版本号比较，不是字典序）
    const sortedMappings = [...menuMappings].sort((a, b) => {
      return compareVersions(a.version || "", b.version || "");
    });

    versionMappings.value = sortedMappings.map((item: any) => ({ ...item, editing: false }));
  } catch (error) {
    console.error("加载版本映射失败:", error);
    versionMappings.value = [];
  }
}

/**
 * 监听 visible 变化
 */
watch(visible, (newValue) => {
  if (newValue) {
    loadVersionMappings();
  }
});

/**
 * 获取基础版本号和组件路径（用于新增版本）
 * 使用当前租户使用的版本作为基础版本
 */
async function getBaseVersionAndComponentPath(): Promise<{
  baseVersion: string;
  baseComponentPath: string;
}> {
  let baseVersion = getInitialVersion();
  let baseComponentPath = "";

  try {
    // 获取当前租户使用的版本
    const tenantVersionResponse = await TenantAPI.getCurrentTenantMenuVersion();
    const currentTenantVersion = (tenantVersionResponse as any)?.result || tenantVersionResponse;

    if (currentTenantVersion) {
      baseVersion = currentTenantVersion;
    }

    // 获取当前菜单在当前版本的组件路径
    if (props.menuId && baseVersion) {
      const versionResponse = await VersionMappingAPI.getByMenuIdAndVersion(
        props.menuId,
        baseVersion
      );
      const versionMapping = (versionResponse as any)?.result || versionResponse;
      if (versionMapping) {
        baseComponentPath = versionMapping.componentPath || "";
      }
    }
  } catch (error) {
    console.error("获取基础版本失败:", error);
    // 如果获取失败，使用当前菜单的最大版本
    const allVersions = versionMappings.value
      .map((item) => item.version)
      .filter((v) => v && v.trim());
    const maxVersion = getMaxVersion(allVersions);
    if (maxVersion) {
      baseVersion = maxVersion;
      const maxVersionMapping = versionMappings.value.find((item) => item.version === maxVersion);
      if (maxVersionMapping) {
        baseComponentPath = maxVersionMapping.componentPath || "";
      }
    }
  }

  return { baseVersion, baseComponentPath };
}

/**
 * 新增小版本（版本1.0 -> 版本1.1）
 * 为所有菜单和按钮权限创建新版本映射
 */
async function handleAddMinorVersion() {
  if (!props.menuId) {
    showNotification("菜单ID不存在", { type: "warning" });
    return;
  }

  try {
    const { baseVersion } = await getBaseVersionAndComponentPath();
    const newVersion = getNextMinorVersion(baseVersion);

    // 检查该菜单项/按钮权限在该版本是否已有映射
    try {
      const existingMapping = await VersionMappingAPI.getByMenuIdAndVersion(
        props.menuId,
        newVersion
      );
      const mapping = (existingMapping as any)?.result || existingMapping;
      if (mapping) {
        showNotification(`该菜单项在版本 ${newVersion} 已存在映射`, { type: "warning" });
        return;
      }
    } catch {
      // 如果查询失败（可能是404），说明该菜单项在该版本没有映射，可以继续创建
      console.log("该菜单项在该版本没有映射，可以创建新版本");
    }

    // 检查版本是否已存在（其他菜单项可能有该版本）
    let versionExists = false;
    try {
      const allVersionsResponse = await VersionMappingAPI.getAllVersions();
      const allVersions = (allVersionsResponse as any)?.result || allVersionsResponse || [];
      // 标准化版本号进行比较
      const normalizedNewVersion = newVersion.match(/版本(\d+)\.(\d+)/)
        ? newVersion
        : newVersion.replace(/版本(\d+)/, "版本$1.0");
      versionExists = allVersions.some((v: string) => {
        const normalizedV = v.match(/版本(\d+)\.(\d+)/) ? v : v.replace(/版本(\d+)/, "版本$1.0");
        return normalizedV === normalizedNewVersion;
      });
      console.log("检查版本是否存在:", {
        newVersion,
        normalizedNewVersion,
        versionExists,
        allVersions,
      });
    } catch (error) {
      console.error("检查版本是否存在失败:", error);
    }

    if (versionExists) {
      // 如果版本已存在，只为当前菜单项创建该版本的映射
      const baseMappingResponse = await VersionMappingAPI.getByMenuIdAndVersion(
        props.menuId,
        baseVersion
      );
      const baseMapping = (baseMappingResponse as any)?.result || baseMappingResponse;

      if (!baseMapping) {
        showNotification("未找到基础版本的映射数据", { type: "error" });
        return;
      }

      const newMapping: VersionMappingTableItem = {
        menuId: String(props.menuId),
        menuName: baseMapping.menuName || props.menuName || "",
        version: newVersion,
        componentPath: baseMapping.componentPath,
        apiUrl: baseMapping.apiUrl,
        type: baseMapping.type,
        parentId: baseMapping.parentId,
      };

      await VersionMappingAPI.create(newMapping);
      showNotification(`已为当前菜单项创建版本 ${newVersion} 的映射`, { type: "success" });
    } else {
      // 如果版本不存在，为所有菜单和按钮权限创建新版本映射
      console.log("调用 createVersion API，为所有菜单和按钮权限创建版本:", {
        newVersion,
        baseVersion,
      });
      try {
        const createResult = await VersionMappingAPI.createVersion(newVersion, baseVersion);
        console.log("createVersion API 调用结果:", createResult);
        const result = (createResult as any)?.result || createResult;
        const createdCount = result?.createdCount || 0;
        showNotification(
          `已为所有菜单和按钮权限创建版本 ${newVersion}（共 ${createdCount} 条映射）`,
          { type: "success" }
        );
      } catch (createError: any) {
        console.error("createVersion API 调用失败:", createError);
        const errorMsg = createError?.msg || createError?.message || "创建版本失败";
        // 如果是因为版本已存在而失败，尝试只为当前菜单项创建映射
        if (errorMsg.includes("已存在")) {
          console.log("版本已存在，改为只为当前菜单项创建映射");
          const baseMappingResponse = await VersionMappingAPI.getByMenuIdAndVersion(
            props.menuId,
            baseVersion
          );
          const baseMapping = (baseMappingResponse as any)?.result || baseMappingResponse;

          if (baseMapping) {
            const newMapping: VersionMappingTableItem = {
              menuId: String(props.menuId),
              menuName: baseMapping.menuName || props.menuName || "",
              version: newVersion,
              componentPath: baseMapping.componentPath,
              apiUrl: baseMapping.apiUrl,
              type: baseMapping.type,
              parentId: baseMapping.parentId,
            };
            await VersionMappingAPI.create(newMapping);
            showNotification(`已为当前菜单项创建版本 ${newVersion} 的映射`, { type: "success" });
          } else {
            showNotification(errorMsg, { type: "error" });
          }
        } else {
          showNotification(errorMsg, { type: "error" });
        }
      }
    }

    // 刷新当前菜单的版本列表
    await loadVersionMappings();

    // 通知父组件版本已创建，需要刷新版本下拉框
    emit("versionCreated", newVersion);
  } catch (error: any) {
    console.error("新增小版本失败:", error);
    const errorMsg = error?.msg || error?.message || "新增小版本失败";
    showNotification(errorMsg, { type: "error" });
  }
}

/**
 * 新增大版本（版本1.1 -> 版本2.0）
 * 为所有菜单和按钮权限创建新版本映射
 */
async function handleAddMajorVersion() {
  if (!props.menuId) {
    showNotification("菜单ID不存在", { type: "warning" });
    return;
  }

  try {
    const { baseVersion } = await getBaseVersionAndComponentPath();
    const newVersion = getNextMajorVersion(baseVersion);

    // 检查该菜单项/按钮权限在该版本是否已有映射
    try {
      const existingMapping = await VersionMappingAPI.getByMenuIdAndVersion(
        props.menuId,
        newVersion
      );
      const mapping = (existingMapping as any)?.result || existingMapping;
      if (mapping) {
        showNotification(`该菜单项在版本 ${newVersion} 已存在映射`, { type: "warning" });
        return;
      }
    } catch {
      // 如果查询失败（可能是404），说明该菜单项在该版本没有映射，可以继续创建
      console.log("该菜单项在该版本没有映射，可以创建新版本");
    }

    // 检查版本是否已存在（其他菜单项可能有该版本）
    let versionExists = false;
    try {
      const allVersionsResponse = await VersionMappingAPI.getAllVersions();
      const allVersions = (allVersionsResponse as any)?.result || allVersionsResponse || [];
      // 标准化版本号进行比较
      const normalizedNewVersion = newVersion.match(/版本(\d+)\.(\d+)/)
        ? newVersion
        : newVersion.replace(/版本(\d+)/, "版本$1.0");
      versionExists = allVersions.some((v: string) => {
        const normalizedV = v.match(/版本(\d+)\.(\d+)/) ? v : v.replace(/版本(\d+)/, "版本$1.0");
        return normalizedV === normalizedNewVersion;
      });
      console.log("检查版本是否存在:", {
        newVersion,
        normalizedNewVersion,
        versionExists,
        allVersions,
      });
    } catch (error) {
      console.error("检查版本是否存在失败:", error);
    }

    if (versionExists) {
      // 如果版本已存在，只为当前菜单项创建该版本的映射
      const baseMappingResponse = await VersionMappingAPI.getByMenuIdAndVersion(
        props.menuId,
        baseVersion
      );
      const baseMapping = (baseMappingResponse as any)?.result || baseMappingResponse;

      if (!baseMapping) {
        showNotification("未找到基础版本的映射数据", { type: "error" });
        return;
      }

      const newMapping: VersionMappingTableItem = {
        menuId: String(props.menuId),
        menuName: baseMapping.menuName || props.menuName || "",
        version: newVersion,
        componentPath: baseMapping.componentPath,
        apiUrl: baseMapping.apiUrl,
        type: baseMapping.type,
        parentId: baseMapping.parentId,
      };

      await VersionMappingAPI.create(newMapping);
      showNotification(`已为当前菜单项创建版本 ${newVersion} 的映射`, { type: "success" });
    } else {
      // 如果版本不存在，为所有菜单和按钮权限创建新版本映射
      console.log("调用 createVersion API，为所有菜单和按钮权限创建版本:", {
        newVersion,
        baseVersion,
      });
      try {
        const createResult = await VersionMappingAPI.createVersion(newVersion, baseVersion);
        console.log("createVersion API 调用结果:", createResult);
        const result = (createResult as any)?.result || createResult;
        const createdCount = result?.createdCount || 0;
        showNotification(
          `已为所有菜单和按钮权限创建版本 ${newVersion}（共 ${createdCount} 条映射）`,
          { type: "success" }
        );
      } catch (createError: any) {
        console.error("createVersion API 调用失败:", createError);
        const errorMsg = createError?.msg || createError?.message || "创建版本失败";
        // 如果是因为版本已存在而失败，尝试只为当前菜单项创建映射
        if (errorMsg.includes("已存在")) {
          console.log("版本已存在，改为只为当前菜单项创建映射");
          const baseMappingResponse = await VersionMappingAPI.getByMenuIdAndVersion(
            props.menuId,
            baseVersion
          );
          const baseMapping = (baseMappingResponse as any)?.result || baseMappingResponse;

          if (baseMapping) {
            const newMapping: VersionMappingTableItem = {
              menuId: String(props.menuId),
              menuName: baseMapping.menuName || props.menuName || "",
              version: newVersion,
              componentPath: baseMapping.componentPath,
              apiUrl: baseMapping.apiUrl,
              type: baseMapping.type,
              parentId: baseMapping.parentId,
            };
            await VersionMappingAPI.create(newMapping);
            showNotification(`已为当前菜单项创建版本 ${newVersion} 的映射`, { type: "success" });
          } else {
            showNotification(errorMsg, { type: "error" });
          }
        } else {
          showNotification(errorMsg, { type: "error" });
        }
      }
    }

    // 刷新当前菜单的版本列表
    await loadVersionMappings();

    // 通知父组件版本已创建，需要刷新版本下拉框
    emit("versionCreated", newVersion);
  } catch (error: any) {
    console.error("新增大版本失败:", error);
    const errorMsg = error?.msg || error?.message || "新增大版本失败";
    showNotification(errorMsg, { type: "error" });
  }
}

/**
 * 编辑行
 */
function handleEditRow(row: VersionMappingWithEdit) {
  // 保存原始数据
  row.originalData = { ...row };
  row.editing = true;
}

/**
 * 验证行数据
 */
function handleValidateRow(row: VersionMappingWithEdit): boolean {
  if (!row.version || !row.version.trim()) {
    showNotification("版本号不能为空", { type: "warning" });
    return false;
  }
  // 菜单类型：验证组件路径
  if (row.type !== 2) {
    if (!row.componentPath || !row.componentPath.trim()) {
      showNotification("组件路径不能为空", { type: "warning" });
      return false;
    }
  }
  // 按钮类型：验证接口URL
  if (row.type === 2) {
    if (!row.apiUrl || !row.apiUrl.trim()) {
      showNotification("接口URL不能为空", { type: "warning" });
      return false;
    }
  }
  return true;
}

/**
 * 保存行
 */
async function handleSaveRow(row: VersionMappingWithEdit, index: number) {
  // 验证数据
  if (!handleValidateRow(row)) {
    return;
  }

  // 检查版本号唯一性（仅在同一菜单/按钮权限内检查）
  const sameMenuMappings = versionMappings.value.filter(
    (item) => String(item.menuId) === String(row.menuId)
  );
  const duplicateIndex = sameMenuMappings.findIndex((item) => {
    const originalIndex = versionMappings.value.findIndex((m) => m === item);
    return originalIndex !== index && item.version?.trim() === row.version?.trim();
  });
  if (duplicateIndex !== -1) {
    showNotification("该菜单/按钮权限的版本号不能重复", { type: "warning" });
    return;
  }

  try {
    // 根据类型保存不同的字段
    if (row.type === 2) {
      // 按钮权限：更新接口URL
      await VersionMappingAPI.updateApiUrl(String(row.menuId), row.version!, row.apiUrl!);
    } else {
      // 菜单：更新组件路径
      await VersionMappingAPI.updateComponentPath(
        String(row.menuId),
        row.version!,
        row.componentPath!
      );
    }

    // 保存成功
    row.editing = false;
    row.originalData = undefined;
    showNotification("保存成功", { type: "success" });

    // 重新加载数据，确保显示最新数据
    await loadVersionMappings();
  } catch (error) {
    console.error("保存失败:", error);
    showNotification("保存失败", { type: "error" });
  }
}

/**
 * 取消编辑
 */
function handleCancelEdit(row: VersionMappingWithEdit, index: number) {
  if (row.originalData) {
    // 恢复原始数据
    Object.assign(row, row.originalData);
    row.editing = false;
    row.originalData = undefined;
  } else {
    // 如果是新增的行，直接删除
    versionMappings.value.splice(index, 1);
  }
}

// 删除版本功能已移至菜单列表页面的全局"删除版本"按钮
// 版本配置对话框不再提供删除功能

/**
 * 确认保存
 */
function handleConfirm() {
  // 检查是否有正在编辑的行
  const editingRow = versionMappings.value.find((item) => item.editing);
  if (editingRow) {
    showNotification("请先保存或取消正在编辑的行", { type: "warning" });
    return;
  }

  // 验证所有数据
  const hasEmpty = versionMappings.value.some((item) => {
    if (!item.version?.trim()) return true;
    // 菜单类型：检查组件路径
    if (item.type !== 2 && !item.componentPath?.trim()) return true;
    // 按钮类型：检查接口URL
    if (item.type === 2 && !item.apiUrl?.trim()) return true;
    return false;
  });
  if (hasEmpty) {
    showNotification("存在未填写的版本映射，请删除或填写完整", { type: "warning" });
    return;
  }

  // 检查版本号唯一性
  const versions = versionMappings.value.map((item) => item.version?.trim()).filter(Boolean);
  if (new Set(versions).size !== versions.length) {
    showNotification("存在重复的版本号，请修改", { type: "warning" });
    return;
  }

  // 提取纯数据（移除编辑状态）
  const mappings: VersionMappingTableItem[] = versionMappings.value.map((item) => ({
    id: item.id,
    menuId: item.menuId ? String(item.menuId) : item.menuId, // 确保 menuId 是字符串
    menuName: item.menuName,
    version: item.version.trim(),
    componentPath: item.type !== 2 ? item.componentPath?.trim() : undefined,
    apiUrl: item.type === 2 ? item.apiUrl?.trim() : undefined,
    type: item.type,
    parentId: item.parentId,
  }));

  // 保存到版本映射表
  // 分离新增和更新的数据
  const toCreate = mappings.filter((m) => !m.id);
  const toUpdate = mappings.filter((m) => m.id);

  // 批量创建和更新
  Promise.all([
    ...toCreate.map((item) => VersionMappingAPI.create(item)),
    ...toUpdate.map((item) => VersionMappingAPI.update(item)),
  ])
    .then(async () => {
      showNotification("版本配置保存成功", { type: "success" });
      // 重新加载数据，确保显示最新数据
      await loadVersionMappings();
      emit("success", mappings);
      // 关闭对话框
      handleClose();
    })
    .catch((error) => {
      console.error("保存版本映射失败:", error);
      showNotification("保存版本映射失败", { type: "error" });
    });
}

// 拷贝祖先菜单版本映射的逻辑已移至 createVersion API，由后端统一处理

/**
 * 关闭对话框
 */
function handleClose() {
  visible.value = false;
  emit("close");
}
</script>

<style lang="scss" scoped>
.version-config-dialog-content {
  .version-config-toolbar {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 12px;
  }
}
</style>
