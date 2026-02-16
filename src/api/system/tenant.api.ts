import request from "@/utils/request";

// 租户表基础URL
const TENANT_BASE_URL = process.env.NODE_ENV === "development" ? "gtw/tenant" : "gtw/tenant";

/**
 * 租户信息
 */
export interface Tenant {
  /** 主键ID */
  id?: string;
  /** 租户名称 */
  tenantName: string;
  /** 全局菜单版本号（如 "版本1.0"） */
  menuVersionNo: string;
  /** 其他租户信息字段 */
  [key: string]: any;
}

const TenantAPI = {
  /**
   * 获取租户配置（包括 menuVersionNo）
   * @param tenantId 租户ID
   * @returns 租户信息
   */
  getTenantConfig(tenantId: string) {
    return request<any, Tenant>({
      url: `${TENANT_BASE_URL}/get`,
      method: "get",
      params: { id: tenantId },
    });
  },

  /**
   * 更新租户的菜单版本号
   * @param tenantId 租户ID
   * @param version 版本号
   * @returns 请求结果
   */
  updateTenantMenuVersion(tenantId: string, version: string) {
    return request({
      url: `${TENANT_BASE_URL}/update-menu-version`,
      method: "post",
      data: { id: tenantId, menuVersionNo: version },
    });
  },

  /**
   * 获取当前租户的菜单版本号
   * @returns 版本号
   */
  getCurrentTenantMenuVersion() {
    return request<any, string>({
      url: `${TENANT_BASE_URL}/current-menu-version`,
      method: "get",
    });
  },
};

export default TenantAPI;
export type { Tenant };
