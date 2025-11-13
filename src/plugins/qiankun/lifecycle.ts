/**
 * qiankun 生命周期管理
 */
import type { App } from "vue";
import type { RouteRecordRaw } from "vue-router";
import { renderWithQiankun, qiankunWindow } from "vite-plugin-qiankun/dist/helper";
import type { QiankunProps } from "vite-plugin-qiankun/dist/helper";
import { handleGlobalStateChange } from "./actions";
import { APP_NAME } from "./config";
import router from "@/router";
import {
  buildRoutesFromMenus,
  flattenRoutesBySlashRule,
  usePermissionStoreHook,
} from "@/store/modules/permission.store";

import { Auth } from "@/utils/auth";
let instance: App | null = null;

/**
 * 渲染函数
 * @param app - 已配置好的 Vue 应用实例
 * @param props - qiankun 传递的 props
 */
function render(app: App, props: QiankunProps = {}) {
  const { container } = props;

  // 保存应用实例引用
  instance = app;

  const selector = container ? container.querySelector("#app") : "#app";
  app.mount(selector);
}

/**
 * 注册 qiankun 生命周期钩子
 * @param createApp - 创建并配置 Vue 应用实例的函数
 */
export function registerQiankunLifecycle(createApp: () => App) {
  renderWithQiankun({
    // 子应用初始化
    bootstrap() {
      console.log(`[${APP_NAME}] 子应用 bootstrap`);
    },

    // 子应用挂载
    async mount(props: QiankunProps) {
      console.log(`[${APP_NAME}] 子应用 mount`, props);

      // 注册菜单到主应用
      if (props.registerMenu && props.menuList) {
        await registerMenuToMain(props.registerMenu, props.menuList);
      }
      //拦截到主应用传递的token
      if (props.accessToken && props.refreshToken) {
        Auth.setTokens(props.accessToken, props.refreshToken, false);
      }

      // 监听主应用下发的全局状态
      if (props.onGlobalStateChange) {
        props.onGlobalStateChange((state: any, prev: any) => {
          console.log(`[${APP_NAME}] 接收到主应用状态变化:`, state, prev);
          handleGlobalStateChange(state, prev);
        });
      }

      // 创建并渲染应用
      const app = createApp();
      render(app, props);
    },

    // 子应用卸载
    unmount(props: QiankunProps) {
      console.log(`[${APP_NAME}] 子应用 unmount`, props);
      instance?.unmount();
      instance = null;
    },

    // 子应用更新（可选）
    update(props: QiankunProps) {
      console.log(`[${APP_NAME}] 子应用 update`, props);
    },
  });
}

/**
 * 注册菜单到主应用，menuList 是主应用传递给子应用的菜单权限表，
 * 需要子应用根据业务需要把生成好的路由回传给主应用
 */

// eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
async function registerMenuToMain(registerMenu: Function, menuList: any) {
  console.log("子应用收到的菜单权限树", menuList);
  const permissionStore = usePermissionStoreHook() as any;
  let dynamicRoutes: RouteRecordRaw[] = [];
  try {
    console.log(menuList, "menuList");
    if (Array.isArray(menuList) && menuList.length > 0) {
      dynamicRoutes = buildRoutesFromMenus(menuList) as RouteRecordRaw[];
    } else {
      dynamicRoutes = await permissionStore.generateRoutes();
    }
  } catch (error) {
    console.error(`[${APP_NAME}] 根据菜单生成路由失败:`, error);
  }
  console.log(dynamicRoutes, "dynamicRoutes");
  const rootRoutes = flattenRoutesBySlashRule(dynamicRoutes) as RouteRecordRaw[];
  console.log(rootRoutes, "rootRoutes");
  // 清空独立模式下注册过的路由，避免与主应用下发的冲突
  router.getRoutes().forEach((route) => {
    if (route.path) {
      router.removeRoute(route.path);
    }
  });
  rootRoutes.forEach((route) => {
    console.log("即将 addRoute 的记录：", route);
    router.addRoute(route);
  });
  const allRoutes = [...rootRoutes];
  permissionStore.routes = allRoutes;
  permissionStore.routesLoaded = true;
  console.log(`[${APP_NAME}] 注册菜单到主应用:`, allRoutes);
  registerMenu(allRoutes);
}

/**
 * 判断是否在 qiankun 环境中运行
 */
export function isQiankunEnv(): boolean {
  return qiankunWindow.__POWERED_BY_QIANKUN__ || false;
}

/**
 * 独立运行时的渲染
 * @param createApp - 创建并配置 Vue 应用实例的函数
 */
export function renderStandalone(createApp: () => App) {
  if (!isQiankunEnv()) {
    console.log(`[${APP_NAME}] 独立运行模式`);
    const app = createApp();
    render(app);
  }
}
