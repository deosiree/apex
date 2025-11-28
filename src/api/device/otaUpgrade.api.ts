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
  delete(data: any) {
    return request<any, any>({
      url: `${OTA_BASE_URL}/package/delete`,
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
  //升级记录总览
  upgradeDetailOverview(data: any) {
    return request<any, any>({
      url: `${OTA_BASE_URL}/record/overview`,
      method: "post",
      data,
    });
  },

  //查看设备升级日志
  deviceUpgradeLog(data: any) {
    return request<any, any>({
      url: `${OTA_BASE_URL}/device/log`,
      method: "post",
      data,
    });
  },
  //设备取消升级
  deviceCancelUpgrade(data: any) {
    return request<any, any>({
      url: `${OTA_BASE_URL}/device/cancel`,
      method: "post",
      data,
    });
  },
  //设备重新升级
  deviceRetryUpgrade(data: any) {
    return request<any, any>({
      url: `${OTA_BASE_URL}/device/retry`,
      method: "post",
      data,
    });
  },

  //查询升级记录
  searchUpgradeRecord(data: any) {
    return request<any, any>({
      url: `${OTA_BASE_URL}/record/list`,
      method: "post",
      data,
    });
  },
  //查询升级批次列表
  getUpgradeBatchList(data: any) {
    return request<any, any>({
      url: `${OTA_BASE_URL}/batch/list`,
      method: "post",
      data,
    });
  },
  //创建升级批次
  createUpgradeBatchList(data: any) {
    return request<any, any>({
      url: `${OTA_BASE_URL}/batch/create`,
      method: "post",
      data,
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

export interface UpgradePageQuery extends PageQuery {
  productId?: string | number | undefined | null;
  packageName?: string;
}

export interface UpgradeFormData {
  id: number | string;
  packageName: string;
  productId: string | number | undefined | null;
  packageVersion: string;
  targetVersion: string;
  description: string;
  packageFile: string;
}
export interface DialogModel {
  title?: string;
  visible: boolean;
}
export interface OTAPageQuery extends PageQuery {
  productId?: number;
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
