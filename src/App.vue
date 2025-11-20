<template>
  <el-config-provider :locale="locale" :size="size">
    <QianKunLayout v-if="isQiankun" />
    <LeftLayout v-else />
  </el-config-provider>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useAppStore } from "@/store";
import { ComponentSize } from "@/enums/settings/layout.enum";
import { isQiankunEnv } from "@/plugins/qiankun";
// 显式导入两个组件，确保打包工具识别到它们被使用
import LeftLayout from "@/layouts/views/LeftLayout.vue";
import QianKunLayout from "@/layouts/views/QianKunLayout.vue";

const appStore = useAppStore();

const locale = computed(() => appStore.locale);
const size = computed(() => appStore.size as ComponentSize);

// 使用计算属性缓存判断结果，同时确保两个组件都被引用
const isQiankun = computed(() => {
  // 强制引用两个组件，防止 tree-shaking 移除样式
  // eslint-disable-next-line @typescript-eslint/no-unused-expressions
  LeftLayout && QianKunLayout;
  return isQiankunEnv();
});
</script>
