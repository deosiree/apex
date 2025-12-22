import { ref, onMounted, onUnmounted } from "vue";

/**
 * 通用表格最大高度计算 Hook
 * 确保表格内容在屏幕上合理展示，并自动适应窗口大小变化。
 *
 * @param config 配置对象，用于自定义各种元素的预估或动态高度。
 * @returns 包含 tableMaxHeight ref 的对象。
 */
export function useTableMaxHeight(config?: {
  // 可以传递 DOM 元素或选择器字符串来动态获取高度，
  // 也可以传递固定数值作为预估值。
  navbarHeight?: number | HTMLElement | string;
  toolbarHeight?: number | HTMLElement | string;
  paginationHeight?: number | HTMLElement | string;
  // 容器的垂直 padding/margin 总和（非表格自身的）
  extraSpace?: number;
  minHeight?: number;
}) {
  const tableMaxHeight = ref<number>(400); // 初始/最小高度

  // 内部辅助函数：获取高度
  function getHeight(source: number | HTMLElement | string, defaultValue: number): number {
    if (typeof source === "number") {
      return source;
    }
    if (typeof source === "string") {
      const element = document.querySelector(source);
      if (element instanceof HTMLElement) {
        return element.offsetHeight;
      }
    }
    if (source instanceof HTMLElement) {
      return source.offsetHeight;
    }
    return defaultValue;
  }

  // 核心计算逻辑
  function calculateTableMaxHeight() {
    // 1. 获取动态/预估高度
    const navbarH = getHeight(config?.navbarHeight ?? 50, 50);
    const toolbarH = getHeight(config?.toolbarHeight ?? 60, 60);
    const paginationH = getHeight(config?.paginationHeight ?? 65, 65);

    // 2. 固定/预留高度（根据您的原始代码）
    // containerPadding (26) + cardPadding (40) + margin (40)
    const fixedExtraSpace = config?.extraSpace ?? 26 + 40 + 40;

    const minH = config?.minHeight ?? 400;

    // 3. 视口高度
    const viewportHeight = window.innerHeight;

    // 4. 计算可用高度
    // 总视口高度 - 所有非表格区域的高度总和
    const availableHeight = viewportHeight - navbarH - toolbarH - paginationH - fixedExtraSpace;
    console.error(availableHeight);
    console.error(viewportHeight, navbarH, toolbarH, paginationH, fixedExtraSpace);
    // 5. 设置最终值：取最大值（可用高度）和最小值（minH）中的较大者
    tableMaxHeight.value = Math.max(minH, availableHeight);
    console.error(tableMaxHeight.value);
  }

  // 挂载时执行一次计算，并监听窗口变化
  onMounted(() => {
    calculateTableMaxHeight(); // 初始化
    window.addEventListener("resize", calculateTableMaxHeight);
  });

  // 卸载时移除监听器
  onUnmounted(() => {
    window.removeEventListener("resize", calculateTableMaxHeight);
  });

  return {
    tableMaxHeight,
    calculateTableMaxHeight, // 暴露出来，以便在特定事件后手动触发
  };
}
