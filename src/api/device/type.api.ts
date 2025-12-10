/* 设备型号 */
import request from "@/utils/request";
const TYPE_BASE_URL = "/gtw/device/type";

const TypeAPI = {
  // 获取设备型号列表
  list(data: any) {
    return request<any, any>({
      url: `${TYPE_BASE_URL}/list`,
      method: "post",
      data,
    });
  },
  // 更新设备型号列表
  update(data: DeviceTypeForm) {
    return request<any, any>({
      url: `${TYPE_BASE_URL}/update`,
      method: "post",
      data,
    });
  },
  // 创建设备型号
  create(data: DeviceTypeForm) {
    return request<any, any>({
      url: `${TYPE_BASE_URL}/create`,
      method: "post",
      data,
    });
  },
  // 删除设备型号
  delete(data: any) {
    return request<any, any>({
      url: `${TYPE_BASE_URL}/delete`,
      method: "post",
      data,
    });
  },
};
export default TypeAPI;
/** 设备型号表单对象 */
export interface DeviceTypeForm {
  id?: number | string;
  /** 设备型号 */
  deviceTypeName: string;
  /** 设备型号标识 */
  deviceTypeMark: string;
  /** 设备型号别名 */
  deviceTypeAlias: string;
  /** 设备型号描述 */
  deviceTypeDesc: string;
}

export interface DeviceTypePageQuery extends PageQuery {
  keyword?: string;
}
