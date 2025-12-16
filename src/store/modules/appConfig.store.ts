import { defineStore } from "pinia";
import { store } from "@/store";
import { Storage } from "@/utils/storage";
import AppAPI from "@/api/app.api";

export interface MicroAppConfig {
  id?: string;
  name: string;
  entry: string;
  container: string;
  activeRule: string;
  props?: Record<string, any> | (() => Record<string, any>);
  enabled: boolean;
}

const STORAGE_KEY = "microAppConfigList";

// 从环境变量获取默认配置
const getDefaultApps = (): MicroAppConfig[] => [
  {
    name: "Apex",
    entry: import.meta.env.VITE_SUBAPP_APEX_ENTRY || "//localhost:8081",
    container: "#subapp-container",
    activeRule: "/cloud/Apex",
    enabled: true,
    props: {},
  },
  {
    name: "Opsdeck",
    entry: import.meta.env.VITE_SUBAPP_OPSDECK_ENTRY || "//localhost:8082",
    container: "#subapp-container",
    activeRule: "/cloud/Opsdeck",
    enabled: true,
    props: {},
  },
];

// 默认应用配置（用于导出）
const defaultApps = getDefaultApps();

/**
 * 检测是否为开发环境
 */
function isDevelopment(): boolean {
  if (typeof window === "undefined") return false;
  const hostname = window.location.hostname;
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.startsWith("192.168.") ||
    hostname.startsWith("10.") ||
    hostname.startsWith("172.") ||
    import.meta.env.DEV // Vite 开发模式
  );
}

export function getPersistedAppConfigs(): MicroAppConfig[] {
  const isDev = isDevelopment();

  // 开发环境：直接使用默认配置,线上环境读数据库的
  if (isDev) {
    const defaultConfigs = getDefaultApps();
    return [...defaultConfigs];
  }
  try {
    const appConfigStore = useAppConfigStore();
    if (appConfigStore.appList && appConfigStore.appList.length > 0) {
      return appConfigStore.appList;
    }
  } catch (error) {
    console.error("获取应用配置失败:", error);
  }
  const stored = Storage.get<MicroAppConfig[]>(STORAGE_KEY);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  const defaultConfigs = getDefaultApps();
  Storage.set(STORAGE_KEY, defaultConfigs);
  return [...defaultConfigs];
}

export const useAppConfigStore = defineStore("app-config", {
  state: () => ({
    appList: [] as MicroAppConfig[],
  }),
  actions: {
    async loadConfig() {
      try {
        const response = await AppAPI.getAppList();
        const list =
          response?.result.map((item: any) => {
            return {
              ...item,
              enabled: item.enable ?? item.enabled ?? true,
              props: item.props || {},
            } as MicroAppConfig;
          }) || [];
        this.appList = Array.isArray(list) ? list : [];
        Storage.set(STORAGE_KEY, this.appList);
      } catch (error) {
        console.error("加载配置失败:", error);
        this.appList = getPersistedAppConfigs();
      }
    },
    persist() {
      Storage.set(STORAGE_KEY, this.appList);
    },
    // 新增应用
    async addApp(config: MicroAppConfig) {
      try {
        // 确保新增时默认启用，API 使用 enable 字段
        const appData = {
          ...config,
          enable: true,
        };
        await AppAPI.addApp(appData);
        this.appList.push(config);
        this.persist();
      } catch (error) {
        console.error("新增应用失败:", error);
        throw error;
      }
    },
    // 编辑应用
    async editApp(name: string, config: MicroAppConfig) {
      try {
        await AppAPI.updateApp(config);
        const index = this.appList.findIndex((item) => item.name === name);
        if (index !== -1) {
          this.appList[index] = { ...config };
          this.persist();
        }
      } catch (error) {
        console.error("编辑应用失败:", error);
        throw error;
      }
    },
    // 删除应用
    async deleteApp(ids: string) {
      try {
        await AppAPI.deleteApp({ id: Number(ids) });
        this.persist();
      } catch (error) {
        console.error("删除应用失败:", error);
        throw error;
      }
    },
    // 更新启用状态（也是调用更新接口）
    async setAppEnabled(name: string, enabled: boolean) {
      try {
        const target = this.appList.find((item) => item.name === name);
        if (target) {
          const updatedConfig = { ...target, enable: true };
          await AppAPI.updateApp(updatedConfig);
          target.enabled = enabled;
          this.persist();
        }
      } catch (error) {
        console.error("更新启用状态失败:", error);
        throw error;
      }
    },
  },
});

export function useAppConfigStoreHook() {
  return useAppConfigStore(store);
}

export { STORAGE_KEY as MICRO_APP_STORAGE_KEY, defaultApps as defaultMicroApps };
