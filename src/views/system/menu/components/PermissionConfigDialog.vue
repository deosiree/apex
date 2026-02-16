<template>
  <el-dialog
    v-model="visible"
    :title="`【${parentMenuName}】权限配置`"
    width="50%"
    draggable
    append-to-body
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div class="permission-dialog-content">
      <div class="permission-toolbar">
        <el-button
          v-hasPerm="'sys:menu:add'"
          type="primary"
          size="small"
          icon="plus"
          plain
          @click="handleAddPermission"
        >
          新增权限
        </el-button>
        <el-button
          v-hasPerm="'sys:menu:delete'"
          type="danger"
          size="small"
          icon="delete"
          plain
          :disabled="selectedIds.length === 0"
          @click="handleBatchDelete"
        >
          批量删除
        </el-button>
      </div>
      <el-table
        v-loading="loading"
        :data="tableData"
        border
        stripe
        :style="{ width: '100%' }"
        :max-height="400"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column label="权限名称" min-width="150">
          <template #default="{ row }">
            <span>{{ row.menuName || row.name || "-" }}</span>
          </template>
        </el-table-column>
        <el-table-column label="接口URL" min-width="180" align="left">
          <template #default="{ row }">
            <span v-if="row.perm" class="api-perm-text">
              {{ row.perm }}
            </span>
            <span v-else class="text-gray-400">-</span>
          </template>
        </el-table-column>
        <el-table-column label="版本" prop="remark" min-width="150" show-overflow-tooltip />
        <el-table-column label="排序" prop="sort" width="100" align="center" />
        <el-table-column fixed="right" label="操作" width="220" align="center">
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
              v-hasPerm="'sys:menu:edit'"
              type="primary"
              link
              size="small"
              icon="Document"
              @click="handleOpenVersionConfig(scope.row)"
            >
              版本配置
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
        <el-button size="small" type="primary" @click="handleClose">关 闭</el-button>
      </div>
    </template>

    <!-- 权限编辑对话框 -->
    <el-dialog
      v-model="formDialog.visible"
      :title="formDialog.title"
      width="40%"
      append-to-body
      draggable
      :close-on-click-modal="false"
      @close="handleCloseFormDialog"
      @closed="handleFormDialogClosed"
    >
      <ElForm
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="100px"
        class="permission-form"
      >
        <el-form-item label="权限名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入权限名称" maxlength="10" />
        </el-form-item>
        <!-- <el-form-item label="权限标识" prop="perm">
          <el-input v-model="formData.perm" placeholder="如：sys:user:add" maxlength="50" />
        </el-form-item> -->
        <el-form-item label="排序" prop="sort">
          <el-input-number
            v-model="formData.sort"
            style="width: 100%"
            controls-position="right"
            :min="0"
          />
        </el-form-item>
        <el-form-item label="关联接口" prop="perm">
          <div class="api-urls-field">
            <div v-if="formData.permList.length > 0" class="api-urls-tags">
              <el-tag
                v-for="(url, idx) in formData.permList"
                :key="idx"
                closable
                size="small"
                class="api-url-tag"
                @close="handleRemovePerm(idx)"
              >
                {{ url }}
              </el-tag>
            </div>
            <el-button type="primary" size="small" plain icon="Plus" @click="handleOpenApiSelector">
              选择接口
            </el-button>
          </div>
        </el-form-item>
        <!-- 备注字段已隐藏，因为备注现在用来存储版本信息 -->
        <!-- 编辑时不需要显示备注，新增时备注会自动设置为当前版本 -->
      </ElForm>

      <template #footer>
        <div class="dialog-footer">
          <el-button size="small" @click="handleCloseFormDialog">取 消</el-button>
          <el-button type="primary" size="small" @click="handleSubmitPermission">确 定</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 接口选择器 -->
    <ApiSelectorDialog
      v-model="apiSelectorVisible"
      :selected-urls="formData.permList"
      @confirm="handleApiSelected"
    />

    <!-- 版本配置对话框 -->
    <MenuVersionConfigDialog
      v-model="versionConfigDialog.visible"
      :menu-id="versionConfigDialog.menuId"
      :menu-name="versionConfigDialog.menuName"
      @success="handleVersionConfigSuccess"
      @version-created="handleVersionCreated"
      @close="handleCloseVersionConfigDialog"
    />
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from "vue";
import { ElMessageBox, ElForm } from "element-plus";
import { showNotification } from "@/utils/notification";
import MenuAPI from "@/api/system/menu.api";
import type { MenuVO } from "@/api/system/menu.api";
import VersionMappingAPI from "@/api/system/version-mapping.api";
import TenantAPI from "@/api/system/tenant.api";

