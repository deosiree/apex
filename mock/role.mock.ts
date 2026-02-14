import { defineMock } from "./base";

export default defineMock([
  // 获取角色分页数据 - POST gtw/role/list
  {
    url: "gtw/role/list",
    method: ["POST"],
    body: {
      code: "0", // 使用 "0" 匹配 ResultEnum.SUCCESS
      result: {
        total: 5,
        list: [
          {
            id: 1,
            roleId: 1,
            roleName: "系统管理员",
            name: "系统管理员",
            description: "系统管理员角色，拥有系统管理权限",
            userCount: 0,
            createTime: "2025-07-04T11:41:14+08:00",
          },
          {
            id: 2,
            roleId: 2,
            roleName: "系统审计员",
            name: "系统审计员",
            description: "系统审计员角色，负责审计和监控",
            userCount: 0,
            createTime: "2025-07-04T11:41:14+08:00",
          },
          {
            id: 3,
            roleId: 3,
            roleName: "系统运维员",
            name: "系统运维员",
            description: "系统运维员角色，负责系统运维工作",
            userCount: 0,
            createTime: "2025-07-04T11:41:14+08:00",
          },
          {
            id: 4,
            roleId: 4,
            roleName: "系统开发员",
            name: "系统开发员",
            description: "系统开发员角色，负责系统开发工作",
            userCount: 0,
            createTime: "2025-07-04T11:41:14+08:00",
          },
          {
            id: 5,
            roleId: 5,
            roleName: "普通用户",
            name: "普通用户",
            description: "普通用户角色，基础权限",
            userCount: 0,
            createTime: "2025-07-04T11:41:14+08:00",
          },
        ],
      },
      message: "成功",
    },
  },

  // 获取角色分页数据（备用） - GET gtw/role/page
  {
    url: "gtw/role/page",
    method: ["GET"],
    body: {
      code: "00000",
      data: {
        list: [
          {
            id: 2,
            name: "系统管理员",
            code: "ADMIN",
            status: 1,
            sort: 2,
            createTime: "2021-03-25 12:39:54",
            updateTime: null,
          },
          {
            id: 3,
            name: "访问游客",
            code: "GUEST",
            status: 1,
            sort: 3,
            createTime: "2021-05-26 15:49:05",
            updateTime: "2019-05-05 16:00:00",
          },
          {
            id: 4,
            name: "系统管理员1",
            code: "ADMIN1",
            status: 1,
            sort: 2,
            createTime: "2021-03-25 12:39:54",
            updateTime: null,
          },
          {
            id: 5,
            name: "系统管理员2",
            code: "ADMIN2",
            status: 1,
            sort: 2,
            createTime: "2021-03-25 12:39:54",
            updateTime: null,
          },
          {
            id: 6,
            name: "系统管理员3",
            code: "ADMIN3",
            status: 1,
            sort: 2,
            createTime: "2021-03-25 12:39:54",
            updateTime: null,
          },
          {
            id: 7,
            name: "系统管理员4",
            code: "ADMIN4",
            status: 1,
            sort: 2,
            createTime: "2021-03-25 12:39:54",
            updateTime: null,
          },
          {
            id: 8,
            name: "系统管理员5",
            code: "ADMIN5",
            status: 1,
            sort: 2,
            createTime: "2021-03-25 12:39:54",
            updateTime: null,
          },
          {
            id: 9,
            name: "系统管理员6",
            code: "ADMIN6",
            status: 1,
            sort: 2,
            createTime: "2021-03-25 12:39:54",
            updateTime: "2023-12-04 11:43:15",
          },
          {
            id: 10,
            name: "系统管理员7",
            code: "ADMIN7",
            status: 1,
            sort: 2,
            createTime: "2021-03-25 12:39:54",
            updateTime: null,
          },
          {
            id: 11,
            name: "系统管理员8",
            code: "ADMIN8",
            status: 1,
            sort: 2,
            createTime: "2021-03-25 12:39:54",
            updateTime: null,
          },
        ],
        total: 10,
      },
      msg: "一切ok",
    },
  },

  // 新增角色 - POST gtw/role/add
  {
    url: "gtw/role/add",
    method: ["POST"],
    body({ body }) {
      return {
        code: "200",
        result: null,
        message: "新增角色" + body.roleName + "成功",
      };
    },
  },

  // 获取角色表单数据 - GET gtw/role/:id/form
  {
    url: "gtw/role/:id/form",
    method: ["GET"],
    body: ({ params }) => {
      return {
        code: "00000",
        data: roleMap[params.id],
        msg: "一切ok",
      };
    },
  },
  // 修改角色 - POST gtw/role/update
  {
    url: "gtw/role/update",
    method: ["POST"],
    body({ body }) {
      return {
        code: "200",
        result: null,
        msg: "修改角色" + body.roleName + "成功",
      };
    },
  },

  // 删除角色 - POST gtw/role/delete
  {
    url: "gtw/role/delete",
    method: ["POST"],
    body({ params }) {
      return {
        code: "200",
        result: null,
        message: "删除角色成功",
      };
    },
  },
  // 获取角色已分配的菜单ID - POST gtw/role/checkedMenuIds
  {
    url: "gtw/role/checkedMenuIds",
    method: ["POST"],
    body: ({ body }) => {
      return {
        code: "0", // 使用 "0" 匹配 ResultEnum.SUCCESS
        result: {
          checkMenuIds: [7, 2, 3, 5], // 返回 checkMenuIds 字段
        },
        message: "ok",
      };
    },
  },
  // 分配菜单权限 - PUT gtw/role/:id/menus
  {
    url: "gtw/role/:id/menus",
    method: ["PUT"],
    body: {
      code: "00000",
      result: null,
      msg: "分配菜单权限成功",
    },
  },

  // 获取角色下拉数据源 - GET gtw/role/options
  {
    url: "gtw/role/options",
    method: ["GET"],
    body: {
      code: "00000",
      data: [
        { value: "2", label: "系统管理员" },
        { value: "3", label: "访问游客" },
        { value: "4", label: "系统管理员1" },
        { value: "5", label: "系统管理员2" },
      ],
      msg: "一切ok",
    },
  },

  // 获取角色的菜单ID集合 - POST gtw/role/menuList
  {
    url: "gtw/role/menuList",
    method: ["POST"],
    body({ body }) {
      return {
        code: "00000",
        data: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
        msg: "一切ok",
      };
    },
  },

  // 更新角色分配的权限 - POST gtw/role/menuAdd
  {
    url: "gtw/role/menuAdd",
    method: ["POST"],
    body({ body }) {
      return {
        code: "00000",
        data: null,
        msg: "更新角色权限成功",
      };
    },
  },
]);

