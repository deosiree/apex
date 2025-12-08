import request from "@/utils/request";

const Tenant_BASE_URL = process.env.NODE_ENV === "development" ? "gtw/tenant" : "gtw/tenant";
const TenantAPI = {
  /**
   * 获取租户分页列表
   *
   * @param queryParams 查询参数
   */
  getPage(queryParams: TenantPageQuery) {
    return request<any, PageResult<TenantPageVO[]>>({
      url: `${Tenant_BASE_URL}/list`,
      method: "post",
      data: queryParams,
    });
  },

  /**
   * 添加租户
   *
   * @param data 用户表单数据
   */
  create(data: TenantForm) {
    return request({
      url: `${Tenant_BASE_URL}/add`,
      method: "post",
      data,
    });
  },

  /**
   * 修改租户
   *
   * @param id 用户ID
   * @param data 用户表单数据
   */
  update(data: TenantForm) {
    return request({
      url: `${Tenant_BASE_URL}/update`,
      method: "post",
      data,
    });
  },

  /**
   * 批量删除租户，多个以英文逗号(,)分割
   *
   * @param ids 用户ID字符串，多个以英文逗号(,)分割
   */
  deleteByIds(ids: any) {
    return request({
      url: `${Tenant_BASE_URL}/delete`,
      method: "post",
      data: ids,
    });
  },
  //创建租户绑定信息
  createResourceBindInfo(data: any) {
    return request({
      url: `gtw/dbres/bind/create`,
      method: "post",
      data,
    });
  },
  //更新租户绑定信息
  updateResourceBindInfo(data: any) {
    return request({
      url: `gtw/dbres/bind/createOrUpdate`,
      method: "post",
      data,
    });
  },
  //获取租户的绑定信息
  getTenantBindInfo(data: any) {
    return request({
      url: `gtw/dbres/bind/list`,
      method: "post",
      data,
    });
  },
};

export default TenantAPI;

/**
 * 租户表单类型
 */
export interface TenantForm {
  id?: number;
  tenantName: string;
  productKey?: string;
  tenantType?: string;
  description?: string;
  contactName: string;
  contactPhone?: string;
  contactEmail?: string;
  resourceBase?: number;
  resourceTable?: number;
  enable?: number;
  tableId?: any;
  histableId?: any;
}

/**
 * 用户分页查询对象
 */
export interface TenantPageQuery extends PageQuery {
  /** 搜索关键字 */
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  createdAt?: string;
  tenantName?: string;
  keywords?: string;
  keyWord?: string;
}

export interface TenantPageVO extends PageQuery {
  id: number;
  createdAt: string | null;
  updatedAt: string | null;
  tenantName: string;
  description: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  resourceBase: number;
  resourceTable: number;
  enable: number;
}
