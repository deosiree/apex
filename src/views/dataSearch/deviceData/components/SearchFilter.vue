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
      <el-select-v2
        :model-value="selectedDevice"
        placeholder="请选择边端设备"
        class="filter-select"
        clearable
        filterable
        :disabled="!selectedTenant"
        :options="deviceOptions"
        @update:model-value="handleDeviceChange"
        @visible-change="handleDeviceVisibleChange"
      />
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
    <el-button
      type="primary"
      plain
      size="small"
      :disabled="searchDisabled"
      @click="handleSearchClick"
    >
      确定
    </el-button>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useDebounceFn } from "@vueuse/core";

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
  deviceLoading?: boolean;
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
  "device-search": [query: string];
  "device-visible-change": [visible: boolean];
  search: [];
}>();

function handleTenantChange(value: string | number | undefined) {
  emit("update:selectedTenant", value);
  emit("tenant-change", value);
}

function handleDeviceChange(value: string | number | undefined) {
  emit("update:selectedDevice", value);
  emit("device-change", value);
}
function handleDeviceVisibleChange(visible: boolean) {
  emit("device-visible-change", visible);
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

// 防抖状态：点击后灰禁，防止多次触发
const searchDisabled = ref(false);

// 防抖：避免用户连续点击触发多次搜索
const handleSearchDebounced = useDebounceFn(() => {
  handleSearch();
  searchDisabled.value = false;
}, 1000);

function handleSearchClick() {
  if (searchDisabled.value) return;
  searchDisabled.value = true;
  handleSearchDebounced();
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