// 角色映射表数据
const roleMap: Record<string, any> = {
  2: {
    id: 2,
    name: "系统管理员",
    code: "ADMIN",
    status: 1,
    sort: 2,
    createTime: "2021-03-25 12:39:54",
    updateTime: null,
  },
  3: {
    id: 3,
    name: "访问游客",
    code: "GUEST",
    status: 1,
    sort: 3,
    createTime: "2021-05-26 15:49:05",
    updateTime: "2019-05-05 16:00:00",
  },
  4: {
    id: 4,
    name: "系统管理员1",
    code: "ADMIN1",
    status: 1,
    sort: 2,
    createTime: "2021-03-25 12:39:54",
    updateTime: null,
  },
  5: {
    id: 5,
    name: "系统管理员2",
    code: "ADMIN2",
    status: 1,
    sort: 2,
    createTime: "2021-03-25 12:39:54",
    updateTime: null,
  },

  6: {
    id: 6,
    name: "系统管理员3",
    code: "ADMIN3",
    status: 1,
    sort: 2,
    createTime: "2021-03-25 12:39:54",
    updateTime: null,
  },
  7: {
    id: 7,
    name: "系统管理员4",
    code: "ADMIN4",
    status: 1,
    sort: 2,
    createTime: "2021-03-25 12:39:54",
    updateTime: null,
  },
  8: {
    id: 8,
    name: "系统管理员5",
    code: "ADMIN5",
    status: 1,
    sort: 2,
    createTime: "2021-03-25 12:39:54",
    updateTime: null,
  },
  9: {
    id: 9,
    name: "系统管理员6",
    code: "ADMIN6",
    status: 1,
    sort: 2,
    createTime: "2021-03-25 12:39:54",
    updateTime: "2023-12-04 11:43:15",
  },
  10: {
    id: 10,
    name: "系统管理员7",
    code: "ADMIN7",
    status: 1,
    sort: 2,
    createTime: "2021-03-25 12:39:54",
    updateTime: null,
  },
  11: {
    id: 11,
    name: "系统管理员8",
    code: "ADMIN8",
    status: 1,
    sort: 2,
    createTime: "2021-03-25 12:39:54",
    updateTime: null,
  },
};
