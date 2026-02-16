import { defineMock } from "./base";

/** 将 perm 转为 apiUrl 格式，如 sys:user:add -> system/user/add */
function permToApiUrl(perm: string): string {
  if (!perm) return "";
  const path = perm.replace(/:/g, "/");
  return path.replace(/^sys\//, "system/");
}

// 菜单数据内存存储（使用 MenuVO 兼容的结构）
interface MenuItem {
  id: string;
  name: string;
  menuName?: string; // 兼容字段
  parentId?: string;
  type?: string; // CATALOG | MENU | BUTTON
  routeName?: string;
  routePath?: string;
  component?: string;
  icon?: string;
  sort?: number;
  visible?: number;
  perm?: string; // 权限标识/接口URL，格式如 system/user/add
  remark?: string; // 备注（当前选中的版本号）
  redirect?: string;
  keepAlive?: number;
  alwaysShow?: number;
  children?: MenuItem[];
}

// 初始化菜单数据（树形结构）
// MenuTypeEnum: CATALOG = 0, MENU = 1, BUTTON = 2
const menuTreeData: MenuItem[] = [
  // 首页（菜单）
  {
    id: "100",
    name: "首页",
    menuName: "首页",
    parentId: "0",
    type: "1", // MENU = 1
    routeName: "Dashboard",
    routePath: "/Apex/dashboard",
    component: "dashboard/index",
    icon: "home",
    sort: 1,
    visible: 1,
    children: [],
  },
  // 租户管理（菜单）
  {
    id: "200",
    name: "租户管理",
    menuName: "租户管理",
    parentId: "0",
    type: "1", // MENU = 1
    routeName: "Tenant",
    routePath: "/Apex/tenant",
    component: "tenant/index",
    icon: "office-building",
    sort: 2,
    visible: 1,
    children: [
      {
        id: "201",
        name: "租户查询",
        menuName: "租户查询",
        parentId: "200",
        type: "2", // BUTTON = 2
        perm: permToApiUrl("tenant:query"),
        remark: "租户查询。",
        sort: 1,
        visible: 1,
        children: [],
      },
      {
        id: "202",
        name: "租户新增",
        menuName: "租户新增",
        parentId: "200",
        type: "2", // BUTTON = 2
        perm: permToApiUrl("tenant:add"),
        remark: "租户新增。",
        sort: 2,
        visible: 1,
        children: [],
      },
      {
        id: "203",
        name: "租户编辑",
        menuName: "租户编辑",
        parentId: "200",
        type: "2", // BUTTON = 2
        perm: permToApiUrl("tenant:edit"),
        remark: "租户编辑。",
        sort: 3,
        visible: 1,
        children: [],
      },
      {
        id: "204",
        name: "租户删除",
        menuName: "租户删除",
        parentId: "200",
        type: "2", // BUTTON = 2
        perm: permToApiUrl("tenant:delete"),
        remark: "租户删除。",
        sort: 4,
        visible: 1,
        children: [],
      },
    ],
  },
  // 安全管理（目录）
  {
    id: "1",
    name: "安全管理",
    menuName: "安全管理",
    parentId: "0",
    type: "0", // CATALOG = 0
    routePath: "/Apex/system",
    component: "Layout",
    icon: "lock",
    sort: 3,
    visible: 1,
    children: [
      // 用户管理（菜单）- 带版本映射示例
      {
        id: "2",
        name: "用户管理",
        menuName: "用户管理",
        parentId: "1",
        type: "1", // MENU = 1
        routeName: "User",
        routePath: "/Apex/system/user",
        component: "system/user/v1/index", // 当前版本对应的组件路径
        icon: "el-icon-User",
        sort: 1,
        visible: 1,
        remark: "版本1", // 当前选中的版本号
        children: [
          {
            id: "105",
            name: "用户查询",
            menuName: "用户查询",
            parentId: "2",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:user:query"),
            remark: "用户查询。",
            sort: 0,
            visible: 1,
            children: [],
          },
          {
            id: "31",
            name: "用户新增",
            menuName: "用户新增",
            parentId: "2",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:user:add"),
            remark: "用户新增。",
            sort: 1,
            visible: 1,
            children: [],
          },
          {
            id: "32",
            name: "用户编辑",
            menuName: "用户编辑",
            parentId: "2",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:user:edit"),
            remark: "用户编辑。",
            sort: 2,
            visible: 1,
            children: [],
          },
          {
            id: "33",
            name: "用户删除",
            menuName: "用户删除",
            parentId: "2",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:user:delete"),
            remark: "用户删除。",
            sort: 3,
            visible: 1,
            children: [],
          },
          {
            id: "34",
            name: "用户导入",
            menuName: "用户导入",
            parentId: "2",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:user:import"),
            remark: "用户导入。",
            sort: 4,
            visible: 1,
            children: [],
          },
          {
            id: "35",
            name: "用户导出",
            menuName: "用户导出",
            parentId: "2",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:user:export"),
            remark: "用户导出。",
            sort: 5,
            visible: 1,
            children: [],
          },
        ],
      },
      // 角色管理（菜单）
      {
        id: "3",
        name: "角色管理",
        menuName: "角色管理",
        parentId: "1",
        type: "1", // MENU = 1
        routeName: "Role",
        routePath: "/Apex/system/role",
        component: "system/role/index",
        icon: "role",
        sort: 2,
        visible: 1,
        children: [
          {
            id: "70",
            name: "角色查询",
            menuName: "角色查询",
            parentId: "3",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:role:query"),
            remark: "角色查询。",
            sort: 0,
            visible: 1,
            children: [],
          },
          {
            id: "71",
            name: "角色新增",
            menuName: "角色新增",
            parentId: "3",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:role:add"),
            remark: "角色新增。",
            sort: 1,
            visible: 1,
            children: [],
          },
          {
            id: "72",
            name: "角色编辑",
            menuName: "角色编辑",
            parentId: "3",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:role:edit"),
            remark: "角色编辑。",
            sort: 2,
            visible: 1,
            children: [],
          },
          {
            id: "73",
            name: "角色删除",
            menuName: "角色删除",
            parentId: "3",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:role:delete"),
            remark: "角色删除。",
            sort: 3,
            visible: 1,
            children: [],
          },
          {
            id: "74",
            name: "权限分配",
            menuName: "权限分配",
            parentId: "3",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:role:assign"),
            remark: "权限分配。",
            sort: 4,
            visible: 1,
            children: [],
          },
        ],
      },
      // 菜单管理（菜单）
      {
        id: "4",
        name: "菜单管理",
        menuName: "菜单管理",
        parentId: "1",
        type: "1", // MENU = 1
        routeName: "Menu",
        routePath: "/Apex/system/menu",
        component: "system/menu/index",
        icon: "menu",
        sort: 3,
        visible: 1,
        children: [
          {
            id: "75",
            name: "菜单查询",
            menuName: "菜单查询",
            parentId: "4",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:menu:query"),
            remark: "菜单查询。",
            sort: 0,
            visible: 1,
            children: [],
          },
          {
            id: "76",
            name: "菜单新增",
            menuName: "菜单新增",
            parentId: "4",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:menu:add"),
            remark: "菜单新增。",
            sort: 1,
            visible: 1,
            children: [],
          },
          {
            id: "77",
            name: "菜单编辑",
            menuName: "菜单编辑",
            parentId: "4",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:menu:edit"),
            remark: "菜单编辑。",
            sort: 2,
            visible: 1,
            children: [],
          },
          {
            id: "78",
            name: "菜单删除",
            menuName: "菜单删除",
            parentId: "4",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:menu:delete"),
            remark: "菜单删除。",
            sort: 3,
            visible: 1,
            children: [],
          },
        ],
      },
      // 审计日志（菜单）
      {
        id: "5",
        name: "审计日志",
        menuName: "审计日志",
        parentId: "1",
        type: "1", // MENU = 1
        routeName: "AuditLog",
        routePath: "/Apex/system/auditLog",
        component: "system/auditLog/index",
        icon: "document",
        sort: 4,
        visible: 1,
        children: [
          {
            id: "79",
            name: "日志查询",
            menuName: "日志查询",
            parentId: "5",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:audit:query"),
            remark: "日志查询。",
            sort: 1,
            visible: 1,
            children: [],
          },
          {
            id: "80",
            name: "日志导出",
            menuName: "日志导出",
            parentId: "5",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:audit:export"),
            remark: "日志导出。",
            sort: 2,
            visible: 1,
            children: [],
          },
          {
            id: "81",
            name: "日志删除",
            menuName: "日志删除",
            parentId: "5",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:audit:delete"),
            remark: "日志删除。",
            sort: 3,
            visible: 1,
            children: [],
          },
        ],
      },
      // 告警配置（菜单）
      {
        id: "6",
        name: "告警配置",
        menuName: "告警配置",
        parentId: "1",
        type: "1", // MENU = 1
        routeName: "AlarmConfig",
        routePath: "/Apex/system/alarmConfig",
        component: "system/alarmConfig/index",
        icon: "bell",
        sort: 5,
        visible: 1,
        children: [
          {
            id: "82",
            name: "告警查询",
            menuName: "告警查询",
            parentId: "6",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:alarm:query"),
            remark: "告警查询。",
            sort: 1,
            visible: 1,
            children: [],
          },
          {
            id: "83",
            name: "告警新增",
            menuName: "告警新增",
            parentId: "6",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:alarm:add"),
            remark: "告警新增。",
            sort: 2,
            visible: 1,
            children: [],
          },
          {
            id: "84",
            name: "告警编辑",
            menuName: "告警编辑",
            parentId: "6",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:alarm:edit"),
            remark: "告警编辑。",
            sort: 3,
            visible: 1,
            children: [],
          },
          {
            id: "85",
            name: "告警删除",
            menuName: "告警删除",
            parentId: "6",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("sys:alarm:delete"),
            remark: "告警删除。",
            sort: 4,
            visible: 1,
            children: [],
          },
        ],
      },
    ],
  },
  // 设备管理（菜单）
  {
    id: "300",
    name: "设备管理",
    menuName: "设备管理",
    parentId: "0",
    type: "1", // MENU = 1
    routeName: "Device",
    routePath: "/Apex/device/deviceList",
    component: "deviceManage/device/index",
    icon: "monitor",
    sort: 4,
    visible: 1,
    children: [
      {
        id: "301",
        name: "设备查询",
        menuName: "设备查询",
        parentId: "300",
        type: "2", // BUTTON = 2
        perm: permToApiUrl("device:query"),
        remark: "设备查询。",
        sort: 1,
        visible: 1,
        children: [],
      },
      {
        id: "302",
        name: "设备新增",
        menuName: "设备新增",
        parentId: "300",
        type: "2", // BUTTON = 2
        perm: permToApiUrl("device:add"),
        remark: "设备新增。",
        sort: 2,
        visible: 1,
        children: [],
      },
      {
        id: "303",
        name: "设备编辑",
        menuName: "设备编辑",
        parentId: "300",
        type: "2", // BUTTON = 2
        perm: permToApiUrl("device:edit"),
        remark: "设备编辑。",
        sort: 3,
        visible: 1,
        children: [],
      },
      {
        id: "304",
        name: "设备删除",
        menuName: "设备删除",
        parentId: "300",
        type: "2", // BUTTON = 2
        perm: permToApiUrl("device:delete"),
        remark: "设备删除。",
        sort: 4,
        visible: 1,
        children: [],
      },
      {
        id: "305",
        name: "设备激活",
        menuName: "设备激活",
        parentId: "300",
        type: "2", // BUTTON = 2
        perm: permToApiUrl("device:activate"),
        remark: "设备激活。",
        sort: 5,
        visible: 1,
        children: [],
      },
      {
        id: "306",
        name: "设备禁用",
        menuName: "设备禁用",
        parentId: "300",
        type: "2", // BUTTON = 2
        perm: permToApiUrl("device:disable"),
        remark: "设备禁用。",
        sort: 6,
        visible: 1,
        children: [],
      },
    ],
  },
  // 运维中心（目录）
  {
    id: "400",
    name: "运维中心",
    menuName: "运维中心",
    parentId: "0",
    type: "0", // CATALOG = 0
    routePath: "/Apex/operation",
    component: "Layout",
    icon: "tools",
    sort: 5,
    visible: 1,
    children: [
      {
        id: "401",
        name: "监控大屏",
        menuName: "监控大屏",
        parentId: "400",
        type: "1", // MENU = 1
        routeName: "Monitor",
        routePath: "/Apex/operation/monitor",
        component: "operation/monitor/index",
        icon: "data-line",
        sort: 1,
        visible: 1,
        children: [
          {
            id: "4011",
            name: "查看大屏",
            menuName: "查看大屏",
            parentId: "401",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("operation:monitor:view"),
            remark: "查看大屏。",
            sort: 1,
            visible: 1,
            children: [],
          },
          {
            id: "4012",
            name: "配置大屏",
            menuName: "配置大屏",
            parentId: "401",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("operation:monitor:config"),
            remark: "配置大屏。",
            sort: 2,
            visible: 1,
            children: [],
          },
        ],
      },
      {
        id: "402",
        name: "告警管理",
        menuName: "告警管理",
        parentId: "400",
        type: "1", // MENU = 1
        routeName: "Alarm",
        routePath: "/Apex/operation/alarm",
        component: "operation/alarm/index",
        icon: "warning",
        sort: 2,
        visible: 1,
        children: [
          {
            id: "4021",
            name: "告警查询",
            menuName: "告警查询",
            parentId: "402",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("operation:alarm:query"),
            remark: "告警查询。",
            sort: 1,
            visible: 1,
            children: [],
          },
          {
            id: "4022",
            name: "告警处理",
            menuName: "告警处理",
            parentId: "402",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("operation:alarm:handle"),
            remark: "告警处理。",
            sort: 2,
            visible: 1,
            children: [],
          },
          {
            id: "4023",
            name: "告警确认",
            menuName: "告警确认",
            parentId: "402",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("operation:alarm:confirm"),
            remark: "告警确认。",
            sort: 3,
            visible: 1,
            children: [],
          },
        ],
      },
    ],
  },
  // 数据查询（目录）
  {
    id: "500",
    name: "数据查询",
    menuName: "数据查询",
    parentId: "0",
    type: "0", // CATALOG = 0
    routePath: "/Apex/data",
    component: "Layout",
    icon: "search",
    sort: 6,
    visible: 1,
    children: [
      {
        id: "501",
        name: "实时数据",
        menuName: "实时数据",
        parentId: "500",
        type: "1", // MENU = 1
        routeName: "RealtimeData",
        routePath: "/Apex/data/realtime",
        component: "data/realtime/index",
        icon: "timer",
        sort: 1,
        visible: 1,
        children: [
          {
            id: "5011",
            name: "数据查询",
            menuName: "数据查询",
            parentId: "501",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("data:realtime:query"),
            remark: "数据查询。",
            sort: 1,
            visible: 1,
            children: [],
          },
          {
            id: "5012",
            name: "数据导出",
            menuName: "数据导出",
            parentId: "501",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("data:realtime:export"),
            remark: "数据导出。",
            sort: 2,
            visible: 1,
            children: [],
          },
        ],
      },
      {
        id: "502",
        name: "历史数据",
        menuName: "历史数据",
        parentId: "500",
        type: "1", // MENU = 1
        routeName: "HistoryData",
        routePath: "/Apex/data/history",
        component: "data/history/index",
        icon: "clock",
        sort: 2,
        visible: 1,
        children: [
          {
            id: "5021",
            name: "数据查询",
            menuName: "数据查询",
            parentId: "502",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("data:history:query"),
            remark: "数据查询。",
            sort: 1,
            visible: 1,
            children: [],
          },
          {
            id: "5022",
            name: "数据导出",
            menuName: "数据导出",
            parentId: "502",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("data:history:export"),
            remark: "数据导出。",
            sort: 2,
            visible: 1,
            children: [],
          },
          {
            id: "5023",
            name: "数据删除",
            menuName: "数据删除",
            parentId: "502",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("data:history:delete"),
            remark: "数据删除。",
            sort: 3,
            visible: 1,
            children: [],
          },
        ],
      },
    ],
  },
  // 工商项目（根目录）
  {
    id: "600",
    name: "工商",
    menuName: "工商",
    parentId: "0",
    type: "0", // CATALOG = 0
    routePath: "/Apex/business",
    component: "Layout",
    icon: "briefcase",
    sort: 7,
    visible: 1,
    children: [
      // 首页（菜单）
      {
        id: "601",
        name: "首页",
        menuName: "首页",
        parentId: "600",
        type: "1", // MENU = 1
        routeName: "BusinessDashboard",
        routePath: "/Apex/business/dashboard",
        component: "business/dashboard/index",
        icon: "home",
        sort: 1,
        visible: 1,
        children: [
          {
            id: "6011",
            name: "查询首页",
            menuName: "查询首页",
            parentId: "601",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("business:dashboard:query"),
            remark: "查询首页。",
            sort: 1,
            visible: 1,
            children: [],
          },
          {
            id: "6012",
            name: "新增首页",
            menuName: "新增首页",
            parentId: "601",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("business:dashboard:add"),
            remark: "新增首页。",
            sort: 2,
            visible: 1,
            children: [],
          },
          {
            id: "6013",
            name: "批量添加首页",
            menuName: "批量添加首页",
            parentId: "601",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("business:dashboard:batchAdd"),
            remark: "批量添加首页。",
            sort: 3,
            visible: 1,
            children: [],
          },
          {
            id: "6014",
            name: "导入首页",
            menuName: "导入首页",
            parentId: "601",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("business:dashboard:import"),
            remark: "导入首页。",
            sort: 4,
            visible: 1,
            children: [],
          },
          {
            id: "6015",
            name: "导出首页",
            menuName: "导出首页",
            parentId: "601",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("business:dashboard:export"),
            remark: "导出首页。",
            sort: 5,
            visible: 1,
            children: [],
          },
        ],
      },
      // 设备管理（菜单）
      {
        id: "602",
        name: "设备管理",
        menuName: "设备管理",
        parentId: "600",
        type: "1", // MENU = 1
        routeName: "BusinessDevice",
        routePath: "/Apex/business/device",
        component: "business/device/index",
        icon: "monitor",
        sort: 2,
        visible: 1,
        children: [
          {
            id: "6021",
            name: "查询设备管理",
            menuName: "查询设备管理",
            parentId: "602",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("business:device:query"),
            remark: "查询设备管理。",
            sort: 1,
            visible: 1,
            children: [],
          },
          {
            id: "6022",
            name: "新增设备管理",
            menuName: "新增设备管理",
            parentId: "602",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("business:device:add"),
            remark: "新增设备管理。",
            sort: 2,
            visible: 1,
            children: [],
          },
          {
            id: "6023",
            name: "批量添加设备管理",
            menuName: "批量添加设备管理",
            parentId: "602",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("business:device:batchAdd"),
            remark: "批量添加设备管理。",
            sort: 3,
            visible: 1,
            children: [],
          },
          {
            id: "6024",
            name: "导入设备管理",
            menuName: "导入设备管理",
            parentId: "602",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("business:device:import"),
            remark: "导入设备管理。",
            sort: 4,
            visible: 1,
            children: [],
          },
          {
            id: "6025",
            name: "导出设备管理",
            menuName: "导出设备管理",
            parentId: "602",
            type: "2", // BUTTON = 2
            perm: permToApiUrl("business:device:export"),
            remark: "导出设备管理。",
            sort: 5,
            visible: 1,
            children: [],
          },
        ],
      },
      // 工商管理（目录）
      {
        id: "603",
        name: "工商管理",
        menuName: "工商管理",
        parentId: "600",
        type: "0", // CATALOG = 0
        routePath: "/Apex/business/manage",
        component: "Layout",
        icon: "management",
        sort: 3,
        visible: 1,
        children: [
          // 用户管理（菜单）
          {
            id: "604",
            name: "用户管理",
            menuName: "用户管理",
            parentId: "603",
            type: "1", // MENU = 1
            routeName: "BusinessUserManage",
            routePath: "/Apex/business/manage/user",
            component: "business/manage/user/index",
            icon: "user",
            sort: 1,
            visible: 1,
            children: [
              {
                id: "6041",
                name: "查询用户管理",
                menuName: "查询用户管理",
                parentId: "604",
                type: "2", // BUTTON = 2
                perm: permToApiUrl("business:manage:user:query"),
                remark: "查询用户管理。",
                sort: 1,
                visible: 1,
                children: [],
              },
              {
                id: "6042",
                name: "新增用户管理",
                menuName: "新增用户管理",
                parentId: "604",
                type: "2", // BUTTON = 2
                perm: permToApiUrl("business:manage:user:add"),
                remark: "新增用户管理。",
                sort: 2,
                visible: 1,
                children: [],
              },
              {
                id: "6043",
                name: "批量添加用户管理",
                menuName: "批量添加用户管理",
                parentId: "604",
                type: "2", // BUTTON = 2
                perm: permToApiUrl("business:manage:user:batchAdd"),
                remark: "批量添加用户管理。",
                sort: 3,
                visible: 1,
                children: [],
              },
              {
                id: "6044",
                name: "导入用户管理",
                menuName: "导入用户管理",
                parentId: "604",
                type: "2", // BUTTON = 2
                perm: permToApiUrl("business:manage:user:import"),
                remark: "导入用户管理。",
                sort: 4,
                visible: 1,
                children: [],
              },
              {
                id: "6045",
                name: "导出用户管理",
                menuName: "导出用户管理",
                parentId: "604",
                type: "2", // BUTTON = 2
                perm: permToApiUrl("business:manage:user:export"),
                remark: "导出用户管理。",
                sort: 5,
                visible: 1,
                children: [],
              },
            ],
          },
          // 角色管理（菜单）- 带10个版本映射示例
          {
            id: "605",
            name: "角色管理",
            menuName: "角色管理",
            parentId: "603",
            type: "1", // MENU = 1
            routeName: "BusinessRoleManage",
            routePath: "/Apex/business/manage/role",
            component: "business/manage/role/v1/index", // 当前版本对应的组件路径
            icon: "user-filled",
            sort: 2,
            visible: 1,
            remark: "版本1", // 当前选中的版本号
            children: [
              {
                id: "6051",
                name: "查询角色管理",
                menuName: "查询角色管理",
                parentId: "605",
                type: "2", // BUTTON = 2
                perm: permToApiUrl("business:manage:role:query"),
                remark: "查询角色管理。",
                sort: 1,
                visible: 1,
                children: [],
              },
              {
                id: "6052",
                name: "新增角色管理",
                menuName: "新增角色管理",
                parentId: "605",
                type: "2", // BUTTON = 2
                perm: permToApiUrl("business:manage:role:add"),
                remark: "新增角色管理。",
                sort: 2,
                visible: 1,
                children: [],
              },
              {
                id: "6053",
                name: "批量添加角色管理",
                menuName: "批量添加角色管理",
                parentId: "605",
                type: "2", // BUTTON = 2
                perm: permToApiUrl("business:manage:role:batchAdd"),
                remark: "批量添加角色管理。",
                sort: 3,
                visible: 1,
                children: [],
              },
              {
                id: "6054",
                name: "导入角色管理",
                menuName: "导入角色管理",
                parentId: "605",
                type: "2", // BUTTON = 2
                perm: permToApiUrl("business:manage:role:import"),
                remark: "导入角色管理。",
                sort: 4,
                visible: 1,
                children: [],
              },
              {
                id: "6055",
                name: "导出角色管理",
                menuName: "导出角色管理",
                parentId: "605",
                type: "2", // BUTTON = 2
                perm: permToApiUrl("business:manage:role:export"),
                remark: "导出角色管理。",
                sort: 5,
                visible: 1,
                children: [],
              },
            ],
          },
          // 配置管理（菜单）
          {
            id: "606",
            name: "配置管理",
            menuName: "配置管理",
            parentId: "603",
            type: "1", // MENU = 1
            routeName: "BusinessConfigManage",
            routePath: "/Apex/business/manage/config",
            component: "business/manage/config/index",
            icon: "setting",
            sort: 3,
            visible: 1,
            children: [
              {
                id: "6061",
                name: "查询配置管理",
                menuName: "查询配置管理",
                parentId: "606",
                type: "2", // BUTTON = 2
                perm: permToApiUrl("business:manage:config:query"),
                remark: "查询配置管理。",
                sort: 1,
                visible: 1,
                children: [],
              },
              {
                id: "6062",
                name: "新增配置管理",
                menuName: "新增配置管理",
                parentId: "606",
                type: "2", // BUTTON = 2
                perm: permToApiUrl("business:manage:config:add"),
                remark: "新增配置管理。",
                sort: 2,
                visible: 1,
                children: [],
              },
              {
                id: "6063",
                name: "批量添加配置管理",
                menuName: "批量添加配置管理",
                parentId: "606",
                type: "2", // BUTTON = 2
                perm: permToApiUrl("business:manage:config:batchAdd"),
                remark: "批量添加配置管理。",
                sort: 3,
                visible: 1,
                children: [],
              },
              {
                id: "6064",
                name: "导入配置管理",
                menuName: "导入配置管理",
                parentId: "606",
                type: "2", // BUTTON = 2
                perm: permToApiUrl("business:manage:config:import"),
                remark: "导入配置管理。",
                sort: 4,
                visible: 1,
                children: [],
              },
              {
                id: "6065",
                name: "导出配置管理",
                menuName: "导出配置管理",
                parentId: "606",
                type: "2", // BUTTON = 2
                perm: permToApiUrl("business:manage:config:export"),
                remark: "导出配置管理。",
                sort: 5,
                visible: 1,
                children: [],
              },
            ],
          },
        ],
      },
    ],
  },
];

// 获取下一个ID
function getNextId(): number {
  let maxId = 0;
  const findMaxId = (items: MenuItem[]) => {
    items.forEach((item) => {
      const id = Number(item.id);
      if (id > maxId) maxId = id;
      if (item.children && item.children.length > 0) {
        findMaxId(item.children);
      }
    });
  };
  findMaxId(menuTreeData);
  return maxId + 1;
}

// 在树中查找节点
function findNodeById(items: MenuItem[], id: string): MenuItem | null {
  for (const item of items) {
    if (item.id === id) return item;
    if (item.children && item.children.length > 0) {
      const found = findNodeById(item.children, id);
      if (found) return found;
    }
  }
  return null;
}

// 在树中查找父节点
function findParentNode(items: MenuItem[], childId: string): MenuItem | null {
  for (const item of items) {
    if (item.children && item.children.length > 0) {
      for (const child of item.children) {
        if (child.id === childId) return item;
        const found = findParentNode([child], childId);
        if (found) return found;
      }
    }
  }
  return null;
}

// 在树中删除节点
function deleteNodeById(items: MenuItem[], id: string): boolean {
  for (let i = 0; i < items.length; i++) {
    if (items[i].id === id) {
      items.splice(i, 1);
      return true;
    }
    const children = items[i].children;
    if (children && children.length > 0) {
      if (deleteNodeById(children, id)) {
        return true;
      }
    }
  }
  return false;
}

// 扁平化树形结构（用于 GET gtw/menu 接口）
function flattenTree(items: MenuItem[]): any[] {
  const result: any[] = [];
  items.forEach((item) => {
    const flatItem = {
      id: Number(item.id),
      uri: item.routePath || "",
      title: item.name,
      parentId: Number(item.parentId || 0),
      parentTitle: item.parentId ? findNodeById(menuTreeData, item.parentId)?.name || "" : "",
      children: [],
      createTime: "2025-01-01T00:00:00+08:00",
      updateTime: "2025-01-01T00:00:00+08:00",
    };
    result.push(flatItem);
    if (item.children && item.children.length > 0) {
      result.push(...flattenTree(item.children));
    }
  });
  return result;
}

// 根据 types 参数过滤菜单树，并转换数据格式为权限配置对话框期望的格式
function filterMenuTreeByTypes(items: MenuItem[], types?: number[]): any[] {
  if (!types || types.length === 0) {
    // 如果没有指定 types，返回所有类型
    return convertMenuItemsToPermNodes(items);
  }

  const typeSet = new Set(types.map((t) => String(t))); // 转换为字符串集合用于比较

  function filterNode(node: MenuItem): any | null {
    const nodeType = String(node.type || "1");

    // 检查当前节点类型是否在允许的类型中
    const shouldInclude = typeSet.has(nodeType);

    // 递归处理子节点
    let filteredChildren: any[] = [];
    if (node.children && node.children.length > 0) {
      filteredChildren = node.children
        .map((child) => filterNode(child))
        .filter((child): child is any => child !== null);
    }

    // 如果节点类型匹配，或者有匹配的子节点，则包含该节点
    if (shouldInclude || filteredChildren.length > 0) {
      const convertedNode: any = {
        id: Number(node.id),
        ID: Number(node.id), // 兼容字段
        menuName: node.menuName || node.name,
        name: node.name, // 兼容字段
        type: Number(node.type || 1), // 转换为数字类型
        children: filteredChildren.length > 0 ? filteredChildren : undefined,
        perm: node.perm,
        remark: node.remark,
        icon: node.icon,
        routePath: node.routePath,
        component: node.component,
      };

      // 保留 parentId 字段（重要：用于构建按钮权限映射）
      // 原始数据中每个节点都有 parentId，直接使用
      if (node.parentId !== undefined && node.parentId !== null) {
        convertedNode.parentId = String(node.parentId);
      } else {
        // 如果没有 parentId，默认为 "0"（根节点）
        convertedNode.parentId = "0";
      }

      return convertedNode;
    }

    return null;
  }

  return items.map((item) => filterNode(item)).filter((item): item is any => item !== null);
}

// 转换菜单项为权限节点格式（不进行类型过滤）
function convertMenuItemsToPermNodes(items: MenuItem[], parentId?: string): any[] {
  return items.map((item) => {
    const convertedNode: any = {
      id: Number(item.id),
      ID: Number(item.id), // 兼容字段
      menuName: item.menuName || item.name,
      name: item.name, // 兼容字段
      type: Number(item.type || 1), // 转换为数字类型
      children:
        item.children && item.children.length > 0
          ? convertMenuItemsToPermNodes(item.children, String(item.id))
          : undefined,
      perm: item.perm,
      remark: item.remark,
      icon: item.icon,
      routePath: item.routePath,
      component: item.component,
    };

    // 保留 parentId 字段（重要：用于构建按钮权限映射）
    if (item.parentId) {
      convertedNode.parentId = String(item.parentId);
    } else if (item.parentId === "0" || item.parentId === 0) {
      convertedNode.parentId = "0";
    } else if (parentId !== undefined) {
      // 如果没有 parentId，使用传入的 parentId
      convertedNode.parentId = parentId;
    }

    return convertedNode;
  });
}

export default defineMock([
  // 获取当前用户的路由列表 - POST gtw/menu/list (用于页面展示和下拉选择)
  {
    url: "gtw/menu/list",
    method: ["POST"],
    body({ body }) {
      // 返回树形结构的菜单数据，匹配 MenuVO 接口
      // 用于 getRoutes() 和 getOptions() 两个接口
      const originalData = JSON.parse(JSON.stringify(menuTreeData)); // 深拷贝

      // 获取 types 参数（支持数组或单个值）
      const types = body?.types;
      let filteredData: any[];

      if (types && Array.isArray(types) && types.length > 0) {
        // 根据 types 参数过滤菜单树
        filteredData = filterMenuTreeByTypes(originalData, types);
      } else {
        // 如果没有指定 types，返回所有菜单（转换为权限节点格式）
        filteredData = convertMenuItemsToPermNodes(originalData);
      }

      return {
        code: "0",
        result: filteredData,
        msg: "一切ok",
      };
    },
  },

  // 获取菜单树形表格列表 - GET gtw/menu (用于列表展示，返回扁平结构)
  {
    url: "gtw/menu",
    method: ["GET"],
    body({ query }) {
      const flatList = flattenTree(menuTreeData);
      return {
        code: 0,
        result: {
          roleId: 1,
          data: flatList,
        },
        message: "获取菜单列表成功",
      };
    },
  },

  // 新增菜单 - POST gtw/menu/add
  {
    url: "gtw/menu/add",
    method: ["POST"],
    body({ body }) {
      const newId = String(getNextId());
      const parentId = body.parentId ?? body.parent_id ?? "0";

      // 确保 type 是数字或字符串形式的数字 (0=CATALOG, 1=MENU, 2=BUTTON)
      const menuType = body.type !== undefined ? String(body.type) : "1"; // 默认为 MENU

      const name = body.name ?? body.menuName ?? "新菜单";
      const newMenu: MenuItem = {
        id: newId,
        name,
        menuName: name,
        parentId: parentId === "0" ? undefined : String(parentId),
        type: menuType,
        routeName: body.routeName,
        routePath: body.routePath,
        component: body.component,
        icon: body.icon,
        sort: body.sort ?? 0,
        visible: body.visible !== undefined ? body.visible : 1,
        perm: body.perm !== undefined ? body.perm : undefined,
        remark: body.remark !== undefined ? body.remark : name + "。",
        redirect: body.redirect,
        keepAlive: body.keepAlive,
        alwaysShow: body.alwaysShow,
        children: [],
      };

      if (parentId === "0") {
        // 添加到根节点
        menuTreeData.push(newMenu);
      } else {
        // 添加到父节点的 children
        const parent = findNodeById(menuTreeData, String(parentId));
        if (parent) {
          if (!parent.children) parent.children = [];
          parent.children.push(newMenu);
        } else {
          // 如果找不到父节点，添加到根节点
          menuTreeData.push(newMenu);
        }
      }

      return {
        code: "00000",
        data: {
          id: newMenu.id,
          name: newMenu.name,
        },
        msg: `新增菜单${newMenu.name}成功`,
      };
    },
  },

  // 获取菜单表单数据 - GET gtw/menu/:id/form
  {
    url: "gtw/menu/:id/form",
    method: ["GET"],
    body: ({ params }) => {
      const menu = findNodeById(menuTreeData, params.id);
      if (!menu) {
        return {
          code: "00000",
          data: null,
          msg: "菜单不存在",
        };
      }

      return {
        code: "00000",
        data: {
          id: menu.id,
          parentId: menu.parentId || "0",
          name: menu.name,
          visible: menu.visible !== undefined ? menu.visible : 1,
          icon: menu.icon,
          sort: menu.sort,
          routeName: menu.routeName,
          routePath: menu.routePath,
          component: menu.component,
          redirect: menu.redirect,
          type: menu.type,
          perm: menu.perm,
          remark: menu.remark,
          keepAlive: menu.keepAlive,
          alwaysShow: menu.alwaysShow,
        },
        msg: "一切ok",
      };
    },
  },

  // 修改菜单 - POST gtw/menu/update
  {
    url: "gtw/menu/update",
    method: ["POST"],
    body({ body }) {
      const menu = findNodeById(menuTreeData, String(body.id));
      if (!menu) {
        return {
          code: "00000",
          data: null,
          msg: "菜单不存在",
        };
      }

      // 更新菜单属性
      const nameVal = body.name ?? body.menuName ?? menu.name;
      menu.name = nameVal || menu.name;
      menu.menuName = nameVal || menu.menuName;
      // 确保 type 是字符串形式的数字
      menu.type = body.type !== undefined ? String(body.type) : menu.type;
      menu.routeName = body.routeName !== undefined ? body.routeName : menu.routeName;
      menu.routePath = body.routePath !== undefined ? body.routePath : menu.routePath;
      menu.component = body.component !== undefined ? body.component : menu.component;
      menu.icon = body.icon !== undefined ? body.icon : menu.icon;
      menu.sort = body.sort !== undefined ? body.sort : menu.sort;
      menu.visible = body.visible !== undefined ? body.visible : menu.visible;
      menu.perm = body.perm !== undefined ? body.perm : menu.perm;
      menu.remark = body.remark !== undefined ? body.remark : menu.remark;
      menu.redirect = body.redirect !== undefined ? body.redirect : menu.redirect;
      menu.keepAlive = body.keepAlive !== undefined ? body.keepAlive : menu.keepAlive;
      menu.alwaysShow = body.alwaysShow !== undefined ? body.alwaysShow : menu.alwaysShow;

      // 如果 parentId 改变了，需要移动节点
      if (body.parentId !== undefined && body.parentId !== menu.parentId) {
        const oldParent = menu.parentId ? findNodeById(menuTreeData, menu.parentId) : null;
        const newParentId = body.parentId === "0" ? undefined : String(body.parentId);

        // 从旧父节点移除
        if (oldParent && oldParent.children) {
          const index = oldParent.children.findIndex((child) => child.id === menu.id);
          if (index !== -1) {
            oldParent.children.splice(index, 1);
          }
        } else {
          // 从根节点移除
          const index = menuTreeData.findIndex((item) => item.id === menu.id);
          if (index !== -1) {
            menuTreeData.splice(index, 1);
          }
        }

        // 添加到新父节点
        menu.parentId = newParentId;
        if (newParentId) {
          const newParent = findNodeById(menuTreeData, newParentId);
          if (newParent) {
            if (!newParent.children) newParent.children = [];
            newParent.children.push(menu);
          }
        } else {
          menuTreeData.push(menu);
        }
      }

      return {
        code: "00000",
        data: null,
        msg: `修改菜单${menu.name}成功`,
      };
    },
  },

  // 删除菜单 - POST gtw/menu/delete
  {
    url: "gtw/menu/delete",
    method: ["POST"],
    body({ body }) {
      const ids = body?.ids || (body?.id ? [body.id] : []);
      if (ids.length === 0) {
        return {
          code: "00000",
          data: null,
          msg: "请选择要删除的菜单",
        };
      }

      // 删除菜单及其子菜单
      ids.forEach((id: string) => {
        deleteNodeById(menuTreeData, String(id));
      });

      return {
        code: "00000",
        data: null,
        msg: "删除菜单成功",
      };
    },
  },

  // 导入菜单 - POST gtw/menu/import
  {
    url: "gtw/menu/import",
    method: ["POST"],
    body({ body }) {
      return {
        code: "00000",
        data: null,
        msg: "导入菜单成功",
      };
    },
  },

  // 导出菜单 - POST gtw/menu/export
  {
    url: "gtw/menu/export",
    method: ["POST"],
    body: {
      code: "00000",
      data: null,
      msg: "导出成功",
    },
  },

  // 菜单模板下载 - POST gtw/menu/template/download
  {
    url: "gtw/menu/template/download",
    method: ["POST"],
    body: {
      code: "00000",
      data: null,
      msg: "模板下载成功",
    },
  },
]);