defineOptions({
  name: "PermissionConfigDialog",
});
import { MenuTypeEnum } from "@/enums/system/menu.enum";
import { normalizeVersion } from "@/utils/version";
import type { VersionMappingTableItem } from "@/api/system/version-mapping.api";
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { QuestionFilled } from "@element-plus/icons-vue";
import ApiSelectorDialog from "./ApiSelectorDialog.vue";
import MenuVersionConfigDialog from "./MenuVersionConfigDialog.vue";

const emit = defineEmits<{
  success: [newButton?: MenuVO];
  versionCreated: [newVersion: string]; // 版本创建事件，向上传递
  close: [];
}>();

const props = defineProps<{
  modelValue: boolean;
  parentMenuId?: string;
  parentMenuName?: string;
  permissionData?: MenuVO[];
}>();

const visible = defineModel<boolean>("modelValue", {
  required: true,
  default: false,
});

const loading = ref(false);
const tableData = ref<MenuVO[]>([]);
const selectedIds = ref<string[]>([]);
const formRef = ref<InstanceType<typeof ElForm>>();

const formDialog = reactive({
  visible: false,
  title: "新增权限",
  parentMenuId: "",
});

const formData = ref({
  id: undefined as string | undefined,
  name: "",
  sort: 1,
  perm: "", // 权限标识/接口URL，格式如 system/user/add，多个用逗号分隔
  permList: [] as string[], // 用于界面展示的列表
  remark: "",
});

const apiSelectorVisible = ref(false);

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

const formRules = reactive({
  name: [{ required: true, message: "请输入权限名称", trigger: "blur" }],
  // perm: [{ required: true, message: "请输入权限标识", trigger: "blur" }],
  sort: [{ required: true, message: "请输入排序", trigger: "blur" }],
});

// 监听permissionData变化，更新表格数据
watch(
  () => props.permissionData,
  (newData) => {
    // #region agent log
    fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        location: "PermissionConfigDialog.vue:262",
        message: "watch permissionData变化",
        data: { newDataLength: newData?.length, newDataIds: newData?.map((m: any) => m.id) },
        timestamp: Date.now(),
        runId: "run1",
        hypothesisId: "H6",
      }),
    }).catch(() => {});
    // #endregion
    if (newData) {
      tableData.value = newData;
      // #region agent log
      fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location: "PermissionConfigDialog.vue:266",
          message: "tableData已更新",
          data: {
            tableDataLength: tableData.value.length,
            tableDataIds: tableData.value.map((m: any) => m.id),
          },
          timestamp: Date.now(),
          runId: "run1",
          hypothesisId: "H6",
        }),
      }).catch(() => {});
      // #endregion
    } else {
      tableData.value = [];
    }
  },
  { immediate: true, deep: true }
);

// 监听visible变化，重置数据
watch(visible, (newValue) => {
  if (!newValue) {
    tableData.value = [];
    selectedIds.value = [];
    formDialog.visible = false;
  }
});

/**
 * 新增权限
 */
function handleAddPermission() {
  formDialog.visible = true;
  formDialog.title = "新增权限";
  formDialog.parentMenuId = props.parentMenuId || "";
  formData.value = {
    id: undefined,
    name: "",
    sort: tableData.value.length + 1,
    perm: "",
    permList: [],
    remark: "",
  };
}

function handleOpenApiSelector() {
  apiSelectorVisible.value = true;
}

function handleApiSelected(urls: string[]) {
  formData.value.permList = [...urls];
  formData.value.perm = urls.join(",");
}

function handleRemovePerm(index: number) {
  formData.value.permList = formData.value.permList.filter((_, i) => i !== index);
  formData.value.perm = formData.value.permList.join(",");
}

/**
 * 编辑权限
 * @param row 权限行数据
 */
function handleEditPermission(row: MenuVO) {
  formDialog.visible = true;
  formDialog.title = "编辑权限";
  formDialog.parentMenuId = props.parentMenuId || "";
  const perm = (row as any).perm || "";
  const permList = perm
    ? perm
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean)
    : [];
  formData.value = {
    id: row.id,
    name: (row as any).menuName || row.name || "",
    sort: (row as any).sort || 1,
    perm,
    permList,
    remark: (row as any).remark || "",
  };
}

/**
 * 表格多选变化
 */
function handleSelectionChange(selection: MenuVO[]) {
  selectedIds.value = selection.map((item) => item.id).filter((id): id is string => !!id);
}

