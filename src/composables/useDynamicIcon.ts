import { ref, watch, onMounted } from "vue";
import { Component } from "vue";

export function useDynamicIcon(iconName: string) {
  const iconComponent = ref<Component | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  const loadIcon = async (name: string) => {
    if (!name) return;

    loading.value = true;
    error.value = null;

    try {
      // 方案1: UnoCSS 图标
      if (name.startsWith("i-svg:")) {
        iconComponent.value = {
          template: `<div class="${name}"></div>`,
        };
        return;
      }

      // 方案2: 动态导入 SVG
      const iconModule = await import(`@/assets/icons/${name}.svg?component`);
      iconComponent.value = iconModule.default;
    } catch (err) {
      error.value = `Failed to load icon: ${name}`;
      console.warn(error.value, err);
    } finally {
      loading.value = false;
    }
  };

  // 监听图标名称变化
  watch(
    () => iconName,
    (newName) => {
      loadIcon(newName);
    },
    { immediate: true }
  );

  onMounted(() => {
    loadIcon(iconName);
  });

  return {
    iconComponent,
    loading,
    error,
    reload: () => loadIcon(iconName),
  };
}
