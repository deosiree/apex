<template>
  <div class="redis-single-view">
    <!-- String编辑页面 -->
    <div v-if="redisData.tabType === 'string'" class="string-editor-wrapper">
      <div class="topInput flex">
        <el-input v-model="redisData.stringKey" placeholder="KeyName" size="small">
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
        <span v-if="Number(redisData.ttl) < 0" class="ml-5px ttl-display" title="过期时间">
          <div class="i-svg:ttl w-[15px] h-[15px] mr-2px"></div>
          永久
        </span>
        <span v-else class="ml-5px ttl-display" :title="`过期时间: ${redisData.ttl}s`">
          <div class="i-svg:ttl w-[15px] h-[15px] mr-2px"></div>
          {{ redisData.ttl }}s
        </span>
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
        <span v-if="Number(redisData.ttl) < 0" class="ml-5px ttl-display" title="过期时间">
          <div class="i-svg:ttl w-[15px] h-[15px] mr-2px"></div>
          永久
        </span>
        <span v-else class="ml-5px ttl-display" :title="`过期时间: ${redisData.ttl}s`">
          <div class="i-svg:ttl w-[15px] h-[15px] mr-2px"></div>
          {{ redisData.ttl }}s
        </span>
      </div>

      <div class="list-editor-field">
        <!-- 表格 -->
        <el-table :data="redisData.listItems || []" class="list-table" border stripe size="small">
          <el-table-column prop="id" label="序号" width="80" align="center">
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

.ttl-display {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  font-size: 12px;
  line-height: 1.5;
  vertical-align: middle;
  color: var(--el-color-primary);
  white-space: nowrap;
  pointer-events: none;
  cursor: default;
  user-select: none;
  background-color: var(--el-color-primary-light-9);
  border: 1px solid var(--el-color-primary-light-7);
  border-radius: 4px;

  > div {
    display: inline-flex;
    align-items: center;
  }
}
</style>