/**
 * 批量删除权限
 */
async function handleBatchDelete() {
  if (selectedIds.value.length === 0) {
    showNotification("请选择要删除的权限", { type: "warning" });
    return;
  }

  try {
    await ElMessageBox.confirm(`确认删除选中的 ${selectedIds.value.length} 个权限?`, "警告", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
      buttonSize: "small",
      closeOnClickModal: false,
    });

    loading.value = true;

    // 逐个删除每个权限（使用相同的删除逻辑）
    for (const menuId of selectedIds.value) {
      try {
        // 1. 获取当前版本
        const currentVersionResponse = await TenantAPI.getCurrentTenantMenuVersion();
        const currentVersion =
          (currentVersionResponse as any)?.result || currentVersionResponse || "版本1.0";

        // 2. 检查是否有其他版本的版本映射
        const allMappingsResponse = await VersionMappingAPI.getListByMenuId(menuId);
        const allMappings = (allMappingsResponse as any)?.result || allMappingsResponse || [];

        const otherVersionMappings = allMappings.filter(
          (mapping: VersionMappingTableItem) =>
            normalizeVersion(mapping.version) !== normalizeVersion(currentVersion)
        );

        const hasOtherVersions = otherVersionMappings.length > 0;

        if (hasOtherVersions) {
          // 只删除当前版本的映射
          const currentVersionMapping = allMappings.find(
            (mapping: VersionMappingTableItem) =>
              normalizeVersion(mapping.version) === normalizeVersion(currentVersion)
          );

          if (currentVersionMapping?.id) {
            await VersionMappingAPI.deleteByIds({ ids: [currentVersionMapping.id] });
          }
        } else {
          // 完全删除
          const mappingIds = allMappings.map((m: VersionMappingTableItem) => m.id).filter(Boolean);
          if (mappingIds.length > 0) {
            await VersionMappingAPI.deleteByIds({ ids: mappingIds });
          }
          await MenuAPI.deleteById({ ids: [menuId] });
        }
      } catch (error) {
        console.error(`删除权限 ${menuId} 失败:`, error);
      }
    }

    showNotification("删除成功", { type: "success" });
    selectedIds.value = [];
    emit("success");
  } catch (error) {
    if (error !== "cancel") {
      console.error("批量删除权限失败:", error);
      showNotification("删除失败", { type: "error" });
    }
  } finally {
    loading.value = false;
  }
}

/**
 * 删除权限（按钮权限没有子菜单，直接检查版本映射）
 * @param menuId 菜单ID
 */
async function handleDeletePermission(menuId: string) {
  if (!menuId) {
    showNotification("请选择要删除的权限", { type: "warning" });
    return;
  }

  try {
    // 1. 获取当前版本
    const currentVersionResponse = await TenantAPI.getCurrentTenantMenuVersion();
    const currentVersion =
      (currentVersionResponse as any)?.result || currentVersionResponse || "版本1.0";

    // 2. 检查是否有其他版本的版本映射
    const allMappingsResponse = await VersionMappingAPI.getListByMenuId(menuId);
    const allMappings = (allMappingsResponse as any)?.result || allMappingsResponse || [];

    const otherVersionMappings = allMappings.filter(
      (mapping: VersionMappingTableItem) =>
        normalizeVersion(mapping.version) !== normalizeVersion(currentVersion)
    );

    const hasOtherVersions = otherVersionMappings.length > 0;

    // 3. 显示确认框
    let confirmText = "确认删除该权限？删除后将无法恢复。";
    if (hasOtherVersions) {
      confirmText =
        "该权限在其他版本中存在，删除后仅会移除当前版本的映射，权限本身将保留。是否继续？";
    }

    await ElMessageBox.confirm(confirmText, "确认删除", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
      buttonSize: "small",
      closeOnClickModal: false,
    });

    loading.value = true;

    if (hasOtherVersions) {
      // 3.1 只删除当前版本的映射
      const currentVersionMapping = allMappings.find(
        (mapping: VersionMappingTableItem) =>
          normalizeVersion(mapping.version) === normalizeVersion(currentVersion)
      );

      if (currentVersionMapping?.id) {
        await VersionMappingAPI.deleteByIds({ ids: [currentVersionMapping.id] });
      }

      showNotification("已删除当前版本的映射", { type: "success" });
    } else {
      // 3.2 完全删除
      // 删除所有版本的版本映射
      const mappingIds = allMappings.map((m: VersionMappingTableItem) => m.id).filter(Boolean);
      if (mappingIds.length > 0) {
        await VersionMappingAPI.deleteByIds({ ids: mappingIds });
      }

      // 删除菜单项本身
      await MenuAPI.deleteById({ ids: [menuId] });

      showNotification("删除成功", { type: "success" });
    }

    // 4. 通知父组件刷新数据
    emit("success");
  } catch (error) {
    if (error !== "cancel") {
      console.error("删除权限失败:", error);
      showNotification("删除失败", { type: "error" });
    }
  } finally {
    loading.value = false;
  }
}

