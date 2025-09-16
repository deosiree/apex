import { defineMock } from "./base";

export default defineMock([
  // 获取组织列表
  {
    url: "gtw/org/list",
    method: ["POST"],
    body: {
      code: "00000",
      data: [
        {
          id: "1",
          name: "国网江苏省公司",
          category: "省公司",
          initials: "GWJSSGS",
          sort: 1,
          status: 1,
          remark: "",
          parentId: "0",
          children: [
            {
              id: "1-1",
              name: "南京运维班",
              category: "运维班",
              initials: "NJYWB",
              sort: 2,
              status: 1,
              remark: "",
              parentId: "1",
              children: [
                {
                  id: "1-1-1",
                  name: "伊和变电站",
                  category: "场站名称",
                  initials: "",
                  sort: 0,
                  status: 0,
                  remark: "",
                  parentId: "1-1",
                  children: [],
                },
                {
                  id: "1-1-2",
                  name: "测试站所",
                  category: "场站名称",
                  initials: "",
                  sort: 0,
                  status: 0,
                  remark: "",
                  parentId: "1-1",
                  children: [],
                },
              ],
            },
          ],
        },
        {
          id: "2",
          name: "国网内蒙古公司",
          category: "省公司",
          initials: "GWNMGGS",
          sort: 0,
          status: 1,
          remark: "",
          parentId: "0",
          children: [
            {
              id: "2-1",
              name: "锡盟运维班",
              category: "运维班",
              initials: "",
              sort: 0,
              status: 1,
              remark: "",
              parentId: "2",
              children: [],
            },
          ],
        },
      ],
      msg: "一切ok",
    },
  },

  // 获取组织选项（用于树形选择）
  {
    url: "gtw/org/options",
    method: ["GET"],
    body: {
      code: "00000",
      data: [
        {
          value: "1",
          label: "国网江苏省公司",
          children: [
            {
              value: "1-1",
              label: "南京运维班",
              children: [
                {
                  value: "1-1-1",
                  label: "伊和变电站",
                },
                {
                  value: "1-1-2",
                  label: "测试站所",
                },
              ],
            },
          ],
        },
        {
          value: "2",
          label: "国网内蒙古公司",
          children: [
            {
              value: "2-1",
              label: "锡盟运维班",
            },
          ],
        },
      ],
      msg: "一切ok",
    },
  },

  // 获取组织详情
  {
    url: "gtw/org/:id",
    method: ["GET"],
    body: ({ params }) => {
      return {
        code: "00000",
        data: orgMap[params.id],
        msg: "一切ok",
      };
    },
  },

  // 创建组织
  {
    url: "gtw/org/create",
    method: ["POST"],
    body({ body }) {
      return {
        code: "00000",
        data: null,
        msg: "新增组织" + body.name + "成功",
      };
    },
  },

  // 更新组织
  {
    url: "gtw/org/:id",
    method: ["PUT"],
    body({ body }) {
      return {
        code: "00000",
        data: null,
        msg: "修改组织" + body.name + "成功",
      };
    },
  },

  // 删除组织
  {
    url: "gtw/org/delete",
    method: ["DELETE"],
    body({ query }) {
      return {
        code: "00000",
        data: null,
        msg: "删除组织成功",
      };
    },
  },
]);

// 组织映射表数据
const orgMap: Record<string, any> = {
  "1": {
    id: "1",
    name: "国网江苏省公司",
    category: "省公司",
    initials: "GWJSSGS",
    sort: 1,
    status: 1,
    remark: "",
    parentId: "0",
  },
  "1-1": {
    id: "1-1",
    name: "南京运维班",
    category: "运维班",
    initials: "NJYWB",
    sort: 2,
    status: 1,
    remark: "",
    parentId: "1",
  },
  "1-1-1": {
    id: "1-1-1",
    name: "伊和变电站",
    category: "场站名称",
    initials: "",
    sort: 0,
    status: 0,
    remark: "",
    parentId: "1-1",
  },
  "1-1-2": {
    id: "1-1-2",
    name: "测试站所",
    category: "场站名称",
    initials: "",
    sort: 0,
    status: 0,
    remark: "",
    parentId: "1-1",
  },
  "2": {
    id: "2",
    name: "国网内蒙古公司",
    category: "省公司",
    initials: "GWNMGGS",
    sort: 0,
    status: 1,
    remark: "",
    parentId: "0",
  },
  "2-1": {
    id: "2-1",
    name: "锡盟运维班",
    category: "运维班",
    initials: "",
    sort: 0,
    status: 1,
    remark: "",
    parentId: "2",
  },
};
