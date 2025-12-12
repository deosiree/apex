<template>
  <div class="api-document-container">
    <iframe :src="swaggerUrl" class="swagger-iframe" frameborder="0" allowfullscreen />
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

// 获取服务器地址并拼接 swagger-ui 路径
const swaggerUrl = computed(() => {
  // 开发环境使用 VITE_APP_API_URL，生产环境直接使用相对路径
  if (import.meta.env.DEV) {
    const apiUrl = import.meta.env.VITE_APP_API_URL || "";
    // 确保 URL 格式正确，移除末尾的斜杠，然后拼接 /swagger-ui/
    const baseUrl = apiUrl.replace(/\/$/, "");
    return `${baseUrl}/swagger-ui/`;
  } else {
    // 生产环境直接使用相对路径
    return "/swagger-ui/";
  }
});
</script>

<style scoped lang="scss">
.api-document-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;

  .swagger-iframe {
    display: block;
    width: 100%;
    height: 100%;
    border: none;
  }
}
</style>
