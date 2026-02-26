import request from "@/utils/request";

// 租户表基础URL
const TENANT_BASE_URL = process.env.NODE_ENV === "development" ? "gtw/tenant" : "gtw/tenant";

/**
 * 通用租户实体（包含菜单版本号等扩展字段）
 */
export interface Tenant {
  /** 主键ID */
  id?: number | string;
  /** 租户名称 */
  tenantName: string;
  /** 全局菜单版本号（如 "版本1.0"） */
  menuVersionNo?: string;
  /** 其他租户信息字段 */
  [key: string]: any;
}

/** 租户分页查询参数 */
export interface TenantPageQuery extends PageQuery {
  contactName?: string;
  tenantName?: string;
  contactEmail?: string;
  contactPhone?: string;
}

/** 租户分页对象 */
export interface TenantPageVO {
  id?: number;
  tenantName?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  tenantType?: string;
  enable?: number;
  createdAt?: string;
  [key: string]: any;
}

/** 租户表单对象 */
export interface TenantForm {
  id?: number;
  tenantName: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  enable?: number;
  tableId?: string;
  tenantType?: string;
  // 保留扩展字段（如菜单版本、备注等）
  [key: string]: any;
}

const TenantAPI = {
  /** 获取租户分页数据 */
  getPage(queryParams: TenantPageQuery) {
    return request<any, PageResult<TenantPageVO[]>>({
      url: `${TENANT_BASE_URL}/list`,
      method: "post",
      data: queryParams,
    });
  },

  /** 新增租户 */
  create(data: TenantForm) {
    return request({
      url: `${TENANT_BASE_URL}/add`,
      method: "post",
      data,
    });
  },

  /** 更新租户 */
  update(data: TenantForm) {
    return request({
      url: `${TENANT_BASE_URL}/update`,
      method: "post",
      data,
    });
  },

  /** 批量删除租户 */
  deleteByIds(payload: { ids: number[] }) {
    return request({
      url: `${TENANT_BASE_URL}/delete`,
      method: "post",
      data: payload,
    });
  },

  /**
   * 获取租户配置（包括 menuVersionNo 等）
   * @param tenantId 租户ID
   * @returns 租户信息
   */
  getTenantConfig(tenantId: string | number) {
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
  updateTenantMenuVersion(tenantId: string | number, version: string) {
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
