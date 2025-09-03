import request from "@/utils/request";

const ROLE_BASE_URL = process.env.NODE_ENV === "development" ? "gtw/role" : "gtw/role";
const RoleAPI = {
  /** 获取角色分页数据 */
  getPage(queryParams?: RolePageQuery) {
    return request<any, PageResult<RolePageVO[]>>({
      url: `${ROLE_BASE_URL}/list`,
      method: "post",
      data: queryParams,
    });
  },
  /**
   * 获取角色已经分配的菜单ID
   */
  getCheckedMenuIds(data: any) {
    return request<any, any>({
      url: `${ROLE_BASE_URL}/checkedMenuIds`,
      method: "post",
      data,
    });
  },

  /** 获取角色下拉数据源 */
  getOptions() {
    return request<any, any>({
      url: `${ROLE_BASE_URL}/options`,
      method: "get",
    });
  },
  /**
   * 获取角色的菜单ID集合
   *
   * @param roleId 角色ID
   * @returns 角色的菜单ID集合
   */
  getRoleMenuList(data: any) {
    // return request<any, string[]>({
    //   url: `${ROLE_BASE_URL}/${roleId}/menuIds`,
    //   method: "get",
    // });
    return request<any, any>({
      url: `${ROLE_BASE_URL}/menuList`,
      method: "post",
      data,
    });
  },

  /**
   * 分配菜单权限
   *
   * @param roleId 角色ID
   * @param data 菜单ID集合
   */
  updateRoleMenus(roleId: string, data: number[]) {
    return request({
      url: `${ROLE_BASE_URL}/${roleId}/menus`,
      method: "put",
      data,
    });
  },

  /**
   * 获取角色表单数据
   *
   * @param id 角色ID
   * @returns 角色表单数据
   */
  getFormData(id: string) {
    return request<any, RoleForm>({
      url: `${ROLE_BASE_URL}/${id}/form`,
      method: "get",
    });
  },

  /** 添加角色 */
  create(data: any) {
    return request({
      url: `${ROLE_BASE_URL}/add`,
      method: "post",
      data,
    });
  },

  /**
   * 更新角色
   *
   * @param id 角色ID
   * @param data 角色表单数据
   */
  update(data: any) {
    return request({
      url: `${ROLE_BASE_URL}/update`,
      method: "POST",
      data,
    });
  },
  /**
   * 更新角色分配的权限
   */
  updateRoleAuth(data: any) {
    return request({
      url: `${ROLE_BASE_URL}/menuAdd`,
      method: "POST",
      data,
    });
  },

  /**
   * 批量删除角色，多个以英文逗号(,)分割
   *
   * @param ids 角色ID字符串，多个以英文逗号(,)分割
   */
  deleteByIds(ids: any) {
    return request({
      url: `${ROLE_BASE_URL}/delete`,
      method: "post",
      data: ids,
    });
  },
};

export default RoleAPI;

/** 角色分页查询参数 */
export interface RolePageQuery extends PageQuery {
  /** 搜索关键字 */
  keywords?: string;
}

/** 角色分页对象 */
export interface RolePageVO {
  /** 角色ID */
  id?: string;
  /** 角色编码 */
  code?: string;
  /** 角色名称 */
  name?: string;
  /** 排序 */
  sort?: number;
  /** 角色状态 */
  status?: number;
  /** 创建时间 */
  createTime?: Date;
  /** 修改时间 */
  updateTime?: Date;
  roleId?: string;
  roleName?: string;
}

/** 角色表单对象 */
export interface RoleForm {
  /** 角色ID */
  id?: string;
  /** 角色编码 */
  code?: string;
  /** 数据权限 */
  dataScope?: number;
  roleName?: string;
  /** 角色名称 */
  name?: string;
  /** 排序 */
  sort?: number;
  /** 角色状态(1-正常；0-停用) */
  status?: number;
  description?: string;
  roleId?: string | number;
  menuIds: Array<string> | Array<number>;
}
