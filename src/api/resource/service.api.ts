import request from "@/utils/request";

const DATA_MANAGE_BASE_URL = "/gtw/dbres";

const ServiceAPI = {
  //获取模板列表
  getServiceList(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/service/list`,
      method: "post",
      data,
    });
  },
  //创建实例
  createServiceList(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/service/create`,
      method: "post",
      data,
    });
  },
  updateServiceList(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/service/update`,
      method: "post",
      data,
    });
  },
  deleteServices(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/delete`,
      method: "post",
      data,
    });
  },
};

export default ServiceAPI;
