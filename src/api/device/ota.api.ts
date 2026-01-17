/* OTA升级 */
import request from "@/utils/request";
const OTA_BASE_URL = "/gtw/ota";

const OtaAPI = {
  // 查询升级包列表
  list(data: any) {
    return request<any, any>({
      url: `${OTA_BASE_URL}/package/list`,
      method: "post",
      data,
    });
  },
  //创建升级包
  create(data: OTAForm) {
    return request<any, any>({
      url: `${OTA_BASE_URL}/package/create`,
      method: "post",
      data,
    });
  },
  // 启用/废弃升级包
  enable(data: OTAEnableModel) {
    return request<any, any>({
      url: `${OTA_BASE_URL}/package/enable`,
      method: "post",
      data,
    });
  },
  //删除升级包
  // delete(data: any) {
  //   return request<any, any>({
  //     url: `${OTA_BASE_URL}/package/delete`,
  //     method: "post",
  //     data,
  //   });
  // },
  // 获取升级包可用的前置版本列表
  getPreVersion(data: any) {
    return request<any, any>({
      url: `${OTA_BASE_URL}/package/pre/version`,
      method: "post",
      data,
    });
  },
  //升级包确认
  packageConfirm(data: any) {
    return request<any, any>({
      url: `${OTA_BASE_URL}/package/confirm`,
      method: "post",
      data,
    });
  },
};
export default OtaAPI;

export interface OTAForm {
  deviceTypeId?: string;
  packageVersion?: string;
  packageName?: string;
  packageDesc?: string;
  supportAllVersions?: boolean;
  availableVersions?: any;
}

export interface UpgradePageQuery extends PageQuery {
  deviceTypeId?: string | number | undefined | null;
  packageName?: string;
}

export interface UpgradeFormData {
  id: number | string;
  packageName: string;
  deviceTypeId: string | number | undefined | null;
  packageVersion: string;
  targetVersion: string;
  description: string;
  packageFile: string;
  deviceTypeMark: string;
}
export interface DialogModel {
  title?: string;
  visible: boolean;
}
export interface OTAPageQuery extends PageQuery {
  deviceTypeId?: number;
  packageName?: string;
  packageDesc?: string;
  packageVersion?: string;
}
export interface OTAEnableModel {
  id: number;
  enable: boolean;
}
type StatusTagType = "success" | "warning" | "primary" | "danger" | "info";

export enum OTAPACKAGESTATUS {
  DRAFT = 1, // 草稿
  PENDING = 2, // 待发布
  RELEASE = 3, // 已发布
  CANCELED = 4, // 已废弃
  UPLOADED = 5, // 已上传
}
export const OTA_PACKAGE_STATUS_CONFIG: Record<number, { label: string; type: StatusTagType }> = {
  [OTAPACKAGESTATUS.DRAFT]: { label: "草稿", type: "info" },
  [OTAPACKAGESTATUS.PENDING]: { label: "待发布", type: "warning" }, // 废弃
  [OTAPACKAGESTATUS.RELEASE]: { label: "已发布", type: "success" }, // 废弃
  [OTAPACKAGESTATUS.CANCELED]: { label: "已废弃", type: "danger" },
  [OTAPACKAGESTATUS.UPLOADED]: { label: "已上传", type: "primary" }, // 启用
};
