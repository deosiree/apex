<template>
  <div class="search-wrapper-filter">
    <div class="filter-item">
      <span class="filter-label">租户：</span>
      <el-select
        :model-value="selectedTenant"
        placeholder="请选择租户"
        class="filter-select"
        clearable
        filterable
        @update:model-value="handleTenantChange"
      >
        <el-option
          v-for="item in tenantOptions"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </el-select>
    </div>
    <div class="filter-item">
      <span class="filter-label">边端设备：</span>
      <el-select
        :model-value="selectedDevice"
        placeholder="请选择边端设备"
        class="filter-select"
        clearable
        filterable
        :disabled="!selectedTenant"
        @update:model-value="handleDeviceChange"
      >
        <el-option
          v-for="item in deviceOptions"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </el-select>
    </div>
    <div class="filter-item">
      <span class="filter-label">项目：</span>
      <el-select
        :model-value="selectedProject"
        placeholder="请选择项目"
        class="filter-select"
        clearable
        filterable
        :disabled="!selectedDevice"
        @update:model-value="handleProjectChange"
      >
        <el-option
          v-for="item in projectsOptions"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </el-select>
    </div>
    <div class="filter-item">
      <span class="filter-label">模板：</span>
      <el-select
        :model-value="selectedTemplate"
        placeholder="请选择模板"
        class="filter-select"
        clearable
        filterable
        :disabled="!selectedProject"
        @update:model-value="handleTemplateChange"
      >
        <el-option
          v-for="item in templateOptions"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </el-select>
    </div>

    <el-button type="primary" plain size="small" @click="handleSearch">确定</el-button>
    <el-button type="primary" plain style="display: none" size="small" @click="handleNewQuery">
      新建查询
    </el-button>
  </div>
</template>

<script setup lang="ts">
interface Option {
  label: string;
  value: string | number;
}

interface TemplateOption extends Option {
  type?: number;
  name?: string;
}

interface Props {
  tenantOptions: Option[];
  deviceOptions: Option[];
  projectsOptions: Option[];
  templateOptions: TemplateOption[];
  selectedTenant?: string | number;
  selectedDevice?: string | number;
  selectedProject?: string;
  selectedTemplate?: string;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const props = defineProps<Props>();

const emit = defineEmits<{
  "update:selectedTenant": [value: string | number | undefined];
  "update:selectedDevice": [value: string | number | undefined];
  "update:selectedProject": [value: string | undefined];
  "update:selectedTemplate": [value: string | undefined];
  "tenant-change": [value: string | number | undefined];
  "device-change": [value: string | number | undefined];
  "project-change": [value: string | undefined];
  "template-change": [value: string | undefined];
  search: [];
  "new-query": [];
}>();

function handleTenantChange(value: string | number | undefined) {
  emit("update:selectedTenant", value);
  emit("tenant-change", value);
}

function handleDeviceChange(value: string | number | undefined) {
  emit("update:selectedDevice", value);
  emit("device-change", value);
}

function handleProjectChange(value: string | undefined) {
  emit("update:selectedProject", value);
  emit("project-change", value);
}

function handleTemplateChange(value: string | undefined) {
  emit("update:selectedTemplate", value);
  emit("template-change", value);
}

function handleSearch() {
  emit("search");
}

function handleNewQuery() {
  emit("new-query");
}
</script>

<style lang="scss" scoped>
.search-wrapper-filter {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  padding-bottom: 8px;
  margin-bottom: 2px;
  background: white;
  .filter-item {
    display: flex;
    gap: 8px;
    align-items: center;

    .filter-label {
      font-size: 14px;
      color: var(--el-text-color-regular);
      white-space: nowrap;
    }

    .filter-select {
      width: 200px;
    }
  }
}
</style>
