<template>
  <div v-if="!isQiankun" class="topNav">
    <div class="logo">Sieyuan</div>
    <NavbarActions />
  </div>
  <div class="layout" :class="[layoutClass, { 'layout--qiankun': isQiankun }]">
    <!-- 布局内容插槽 -->
    <slot></slot>
  </div>
</template>

<script setup lang="ts">
import { useLayout } from "../composables/useLayout";
// 布局相关
const { layoutClass } = useLayout();
import { isQiankunEnv } from "@/plugins/qiankun";

const isQiankun = isQiankunEnv();
</script>

<style lang="scss" scoped>
.topNav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 48px;
  padding: 0 16px;
  color: #fff;
  background: #369fff;
  .logo {
    font-size: 20px;
    font-weight: bold;
  }
}
.layout {
  display: flex;
  width: 100%;
  height: calc(100% - 50px);

  &--qiankun {
    height: 100%;
  }

  &__overlay {
    position: fixed;
    top: 0;
    left: 0;
    z-index: 999;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.3);
  }
}
</style>