/**
 * 提交权限表单
 */
async function handleSubmitPermission() {
  formRef.value?.validate(async (isValid: boolean) => {
    if (isValid) {
      if (formData.value.id) {
        // 编辑
        // 编辑时保留原有的 remark（版本信息），不修改
        MenuAPI.update({
          id: formData.value.id,
          parent_id: Number(formDialog.parentMenuId),
          menuName: formData.value.name,
          sort: formData.value.sort,
          type: MenuTypeEnum.BUTTON,
          perm: formData.value.perm,
          remark: formData.value.remark, // 保留原有的版本信息
        }).then(() => {
          showNotification("修改成功", { type: "success" });
          handleCloseFormDialog();
          emit("success");
        });
      } else {
        // 新增
        // 先获取当前版本号，用于设置remark字段和创建版本映射
        let currentVersion = "版本1.0";
        try {
          const currentVersionResponse = await TenantAPI.getCurrentTenantMenuVersion();
          currentVersion =
            (currentVersionResponse as any)?.result || currentVersionResponse || "版本1.0";
          // #region agent log
          fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              location: "PermissionConfigDialog.vue:432",
              message: "获取当前版本号",
              data: { currentVersion, parentMenuId: formDialog.parentMenuId },
              timestamp: Date.now(),
              runId: "run1",
              hypothesisId: "H5",
            }),
          }).catch(() => {});
          // #endregion
        } catch (error) {
          console.error("获取当前版本失败:", error);
        }

        try {
          const response = await MenuAPI.create({
            parent_id: Number(formDialog.parentMenuId),
            menuName: formData.value.name,
            sort: formData.value.sort,
            type: MenuTypeEnum.BUTTON,
            perm: formData.value.perm,
            remark: currentVersion, // 将当前版本号赋值给remark字段
          });

          // #region agent log
          try {
            const logData = {
              location: "PermissionConfigDialog.vue:447",
              message: "MenuAPI.create响应",
              data: {
                responseType: typeof response,
                responseId: (response as any)?.id,
                responseDataId: (response as any)?.data?.id,
                responseResultId: (response as any)?.result?.id,
              },
              timestamp: Date.now(),
              runId: "run1",
              hypothesisId: "H3",
            };
            fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(logData),
            }).catch(() => {});
          } catch {
            // 忽略错误
          }
          // #endregion

          // 获取新增的菜单ID
          // request拦截器返回的是 data.data（即 { id, name }），所以直接使用 response.id
          // 但根据mock，实际返回的是 { code: "00000", data: { id, name } }
          // request拦截器可能会提取 data 字段，所以 response 可能是 { id, name }
          const newMenuId =
            (response as any)?.id || (response as any)?.data?.id || (response as any)?.result?.id;

          // #region agent log
          const responseAny = response as any;
          const responseId = responseAny?.id;
          const responseDataId = responseAny?.data?.id;
          const responseResultId = responseAny?.result?.id;
          fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              location: "PermissionConfigDialog.vue:465",
              message: "提取newMenuId",
              data: { response, responseId, responseDataId, responseResultId, newMenuId },
              timestamp: Date.now(),
              runId: "run1",
              hypothesisId: "H3",
            }),
          }).catch(() => {});
          // #endregion

          // #region agent log
          fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              location: "PermissionConfigDialog.vue:451",
              message: "菜单创建成功，准备创建版本映射",
              data: {
                newMenuId,
                currentVersion,
                parentId: formDialog.parentMenuId,
                parentIdType: typeof formDialog.parentMenuId,
                perm: formData.value.perm,
              },
              timestamp: Date.now(),
              runId: "run1",
              hypothesisId: "H1,H2,H3,H4",
            }),
          }).catch(() => {});
          // #endregion

          // 如果是新增按钮权限，创建当前版本的版本映射
          if (newMenuId && formData.value.perm) {
            try {
              // 创建按钮权限的版本映射
              const createParams = {
                menuId: String(newMenuId),
                menuName: formData.value.name || "",
                version: currentVersion,
                apiUrl: formData.value.perm,
                type: MenuTypeEnum.BUTTON,
                parentId: String(formDialog.parentMenuId),
              };
              // #region agent log
              fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  location: "PermissionConfigDialog.vue:454",
                  message: "调用VersionMappingAPI.create之前",
                  data: { createParams },
                  timestamp: Date.now(),
                  runId: "run1",
                  hypothesisId: "H1,H2,H3",
                }),
              }).catch(() => {});
              // #endregion
              const mappingResult = await VersionMappingAPI.create(createParams);
              // #region agent log
              const result = (mappingResult as any)?.result || {};
              fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  location: "PermissionConfigDialog.vue:462",
                  message: "版本映射创建API调用完成",
                  data: {
                    resultId: result.id,
                    resultMenuId: result.menuId,
                    resultVersion: result.version,
                    resultParentId: result.parentId,
                    mappingResultStringified: JSON.stringify(mappingResult),
                  },
                  timestamp: Date.now(),
                  runId: "run1",
                  hypothesisId: "H3,H4",
                }),
              }).catch(() => {});
              // #endregion
              console.log("版本映射创建成功:", mappingResult);
            } catch (error) {
              // #region agent log
              fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  location: "PermissionConfigDialog.vue:464",
                  message: "版本映射创建失败",
                  data: { error: String(error) },
                  timestamp: Date.now(),
                  runId: "run1",
                  hypothesisId: "H3",
                }),
              }).catch(() => {});
              // #endregion
              console.error("创建按钮权限版本映射失败:", error);
              // 不阻止菜单创建，只记录错误
              showNotification("创建版本映射失败，但菜单已创建", { type: "warning" });
            }
          }

          // 构建新按钮对象，传递给父组件
          const newButton = {
            id: String(newMenuId),
            menuName: formData.value.name || "",
            name: formData.value.name || "",
            type: MenuTypeEnum.BUTTON,
            parentId: String(formDialog.parentMenuId),
            perm: formData.value.perm,
            remark: currentVersion,
            sort: formData.value.sort || 1,
            children: [],
          } as MenuVO;

          showNotification("新增成功", { type: "success" });
          handleCloseFormDialog();

          // 立即将新权限添加到表格中，确保能立即显示
          if (newButton && props.parentMenuId) {
            const existingIndex = tableData.value.findIndex((item) => item.id === newButton.id);
            if (existingIndex === -1) {
              tableData.value.push(newButton);
            }
          }

          emit("success", newButton);
        } catch (error) {
          console.error("新增按钮权限失败:", error);
          showNotification("新增失败", { type: "error" });
        }
      }
    }
  });
}

