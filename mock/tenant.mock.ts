import { defineMock } from "./base";

/**
 * 租户信息
 */
interface Tenant {
  id: string;
  tenantName: string;
  menuVersionNo: string;
  // 其他租户信息字段
  [key: string]: any;
}

// 初始化租户表数据
const tenantTable: Tenant[] = [
  {
    id: "1",
    tenantName: "平台租户",
    menuVersionNo: "版本1.0",
  },
  {
    id: "2",
    tenantName: "租户A",
    menuVersionNo: "版本1.0",
  },
  {
    id: "3",
    tenantName: "租户B",
    menuVersionNo: "版本2.0",
  },
];

// 当前租户ID（模拟，实际应该从登录信息获取）
const currentTenantId = "1";

// 简单的租户-项目绑定关系（tenantId -> productId[]）
const tenantProductMap: Record<string, number[]> = {
  "1": [1], // 平台租户默认拥有平台项目
  "2": [1, 3],
  "3": [1, 4],
};

export default defineMock([
  // 租户分页列表 - POST gtw/tenant/list
  {
    url: "gtw/tenant/list",
    method: ["POST"],
    body({ body }) {
      const { page = 1, pageSize = 20, keywords } = body || {};

      let list = tenantTable;
      if (keywords) {
        list = list.filter((t) => t.tenantName.includes(keywords));
      }

      const total = list.length;
      const start = (page - 1) * pageSize;
      const end = start + pageSize;
      const pageList = list.slice(start, end);

      return {
        code: "0",
        data: {
          list: pageList,
          total,
        },
        msg: "一切ok",
      };
    },
  },

  // 新增租户 - POST gtw/tenant/create
  {
    url: "gtw/tenant/create",
    method: ["POST"],
    body({ body }) {
      const { tenantName, menuVersionNo = "版本1.0", ...rest } = body || {};
      if (!tenantName) {
        return {
          code: "1",
          result: null,
          msg: "租户名称不能为空",
        };
      }
      const newId = String(tenantTable.length + 1);
      const tenant: Tenant = {
        id: newId,
        tenantName,
        menuVersionNo,
        ...rest,
      };
      tenantTable.push(tenant);

      return {
        code: "0",
        result: tenant,
        msg: "创建成功",
      };
    },
  },

  // 获取租户配置 - GET gtw/tenant/get
  {
    url: "gtw/tenant/get",
    method: ["GET"],
    body({ query }) {
      const tenantId = query?.id || currentTenantId;
      const tenant = tenantTable.find((t) => t.id === String(tenantId));

      return {
        code: "0",
        result: tenant || null,
        msg: "一切ok",
      };
    },
  },

  // 更新租户的菜单版本号 - POST gtw/tenant/update-menu-version
  {
    url: "gtw/tenant/update-menu-version",
    method: ["POST"],
    body({ body }) {
      const tenantId = body?.id || currentTenantId;
      const menuVersionNo = body?.menuVersionNo;

      if (!menuVersionNo) {
        return {
          code: "1",
          result: null,
          msg: "版本号不能为空",
        };
      }

      const tenant = tenantTable.find((t) => t.id === String(tenantId));
      if (!tenant) {
        return {
          code: "1",
          result: null,
          msg: "租户不存在",
        };
      }

      tenant.menuVersionNo = menuVersionNo;

      return {
        code: "0",
        result: tenant,
        msg: "更新成功",
      };
    },
  },

  // 获取当前租户的菜单版本号 - GET gtw/tenant/current-menu-version
  {
    url: "gtw/tenant/current-menu-version",
    method: ["GET"],
    body() {
      const tenant = tenantTable.find((t) => t.id === String(currentTenantId));

      return {
        code: "0",
        result: tenant?.menuVersionNo || "版本1.0",
        msg: "一切ok",
      };
    },
  },

  // 获取租户已绑定项目 - GET gtw/tenant/products
  {
    url: "gtw/tenant/products",
    method: ["GET"],
    body({ query }) {
      const tenantId = String(query?.id || currentTenantId);
      const productIds = tenantProductMap[tenantId] || [];
      return {
        code: "0",
        result: productIds,
        msg: "一切ok",
      };
    },
  },

  // 更新租户项目绑定 - POST gtw/tenant/update-projects
  {
    url: "gtw/tenant/update-projects",
    method: ["POST"],
    body({ body }) {
      const tenantId = String(body?.id || currentTenantId);
      const productIds = (body?.productIds || []) as number[];
      tenantProductMap[tenantId] = productIds;
      return {
        code: "0",
        result: true,
        msg: "更新租户项目绑定成功",
      };
    },
  },
]);
