<!-- 用户管理 -->
<template>
  <div class="app-container">
    <div class="tenant-page">
      <div class="tenant-header">
        <div class="top-content" style="display: none">
          <div class="top-content__item">
            <div class="icon-wrapper">
              <div class="icon-svg i-svg:common-office-building" color="#369FFF"></div>
            </div>
            <div class="stat-info">
              <span class="stat-title">租户总数</span>
              <div class="stat-value">{{ total }}</div>
            </div>
          </div>
          <!--          <div class="top-content__item">-->
          <!--            <div class="icon-wrapper">-->
          <!--              <div class="icon-svg i-svg:common-unlock"></div>-->
          <!--            </div>-->
          <!--            <div class="stat-info">-->
          <!--              <span class="stat-title">激活用户</span>-->
          <!--              <div class="stat-value">223</div>-->
          <!--            </div>-->
          <!--          </div>-->
          <!--          <div class="top-content__item">-->
          <!--            <div class="icon-wrapper">-->
          <!--              <div class="icon-svg i-svg:common-user-1"></div>-->
          <!--            </div>-->
          <!--            <div class="stat-info">-->
          <!--              <span class="stat-title">用户总数</span>-->
          <!--              <div class="stat-value">334</div>-->
          <!--            </div>-->
          <!--          </div>-->
          <div class="top-content__item">
            <div class="icon-wrapper">
              <div class="icon-svg i-svg:common-device-org" color="#67C23A"></div>
            </div>
            <div class="stat-info">
              <span class="stat-title">设备总数</span>
              <div class="stat-value">{{ deviceNum }}</div>
            </div>
          </div>
        </div>
      </div>
      <el-card shadow="hover" class="data-table">
        <div class="data-table__toolbar">
          <div class="data-table__toolbar--actions">租户列表</div>
          <div class="data-table__toolbar--tools">
            <!-- 操作按钮区域 -->
            <div class="action-buttons">
              <el-input
                v-model="queryParams.keyWord"
                suffix-icon="search"
                placeholder="请输入关键字进行查询"
                clearable
                class="search-input mr-12px"
                size="small"
                @keyup.enter="handleQuery"
              />
              <el-button type="primary" icon="search" size="small" @click="handleQuery">
                搜索
              </el-button>
              <el-button
                v-hasPerm="'security:tenant:add'"
                size="small"
                icon="plus"
                type="primary"
                @click="() => handleOpenDialog()"
              >
                新建
              </el-button>
              <el-button
                v-hasPerm="'security:tenant:delete'"
                size="small"
                :disabled="selectIds.length === 0"
                icon="delete"
                type="primary"
                @click="handleDelete()"
              >
                删除
              </el-button>
              <!--              <el-button @click="handleImportTenant">-->
              <!--                <div class="i-svg:common-import" style="margin-right: 4px"></div>-->
              <!--                导入-->
              <!--              </el-button>-->
              <!--              <el-button @click="handleExportTenant">-->
              <!--                <div class="i-svg:common-export" style="margin-right: 4px"></div>-->
              <!--                导出-->
              <!--              </el-button>-->
            </div>
          </div>
        </div>

        <el-table
          v-loading="loading"
          :data="pageData"
          border
          stripe
          highlight-current-row
          class="data-table__content"
          @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="50" align="center" />
          <el-table-column label="租户名" prop="tenantName" width="auto" />
          <el-table-column label="联系人" prop="contactName" width="auto" />
          <el-table-column label="手机号码" align="center" prop="contactPhone" width="auto" />
          <el-table-column label="邮箱" align="center" prop="contactEmail" min-width="170" />
          <el-table-column label="状态" align="center" prop="enable" width="100">
            <template #default="scope">
              <el-tag :type="scope.row.enable == 1 ? 'success' : 'info'">
                {{ scope.row.enable == 1 ? "开启" : "关闭" }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="数据资源" align="center" width="auto">
            <template #default="{ row }">
              <el-tag v-if="row.bindData.length > 0" type="primary" size="small">已绑定</el-tag>
              <el-tag v-else type="info">未绑定</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" align="center" prop="createdAt" min-width="170" />
          <el-table-column label="操作" fixed="right" width="280">
            <template #default="scope">
              <el-button
                v-hasPerm="'security:tenant:edit'"
                type="primary"
                icon="edit"
                link
                size="small"
                @click="handleOpenDialog(scope.row)"
              >
                编辑
              </el-button>
              <el-button
                type="primary"
                link
                size="small"
                @click="handleOpenResourceDialog(scope.row)"
              >
                <div class="i-svg:tenant-bind-source mr-[2px]"></div>
                资源绑定
              </el-button>

              <el-button
                v-hasPerm="'security:tenant:delete'"
                type="danger"
                icon="delete"
                link
                size="small"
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

      <!-- 租户表单对话框 -->
      <TenantFormDialog
        v-model:visible="dialog.visible"
        v-model:form-data="formData"
        :title="dialog.title"
        @submit="handleSubmitTenant"
      />

      <!-- 数据资源绑定对话框 -->
      <ResourceBindDialog
        v-model:visible="resourceDialog.visible"
        v-model:form-data="resourceFormData"
        :tenant-name="resourceFormData.tenantName"
        :resource-data="resourceDataCache"
        :tenant-bind-info-cache="tenantBindInfoCache"
        @success="handleResourceBindSuccess"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import TenantAPI, { TenantForm, TenantPageQuery, TenantPageVO } from "@/api/system/tenant.api";
import TemplateAPI from "@/api/resource/template.api";
import ResourceAPI from "@/api/resource/resource.api";
import TenantFormDialog from "./components/TenantFormDialog.vue";
import ResourceBindDialog from "./components/ResourceBindDialog.vue";

import { useI18n } from "vue-i18n";
const { t } = useI18n();

defineOptions({
  name: "Tenant",
  inheritAttrs: false,
});
import { ElMessage } from "element-plus";
import deviceApi from "@/api/device/device.api";
const queryParams = reactive<TenantPageQuery>({
  page: 1,
  pageSize: 10,
  contactName: "",
  tenantName: "",
  contactEmail: "",
  contactPhone: "",
});

const pageData = ref<TenantPageVO[]>();
const total = ref(0);
const loading = ref(false);

const dialog = reactive({
  visible: false,
  title: "新增租户",
});

// 数据资源绑定弹窗
const resourceDialog = reactive({
  visible: false,
});

const resourceFormData = reactive<{
  tenantId?: string | number;
  tenantName: string;
  resourceIds: string[];
  libraryType?: string;
}>({
  tenantName: "",
  resourceIds: [],
});

// 数据资源缓存（按类型分组）
const resourceDataCache = reactive<{
  [key: string]: {
    options: any[];
    idToTpl: Record<string, string>;
  };
}>({
  "1": { options: [], idToTpl: {} },
  "2": { options: [], idToTpl: {} },
  "3": { options: [], idToTpl: {} },
});

// 租户绑定信息缓存（key: tenantId, value: { [libraryType]: resourceIds[] }）
const tenantBindInfoCache = ref<Record<string | number, Record<string, string[]>>>({});
// 租户数据库类型缓存（key: tenantId, value: libraryType）- 用于默认选中
const tenantLibraryTypeCache = ref<Record<string | number, string>>({});

const formData = reactive<TenantForm>({
  tenantName: "",
  contactName: "",
  contactPhone: "",
  contactEmail: "",
  enable: 1,
  tableId: "",
});

// 选中的用户ID
const selectIds = ref<number[]>([]);
//设备总数
const deviceNum = ref(0);
// 获取数据
async function fetchData() {
  loading.value = true;
  try {
    const data = await TenantAPI.getPage(queryParams);
    deviceApi.overview().then((res) => {
      deviceNum.value = res.total || 0;
    });

    // 获取租户列表后，循环查询每个租户的绑定信息
    if (data.result && Array.isArray(data.result)) {
      // 并行查询所有租户的绑定信息
      const bindInfoPromises = data.result.map(async (tenant: any) => {
        try {
          const bindRes = await TenantAPI.getTenantBindInfo({
            tenantIds: [Number(tenant.id)],
            page: 1,
            pageSize: 1000,
          });
          const bindData = (bindRes as any)?.tenantBinds?.[0]?.binds || [];

          // 缓存绑定信息的 resourceIds
          const resourceIds = bindData.map((item: any) => item.resourceId);

          //根据资源类型还要获取绑定资源的库类型，弹窗的时候要回填
          if (resourceIds.length > 0) {
            const res = await ResourceAPI.getResourceList({
              page: 1,
              pageSize: 1000,
              returnTotal: true,
              ids: resourceIds,
            });
            if (res?.resources.length > 0) {
              // 遍历所有资源，按类型分组
              const typeMap: Record<string, string> = {
                "3": "1", // 模型库：instanceNos.length === 3
                "2": "2", // 历史库：instanceNos.length === 2
                "1": "3", // 实时库：instanceNos.length === 1
              };

              // 按类型分组缓存 resourceIds
              const resourceIdsByType: Record<string, string[]> = {
                "1": [],
                "2": [],
                "3": [],
              };

              res.resources.forEach((resource: any) => {
                const instanceNosLength = resource.instanceNos?.length || 0;
                const libraryType = typeMap[String(instanceNosLength)];
                if (libraryType && resource.id) {
                  resourceIdsByType[libraryType].push(String(resource.id));
                }
              });

              // 缓存按类型分组的 resourceIds
              tenantBindInfoCache.value[tenant.id] = resourceIdsByType;

              // 设置默认的 libraryType（优先顺序：模型库 > 历史库 > 实时库）
              let defaultLibraryType = "1"; // 默认模型库
              if (resourceIdsByType["1"].length > 0) {
                defaultLibraryType = "1"; // 模型库
              } else if (resourceIdsByType["2"].length > 0) {
                defaultLibraryType = "2"; // 历史库
              } else if (resourceIdsByType["3"].length > 0) {
                defaultLibraryType = "3"; // 实时库
              }
              tenant.libraryType = defaultLibraryType;
              // 缓存默认数据库类型（用于弹窗默认选中）
              tenantLibraryTypeCache.value[tenant.id] = defaultLibraryType;
            } else {
              // 如果没有资源，初始化空缓存
              tenantBindInfoCache.value[tenant.id] = {
                "1": [],
                "2": [],
                "3": [],
              };
            }
          } else {
            // 如果没有绑定资源，初始化空缓存
            tenantBindInfoCache.value[tenant.id] = {
              "1": [],
              "2": [],
              "3": [],
            };
          }

          // 将绑定信息添加到租户对象中
          return {
            ...tenant,
            bindData,
          };
        } catch {
          // 查询失败时返回空绑定信息
          tenantBindInfoCache.value[tenant.id] = {
            "1": [],
            "2": [],
            "3": [],
          };
          tenantLibraryTypeCache.value[tenant.id] = "1"; // 默认模型库
          return {
            ...tenant,
            bindData: [],
          };
        }
      });

      // 等待所有绑定信息查询完成
      pageData.value = await Promise.all(bindInfoPromises);
    } else {
      pageData.value = data.result;
    }

    total.value = data.totalCount ?? 0;
  } finally {
    loading.value = false;
  }
}

// function handleImportTenant() {
//   ElMessage.info("功能开发中...");
// }
// function handleExportTenant() {
//   ElMessage.info("功能开发中...");
// }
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

// 选中项发生变化
function handleSelectionChange(selection: any[]) {
  selectIds.value = selection.map((item) => item.id);
}

/**
 * 打开弹窗
 *
 * @param row
 */
async function handleOpenDialog(row?: TenantForm) {
  dialog.visible = true;
  if (row?.id) {
    dialog.title = t("tenant.editTenant");
    formData.id = row.id;
    // 回填数据
    Object.keys(formData).forEach((key) => {
      if (row) {
        // @ts-ignore
        formData[key] = row[key];
      }
    });
  } else {
    dialog.title = t("tenant.addTenant");
    // 清空表单
    formData.tenantName = "";
    formData.contactName = "";
    formData.contactPhone = "";
    formData.contactEmail = "";
    formData.enable = 1; // 默认启用
    formData.id = undefined; // 确保ID为undefined
  }
}

/**
 * 打开数据资源绑定弹窗
 *
 * @param row
 */
function handleOpenResourceDialog(row: TenantForm) {
  if (!row?.id) {
    ElMessage.warning("请选择租户");
    return;
  }
  // 从缓存中获取数据库类型，如果没有则使用默认值
  const libraryType = tenantLibraryTypeCache.value[row.id] || "1";
  Object.assign(resourceFormData, {
    tenantId: row.id,
    tenantName: row.tenantName || "",
    resourceIds: [],
    libraryType, // 使用缓存的值或租户对象中的值
  });
  resourceDialog.visible = true;
}

/**
 * 数据资源绑定成功回调
 */
async function handleResourceBindSuccess() {
  // 刷新数据时会重新加载绑定信息，所以不需要单独更新缓存
  await fetchData();
}

// 关闭弹窗
function handleCloseDialog() {
  dialog.visible = false;
}

/**
 * 提交租户表单
 */
async function handleSubmitTenant(data: TenantForm) {
  const userId = data.id;
  loading.value = true;
  try {
    if (userId) {
      await TenantAPI.update(data);
      ElMessage.success("修改租户成功");
      handleCloseDialog();
      handleResetQuery();
    } else {
      await TenantAPI.create(data);
      ElMessage.success("新增租户成功");
      handleCloseDialog();
      handleResetQuery();
    }
  } finally {
    loading.value = false;
  }
}

/**
 * 删除用户
 *
 * @param id  用户ID
 */
function handleDelete(id?: number) {
  const userIds = id !== undefined ? [id] : selectIds.value;
  if (!userIds) {
    ElMessage.warning("请勾选删除项");
    return;
  }

  ElMessageBox.confirm("确认删除用户?", "警告", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  }).then(
    function () {
      loading.value = true;
      TenantAPI.deleteByIds({ ids: userIds })
        .then(() => {
          ElMessage.success("删除成功");
          handleResetQuery();
        })
        .finally(() => (loading.value = false));
    },
    function () {
      ElMessage.info("已取消删除");
    }
  );
}

