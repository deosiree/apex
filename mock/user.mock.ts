import { defineMock } from "./base";

export default defineMock([
  // 获取用户分页列表 - POST gtw/user/list
  {
    url: "gtw/user/list",
    method: ["POST"],
    body({ body }) {
      const { page = 1, pageSize = 20, keywords, status, deptId } = body || {};

      // 模拟用户数据
      let userList = [
        {
          id: "1",
          userId: "1",
          userName: "admin",
          nickname: "系统管理员",
          mobile: "13800138000",
          gender: 1,
          avatar: "https://foruda.gitee.com/images/1723603502796844527/03cdca2a_716974.gif",
          email: "admin@example.com",
          status: 1,
          deptName: "技术部",
          roleName: "系统管理员",
          roleId: 1,
          createTime: "2025-01-01T00:00:00+08:00",
        },
        {
          id: "2",
          userId: "2",
          userName: "auditor",
          nickname: "系统审计员",
          mobile: "13800138001",
          gender: 1,
          avatar: "https://foruda.gitee.com/images/1723603502796844527/03cdca2a_716974.gif",
          email: "auditor@example.com",
          status: 1,
          deptName: "审计部",
          roleName: "系统审计员",
          roleId: 2,
          createTime: "2025-01-02T00:00:00+08:00",
        },
        {
          id: "3",
          userId: "3",
          userName: "operator",
          nickname: "系统运维员",
          mobile: "13800138002",
          gender: 1,
          avatar: "https://foruda.gitee.com/images/1723603502796844527/03cdca2a_716974.gif",
          email: "operator@example.com",
          status: 1,
          deptName: "运维部",
          roleName: "系统运维员",
          roleId: 3,
          createTime: "2025-01-03T00:00:00+08:00",
        },
        {
          id: "4",
          userId: "4",
          userName: "developer",
          nickname: "系统开发员",
          mobile: "13800138003",
          gender: 1,
          avatar: "https://foruda.gitee.com/images/1723603502796844527/03cdca2a_716974.gif",
          email: "developer@example.com",
          status: 1,
          deptName: "开发部",
          roleName: "系统开发员",
          roleId: 4,
          createTime: "2025-01-04T00:00:00+08:00",
        },
        {
          id: "5",
          userId: "5",
          userName: "user",
          nickname: "普通用户",
          mobile: "13800138004",
          gender: 1,
          avatar: "https://foruda.gitee.com/images/1723603502796844527/03cdca2a_716974.gif",
          email: "user@example.com",
          status: 1,
          deptName: "业务部",
          roleName: "普通用户",
          roleId: 5,
          createTime: "2025-01-05T00:00:00+08:00",
        },
      ];

      // 根据关键词过滤
      if (keywords) {
        const keyword = keywords.toLowerCase();
        userList = userList.filter(
          (user) =>
            user.userName?.toLowerCase().includes(keyword) ||
            user.nickname?.toLowerCase().includes(keyword) ||
            user.mobile?.includes(keyword) ||
            user.email?.toLowerCase().includes(keyword)
        );
      }

      // 根据状态过滤
      if (status !== undefined && status !== null) {
        userList = userList.filter((user) => user.status === status);
      }

      // 根据部门ID过滤
      if (deptId) {
        userList = userList.filter((user) => user.deptName === deptId);
      }

      // 分页处理
      const total = userList.length;
      const start = (page - 1) * pageSize;
      const end = start + pageSize;
      const paginatedList = userList.slice(start, end);

      return {
        code: "200",
        result: paginatedList,
        totalCount: total,
        message: "成功",
      };
    },
  },

  {
    url: "user/me",
    method: ["GET"],
    body: {
      code: "200",
      result: {
        userId: 2,
        username: "admin",
        nickname: "系统管理员",
        avatar: "https://foruda.gitee.com/images/1723603502796844527/03cdca2a_716974.gif",
        roles: ["ADMIN"],
        perms: [
          "sys:user:query",
          "sys:user:add",
          "sys:user:edit",
          "sys:user:delete",
          "sys:user:import",
          "sys:user:export",
          "sys:user:reset-password",

          "sys:role:query",
          "sys:role:add",
          "sys:role:edit",
          "sys:role:delete",

          "sys:dept:query",
          "sys:dept:add",
          "sys:dept:edit",
          "sys:dept:delete",

          "sys:menu:query",
          "sys:menu:add",
          "sys:menu:edit",
          "sys:menu:delete",

          "sys:dict:query",
          "sys:dict:add",
          "sys:dict:edit",
          "sys:dict:delete",
          "sys:dict:delete",

          "sys:dict-item:query",
          "sys:dict-item:add",
          "sys:dict-item:edit",
          "sys:dict-item:delete",

          "sys:notice:query",
          "sys:notice:add",
          "sys:notice:edit",
          "sys:notice:delete",
          "sys:notice:revoke",
          "sys:notice:publish",

          "sys:config:query",
          "sys:config:add",
          "sys:config:update",
          "sys:config:delete",
          "sys:config:refresh",
        ],
      },
      msg: "一切ok",
    },
  },

  {
    url: "users/page",
    method: ["GET"],
    body: {
      code: "00000",
      data: {
        list: [
          {
            id: 2,
            username: "admin",
            nickname: "系统管理员",
            mobile: "17621210366",
            gender: 1,
            avatar: "https://foruda.gitee.com/images/1723603502796844527/03cdca2a_716974.gif",
            email: "",
            status: 1,
            deptId: 1,
            roleIds: [2],
          },
          {
            id: 3,
            username: "test",
            nickname: "测试小用户",
            mobile: "17621210366",
            gender: 1,
            avatar: "https://foruda.gitee.com/images/1723603502796844527/03cdca2a_716974.gif",
            email: "youlaitech@163.com",
            status: 1,
            deptId: 3,
            roleIds: [3],
          },
        ],
        total: 2,
      },
      msg: "一切ok",
    },
  },

  // 新增用户
  {
    url: "users",
    method: ["POST"],
    body({ body }) {
      return {
        code: "00000",
        data: null,
        msg: "新增用户" + body.nickname + "成功",
      };
    },
  },

  // 获取用户表单数据
  {
    url: "users/:userId/form",
    method: ["GET"],
    body: ({ params }) => {
      return {
        code: "00000",
        data: userMap[params.userId],
        msg: "一切ok",
      };
    },
  },
  // 修改用户
  {
    url: "users/:userId",
    method: ["PUT"],
    body({ body }) {
      return {
        code: "00000",
        data: null,
        msg: "修改用户" + body.nickname + "成功",
      };
    },
  },

  // 删除用户
  {
    url: "users/:userId",
    method: ["DELETE"],
    body({ params }) {
      return {
        code: "00000",
        data: null,
        msg: "删除用户" + params.id + "成功",
      };
    },
  },

  // 重置密码
  {
    url: "users/:userId/password/reset",
    method: ["PUT"],
    body({ query }) {
      return {
        code: "00000",
        data: null,
        msg: "重置密码成功，新密码为：" + query.password,
      };
    },
  },

  // 导出Excel
  {
    url: "users/_export",
    method: ["GET"],
    headers: {
      "Content-Disposition": "attachment; filename=%E7%94%A8%E6%88%B7%E5%88%97%E8%A1%A8.xlsx",
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  },

  {
    url: "users/profile",
    method: ["GET"],
    body: {
      code: "00000",
      data: {
        id: 2,
        username: "admin",
        nickname: "系统管理员",
        avatar: "https://foruda.gitee.com/images/1723603502796844527/03cdca2a_716974.gif",
        gender: 1,
        mobile: "17621210366",
        email: null,
        deptName: "有来技术",
        roleNames: "系统管理员",
        createTime: "2019-10-10",
      },
    },
  },

  {
    url: "users/profile",
    method: ["PUT"],
    body() {
      return {
        code: "00000",
        data: null,
        msg: "修改个人信息成功",
      };
    },
  },

  {
    url: "users/password",
    method: ["PUT"],
    body() {
      return {
        code: "00000",
        data: null,
        msg: "修改密码成功",
      };
    },
  },

  // 用户详情 - POST gtw/user/detail
  {
    url: "gtw/user/detail",
    method: ["POST", "GET"],
    body({ body, query }) {
      const userId = body?.userId || query?.userId || "1";
      const user = userMap[userId] || userMap["2"];
      return {
        code: "200",
        result: user,
        message: "成功",
      };
    },
  },

  // 用户注册 - POST gtw/user/register
  {
    url: "gtw/user/register",
    method: ["POST"],
    body({ body }) {
      return {
        code: "200",
        result: null,
        message: "注册成功",
      };
    },
  },

  // 更新用户 - POST gtw/user/update
  {
    url: "gtw/user/update",
    method: ["POST"],
    body({ body }) {
      return {
        code: "200",
        result: null,
        message: "更新成功",
      };
    },
  },

  // 锁定用户 - POST gtw/user/lock
  {
    url: "gtw/user/lock",
    method: ["POST"],
    body({ body }) {
      return {
        code: "200",
        result: null,
        message: "锁定成功",
      };
    },
  },

  // 解锁用户 - POST gtw/user/unlock
  {
    url: "gtw/user/unlock",
    method: ["POST"],
    body({ body }) {
      return {
        code: "200",
        result: null,
        message: "解锁成功",
      };
    },
  },

  // 重置密码 - POST gtw/user/pwdReset
  {
    url: "gtw/user/pwdReset",
    method: ["POST"],
    body({ body }) {
      return {
        code: "200",
        result: null,
        message: "重置密码成功",
      };
    },
  },

  // 删除用户 - POST gtw/user/delete
  {
    url: "gtw/user/delete",
    method: ["POST"],
    body({ body }) {
      return {
        code: "200",
        result: null,
        message: "删除成功",
      };
    },
  },

  // 获取用户下拉选项 - GET gtw/user/options
  {
    url: "gtw/user/options",
    method: ["GET"],
    body: {
      code: "200",
      result: [
        { value: "1", label: "系统管理员" },
        { value: "2", label: "系统审计员" },
        { value: "3", label: "系统运维员" },
        { value: "4", label: "系统开发员" },
        { value: "5", label: "普通用户" },
      ],
      message: "成功",
    },
  },
]);

// 用户映射表数据
const userMap: Record<string, any> = {
  2: {
    id: 2,
    username: "admin",
    nickname: "系统管理员",
    mobile: "17621210366",
    gender: 1,
    avatar: "https://foruda.gitee.com/images/1723603502796844527/03cdca2a_716974.gif",
    email: "",
    status: 1,
    deptId: 1,
    roleIds: [2],
  },
  3: {
    id: 3,
    username: "test",
    nickname: "测试小用户",
    mobile: "17621210366",
    gender: 1,
    avatar: "https://foruda.gitee.com/images/1723603502796844527/03cdca2a_716974.gif",
    email: "youlaitech@163.com",
    status: 1,
    deptId: 3,
    roleIds: [3],
  },
};
