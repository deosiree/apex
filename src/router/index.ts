import type { App } from "vue";
import type { RouteRecordRaw } from "vue-router";
import { createRouter, createWebHistory } from "vue-router";
import { qiankunWindow } from "vite-plugin-qiankun/dist/helper";

export const Layout = () => import("@/layouts/index.vue");
export const constantRoutes: RouteRecordRaw[] = [
  {
    path: "/",
    redirect: "/tenant",
  },
  {
    path: "/tenant",
    component: () => import("@/layouts/index.vue"),
    children: [
      {
        path: "",
        name: "Tenant",
        component: () => import("@/views/tenant/index.vue"),
        meta: { title: "租户管理", isInSiderMenu: true, icon: "org_top" },
      },
    ],
  },
  {
    path: "/system",
    component: () => import("@/layouts/index.vue"),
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
        path: "/config",
        name: "Config",
        component: () => import("@/views/system/config/index.vue"),
        meta: { title: "安全设置", isInSiderMenu: true, icon: "common-safe", alwaysShow: false },
      },
      {
        path: "/profile",
        name: "Profile",
        component: () => import("@/views/profile/index.vue"),
        meta: { title: "个人中心", isInSiderMenu: true, icon: "common-stack", alwaysShow: false },
      },
    ],
  },
  {
    path: "/device",
    name: "device",
    component: () => import("@/layouts/index.vue"), // 如果父级有自己的页面，也可以用现有组件
    meta: {
      title: "设备管理",
      isInSiderMenu: true,
      icon: "common-device",
    },
    children: [
      {
        path: "product", // 二级路由访问地址：/product/list
        name: "product",
        component: () => import("@/views/deviceManage/productManage/index.vue"),
        meta: { title: "产品列表", isInSiderMenu: true, icon: "common-stack" },
      },
      {
        path: "allDevice",
        name: "deviceDetail",
        component: () => import("@/views/deviceManage/allDevice/index.vue"),
        meta: { title: "设备概览", isInSiderMenu: true, icon: "common-monitor" },
      },
      {
        path: "otaUpgrade",
        name: "otaUpgrade",
        component: () => import("@/views/deviceManage/ota/index.vue"),
        meta: { title: "OTA升级", isInSiderMenu: true, icon: "dataManager" },
      },
    ],
  },
];

/**
 * 创建路由
 */
const router = createRouter({
  // history: createWebHashHistory(),
  history: qiankunWindow.__POWERED_BY_QIANKUN__
    ? createWebHistory("/cloud/Apex") // base 路径与 vite.config.ts 保持一致
    : createWebHistory("/Apex"),
  routes: [...constantRoutes],
  // 刷新时，滚动条位置还原
  scrollBehavior: () => ({ left: 0, top: 0 }),
});
// 全局注册 router
export function setupRouter(app: App<Element>) {
  app.use(router);
}

export default router;
