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
  //新建或者更新模板
  createOrTemplate(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/template/createOrUpdate`,
      method: "post",
      data,
    });
  },
  //更新模板信息不含表
  updateTemplateInfo(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/template/update`,
      method: "post",
      data,
    });
  },
  //根据表ID更新表域
  updateFieldsById(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/template/updateFieldsById`,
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
  //根据表ID修改表名
  updateTableInfoById(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/template/updateTableInfoById`,
      method: "post",
      data,
    });
  },
  //根据模板ID新增表
  addTableByTemplateId(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/template/addTable`,
      method: "post",
      data,
    });
  },
  //获取设备已绑定模板信息
  getDeviceBindInfo(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/bind/templates`,
      method: "post",
      data,
    });
  },
};

export default TemplateAPI;
