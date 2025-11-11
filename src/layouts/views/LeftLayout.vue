<template>
  <BaseLayout>
    <!-- 左侧菜单栏 -->
    <div
      v-if="!isQiankun"
      class="layout__sidebar"
      :class="{ 'layout__sidebar--collapsed': !isSidebarOpen }"
    >
      <div class="layout-sidebar">
        <!-- 主菜单内容 -->
        <el-scrollbar>
          <BasicMenu :data="routes" base-path="" />
        </el-scrollbar>
      </div>
    </div>

    <!-- 主内容区 -->
    <div
      :class="{
        hasTagsView: isShowTagsView,
        'layout__main--collapsed': !isSidebarOpen && !isQiankun,
      }"
      class="layout__main"
    >
      <NavBar />
      <AppMain />
    </div>
  </BaseLayout>
</template>

<script setup lang="ts">
import { useLayout } from "../composables/useLayout";
import BaseLayout from "./BaseLayout.vue";
import NavBar from "../components/NavBar/index.vue";
import AppMain from "../components/AppMain/index.vue";
import BasicMenu from "../components/Menu/BasicMenu.vue";
import { isQiankunEnv } from "@/plugins/qiankun";
import { constantRoutes } from "@/router";

// 布局相关参数
const { isShowTagsView, isSidebarOpen } = useLayout();

const routes = constantRoutes;

const isQiankun = isQiankunEnv();
</script>

<style lang="scss" scoped>
.layout {
  &__sidebar {
    width: $sidebar-width;
    transition: width 0.28s;

    &--collapsed {
      width: $sidebar-width-collapsed;
    }

    .layout-sidebar {
      position: relative;
      height: 100%;
      background-color: #fff;
      transition: width 0.28s;

      &.has-logo {
        .el-scrollbar {
          height: calc(100vh - $navbar-height);
        }
      }

      :deep(.el-menu) {
        border: none;
      }
    }
  }

  &__main {
    width: 100%;
    height: 100%;
    overflow-y: hidden;
    transition: 0.28s;
  }
}
</style>
