import type { RouteRecordRaw } from "vue-router";
import { constantRoutes } from "@/router";
import { store, useUserStoreHook } from "@/store";
import router from "@/router";

import type { RouteVO } from "@/api/system/menu.api";
import roleApi from "@/api/system/role.api";
import EmptyLayout from "@/layouts/views/EmptyLayout.vue";

const modules = import.meta.glob("../../views/**/**.vue");
const Layout = () => import("@/layouts/index.vue");
const viewModules = {
  ...import.meta.glob("/src/views/**/*.vue"),
  ...import.meta.glob("@/src/views/**/*.vue"),
};
export function buildRoutesFromMenus(menus: any[] = []): any[] {
  const toBool = (n: any) => n === 1 || n === true;
  const safeJSON = (s: any) => {
    if (typeof s !== "string" || !s) return s ?? null;
    try {
      //返回的是一个key,value的数组
      const keyValueArray = JSON.parse(s.replace(/'/g, '"'));
      //遍历数组 把key当成对象的key,value 当成对象的value,最终返回一个对象
      const result: any = {};
      keyValueArray.forEach((item: any) => {
        result[item.key] = item.value;
      });
      return result;
    } catch {
      return s;
    }
  };

  function pickView(raw: string) {
    // 后端可能给 component 或 routePath，如: 'system/user' | '/system/user' | 'system/user/index'
    let p = String(raw || "").replace(/^\/+/, "");
    if (!p) return null;

    // 如果已经以 .vue 结尾，直接查找
    if (p.endsWith(".vue")) {
      const k1 = `/src/views/${p}`;
      const k2 = `src/views/${p}`;
      return viewModules[k1] || viewModules[k2] || null;
    }

    // 先尝试直接查找 .vue 文件（如: dataCenter/components/templateManage.vue）
    const directPath = `${p}.vue`;
    let k1 = `/src/views/${directPath}`;
    let k2 = `src/views/${directPath}`;
    const result = viewModules[k1] || viewModules[k2];
    if (result) return result;

    // 如果找不到，再尝试 /index.vue（如: dataCenter/components/templateManage/index.vue）
    if (!p.endsWith("/index")) p += "/index";
    p += ".vue";
    k1 = `/src/views/${p}`;
    k2 = `src/views/${p}`;
    return viewModules[k1] || viewModules[k2] || null;
  }

  const resolveComponent = (node: any, isTop: boolean) => {
    const mod = pickView(node.component || node.routePath || "");
    return mod ?? EmptyLayout;
  };

  const walk = (nodes: any[], isTop = false): any[] =>
    (nodes || [])
      .filter((n) => n && n.enable === 1) // 只保留启用菜单
      .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
      .map((n) => {
        // 确保路径以 "/" 开头
        const routePath = n.routePath ? ensureRootPath(n.routePath) : "/";
        // 先处理子路由
        const children = walk(n.children || [], false);

        // 确定 redirect
        let redirect: string | undefined = undefined;
        if (n.redirect) {
          redirect = ensureRootPath(n.redirect);
        } else if (isTop && children.length > 0) {
          // 一级菜单且有子菜单时，如果没有设置 redirect，自动重定向到第一个子路由
          const firstChild = children[0];
          if (firstChild) {
            // 如果第一个子路由的 path 是空字符串或相对路径，需要拼接父路径
            if (firstChild.path === "" || firstChild.path === routePath) {
              // 默认子路由，直接使用父路径
              redirect = routePath;
            } else if (firstChild.path.startsWith("/")) {
              // 绝对路径，直接使用
              redirect = firstChild.path;
            } else {
              // 相对路径，需要拼接
              redirect =
                routePath === "/" ? `/${firstChild.path}` : `${routePath}/${firstChild.path}`;
            }
          }
        }

        const route = {
          path: routePath,
          name: n.routeName || n.id,
          redirect,
          component: resolveComponent(n, isTop),
          meta: {
            title: n.menuName,
            icon: n.icon || "",
            hidden: false, // 如需后端控制显示，可改为: n.enable !== 1
            keepAlive: toBool(n.keepAlive),
            alwaysShow: toBool(n.alwaysShow),
            pathParams: safeJSON(n.params),
            id: n.id,
            code: n.code || "",
            type: n.type,
          },
          children,
        };
        console.log(route, "route");
        return route;
      });

  return walk(menus, true);
}
function ensureRootPath(p: string) {
  const s = String(p || "");
  return s.startsWith("/") ? s : `/${s}`;
}
function needsLayout(r: any) {
  // 有子路由且自身不是具体页面组件时，给一个容器
  return Array.isArray(r.children) && r.children.length > 0 && !r.component;
}

export function flattenRoutesBySlashRule(routes: any[]): any[] {
  const result: any[] = [];

  for (const r of routes || []) {
    const isRootShown = String(r.name || "").startsWith("/");

    if (isRootShown) {
      // 顶层展示：补容器
      if (needsLayout(r)) r.component = Layout;
      result.push(r);
      continue;
    }

    // 顶层不展示：提升子路由为根
    if (Array.isArray(r.children)) {
      for (const c of r.children) {
        c.path = ensureRootPath(c.path);
        if (needsLayout(c)) c.component = Layout;
        result.push(c);
      }
    }
  }

  return result;
}

export const usePermissionStore = defineStore("permission", async () => {
  // 存储所有路由，包括静态路由和动态路由
  const routes = ref<RouteRecordRaw[]>([]);
  // 混合模式左侧菜单路由
  const sideMenuRoutes = ref<RouteRecordRaw[]>([]);
  // 路由是否加载完成
  const routesLoaded = ref(false);
  routes.value = await generateRoutes();

  function generateRoutes() {
    return new Promise<RouteRecordRaw[]>((resolve, reject) => {
      roleApi
        .getRoleMenuList({
          id: <string>useUserStoreHook().userInfo.roleId,
          types: [0, 1],
        })
        .then((menus: any) => {
          // const dynamicRoutes = parseDynamicRoutes(menus.result);
          const dynamicRoutes = buildRoutesFromMenus(menus.result);
          // const rootRoutes = flattenRoutesBySlashRule(dynamicRoutes);
          routes.value = [...constantRoutes, ...dynamicRoutes];
          routesLoaded.value = true;
          resolve(dynamicRoutes);
        })
        .catch((error) => {
          console.error("❌ Failed to generate routes:", error);

          // 即使失败也要设置状态，避免无限重试
          routesLoaded.value = false;

          reject(error);
        });
    });
  }

  /**
   * 根据父菜单路径设置侧边菜单
   *
   * @param parentPath 父菜单的路径，用于查找对应的菜单项
   */
  const updateSideMenu = (parentPath: string) => {
    const matchedItem = routes.value.find((item) => item.path === parentPath);
    if (matchedItem && matchedItem.children) {
      sideMenuRoutes.value = matchedItem.children;
    }
  };

  /**
   * 重置路由
   */
  const resetRouter = () => {
    // 创建常量路由名称集合，用于O(1)时间复杂度的查找
    const constantRouteNames = new Set(constantRoutes.map((route) => route.name).filter(Boolean));

    // 从 router 实例中移除动态路由
    routes.value.forEach((route) => {
      if (route.name && !constantRouteNames.has(route.name)) {
        router.removeRoute(route.name);
      }
    });

    // 重置为仅包含常量路由
    routes.value = [...constantRoutes];
    sideMenuRoutes.value = [];
    routesLoaded.value = false;
  };

  return {
    routes,
    sideMenuRoutes,
    routesLoaded,
    generateRoutes,
    updateSideMenu,
    resetRouter,
  };
});

/**
 * 解析后端返回的路由数据并转换为 Vue Router 兼容的路由配置
 *
 * @param rawRoutes 后端返回的原始路由数据
 * @returns 解析后的路由集合
 */
const parseDynamicRoutes = (rawRoutes: RouteVO[]): RouteRecordRaw[] => {
  const parsedRoutes: RouteRecordRaw[] = [];
  rawRoutes.forEach((route) => {
    const normalizedRoute = { ...route } as RouteRecordRaw;

    // 处理组件路径
    normalizedRoute.component =
      normalizedRoute.component?.toString() === "Layout"
        ? Layout
        : modules[`../../views/${normalizedRoute.component}.vue`] ||
          modules["../../views/error-page/404.vue"];

    // 递归解析子路由
    if (normalizedRoute.children) {
      normalizedRoute.children = parseDynamicRoutes(route.children);
    }
    parsedRoutes.push(normalizedRoute);
  });

  return parsedRoutes;
};

/**
 * 导出此hook函数用于在非组件环境(如其他store、工具函数等)中获取权限store实例
 *
 * 在组件中可直接使用usePermissionStore()，但在组件外部需要传入store实例
 * 此函数简化了这个过程，避免每次都手动传入store参数
 */
export function usePermissionStoreHook() {
  return usePermissionStore(store);
}
