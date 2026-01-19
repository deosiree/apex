import { ref } from "vue";
import TypeAPI from "@/api/device/type.api";
import OtaAPI from "@/api/device/ota.api";

export function useDeviceTypeData() {
  const deviceTypeOptions = ref<Array<{ label: string; value: string }>>([]);
  const versionOptions = ref<Array<{ label: string; value: string }>>([]);
  const isFetching = ref(false); // 内部控制加载状态

  /**
   * 核心逻辑：全量拉取设备型号
   */
  const loadDeviceTypeOptions = async (): Promise<void> => {
    isFetching.value = true;
    const allData: any[] = [];
    let currentPage = 1;
    const pageSize = 10; // 使用较大的单页量
    let total = 0;

    try {
      do {
        const res = await TypeAPI.list({
          page: currentPage,
          pageSize,
        });

        if (res && res.list) {
          allData.push(...res.list);
          total = res.total;
        }
        currentPage++;
      } while (allData.length < total && total > 0);

      deviceTypeOptions.value = allData.map((deviceType: any) => ({
        label: deviceType.deviceTypeName,
        value: deviceType.id,
      }));
    } catch {
      return;
    } finally {
      isFetching.value = false;
    }
  };

  /**
   * 获取版本列表
   */
  const getVersionList = async (deviceTypeId: string, version: string): Promise<string[]> => {
    if (!deviceTypeId || !version) {
      versionOptions.value = [];
      return [];
    }
    isFetching.value = true;
    try {
      const res = await OtaAPI.getPreVersion({ deviceTypeId, version });
      if (res.list && Array.isArray(res.list)) {
        const list = res.list.map((item: any) => ({
          label: item,
          value: item,
        }));
        versionOptions.value = list;
        return res.list;
      } else {
        versionOptions.value = [];
        return [];
      }
    } catch {
      versionOptions.value = [];
      return [];
    } finally {
      isFetching.value = false;
    }
  };
  /**
   * 版本列表置空
   */
  const setVersionEmpty = () => {
    versionOptions.value = [];
  };
  return {
    isFetching,
    deviceTypeOptions,
    versionOptions,
    setVersionEmpty,
    loadDeviceTypeOptions,
    getVersionList,
  };
}
