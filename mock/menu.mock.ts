import { defineMock } from "./base";

export default defineMock([
  {
    url: "menus/routes",
    method: ["GET"],
    body: {
      code: "00000",
      data: [
        {
          path: "/tenant",
          component: "Layout",
          name: "/tenant",
          meta: {
            title: "租户工具",
            icon: "menu",
            hidden: false,
            alwaysShow: false,
            params: null,
          },
          children: [
            {
              path: "tenant",
              component: "tenant/index",
              name: "tenant",
              meta: {
                title: "租户管理",
                icon: "menu",
                hidden: false,
                keepAlive: true,
                alwaysShow: false,
                params: null,
              },
            },
          ],
        },
        {
          path: "/system",
          component: "Layout",
          redirect: "/system/user",
          name: "/system",
          meta: {
            title: "系统管理",
            icon: "system",
            hidden: false,
            alwaysShow: false,
            params: null,
          },
          children: [
            {
              path: "user",
              component: "system/user/index",
              name: "User",
              meta: {
                title: "用户管理",
                icon: "el-icon-User",
                hidden: false,
                keepAlive: true,
                alwaysShow: false,
                params: null,
              },
            },
            {
              path: "role",
              component: "system/role/index",
              name: "Role",
              meta: {
                title: "角色管理",
                icon: "role",
                hidden: false,
                keepAlive: true,
                alwaysShow: false,
                params: null,
              },
            },
            {
              path: "organization",
              component: "system/organization/index",
              name: "Organization",
              meta: {
                title: "组织管理",
                icon: "role",
                hidden: false,
                keepAlive: true,
                alwaysShow: false,
                params: null,
              },
            },
            {
              path: "menu",
              component: "system/menu/index",
              name: "SysMenu",
              meta: {
                title: "菜单管理",
                icon: "menu",
                hidden: false,
                keepAlive: true,
                alwaysShow: false,
                params: null,
              },
            },

            {
              path: "config",
              component: "system/config/index",
              name: "Config",
              meta: {
                title: "安全配置",
                icon: "setting",
                hidden: false,
                keepAlive: true,
                alwaysShow: false,
                params: null,
              },
            },
          ],
        },
        {
          path: "/deviceManage",
          component: "Layout",
          redirect: "/product",
          name: "/product",
          meta: {
            title: "设备管理",
            icon: "system",
            hidden: false,
            alwaysShow: false,
            params: null,
          },
          children: [
            {
              path: "device",
              component: "deviceManage/allDevice/index",
              name: "device",
              meta: {
                title: "设备列表",
                icon: "el-icon-DataAnalysis",
                hidden: false,
                keepAlive: true,
                alwaysShow: false,
                params: null,
              },
            },
            {
              path: "product",
              component: "deviceManage/productManage/index",
              name: "productManage",
              meta: {
                title: "产品列表",
                icon: "el-icon-VideoCamera",
                hidden: false,
                keepAlive: true,
                alwaysShow: false,
                params: null,
              },
            },
          ],
        },
      ],
      msg: "一切ok",
    },
  },

  // 获取菜单树形表格列表
  {
    url: "menus",
    method: ["GET"],
    body: {
      code: "200",
      result: [
        {
          id: 1,
          parentId: 0,
          name: "安全管理",
          type: "CATALOG",
          routeName: "",
          routePath: "/system",
          component: "Layout",
          sort: 1,
          visible: 1,
          icon: "system",
          redirect: "/system/user",
          perm: null,
          children: [
            {
              id: 2,
              parentId: 1,
              name: "用户管理",
              type: "MENU",
              routeName: "User",
              routePath: "user",
              component: "system/user/index",
              sort: 1,
              visible: 1,
              icon: "el-icon-User",
              redirect: null,
              perm: null,
              children: [
                {
                  id: 105,
                  parentId: 2,
                  name: "用户查询",
                  type: "BUTTON",
                  routeName: null,
                  routePath: "",
                  component: null,
                  sort: 0,
                  visible: 1,
                  icon: "",
                  redirect: null,
                  perm: "sys:user:query",
                  children: [],
                },
                {
                  id: 31,
                  parentId: 2,
                  name: "用户新增",
                  type: "BUTTON",
                  routeName: null,
                  routePath: "",
                  component: null,
                  sort: 1,
                  visible: 1,
                  icon: "",
                  redirect: "",
                  perm: "sys:user:add",
                  children: [],
                },
                {
                  id: 32,
                  parentId: 2,
                  name: "用户编辑",
                  type: "BUTTON",
                  routeName: null,
                  routePath: "",
                  component: null,
                  sort: 2,
                  visible: 1,
                  icon: "",
                  redirect: "",
                  perm: "sys:user:edit",
                  children: [],
                },
                {
                  id: 33,
                  parentId: 2,
                  name: "用户删除",
                  type: "BUTTON",
                  routeName: null,
                  routePath: "",
                  component: null,
                  sort: 3,
                  visible: 1,
                  icon: "",
                  redirect: "",
                  perm: "sys:user:delete",
                  children: [],
                },
                {
                  id: 88,
                  parentId: 2,
                  name: "重置密码",
                  type: "BUTTON",
                  routeName: null,
                  routePath: "",
                  component: null,
                  sort: 4,
                  visible: 1,
                  icon: "",
                  redirect: null,
                  perm: "sys:user:password:reset",
                  children: [],
                },
                {
                  id: 106,
                  parentId: 2,
                  name: "用户导入",
                  type: "BUTTON",
                  routeName: null,
                  routePath: "",
                  component: null,
                  sort: 5,
                  visible: 1,
                  icon: "",
                  redirect: null,
                  perm: "sys:user:import",
                  children: [],
                },
                {
                  id: 107,
                  parentId: 2,
                  name: "用户导出",
                  type: "BUTTON",
                  routeName: null,
                  routePath: "",
                  component: null,
                  sort: 6,
                  visible: 1,
                  icon: "",
                  redirect: null,
                  perm: "sys:user:export",
                  children: [],
                },
              ],
            },
            {
              id: 3,
              parentId: 1,
              name: "角色管理",
              type: "MENU",
              routeName: "Role",
              routePath: "role",
              component: "system/role/index",
              sort: 2,
              visible: 1,
              icon: "role",
              redirect: null,
              perm: null,
              children: [
                {
                  id: 70,
                  parentId: 3,
                  name: "角色新增",
                  type: "BUTTON",
                  routeName: null,
                  routePath: "",
                  component: null,
                  sort: 1,
                  visible: 1,
                  icon: "",
                  redirect: null,
                  perm: "sys:role:add",
                  children: [],
                },
                {
                  id: 71,
                  parentId: 3,
                  name: "角色编辑",
                  type: "BUTTON",
                  routeName: null,
                  routePath: "",
                  component: null,
                  sort: 2,
                  visible: 1,
                  icon: "",
                  redirect: null,
                  perm: "sys:role:edit",
                  children: [],
                },
                {
                  id: 72,
                  parentId: 3,
                  name: "角色删除",
                  type: "BUTTON",
                  routeName: null,
                  routePath: "",
                  component: null,
                  sort: 3,
                  visible: 1,
                  icon: "",
                  redirect: null,
                  perm: "sys:role:delete",
                  children: [],
                },
              ],
            },
            {
              id: 4,
              parentId: 1,
              name: "菜单管理",
              type: "MENU",
              routeName: "Menu",
              routePath: "menu",
              component: "system/menu/index",
              sort: 3,
              visible: 1,
              icon: "menu",
              redirect: null,
              perm: null,
              children: [
                {
                  id: 73,
                  parentId: 4,
                  name: "菜单新增",
                  type: "BUTTON",
                  routeName: null,
                  routePath: "",
                  component: null,
                  sort: 1,
                  visible: 1,
                  icon: "",
                  redirect: null,
                  perm: "sys:menu:add",
                  children: [],
                },
                {
                  id: 74,
                  parentId: 4,
                  name: "菜单编辑",
                  type: "BUTTON",
                  routeName: null,
                  routePath: "",
                  component: null,
                  sort: 3,
                  visible: 1,
                  icon: "",
                  redirect: null,
                  perm: "sys:menu:edit",
                  children: [],
                },
                {
                  id: 75,
                  parentId: 4,
                  name: "菜单删除",
                  type: "BUTTON",
                  routeName: null,
                  routePath: "",
                  component: null,
                  sort: 3,
                  visible: 1,
                  icon: "",
                  redirect: null,
                  perm: "sys:menu:delete",
                  children: [],
                },
              ],
            },
          ],
        },
      ],
      message: "一切ok",
    },
  },

  // 获取菜单树形下拉列表
  {
    url: "menus/options",
    method: ["GET"],
    body: {
      code: "00000",
      result: [
        {
          value: "1",
          label: "系统管理",
          children: [
            {
              value: "2",
              label: "用户管理",
              children: [
                {
                  value: "105",
                  label: "用户查询",
                },
                {
                  value: "31",
                  label: "用户新增",
                },
                {
                  value: "32",
                  label: "用户编辑",
                },
                {
                  value: "33",
                  label: "用户删除",
                },
                {
                  value: "88",
                  label: "重置密码",
                },
                {
                  value: "106",
                  label: "用户导入",
                },
                {
                  value: "107",
                  label: "用户导出",
                },
              ],
            },
            {
              value: "3",
              label: "角色管理",
              children: [
                {
                  value: "139",
                  label: "角色查询",
                },
                {
                  value: "70",
                  label: "角色新增",
                },
                {
                  value: "71",
                  label: "角色编辑",
                },
                {
                  value: "72",
                  label: "角色删除",
                },
              ],
            },
            {
              value: "4",
              label: "菜单管理",
              children: [
                {
                  value: "73",
                  label: "菜单新增",
                },
                {
                  value: "140",
                  label: "菜单查询",
                },
                {
                  value: "75",
                  label: "菜单删除",
                },
                {
                  value: "74",
                  label: "菜单编辑",
                },
              ],
            },
            {
              value: "5",
              label: "部门管理",
              children: [
                {
                  value: "76",
                  label: "部门新增",
                },
                {
                  value: "141",
                  label: "部门查询",
                },
                {
                  value: "77",
                  label: "部门编辑",
                },
                {
                  value: "78",
                  label: "部门删除",
                },
              ],
            },
            {
              value: "6",
              label: "字典管理",
              children: [
                {
                  value: "79",
                  label: "字典新增",
                },
                {
                  value: "142",
                  label: "字典查询",
                },
                {
                  value: "81",
                  label: "字典编辑",
                },
                {
                  value: "84",
                  label: "字典删除",
                },
              ],
            },
            {
              value: "117",
              label: "系统日志",
            },
            {
              value: "135",
              label: "字典项",
              children: [
                {
                  value: "143",
                  label: "字典项查询",
                },
                {
                  value: "136",
                  label: "字典项新增",
                },
                {
                  value: "137",
                  label: "字典项编辑",
                },
                {
                  value: "138",
                  label: "字典项删除",
                },
              ],
            },
            {
              value: "120",
              label: "系统配置",
              children: [
                {
                  value: "121",
                  label: "系统配置查询",
                },
                {
                  value: "122",
                  label: "系统配置新增",
                },
                {
                  value: "123",
                  label: "系统配置修改",
                },
                {
                  value: "124",
                  label: "系统配置删除",
                },
                {
                  value: "125",
                  label: "系统配置刷新",
                },
              ],
            },
            {
              value: "126",
              label: "通知公告",
              children: [
                {
                  value: "127",
                  label: "通知查询",
                },
                {
                  value: "128",
                  label: "通知新增",
                },
                {
                  value: "129",
                  label: "通知编辑",
                },
                {
                  value: "130",
                  label: "通知删除",
                },
                {
                  value: "133",
                  label: "通知发布",
                },
                {
                  value: "134",
                  label: "通知撤回",
                },
              ],
            },
          ],
        },
        {
          value: "118",
          label: "系统工具",
          children: [
            {
              value: "119",
              label: "代码生成",
            },
          ],
        },
        {
          value: "40",
          label: "接口文档",
          children: [
            {
              value: "41",
              label: "Apifox",
            },
          ],
        },
        {
          value: "26",
          label: "平台文档",
          children: [
            {
              value: "102",
              label: "document",
            },
            {
              value: "30",
              label: "平台文档(外链)",
            },
          ],
        },
        {
          value: "20",
          label: "多级菜单",
          children: [
            {
              value: "21",
              label: "菜单一级",
              children: [
                {
                  value: "22",
                  label: "菜单二级",
                  children: [
                    {
                      value: "23",
                      label: "菜单三级-1",
                    },
                    {
                      value: "24",
                      label: "菜单三级-2",
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          value: "36",
          label: "组件封装",
          children: [
            {
              value: "108",
              label: "增删改查",
            },
            {
              value: "109",
              label: "列表选择器",
            },
            {
              value: "37",
              label: "富文本编辑器",
            },
            {
              value: "38",
              label: "图片上传",
            },
            {
              value: "39",
              label: "图标选择器",
            },
            {
              value: "95",
              label: "字典组件",
            },
          ],
        },
        {
          value: "110",
          label: "路由参数",
          children: [
            {
              value: "111",
              label: "参数(type=1)",
            },
            {
              value: "112",
              label: "参数(type=2)",
            },
          ],
        },
        {
          value: "89",
          label: "功能演示",
          children: [
            {
              value: "97",
              label: "Icons",
            },
            {
              value: "90",
              label: "Websocket",
            },
            {
              value: "91",
              label: "敬请期待...",
            },
          ],
        },
      ],

      msg: "一切ok",
    },
  },

  // 新增菜单
  {
    url: "menus",
    method: ["POST"],
    body({ body }) {
      return {
        code: "00000",
        data: null,
        msg: "新增菜单" + body.name + "成功",
      };
    },
  },

  // 获取菜单表单数据
  {
    url: "menus/:id/form",
    method: ["GET"],
    body: ({ params }) => {
      return {
        code: "00000",
        data: menuMap[params.id],
        msg: "一切ok",
      };
    },
  },

  // 修改菜单
  {
    url: "menus/:id",
    method: ["PUT"],
    body({ body }) {
      return {
        code: "00000",
        data: null,
        msg: "修改菜单" + body.name + "成功",
      };
    },
  },

  // 删除菜单
  {
    url: "menus/:id",
    method: ["DELETE"],
    body({ params }) {
      return {
        code: "00000",
        data: null,
        msg: "删除菜单" + params.id + "成功",
      };
    },
  },
]);

// 菜单映射表数据
const menuMap: Record<string, any> = {
  1: {
    id: 1,
    parentId: 0,
    name: "系统管理",
    type: "CATALOG",
    routeName: "",
    routePath: "/system",
    component: "Layout",
    perm: null,
    visible: 1,
    sort: 1,
    icon: "system",
    redirect: "/system/user",
    keepAlive: null,
    alwaysShow: null,
    params: null,
  },
  2: {
    id: 2,
    parentId: 1,
    name: "用户管理",
    type: "MENU",
    routeName: "User",
    routePath: "user",
    component: "system/user/index",
    perm: null,
    visible: 1,
    sort: 1,
    icon: "user",
    redirect: null,
    keepAlive: 1,
    alwaysShow: null,
  },
  3: {
    id: 3,
    parentId: 1,
    name: "角色管理",
    type: "MENU",
    routeName: "Role",
    routePath: "role",
    component: "system/role/index",
    perm: null,
    visible: 1,
    sort: 2,
    icon: "role",
    redirect: null,
    keepAlive: 1,
    alwaysShow: null,
  },
  4: {
    id: 4,
    parentId: 1,
    name: "菜单管理",
    type: "MENU",
    routeName: "Menu",
    routePath: "menu",
    component: "system/menu/index",
    perm: null,
    visible: 1,
    sort: 3,
    icon: "menu",
    redirect: null,
    keepAlive: 1,
    alwaysShow: null,
  },
  5: {
    id: 5,
    parentId: 1,
    name: "部门管理",
    type: "MENU",
    routeName: "Dept",
    routePath: "dept",
    component: "system/dept/index",
    perm: null,
    visible: 1,
    sort: 4,
    icon: "tree",
    redirect: null,
    keepAlive: 1,
    alwaysShow: null,
  },
  6: {
    id: 6,
    parentId: 1,
    name: "字典管理",
    type: "MENU",
    routeName: "Dict",
    routePath: "dict",
    component: "system/dict/index",
    perm: null,
    visible: 1,
    sort: 5,
    icon: "dict",
    redirect: null,
    keepAlive: 1,
    alwaysShow: null,
  },
};
