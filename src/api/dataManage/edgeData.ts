import request from "@/utils/request";

const Edge_DATA_BASE_URL = "/gtw/edgedata";

// 边缘数据表单类型
export interface EdgeDataForm {
  id?: string;
  deviceName: string;
  dataType: string;
  dataValue: string;
  unit: string;
  status: string;
  description: string;
  createdAt?: string;
  updatedAt?: string;
}

// 分页查询参数
export interface EdgeDataPageQuery {
  page?: number;
  pageSize?: number;
  keyWord?: string;
  deviceName?: string;
  dataType?: string;
  status?: string;
  tenant_id?: number;
  table_name?: string;
}

// 分页响应数据
export interface EdgeDataPageVO {
  list: EdgeDataForm[];
  total: number;
  page: number;
  pageSize: number;
}

const EdgeDataManageAPI = {
  /**
   * 读取边缘数据列表
   */
  readEdgeData(data: EdgeDataPageQuery) {
    return request<EdgeDataPageVO, any>({
      url: `${Edge_DATA_BASE_URL}/read`,
      method: "post",
      data,
    });
  },

  /**
   * 创建边缘数据
   */
  create(data: EdgeDataForm) {
    return request<any, any>({
      url: `${Edge_DATA_BASE_URL}/create`,
      method: "post",
      data,
    });
  },

  /**
   * 更新边缘数据
   */
  update(data: EdgeDataForm) {
    return request<any, any>({
      url: `${Edge_DATA_BASE_URL}/update`,
      method: "put",
      data,
    });
  },

  /**
   * 删除边缘数据
   */
  delete(ids: string[]) {
    return request<any, any>({
      url: `${Edge_DATA_BASE_URL}/delete`,
      method: "delete",
      data: { ids },
    });
  },

  /**
   * 获取边缘数据详情
   */
  getDetail(id: string) {
    return request<EdgeDataForm, any>({
      url: `${Edge_DATA_BASE_URL}/detail/${id}`,
      method: "get",
    });
  },

  /**
   * 批量导入边缘数据
   */
  import(data: FormData) {
    return request<any, any>({
      url: `${Edge_DATA_BASE_URL}/import`,
      method: "post",
      data,
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },

  /**
   * 导出边缘数据
   */
  export(data: EdgeDataPageQuery) {
    return request<any, any>({
      url: `${Edge_DATA_BASE_URL}/export`,
      method: "post",
      data,
      responseType: "blob",
    });
  },
};

export default EdgeDataManageAPI;
