<template>
  <section class="app-main-empty">
    <router-view />
  </section>
</template>

<script setup lang="ts"></script>

<style lang="scss" scoped>
.app-main-empty {
  position: relative;
  height: 100%;
  background-color: var(--el-bg-color-page);
}
</style>
