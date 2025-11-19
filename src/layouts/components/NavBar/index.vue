<template>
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
  console.log("🔄 Hamburger clicked! Current state:", isSidebarOpened.value);
  console.log("🔄 Device type:", appStore.device);
  appStore.toggleSidebar();
  console.log("🔄 New state:", appStore.sidebar.opened);
}
</script>

<style lang="scss" scoped>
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
