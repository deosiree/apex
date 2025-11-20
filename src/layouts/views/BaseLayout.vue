<template>
  <div class="topNav">
    <div class="logo">Sieyuan</div>
    <NavbarActions />
  </div>
  <div class="layout">
    <!-- 布局内容插槽 -->
    <slot></slot>
  </div>
</template>

<script setup lang="ts"></script>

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
