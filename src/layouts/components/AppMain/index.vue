<template>
  <section class="app-main">
    <router-view>
      <template #default="{ Component, route }">
        <keep-alive :include="cachedViews">
          <component :is="Component" :key="route.path" />
        </keep-alive>
      </template>
    </router-view>
  </section>
</template>

<script setup lang="ts">
import { useTagsViewStore } from "@/store";

// 缓存页面集合
const cachedViews = computed(() => useTagsViewStore().cachedViews);
</script>

<style lang="scss" scoped>
.app-main {
  position: relative;
  height: calc(100% - 50px);
  padding: 13px;
  overflow-y: auto;
  background-color: var(--el-bg-color-page);
}
</style>
