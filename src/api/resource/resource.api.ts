import request from "@/utils/request";

const DATA_MANAGE_BASE_URL = "/gtw/dbres";

const ResourceAPI = {
  //获取资源列表
  getResourceList(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/resource/list`,
      method: "post",
      data,
    });
  },
  //新增数据资源
  createResource(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/resource/create`,
      method: "post",
      data,
    });
  },
  //更新数据资源
  updateResource(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/resource/createOrUpdate`,
      method: "post",
      data,
    });
  },
  //查询服务实例
  getServicesList(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/service/list`,
      method: "post",
      data,
    });
  },
  //删除数据资源
  deleteResource(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/delete`,
      method: "post",
      data,
    });
  },
};

export default ResourceAPI;
