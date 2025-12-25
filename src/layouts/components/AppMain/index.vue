<template>
  <section class="app-main-apex">
    <div class="app-main__inner">
      <router-view />
    </div>
  </section>
</template>

<script setup lang="ts"></script>

<style lang="scss" scoped>
.app-main-apex {
  position: relative;
  height: 100%;
  padding: 13px;
  overflow-y: auto;
  background-color: #eff6fded;

  .app-main__inner {
    height: 100%;
  }
}
</style>
