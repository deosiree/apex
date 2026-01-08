import { ref } from "vue";

interface PageResponse<T> {
  list: T[];
  total: number;
  [key: string]: any;
}

export function useFetchAll() {
  // 响应式的 loading 状态
  const isFetchingAll = ref(false);

  /**
   * @param apiFunc API请求函数
   * @param params 业务筛选参数
   * @param options 配置项
   */
  const fetchAll = async <T>(
    apiFunc: (params: any) => Promise<PageResponse<T>>,
    params: any = {},
    options = { pageSize: 10, pageField: "page", sizeField: "pageSize" }
  ): Promise<T[]> => {
    // 开启 loading
    isFetchingAll.value = true;

    const allData: T[] = [];
    let currentPage = 1;
    let total = 0;

    try {
      do {
        const res = await apiFunc({
          ...params,
          [options.pageField]: currentPage,
          [options.sizeField]: options.pageSize,
        });

        if (res && res.list) {
          allData.push(...res.list);
          total = res.total;
        }

        currentPage++;
      } while (allData.length < total && total > 0);

      return allData;
    } catch {
      return [];
    } finally {
      isFetchingAll.value = false;
    }
  };

  return {
    isFetchingAll,
    fetchAll,
  };
}
