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

export default defineMock([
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
]);
