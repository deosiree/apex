import { Component } from "vue";

// 图标注册表
const iconRegistry = new Map<string, Component>();

// 注册图标
export const registerIcon = (name: string, component: Component) => {
  iconRegistry.set(name, component);
};

// 获取图标
export const getIcon = (name: string): Component | null => {
  return iconRegistry.get(name) || null;
};

// 批量注册图标
export const registerIcons = (icons: Record<string, Component>) => {
  Object.entries(icons).forEach(([name, component]) => {
    registerIcon(name, component);
  });
};

// 动态加载图标
export const loadIconAsync = async (name: string): Promise<Component | null> => {
  // 如果已经注册，直接返回
  if (iconRegistry.has(name)) {
    return getIcon(name);
  }

  try {
    // 尝试动态导入
    const iconModule = await import(`@/assets/icons/${name}.svg?component`);
    const component = iconModule.default;

    // 注册到注册表
    registerIcon(name, component);
    return component;
  } catch (error) {
    console.warn(`Failed to load icon: ${name}`, error);
    return null;
  }
};

// 预加载图标
export const preloadIcons = async (iconNames: string[]) => {
  const promises = iconNames.map((name) => loadIconAsync(name));
  await Promise.allSettled(promises);
};
