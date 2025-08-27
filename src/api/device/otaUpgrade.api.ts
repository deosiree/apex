import request from "@/utils/request";
// 菜单基础URL
const OTA_BASE_URL = "/gtw/ota";

const OtaAPI = {
  //查询升级包列表
  get(data: any) {
    return request<any, any>({
      url: `${OTA_BASE_URL}/package/list`,
      method: "post",
      data,
    });
  },

  update(data: OTAForm) {
    return request<any, any>({
      url: `${OTA_BASE_URL}/update`,
      method: "post",
      data,
    });
  },
  //创建升级包
  create(data: OTAForm) {
    return request<any, any>({
      url: `${OTA_BASE_URL}/create`,
      method: "post",
      data,
    });
  },
  //删除升级包
  delete(data: any) {
    return request<any, any>({
      url: `${OTA_BASE_URL}/delete`,
      method: "post",
      data,
    });
  },

  import(file: File) {
    const formData = new FormData();
    formData.append("file", file);
    return request<any, ExcelResult>({
      url: `${OTA_BASE_URL}/import`,
      method: "post",
      data: formData,
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },
};
export default OtaAPI;

export interface OTAForm {
  productId?: string;
  packageVersion?: string;
  packageName?: string;
  packageDesc?: string;
  supportAllVersions?: boolean;
  availableVersions?: any;
}

export interface OTAPageQuery extends PageQuery {
  productId?: number;
  packageName?: string;
  packageDesc?: string;
  packageVersion?: string;
}
