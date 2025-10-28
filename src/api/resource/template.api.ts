import request from "@/utils/request";

const DATA_MANAGE_BASE_URL = "/gtw/dbres";

const TemplateAPI = {
  //获取模板列表
  getTemplateList(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/template/list`,
      method: "post",
      data,
    });
  },
  //新建模板
  createOrTemplate(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/template/createOrUpdate`,
      method: "post",
      data,
    });
  },
  //删除模板
  deleteTemplate(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/delete`,
      method: "post",
      data,
    });
  },
};

export default TemplateAPI;
