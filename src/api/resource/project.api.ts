import request from "@/utils/request";

const DATA_PROJECT_BASE_URL = "/gtw/dbres/project";

const ProjectAPI = {
  //项目列表
  getProjectList(data: any) {
    return request<any, any>({
      url: `${DATA_PROJECT_BASE_URL}/list`,
      method: "post",
      data,
    });
  },
  //项目资源列表
  getProjectResourceList(data: any) {
    return request<any, any>({
      url: `${DATA_PROJECT_BASE_URL}/resource/list`,
      method: "post",
      data,
    });
  },
  //获取设备绑定信息
  getDeviceBindInfo(data: any): Promise<any> {
    return request<any, any>({
      url: `/gtw/dbres/devicebind/list`,
      method: "post",
      data,
    });
  },
  //创建或更新项目资源绑定信息
  createOrUpdateProjectBindInfo(data: any) {
    return request({
      url: `/gtw/dbres/devicebind/createOrUpdate`,
      method: "post",
      data,
    });
  },
};

export default ProjectAPI;
