import { defineMock } from "./base";

export default defineMock([
  {
    url: "role/list",
    method: ["POST"],
    body: {
      code: "200",
      result: {
        total: 10,
        list: [
          {
            roleId: 1,
            roleName: "管理员",
            description: "租户特权角色",
            createTime: "2025-07-04T11:41:14+08:00",
          },
          {
            roleId: 2,
            roleName: "审计员",
            description: "审计角色",
            createTime: "2025-07-04T11:41:14+08:00",
          },
          {
            roleId: 3,
            roleName: "操作员",
            description: "操作角色",
            createTime: "2025-07-04T11:41:14+08:00",
          },
        ],
      },
      message: "成功",
    },
  },

  {
    url: "roles/page",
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

  // 新增角色
  {
    url: "role/create",
    method: ["POST"],
    body({ body }) {
      return {
        code: "200",
        result: null,
        message: "新增角色" + body.roleName + "成功",
      };
    },
  },

  // 获取角色表单数据
  {
    url: "roles/:id/form",
    method: ["GET"],
    body: ({ params }) => {
      return {
        code: "00000",
        data: roleMap[params.id],
        msg: "一切ok",
      };
    },
  },
  // 修改角色
  {
    url: "role/update",
    method: ["POST"],
    body({ body }) {
      return {
        code: "200",
        result: null,
        msg: "修改角色" + body.roleName + "成功",
      };
    },
  },

  // 删除角色
  {
    url: "/role/delete",
    method: ["POST"],
    body({ params }) {
      return {
        code: "200",
        result: null,
        message: "删除角色成功",
      };
    },
  },
  // 获取角色拥有的菜单ID
  {
    url: "/role/menuIds",
    method: ["POST"],
    // eslint-disable-next-line no-empty-pattern
    body: ({}) => {
      return {
        code: "200",
        result: { data: [7, 2, 3, 5] },
        message: "ok",
      };
    },
  },
  // 保存角色菜单
  {
    url: "roles/:id/menus",
    method: ["PUT"],
    body: {
      code: "00000",
      result: null,
      msg: "一切ok",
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
