<template>
  <div class="qiankun-layout-main">
    <div class="navbar">
      <div class="navbar-container">
        <div class="left-item">
          <!-- 菜单折叠按钮 -->
          <Hamburger :is-active="isSidebarOpened" @toggle-click="toggleSideBar" />
          <!-- 面包屑导航 -->
          <Breadcrumb />
        </div>
      </div>
    </div>
    <section class="app-main">
      <div class="app-main__inner">
        <router-view />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { useAppStore } from "@/store";
import Hamburger from "@/components/Hamburger/index.vue";
import Breadcrumb from "@/components/Breadcrumb/index.vue";

const appStore = useAppStore();

// 侧边栏展开状态
const isSidebarOpened = computed(() => appStore.sidebar.opened);

// 切换侧边栏展开/折叠状态
function toggleSideBar() {
  appStore.toggleSidebar();
}
</script>

<style scoped lang="scss">
.qiankun-layout-main {
  height: 100%;
  overflow-y: hidden;
}
.app-main {
  position: relative;
  height: calc(100% - 50px);
  padding: 13px;
  overflow-y: auto;
  background-color: var(--el-bg-color-page);

  .app-main__inner {
    height: 100%;
  }
}
.navbar {
  display: flex;
  align-items: center;
  height: 50px;
  margin-left: 13px;
}

.navbar-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 100%;
  padding-right: 13px;
}

.left-item {
  display: flex;
  gap: 8px;
  align-items: center;
}
</style>
