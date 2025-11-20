<template>
  <el-config-provider :locale="locale">
    <div class="layout-main">
      <NavBar />
      <section class="app-main">
        <div class="app-main__inner">
          <router-view />
        </div>
      </section>
    </div>
  </el-config-provider>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useAppStore } from "@/store";
import NavBar from "@/layouts/components/NavBar/index.vue";

const appStore = useAppStore();
const locale = computed(() => appStore.locale);
</script>
<style lang="scss" scoped>
.layout-main {
  width: 100%;
  height: 100%;
  overflow-y: hidden;
  transition: 0.28s;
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
</style>
