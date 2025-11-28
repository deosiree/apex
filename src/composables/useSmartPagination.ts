// composables/useSmartPagination.ts
export function useSmartPagination<T extends Record<string, any>>(initialParams: T) {
  const queryParams = ref<T>({ ...initialParams });
  const lastSearchCondition = ref<T>({ ...initialParams });

  const updateSearchCondition = (newCondition: Partial<T>) => {
    // 检查搜索条件是否变化（排除page和pageSize）
    const conditionToCompare = { ...newCondition };
    delete (conditionToCompare as any).page;
    delete (conditionToCompare as any).pageSize;

    const lastConditionToCompare = { ...lastSearchCondition.value };
    delete (lastConditionToCompare as any).page;
    delete (lastConditionToCompare as any).pageSize;

    const isConditionChanged =
      JSON.stringify(conditionToCompare) !== JSON.stringify(lastConditionToCompare);

    if (isConditionChanged) {
      queryParams.value.page = 1;
    }

    Object.assign(queryParams.value, newCondition);
    Object.assign(lastSearchCondition.value, newCondition);
  };

  const handlePageChange = (page: number) => {
    queryParams.value.page = page;
  };

  const resetPagination = () => {
    Object.assign(queryParams.value, initialParams);
    Object.assign(lastSearchCondition.value, initialParams);
  };

  return {
    queryParams,
    updateSearchCondition,
    handlePageChange,
    resetPagination,
  };
}
