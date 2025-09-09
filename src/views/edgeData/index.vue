<template>
  <div class="app-container">
    <div class="flex flex-col h-full">
      <el-card shadow="hover" class="data-table">
        <div class="data-table__toolbar">
          <div class="data-table__toolbar--actions">边缘数据列表</div>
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
          <el-table-column
            v-for="column in dynamicColumns"
            :key="column.prop"
            :label="column.label"
            :prop="column.prop"
            :width="column.width"
            :min-width="column.minWidth"
            :align="column.align || 'left'"
            :show-overflow-tooltip="true"
          />
        </el-table>

        <pagination
          v-if="total > 0"
          v-model:total="total"
          v-model:page="queryParams.page!"
          v-model:limit="queryParams.pageSize!"
          @pagination="fetchData"
        />
      </el-card>

      <!-- 数据表单弹窗 -->
      <el-dialog
        v-model="dialog.visible"
        :title="dialog.title"
        append-to-body
        width="40%"
        draggable
        @close="handleCloseDialog"
        @closed="handleDialogClosed"
      >
        <el-form ref="formRef" :model="formData" :rules="rules" label-width="100px">
          <el-form-item label="设备名称" prop="deviceName">
            <el-input v-model="formData.deviceName" placeholder="请输入设备名称" />
          </el-form-item>
          <el-form-item label="数据类型" prop="dataType">
            <el-select v-model="formData.dataType" placeholder="请选择数据类型" style="width: 100%">
              <el-option label="温度" value="temperature" />
              <el-option label="湿度" value="humidity" />
              <el-option label="压力" value="pressure" />
              <el-option label="电压" value="voltage" />
              <el-option label="电流" value="current" />
            </el-select>
          </el-form-item>
          <el-form-item label="数据值" prop="dataValue">
            <el-input v-model="formData.dataValue" placeholder="请输入数据值" />
          </el-form-item>
          <el-form-item label="单位" prop="unit">
            <el-input v-model="formData.unit" placeholder="请输入单位" />
          </el-form-item>
          <el-form-item label="状态" prop="status">
            <el-radio-group v-model="formData.status">
              <el-radio value="active">正常</el-radio>
              <el-radio value="inactive">异常</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="描述" prop="description">
            <el-input
              v-model="formData.description"
              type="textarea"
              :rows="3"
              placeholder="请输入描述"
            />
          </el-form-item>
        </el-form>

        <template #footer>
          <div class="dialog-footer">
            <el-button @click="handleCloseDialog">取 消</el-button>
            <el-button type="primary" @click="handleSubmit">确 定</el-button>
          </div>
        </template>
      </el-dialog>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from "vue";
import { ElMessage } from "element-plus";
import EdgeDataManageAPI, { EdgeDataForm, EdgeDataPageQuery } from "@/api/dataManage/edgeData";

defineOptions({
  name: "EdgeData",
  inheritAttrs: false,
});

const formRef = ref();

// 查询参数
const queryParams = reactive<EdgeDataPageQuery>({
  page: 1,
  pageSize: 10,
  keyWord: "",
  deviceName: "",
  dataType: "",
  status: "",
});

// 页面数据
const pageData = ref<EdgeDataForm[]>([]);
const total = ref(0);
const loading = ref(false);

// 动态列配置
const dynamicColumns = ref<
  Array<{
    prop: string;
    label: string;
    width?: number;
    minWidth?: number;
    align?: string;
  }>
>([]);

// 弹窗状态
const dialog = reactive({
  visible: false,
  title: "新增边缘数据",
});

// 表单数据
const formData = reactive<EdgeDataForm>({
  deviceName: "",
  dataType: "",
  dataValue: "",
  unit: "",
  status: "active",
  description: "",
});

