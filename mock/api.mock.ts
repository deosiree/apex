import { defineMock } from "./base";

// 接口列表 Mock 数据（10 条），path 格式与 perm 一致：system/user/add
const apiMockList = [
  {
    id: "1",
    path: "tenant/list",
    apiGroup: "tenant",
    service: "Tenant",
    description: "租户列表",
    method: "POST",
    required: false,
    createTime: "2025-01-01 00:00:00",
  },
  {
    id: "2",
    path: "tenant/add",
    apiGroup: "tenant",
    service: "Tenant",
    description: "新增租户",
    method: "POST",
    required: true,
    createTime: "2025-01-01 00:00:00",
  },
  {
    id: "3",
    path: "system/user/list",
    apiGroup: "user",
    service: "User",
    description: "用户列表",
    method: "POST",
    required: false,
    createTime: "2025-01-01 00:00:00",
  },
  {
    id: "4",
    path: "system/user/add",
    apiGroup: "user",
    service: "User",
    description: "新增用户",
    method: "POST",
    required: true,
    createTime: "2025-01-01 00:00:00",
  },
  {
    id: "5",
    path: "system/role/list",
    apiGroup: "role",
    service: "Role",
    description: "角色列表",
    method: "POST",
    required: false,
    createTime: "2025-01-01 00:00:00",
  },
  {
    id: "6",
    path: "system/role/add",
    apiGroup: "role",
    service: "Role",
    description: "新增角色",
    method: "POST",
    required: true,
    createTime: "2025-01-01 00:00:00",
  },
  {
    id: "7",
    path: "system/menu/list",
    apiGroup: "menu",
    service: "Menu",
    description: "菜单列表",
    method: "POST",
    required: false,
    createTime: "2025-01-01 00:00:00",
  },
  {
    id: "8",
    path: "system/menu/add",
    apiGroup: "menu",
    service: "Menu",
    description: "新增菜单",
    method: "POST",
    required: true,
    createTime: "2025-01-01 00:00:00",
  },
  {
    id: "9",
    path: "device/list",
    apiGroup: "device",
    service: "Device",
    description: "设备列表",
    method: "POST",
    required: false,
    createTime: "2025-01-01 00:00:00",
  },
  {
    id: "10",
    path: "system/api/list",
    apiGroup: "api",
    service: "Api",
    description: "接口列表",
    method: "POST",
    required: false,
    createTime: "2025-01-01 00:00:00",
  },
];

export default defineMock([
  {
    url: "gtw/api/list",
    method: ["POST"],
    body({ body }) {
      const pathFilter = body?.path || "";
      let list = [...apiMockList];
      if (pathFilter) {
        const kw = String(pathFilter).toLowerCase();
        list = apiMockList.filter((item) => item.path.toLowerCase().includes(kw));
      }
      const page = body?.page ?? body?.pageNum ?? 1;
      const pageSize = body?.pageSize ?? 20;
      const start = (page - 1) * pageSize;
      const paged = list.slice(start, start + pageSize);
      // request 拦截器只返回 result，故将 list 和 totalCount 放入 result
      return {
        code: "0",
        result: {
          list: paged,
          totalCount: list.length,
        },
        msg: "成功",
      };
    },
  },
]);