// 加载所有类型的数据资源
async function loadAllResourceData() {
  try {
    // 并行加载三种类型的数据资源
    await Promise.all(
      ["1", "2", "3"].map(async (type) => {
        try {
          // 获取该类型的模板列表
          const tplRes = await TemplateAPI.getTemplateList({
            page: 1,
            pageSize: 1000,
            type: Number(type),
          });
          const templates: any[] = tplRes?.templates ?? [];

          const options: any[] = [];
          const idToTpl: Record<string, string> = {};

          // 并行获取每个模板的资源
          await Promise.all(
            templates.map(async (tpl: any) => {
              try {
                const res = await ResourceAPI.getResourceList({
                  page: 1,
                  pageSize: 1000,
                  templateIds: [tpl.id],
                  type: Number(type),
                });
                const resources: any[] = res?.resources ?? [];
                resources.forEach((r: any) => {
                  idToTpl[String(r.id)] = String(tpl.id);
                });
                options.push({
                  value: String(tpl.id),
                  label: `${tpl.name}`,
                  children: resources.map((r: any) => ({
                    value: String(r.id),
                    label: `${r.name}【${formatResourceLabel(r)}】`,
                  })),
                });
              } catch (error) {
                console.error(`加载模板 ${tpl.id} 的资源失败:`, error);
              }
            })
          );

          resourceDataCache[type] = {
            options,
            idToTpl,
          };
        } catch (error) {
          console.error(`加载类型 ${type} 的数据资源失败:`, error);
        }
      })
    );
  } catch (error) {
    console.error("加载数据资源失败:", error);
  }
}