// 表单验证规则
const rules = reactive({
  deviceName: [
    { required: true, message: "设备名称不能为空", trigger: "blur" },
    { min: 2, max: 50, message: "长度在 2 到 50 个字符", trigger: "blur" },
  ],
  dataType: [{ required: true, message: "数据类型不能为空", trigger: "change" }],
  dataValue: [{ required: true, message: "数据值不能为空", trigger: "blur" }],
  unit: [{ required: true, message: "单位不能为空", trigger: "blur" }],
  status: [{ required: true, message: "状态不能为空", trigger: "change" }],
});

// 选中的数据ID
const selectIds = ref<string[]>([]);

/**
 * 生成动态列配置
 */
function generateDynamicColumns(data: any[]) {
  if (!data || data.length === 0) {
    dynamicColumns.value = [];
    return;
  }

  // 获取第一条数据的所有字段
  const firstItem = data[0];
  const columns: Array<{
    prop: string;
    label: string;
    width?: number;
    minWidth?: number;
    align?: string;
  }> = [];

  // 遍历所有字段生成列配置
  Object.keys(firstItem).forEach((key) => {
    // 跳过一些不需要显示的字段
    if (["id", "fields"].includes(key)) return;

    let label = key;
    let width: number | undefined;
    let minWidth: number | undefined;

    // 根据字段名设置不同的显示配置
    switch (key) {
      case "gatewayId":
        label = "网关ID";
        width = 120;
        break;
      case "pointId":
        label = "测点ID";
        width = 120;
        break;
      case "deviceId":
        label = "设备ID";
        width = 120;
        break;
    }

    columns.push({
      prop: key,
      label,
      width,
      minWidth,
    });
  });

  dynamicColumns.value = columns;
}

/**
 * 获取数据列表
 */
async function fetchData() {
  loading.value = true;
  try {
    const res = await EdgeDataManageAPI.readEdgeData({
      tenant_id: 11041,
      table_name: "test_hisdb",
    });
    console.log(res.dataPoints, "res.dataPoints");
    if (res.dataPoints && Array.isArray(res.dataPoints)) {
      const mappedData = res.dataPoints.map((item: any) => {
        return {
          ...item,
          ...item.fields, // 将 fields 对象展开到 item 中
        };
      });
      pageData.value = mappedData;
      total.value = res.num || 0;

      // 生成动态列配置
      generateDynamicColumns(mappedData);
    } else {
      pageData.value = [];
      total.value = 0;
      dynamicColumns.value = [];
    }
  } catch (error) {
    console.error("获取边缘数据列表失败:", error);
    ElMessage.error("获取边缘数据列表失败");
    pageData.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
}

/**
 * 关闭弹窗
 */
function handleCloseDialog() {
  dialog.visible = false;
}

/**
 * 弹窗关闭后重置表单
 */
function handleDialogClosed() {
  formRef.value?.clearValidate();
}

/**
 * 提交表单
 */
async function handleSubmit() {
  try {
    await formRef.value.validate();

    if (formData.id) {
      // 编辑
      await EdgeDataManageAPI.update(formData);
      ElMessage.success("编辑成功");
    } else {
      // 新增
      await EdgeDataManageAPI.create(formData);
      ElMessage.success("新增成功");
    }

    handleCloseDialog();
    fetchData();
  } catch (error) {
    console.error("保存失败:", error);
    ElMessage.error(formData.id ? "编辑失败" : "新增失败");
  }
}

/**
 * 选择变化
 */
function handleSelectionChange(selection: EdgeDataForm[]) {
  selectIds.value = selection.map((item) => item.id!).filter(Boolean);
}

// 页面加载时获取数据
onMounted(() => {
  fetchData();
});
</script>

<style scoped lang="scss">
.app-container {
  padding: 20px;
}

.data-table {
  display: flex;
  flex: 1;
  flex-direction: column;

  &__toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;

    &--actions {
      font-size: 16px;
      font-weight: 600;
      color: var(--el-text-color-primary);
    }

    &--tools {
      display: flex;
      gap: 8px;
      align-items: center;
    }
  }

  &__content {
    flex: 1;
  }
}

.dialog-footer {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.icon-wrapper {
  width: 60px;
  height: 60px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
}
</style>