/**
 * 关闭权限编辑对话框
 */
function handleCloseFormDialog() {
  formDialog.visible = false;
}

/**
 * 权限编辑对话框完全关闭后清空表单
 */
function handleFormDialogClosed() {
  formRef.value?.resetFields();
  formData.value = {
    id: undefined,
    name: "",
    sort: 1,
    perm: "",
    permList: [],
    remark: "",
  };
}

/**
 * 打开版本配置对话框
 * @param row 按钮权限行数据
 */
function handleOpenVersionConfig(row: MenuVO) {
  if (!row.id) {
    showNotification("按钮权限ID不存在", { type: "warning" });
    return;
  }

  const buttonName = ((row as any).menuName || row.name || "") as string;
  versionConfigDialog.visible = true;
  versionConfigDialog.menuId = row.id;
  versionConfigDialog.menuName = buttonName;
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
 * 版本配置成功回调
 */
function handleVersionConfigSuccess() {
  // 重新加载权限数据
  if (props.parentMenuId) {
    // 触发父组件重新加载权限数据
    emit("success");
  }
}

/**
 * 版本创建成功回调（向上传递事件）
 */
function handleVersionCreated(newVersion: string) {
  // 向上传递版本创建事件到父组件（index.vue）
  emit("versionCreated", newVersion);
}

/**
 * 关闭对话框
 */
function handleClose() {
  visible.value = false;
  emit("close");
}
</script>

<style lang="scss" scoped>
.permission-dialog-content {
  .permission-toolbar {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
    margin-bottom: 8px;
  }
}

.permission-form {
  .el-form-item__content {
    width: 100%;
  }
  .el-input,
  .el-select,
  .el-input-number {
    width: 100%;
  }
}

.api-urls-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  .api-urls-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    .api-url-tag {
      max-width: 240px;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
}

.api-perm-text {
  font-size: 13px;
}
</style>
