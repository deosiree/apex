import type { RouteRecordRaw } from "vue-router";
import { cloneDeep } from "lodash";
// 定义菜单项类型
interface MenuItem {
  path: string;
  name: string;
  meta: any;
  children?: MenuItem[];
}

function formatRoutes(routesList: [][]) {
  const flattenedArray = routesList.reduce((accumulator: any, currentArray: any) => {
    return accumulator.concat(currentArray);
  }, []);
  return flattenedArray;
}

function formatTwoStageRoutes(routesList: RouteRecordRaw[]) {
  console.log(routesList, "routesList");
  if (routesList.length === 0) return routesList;
  const newRoutesList: RouteRecordRaw[] = [];
  const baseRoute: any = routesList.find((item) => item.path === "/");
  newRoutesList.push({
    component: baseRoute.component,
    name: baseRoute.name,
    path: baseRoute.path,
    redirect: baseRoute.redirect,
    meta: baseRoute.meta,
    children: [],
  });
  routesList.forEach((v: RouteRecordRaw) => {
    if (v.path !== "/") {
      if (newRoutesList[0]?.children) {
        newRoutesList[0]?.children.push({ ...v });
      }
    }
  });
  return newRoutesList;
}
/**
 * 检查路由是否满足显示条件
 * @param route 路由对象
 * @param isInComp_id 组件标识ID
 * @returns 是否满足条件
 */
function isRouteVisible(route: any, isInComp_id: string): boolean {
  return (
    route.meta &&
    (route.meta[isInComp_id] === true ||
      (typeof route.meta[isInComp_id] === "object" && route.meta[isInComp_id] !== null))
  );
}

/**
 * 查找所有满足条件的路由，并将没有该标识的父级路由的子级路由提升一级
 * @param routes 路由数组
 * @param isInComp_id 组件标识ID
 * @returns 处理后的路由数组
 */
function findRoutesWithPromotion(routes: RouteRecordRaw[], isInComp_id: string): MenuItem[] {
  const cloneData = cloneDeep(routes);

  // 递归查找并处理路由
  function processRoutes(routes: RouteRecordRaw[], parentPath?: string): MenuItem[] {
    const processedRoutes: MenuItem[] = [];

    routes.forEach((route) => {
      const currentPath = parentPath ? parentPath + "/" + route.path : route.path;
      const currentVisible = isRouteVisible(route, isInComp_id);

      // 处理子路由
      let childRoutes: MenuItem[] = [];
      if (route.children && route.children.length > 0) {
        childRoutes = processRoutes(route.children, currentPath);
      }

      // 如果当前路由可见，添加到结果并保留子路由
      if (currentVisible) {
        const menuItem: MenuItem = {
          path: currentPath,
          name: route.name as string,
          meta: route.meta,
        };

        if (childRoutes.length > 0) {
          menuItem.children = childRoutes;
        }

        processedRoutes.push(menuItem);
      }
      // 如果当前路由不可见但有可见的子路由，将子路由提升一级
      else if (childRoutes.length > 0) {
        processedRoutes.push(...childRoutes);
      }
    });

    // 按照rank排序
    return processedRoutes.sort((a: any, b: any) => {
      const rankA = a.meta[isInComp_id]?.rank || 0;
      const rankB = b.meta[isInComp_id]?.rank || 0;
      return rankA - rankB;
    });
  }

  return processRoutes(cloneData);
}

/**
 * 获取层级路由 isInComp_id不为空的路由 rank越小越靠前
 * 支持父级没有该id但子级有时提升子级
 */
function getLevelRoutes(routesList: RouteRecordRaw[], isInComp_id: string) {
  return findRoutesWithPromotion(routesList, isInComp_id);
}

/**
 * 扁平化RouteRecordRaw格式的路由配置
 * @param routes 路由数组
 * @param parentPath 父路由路径，用于拼接子路由路径
 * @returns 扁平化后的路由数组
 */
function flattenRoutes(routes: RouteRecordRaw[], parentPath: string = ""): RouteRecordRaw[] {
  const result: RouteRecordRaw[] = [];

  routes.forEach((route) => {
    // 处理路径，确保正确拼接父路径和子路径
    let fullPath = parentPath;

    if (route.path.startsWith("/")) {
      // 如果子路径是绝对路径，则直接使用
      fullPath = route.path;
    } else {
      // 如果子路径是相对路径，则与父路径拼接
      fullPath = `${parentPath}${parentPath.endsWith("/") ? "" : "/"}${route.path}`;
      // 处理连续斜杠的情况
      fullPath = fullPath.replace(/\/+/g, "/");
    }

    // 创建新的路由记录，复制原始属性并更新路径
    const flattenedRoute: RouteRecordRaw = {
      ...route,
      path: fullPath,
    };

    // 添加到结果数组
    result.push(flattenedRoute);

    // 如果有子路由，递归处理
    if (route.children && route.children.length > 0) {
      const childRoutes = flattenRoutes(route.children, fullPath);
      result.push(...childRoutes);
    }
  });

  return result;
}

/**
 * 获取扁平化路由 isInComp_id不为空的路由 rank越小越靠前
 */
function getFlatRoutes(routesList: RouteRecordRaw[], isInComp_id: string) {
  const cloneData = cloneDeep(routesList);
  const flattened = flattenRoutes(cloneData);

  const routerList = flattened.filter((v: any) => isRouteVisible(v, isInComp_id));
  const flatRoutes = routerList.sort((a: any, b: any) => {
    const rankA = a.meta[isInComp_id]?.rank || 0;
    const rankB = b.meta[isInComp_id]?.rank || 0;
    return rankA - rankB;
  });

  return flatRoutes;
}

/**
 * 获取层级路由（仅检查第一级路由）
 * 只要第一级路由包含isInComp_id，它的所有子路由及以下就全部包含
 * @param routesList 路由数组
 * @param isInComp_id 组件标识ID
 * @returns 处理后的路由数组
 */
function getLevelRoutesWithAllChildren(
  routesList: RouteRecordRaw[],
  isInComp_id: string
): MenuItem[] {
  const cloneData = cloneDeep(routesList);

  // 递归处理路由，但只在第一级检查isInComp_id
  function processRoutes(
    routes: RouteRecordRaw[],
    parentPath?: string,
    isFirstLevel: boolean = true
  ): MenuItem[] {
    const processedRoutes: MenuItem[] = [];

    routes.forEach((route) => {
      const currentPath = parentPath ? parentPath + "/" + route.path : route.path;

      // 只在第一级检查isInComp_id
      if (isFirstLevel) {
        const isVisible = isRouteVisible(route, isInComp_id);

        if (!isVisible) {
          return; // 如果第一级路由不可见，则跳过
        }
      }

      // 创建菜单项
      const menuItem: MenuItem = {
        path: currentPath,
        name: route.name as string,
        meta: route.meta,
        children: [],
      };

      // 递归处理子路由（不再检查isInComp_id）
      if (route.children && route.children.length > 0) {
        const childRoutes = processRoutes(route.children, currentPath, false);
        menuItem.children = childRoutes;
      }

      processedRoutes.push(menuItem);
    });

    // 按照rank排序（仅对第一级路由）
    return processedRoutes.sort((a: any, b: any) => {
      const rankA = a.meta[isInComp_id]?.rank || 0;
      const rankB = b.meta[isInComp_id]?.rank || 0;
      return rankA - rankB;
    });
  }

  return processRoutes(cloneData);
}

export {
  formatTwoStageRoutes,
  formatRoutes,
  getLevelRoutes,
  getFlatRoutes,
  getLevelRoutesWithAllChildren,
};
