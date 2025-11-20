<template>
  <el-config-provider :locale="locale">
    <!--    <div class="layout-wrapper" v-if="!isQiankun">-->
    <!--      <LeftLayout></LeftLayout>-->
    <!--    </div>-->
    <!--    <div v-else>-->
    <!--    <QianKunLayout></QianKunLayout>-->
    <!--    </div>-->
    <!--    <router-view></router-view>-->
    <div class="layout-main">
      <NavBar />
      <router-view></router-view>
    </div>
  </el-config-provider>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useAppStore } from "@/store";
// import LeftLayout from "@/layouts/views/LeftLayout.vue";
// import { isQiankunEnv } from "@/plugins/qiankun";
// import { ComponentSize } from "@/enums/settings/layout.enum";
// import { isQiankunEnv } from "@/plugins/qiankun";
// // 显式导入两个组件，确保打包工具识别到它们被使用
// import LeftLayout from "@/layouts/views/LeftLayout.vue";
// import QianKunLayout from "@/layouts/views/QianKunLayout.vue";
import NavBar from "@/layouts/components/NavBar/index.vue";
//
const appStore = useAppStore();
//
const locale = computed(() => appStore.locale);

//
// // 使用计算属性缓存判断结果，同时确保两个组件都被引用
// const isQiankun = computed(() => {
//   return isQiankunEnv();
// });
</script>
<style>
.layout-main {
  width: 100%;
  height: 100%;
  overflow-y: hidden;
  transition: 0.28s;
}
</style>
