<template>
  <div class="qiankun-layout">
    <!--    <NavBar />-->
    <AppMain />
  </div>
</template>

<script setup lang="ts">
import AppMain from "@/layouts/components/AppMain/index.vue";
// import NavBar from "@/layouts/components/NavBar/index.vue";
</script>

<style scoped lang="scss">
.qiankun-layout {
  height: 100%;
  overflow: hidden;
}
</style>
