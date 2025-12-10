import { ref } from "vue";
import TypeAPI from "@/api/device/type.api";
import deviceApi from "@/api/device/device.api";

export function useDeviceTypeData() {
  const deviceTypeOptions = ref<Array<{ label: string; value: string }>>([]);
  const versionOptions = ref<Array<{ label: string; value: string }>>([]);

  // 获取设备型号列表
  const loadDeviceTypeOptions = async (): Promise<void> => {
    deviceTypeOptions.value = [];
    try {
      const res = await TypeAPI.list({
        page: 1,
      });
      if (res.list && Array.isArray(res.list)) {
        deviceTypeOptions.value = res.list.map((deviceType: any) => ({
          label: deviceType.deviceTypeName,
          value: deviceType.id,
        }));
      }
    } catch {
      return;
    }
  };

  // 获取版本列表
  const getVersionList = async (deviceTypeId: string): Promise<void> => {
    if (!deviceTypeId) {
      versionOptions.value = [];
      return;
    }
    try {
      const res = await deviceApi.getDeviceVersionList({ deviceTypeId });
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
    }
  };

  return {
    deviceTypeOptions,
    versionOptions,
    loadDeviceTypeOptions,
    getVersionList,
  };
}