// 格式化资源标签（用于级联选择器显示）
function formatResourceLabel(resource: any): string {
  const ins = Array.isArray(resource?.instanceNos) ? resource.instanceNos : [];
  let instanceText = "";
  if (ins.length === 3) {
    instanceText = `数据库:${ins[0]} / 模式:${ins[1]} / 表:${ins[2]}`;
  } else if (ins.length === 2) {
    instanceText = `数据库:${ins[0]} / 表:${ins[1]}`;
  } else if (ins.length === 1) {
    instanceText = `数据库:${ins[0]}`;
  } else {
    instanceText = "实例:无";
  }
  return instanceText;
}

onMounted(() => {
  handleQuery();
  // 初始化时加载所有类型的数据资源
  loadAllResourceData();
});
</script>
<style lang="scss">
.tenant-page {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.tenant-header {
  display: flex;
  flex-direction: column;
}

.top-content {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 16px;
}

.top-content__item {
  display: flex;
  flex: 1 1 220px;
  align-items: center;
  min-width: 200px;
  height: 94px;
  padding-left: 16px;
  font-size: 12px;
  color: #a5a5a5;
  background-color: var(--menu-background);
}

.icon-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  padding: 12px;
  background-color: var(--el-color-primary-light-9);
  border-radius: 4px;
}

.icon-svg {
  width: 100%;
  height: 100%;
}

.stat-info {
  display: flex;
  flex-direction: column;
  margin-left: 32px;
}

.stat-title {
  color: var(--el-text-color-primary);
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: #3a3636;
}

/* 工具栏响应式布局 */
.data-table__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.data-table__toolbar--tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}

.search-section {
  display: flex;
  gap: 8px;
  align-items: center;
  min-width: 280px;
}

.search-input {
  flex-shrink: 0;
  width: 150px;
  min-width: 200px;
}

.action-buttons {
  display: flex;
  align-items: center;
}

/* 响应式断点 */
@media (max-width: 1200px) {
  .data-table__toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .data-table__toolbar--tools {
    justify-content: space-between;
  }

  .search-section {
    flex: 1;
    min-width: auto;
  }

  .search-input {
    flex: 1;
    min-width: 150px;
  }
}

@media (max-width: 768px) {
  .data-table__toolbar--tools {
    flex-direction: column;
    align-items: stretch;
  }

  .search-section {
    min-width: auto;
  }

  .action-buttons {
    justify-content: center;
  }
}
</style>
