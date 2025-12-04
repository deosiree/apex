import request from "@/utils/request";

const API_BASE_URL = process.env.NODE_ENV === "development" ? "gtw/api" : "gtw/api";

const ApiAPI = {
  /**
   * 获取API接口分页列表
   *
   * @param queryParams 查询参数
   * @returns API接口分页列表
   */
  getPage(queryParams: ApiPageQuery) {
    return request<any, any>({
      url: `${API_BASE_URL}/list`,
      method: "post",
      data: queryParams,
    });
  },

  /**
   * 添加API接口
   *
   * @param data API接口表单数据
   * @returns 请求结果
   */
  create(data: ApiForm) {
    return request({
      url: `${API_BASE_URL}/add`,
      method: "post",
      data,
    });
  },

  /**
   * 修改API接口
   *
   * @param data API接口表单数据
   * @returns 请求结果
   */
  update(data: ApiForm) {
    return request({
      url: `${API_BASE_URL}/update`,
      method: "post",
      data,
    });
  },

  /**
   * 删除API接口
   *
   * @param ids API接口ID数组
   * @returns 请求结果
   */
  deleteByIds(ids: number[]) {
    return request({
      url: `${API_BASE_URL}/delete`,
      method: "post",
      data: { ids },
    });
  },
};

export default ApiAPI;

/**
 * API接口查询参数
 */
export interface ApiPageQuery {
  /** 页码 */
  page?: number;
  pageNum?: number;
  /** 每页数量 */
  pageSize?: number;
  /** 路径 */
  path?: string;
  /** 描述 */
  description?: string;
  /** 所属服务 */
  service?: string;
  /** 方法 */
  method?: string;
  /** 分组 */
  apiGroup?: string;
}

/**
 * API接口视图对象
 */
export interface ApiVO {
  id: string;
  path: string;
  apiGroup: string;
  service: string;
  description: string;
  method: string;
  required: boolean;
  createTime: string;
}

/**
 * API接口表单对象
 */
export interface ApiForm {
  id?: string;
  path: string;
  apiGroup: string;
  service: string;
  description: string;
  method: string;
  required: boolean;
}
