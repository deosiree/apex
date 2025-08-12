<template>
  <div @click="toggle">
    <div
      :class="`i-svg:` + (isFullscreen ? 'fullscreen-exit' : 'fullscreen')"
      class="w-24px h-24px"
    />
  </div>
</template>

<script setup lang="ts">
const { isFullscreen, toggle } = useFullscreen();
</script>

<style lang="scss" scoped></style>
