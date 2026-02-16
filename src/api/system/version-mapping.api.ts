import request from "@/utils/request";
// 版本映射表基础URL
const VERSION_MAPPING_BASE_URL =
  process.env.NODE_ENV === "development" ? "gtw/version-mapping" : "gtw/version-mapping";

const VersionMappingAPI = {
  /**
   * 获取所有可用版本号列表
   * @returns 版本号数组，如 ["版本1.0", "版本2.0", ...]
   */
  getAllVersions() {
    return request<any, string[]>({
      url: `${VERSION_MAPPING_BASE_URL}/versions`,
      method: "get",
    });
  },

  /**
   * 查询菜单的所有版本
   * @param menuId 菜单ID
   * @returns 版本映射列表
   */
  getListByMenuId(menuId: string) {
    return request<any, VersionMappingTableItem[]>({
      url: `${VERSION_MAPPING_BASE_URL}/list`,
      method: "get",
      params: { menuId },
    });
  },

  /**
   * 查询菜单的特定版本
   * @param menuId 菜单ID
   * @param version 版本号
   * @returns 版本映射项
   */
  getByMenuIdAndVersion(menuId: string, version: string) {
    return request<any, VersionMappingTableItem>({
      url: `${VERSION_MAPPING_BASE_URL}/get`,
      method: "get",
      params: { menuId, version },
    });
  },

  /**
   * 获取指定版本的所有菜单映射（包括菜单和按钮权限）
   * @param version 版本号
   * @returns 版本映射列表（菜单+按钮权限）
   */
  getMappingsByVersion(version: string) {
    return request<any, VersionMappingTableItem[]>({
      url: `${VERSION_MAPPING_BASE_URL}/by-version`,
      method: "get",
      params: { version },
    });
  },

  /**
   * 根据父菜单ID和版本查询按钮权限的版本映射
   * @param parentId 父菜单ID
   * @param version 版本号（可选，如果不传则返回所有版本）
   * @returns 按钮权限版本映射列表
   */
  getByParentId(parentId: string, version?: string) {
    return request<any, VersionMappingTableItem[]>({
      url: `${VERSION_MAPPING_BASE_URL}/by-parent-id`,
      method: "get",
      params: { parentId, version },
    });
  },

  /**
   * 更新指定按钮权限指定版本的接口URL
   * @param menuId 按钮权限ID
   * @param version 版本号
   * @param apiUrl 接口URL（多个URL用逗号分隔）
   * @returns 请求结果
   */
  updateApiUrl(menuId: string, version: string, apiUrl: string) {
    return request({
      url: `${VERSION_MAPPING_BASE_URL}/update-api-url`,
      method: "post",
      data: { menuId, version, apiUrl },
    });
  },

  /**
   * 条件查询版本映射
   * @param query 查询参数
   * @returns 版本映射列表
   */
  query(query: VersionMappingQuery) {
    return request<any, VersionMappingTableItem[]>({
      url: `${VERSION_MAPPING_BASE_URL}/query`,
      method: "post",
      data: query,
    });
  },

  /**
   * 创建版本映射
   * @param data 版本映射数据
   * @returns 请求结果
   */
  create(data: VersionMappingTableItem) {
    return request({
      url: `${VERSION_MAPPING_BASE_URL}/create`,
      method: "post",
      data,
    });
  },

  /**
   * 批量创建版本映射
   * @param data 版本映射数据列表
   * @returns 请求结果
   */
  batchCreate(data: VersionMappingTableItem[]) {
    return request({
      url: `${VERSION_MAPPING_BASE_URL}/batch-create`,
      method: "post",
      data,
    });
  },

  /**
   * 更新版本映射
   * @param data 版本映射数据
   * @returns 请求结果
   */
  update(data: VersionMappingTableItem) {
    return request({
      url: `${VERSION_MAPPING_BASE_URL}/update`,
      method: "post",
      data,
    });
  },

  /**
   * 删除版本映射
   * @param ids 版本映射ID列表
   * @returns 请求结果
   */
  deleteByIds(data: { ids: string[] }) {
    return request({
      url: `${VERSION_MAPPING_BASE_URL}/delete`,
      method: "post",
      data,
    });
  },

  /**
   * 创建新版本（为所有菜单创建该版本的映射，基于当前版本）
   * @param newVersion 新版本号
   * @param baseVersion 基础版本号（当前版本）
   * @returns 请求结果
   */
  createVersion(newVersion: string, baseVersion: string) {
    return request({
      url: `${VERSION_MAPPING_BASE_URL}/create-version`,
      method: "post",
      data: { newVersion, baseVersion },
    });
  },

  /**
   * 更新指定菜单指定版本的组件路径
   * @param menuId 菜单ID
   * @param version 版本号
   * @param componentPath 组件路径
   * @returns 请求结果
   */
  updateComponentPath(menuId: string, version: string, componentPath: string) {
    return request({
      url: `${VERSION_MAPPING_BASE_URL}/update-component-path`,
      method: "post",
      data: { menuId, version, componentPath },
    });
  },

  /**
   * 删除版本（删除该版本所有菜单的映射）
   * @param version 版本号
   * @returns 请求结果
   */
  deleteVersion(version: string) {
    return request({
      url: `${VERSION_MAPPING_BASE_URL}/delete-version`,
      method: "post",
      data: { version },
    });
  },
};

import type { VersionMappingTableItem, VersionMappingQuery } from "@/api/system/menu.api";

export default VersionMappingAPI;
export type { VersionMappingTableItem, VersionMappingQuery };
