import type { App } from "vue";
import type { RouteRecordRaw } from "vue-router";
import { createRouter, createWebHistory } from "vue-router";
// import { qiankunWindow } from "vite-plugin-qiankun/dist/helper";

export const Layout = () => import("@/layouts/index.vue");
export const constantRoutes: RouteRecordRaw[] = [
  {
    path: "/",
    redirect: "/Apex/dashboard",
  },
  {
    path: "/Apex/dashboard",
    name: "Dashboard",
    component: () => import("@/views/dashboard/index.vue"),
    meta: { title: "首页", isInSiderMenu: true, icon: "common-house" },
  },
  {
    path: "/Apex/tenant",
    name: "Tenant",
    component: () => import("@/views/tenant/index.vue"),
    meta: { title: "租户管理", isInSiderMenu: true, icon: "org_top" },
  },
  {
    path: "/Apex/system",
    meta: { title: "安全管理", isInSiderMenu: true, icon: "system" },
    children: [
      {
        path: "user",
        name: "User",
        component: () => import("@/views/system/user/index.vue"),
        meta: { title: "用户管理", isInSiderMenu: true, icon: "user-manage" },
      },
      {
        path: "role",
        name: "Role",
        component: () => import("@/views/system/role/index.vue"),
        meta: { title: "角色管理", isInSiderMenu: true, icon: "role" },
      },
      {
        path: "menu",
        name: "Menu",
        component: () => import("@/views/system/menu/index.vue"),
        meta: { title: "菜单管理", isInSiderMenu: true, icon: "menu" },
      },
      {
        path: "config",
        name: "Config",
        component: () => import("@/views/system/config/index.vue"),
        meta: { title: "安全设置", isInSiderMenu: true, icon: "common-safe", alwaysShow: false },
      },

      {
        path: "auditLog",
        name: "AuditLog",
        component: () => import("@/views/system/auditLog/index.vue"),
        meta: { title: "审计日志", isInSiderMenu: true, icon: "common-log" },
      },
      {
        path: "apiManage",
        name: "APIManage",
        component: () => import("@/views/system/api/index.vue"),
        meta: { title: "接口管理", isInSiderMenu: true, icon: "api" },
      },
      {
        path: "alarmConfig",
        name: "AlarmConfig",
        component: () => import("@/views/system/alarm/index.vue"),
        meta: { title: "告警配置", isInSiderMenu: true, icon: "el-icon-Bell" },
      },
    ],
  },
  {
    path: "/Apex/profile",
    name: "Profile",
    component: () => import("@/views/profile/index.vue"),
    meta: { title: "个人中心", isInSiderMenu: true, icon: "common-stack", alwaysShow: false },
  },
  {
    path: "/Apex",
    name: "DeviceType",
    meta: {
      title: "边端设备运维",
      isInSiderMenu: true,
      icon: "common-device",
    },
    children: [
      {
        path: "/Apex/device/deviceTypeList",
        name: "deviceTypeList",
        component: () => import("@/views/deviceManage/deviceType/index.vue"),
        meta: { title: "边端设备型号列表", isInSiderMenu: true, icon: "frontIcon" },
      },
    ],
  },
  {
    path: "/Apex",
    name: "DeviceList",
    meta: {
      title: "边端设备管理",
      isInSiderMenu: true,
      icon: "common-device",
    },
    children: [
      {
        path: "/Apex/device/deviceList",
        name: "deviceList",
        component: () => import("@/views/deviceManage/device/index.vue"),
        meta: { title: "边端设备列表", isInSiderMenu: true, icon: "system" },
      },
    ],
  },
  {
    path: "/Apex/dataSearch/deviceData",
    name: "dataSearch",
    meta: {
      title: "数据查询",
      isInSiderMenu: true,
      icon: "common-device",
    },
    children: [
      {
        path: "/Apex/dataSearch/deviceData",
        name: "deviceData",
        component: () => import("@/views/dataSearch/deviceData/index.vue"),
        meta: { title: "设备数据", isInSiderMenu: true, icon: "database" },
      },
    ],
  },
  {
    path: "/Apex/apiDoc",
    name: "ApiDoc",
    component: () => import("@/views/apiDocument/index.vue"),
    meta: {
      title: "接口文档",
      isInSiderMenu: true,
      icon: "el-icon-Document",
    },
  },
  {
    path: "/Apex/frontConf",
    name: "AppConfig",
    component: () => import("@/views/config/index.vue"),
    meta: {
      title: "前端应用配置",
      isInSiderMenu: true,
      icon: "el-icon-Tools",
    },
  },
];

/**
 * 创建路由
 */
const isDev =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname.startsWith("192.168."));

// const basePath = qiankunWindow.__POWERED_BY_QIANKUN__ ? "/cloud" : "/cloud";
const router = createRouter({
  history: createWebHistory(isDev ? "/" : "/cloud"),
  routes: [...constantRoutes],
  // 刷新时，滚动条位置还原
  scrollBehavior: () => ({ left: 0, top: 0 }),
});
// 全局注册 router
export function setupRouter(app: App<Element>) {
  app.use(router);
}

export default router;
