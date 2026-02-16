import request from "@/utils/request";
// 菜单基础URL
const MENU_BASE_URL = process.env.NODE_ENV === "development" ? "gtw/menu" : "gtw/menu";

const MenuAPI = {
  /**
   * 获取当前用户的路由列表
   * <p/>
   * 无需传入角色，后端解析token获取角色自行判断是否拥有路由的权限
   *
   * @returns 路由列表
   */
  getRoutes(data: any) {
    return request<any, any>({
      url: `${MENU_BASE_URL}/list`,
      method: "post",
      data,
    });
  },

  /**
   * 获取菜单树形列表
   *
   * @param queryParams 查询参数
   * @returns 菜单树形列表
   */
  getList(queryParams: MenuQuery) {
    return request<any, MenuVO[]>({
      url: `${MENU_BASE_URL}`,
      method: "get",
      params: queryParams,
    });
  },

  /**
   * 获取菜单下拉数据源
   *
   * @returns 菜单下拉数据源
   */
  getOptions(data: any) {
    return request<any, any>({
      url: `${MENU_BASE_URL}/list`,
      method: "post",
      data,
    });
  },

  /**
   * 获取菜单表单数据
   *
   * @param id 菜单ID
   */
  getFormData(id: string) {
    return request<any, MenuForm>({
      url: `${MENU_BASE_URL}/${id}/form`,
      method: "get",
    });
  },

  /**
   * 添加菜单
   *
   * @param data 菜单表单数据
   * @returns 请求结果
   */
  create(data: any) {
    return request({
      url: `${MENU_BASE_URL}/add`,
      method: "post",
      data,
    });
  },

  /**
   * 修改菜单
   *
   * @param id 菜单ID
   * @param data 菜单表单数据
   * @returns 请求结果
   */
  update(data: any) {
    return request({
      url: `${MENU_BASE_URL}/update`,
      method: "post",
      data,
    });
  },

  /**
   * 删除菜单
   *
   * @param id 菜单ID
   * @returns 请求结果
   */
  deleteById(data: any) {
    return request({
      url: `${MENU_BASE_URL}/delete`,
      method: "post",
      data,
    });
  },

  /**
   * 导入菜单
   */
  menuImport(data: any) {
    return request({
      url: `${MENU_BASE_URL}/import`,
      method: "post",
      data,
    });
  },
  /**
   * 导出菜单
   */
  menuExport(data: any) {
    return request({
      url: `${MENU_BASE_URL}/export`,
      method: "post",
      data,
      responseType: "blob",
    });
  },
  /**
   * 菜单模板下载
   */
  menuTemplateDownload() {
    return request({
      url: `${MENU_BASE_URL}/template/download`,
      method: "post",
      responseType: "blob",
    });
  },
};

export default MenuAPI;

import type { MenuTypeEnum } from "@/enums/system/menu.enum";

/** 菜单查询参数 */
export interface MenuQuery {
  /** 搜索关键字 */
  keywords?: string;
  /** 菜单类型集合：0-目录 1-菜单 2-按钮 */
  types?: number[] | string;
}

/** 菜单视图对象 */
export interface MenuVO {
  /** 子菜单 */
  children?: MenuVO[];
  /** 组件路径 */
  component?: string;
  /** ICON */
  icon?: string;
  /** 菜单ID */
  id?: string;
  /** 菜单名称 */
  name?: string;
  /** 菜单名称（兼容字段，与 name 同义） */
  menuName?: string;
  /** 父菜单ID */
  parentId?: string;
  /** 权限标识/接口URL，格式如 system/user/add */
  perm?: string;
  /** 备注（当前选中的版本号） */
  remark?: string;
  /** 跳转路径 */
  redirect?: string;
  /** 路由名称 */
  routeName?: string;
  /** 路由相对路径 */
  routePath?: string;
  /** 菜单排序(数字越小排名越靠前) */
  sort?: number;
  /** 菜单 */
  type?: MenuTypeEnum;
  /** 菜单是否可见(1:显示;0:隐藏) */
  visible?: number;
}

/** 菜单表单对象 */
export interface MenuForm {
  /** 菜单ID */
  id?: string;
  /** 父菜单ID */
  parentId?: string;
  /** 菜单名称 */
  name?: string;
  /** 菜单是否可见(1-是 0-否) */
  visible: number;
  /** ICON */
  icon?: string;
  /** 排序 */
  sort?: number;
  /** 路由名称 */
  routeName?: string;
  /** 路由路径 */
  routePath?: string;
  /** 组件路径 */
  component?: string;
  /** 跳转路由路径 */
  redirect?: string;
  /** 菜单 */
  type?: MenuTypeEnum;
  /** 权限标识/接口URL，格式如 system/user/add */
  perm?: string;
  /** 备注（当前选中的版本号） */
  remark?: string;
  /** 【菜单】是否开启页面缓存 */
  keepAlive?: number;
  /** 【目录】只有一个子路由是否始终显示 */
  alwaysShow?: number;
  /** 参数 */
  params?: KeyValue[];
}

interface KeyValue {
  key: string;
  value: string;
}

/** 版本映射表项（简化版：全局版本统一，支持按钮权限） */
export interface VersionMappingTableItem {
  /** 主键ID */
  id?: string;
  /** 菜单ID（关联菜单表）或按钮权限ID */
  menuId: string;
  /** 菜单名称（冗余字段，便于查询）或按钮权限名称 */
  menuName: string;
  /** 版本号（全局统一，格式：版本1.0, 版本2.0...） */
  version: string;
  /** 组件路径（仅用于菜单 type=0,1） */
  componentPath?: string;
  /** 接口URL（仅用于按钮权限 type=2，多个URL用逗号分隔） */
  apiUrl?: string;
  /** 菜单类型（0-目录 1-菜单 2-按钮） */
  type?: number;
  /** 父菜单ID（用于按钮权限，关联到所属菜单） */
  parentId?: string;
  /** 创建时间 */
  createTime?: string;
  /** 更新时间 */
  updateTime?: string;
}

/** 版本映射查询参数 */
export interface VersionMappingQuery {
  /** 菜单ID */
  menuId?: string;
  /** 版本号 */
  version?: string;
}

/** RouteVO，路由对象 */
export interface RouteVO {
  /** 子路由列表 */
  children: RouteVO[];
  /** 组件路径 */
  component?: string;
  /** 路由属性 */
  meta?: Meta;
  /** 路由名称 */
  name?: string;
  /** 路由路径 */
  path?: string;
  /** 跳转链接 */
  redirect?: string;
}

/** Meta，路由属性 */
export interface Meta {
  /** 【目录】只有一个子路由是否始终显示 */
  alwaysShow?: boolean;
  /** 是否隐藏(true-是 false-否) */
  hidden?: boolean;
  /** ICON */
  icon?: string;
  /** 【菜单】是否开启页面缓存 */
  keepAlive?: boolean;
  /** 路由title */
  title?: string;
}
