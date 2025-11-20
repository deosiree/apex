<template>
  <section class="app-main">
    <div class="app-main__inner">
      <router-view />
    </div>
  </section>
</template>

<script setup lang="ts"></script>

<style lang="scss" scoped>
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
</style>
