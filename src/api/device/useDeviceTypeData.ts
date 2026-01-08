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
    } catch (error) {
      console.error("加载型号失败", error);
    } finally {
      isFetching.value = false;
    }
  };

  /**
   * 获取版本列表 (通常版本列表数据量小，直接获取即可)
   */
  const getVersionList = async (deviceTypeId: string): Promise<void> => {
    if (!deviceTypeId) {
      versionOptions.value = [];
      return;
    }
    isFetching.value = true;
    try {
      const res = await OtaAPI.getPreVersion({ deviceTypeId });
      if (res.list && Array.isArray(res.list)) {
        versionOptions.value = res.list.map((item: any) => ({
          label: item,
          value: item,
        }));
      } else {
        versionOptions.value = [];
      }
    } catch {
      versionOptions.value = [];
    } finally {
      isFetching.value = false;
    }
  };

  return {
    isFetching,
    deviceTypeOptions,
    versionOptions,
    loadDeviceTypeOptions,
    getVersionList,
  };
}
