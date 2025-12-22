<template>
  <div class="redis-single-view">
    <!-- String编辑页面 -->
    <div v-if="redisData.tabType === 'string'" class="string-editor-wrapper">
      <div class="topInput flex">
        <el-input v-model="redisData.stringKey" placeholder="KeyName" size="small" disabled>
          <template #prefix>
            <div class="string-tab-label">STRING</div>
          </template>
          <template #suffix>
            <el-button
              link
              type="primary"
              :icon="RefreshRight"
              title="刷新"
              plain
              @click="handleRefresh"
            />
            <el-button
              link
              type="primary"
              :icon="DocumentCopy"
              title="复制key"
              plain
              @click="handleCopyKey"
            />
          </template>
        </el-input>
        <el-tooltip
          v-if="Number(redisData.ttl) < 0"
          effect="light"
          size="large"
          content="过期时间"
          class="ml-5px cursor-default"
        >
          <el-button class="ml-5px color-primary cursor-default" type="primary" plain>
            <div class="i-svg:ttl w-[15px] h-[15px] mr-2px"></div>
            永久
          </el-button>
        </el-tooltip>

        <el-tooltip v-else class="ml-5px" effect="light" content="过期时间" placement="top-start">
          <el-button class="ml-5px color-primary cursor-default" type="primary" plain>
            <div class="i-svg:ttl w-[15px] h-[15px] mr-2px"></div>
            {{ redisData.ttl }}s
          </el-button>
        </el-tooltip>
      </div>

      <div class="string-editor-field">
        <div class="string-value-wrapper">
          <el-input
            v-model="redisData.stringValue"
            type="textarea"
            :rows="10"
            placeholder="请输入value"
            class="string-editor-textarea"
            readonly
          />
          <el-button
            class="copy-value-btn"
            link
            type="primary"
            :icon="DocumentCopy"
            title="复制value"
            plain
            @click="handleCopyValue"
          />
        </div>
      </div>
    </div>

    <!--LIST SET ZET HASH 页面-->
    <div
      v-else-if="
        redisData.tabType === 'hash' ||
        redisData.tabType === 'zset' ||
        redisData.tabType === 'list' ||
        redisData.tabType === 'set'
      "
      class="listOrOther-editor-wrapper"
    >
      <div class="flex">
        <el-input v-model="redisData.stringKey" placeholder="KeyName" size="small" disabled>
          <template #prefix>
            <div class="string-tab-label">
              {{ redisData.tabType.toUpperCase() }}
            </div>
          </template>
          <template #suffix>
            <el-button
              link
              type="primary"
              :icon="RefreshRight"
              title="刷新"
              plain
              @click="handleRefresh"
            />
            <el-button
              link
              type="primary"
              :icon="DocumentCopy"
              title="复制key"
              plain
              @click="handleCopyKey"
            />
          </template>
        </el-input>
        <el-tooltip
          v-if="Number(redisData.ttl) < 0"
          effect="light"
          size="large"
          class="ml-5px cursor-default"
          content="过期时间"
        >
          <el-button class="ml-5px color-primary cursor-default" type="primary" plain>
            <div class="i-svg:ttl w-[15px] h-[15px] mr-2px"></div>
            永久
          </el-button>
        </el-tooltip>
        <el-tooltip v-else effect="light" content="过期时间" placement="top-start">
          <el-button class="ml-5px color-primary cursor-default" type="primary" plain>
            <div class="i-svg:ttl w-[15px] h-[15px] mr-2px"></div>
            {{ redisData.ttl }}s
          </el-button>
        </el-tooltip>
      </div>

      <div class="list-editor-field">
        <!-- 表格 -->
        <el-table :data="redisData.listItems || []" class="list-table" border stripe size="small">
          <el-table-column prop="id" label="#" width="80" align="center">
            <template #default="{ $index }">
              {{ $index + 1 }}
            </template>
          </el-table-column>
          <el-table-column v-if="redisData.tabType === 'hash'" prop="key" label="键" width="auto">
            <template #default="{ row }">
              <span>{{ row.key }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="value" label="值" min-width="200">
            <template #default="{ row }">
              <span>{{ row.value }}</span>
            </template>
          </el-table-column>
          <el-table-column
            v-if="redisData.tabType === 'zset'"
            prop="score"
            label="分数"
            width="auto"
            align="center"
          >
            <template #default="{ row }">
              <span>{{ row.score }}</span>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { RefreshRight, DocumentCopy } from "@element-plus/icons-vue";
import { showNotification } from "@/utils/notification";
import type { TabItem } from "../types";

interface Props {
  redisData: TabItem;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  refresh: [];
  "copy-key": [key: string];
  "copy-value": [value: string];
}>();

// 复制key
function handleCopyKey() {
  if (!props.redisData.stringKey) {
    showNotification("没有可复制的内容", { type: "warning" });
    return;
  }
  navigator.clipboard
    .writeText(props.redisData.stringKey)
    .then(() => {
      showNotification("已复制到剪贴板", { type: "success" });
      emit("copy-key", props.redisData.stringKey!);
    })
    .catch(() => {
      showNotification("复制失败", { type: "warning" });
    });
}

// 复制value值
function handleCopyValue() {
  if (!props.redisData.stringValue) {
    showNotification("没有可复制的内容", { type: "warning" });
    return;
  }
  navigator.clipboard
    .writeText(props.redisData.stringValue)
    .then(() => {
      showNotification("已复制到剪贴板", { type: "success" });
      emit("copy-value", props.redisData.stringValue!);
    })
    .catch(() => {
      showNotification("复制失败", { type: "warning" });
    });
}

// 刷新Redis数据
function handleRefresh() {
  emit("refresh");
}
</script>

<style lang="scss" scoped>
@use "../index" as *;
</style>
