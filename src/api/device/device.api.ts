import request from "@/utils/request";

const DEVICE_BASE_URL = "/gtw/device";

const DeviceAPI = {
  get(data: any) {
    return request<any, any>({
      url: `${DEVICE_BASE_URL}/list`,
      method: "post",
      data,
    });
  },
  //查询设备列表
  getDeviceVersionList(data: any) {
    return request<any, any>({
      url: `${DEVICE_BASE_URL}/version/list`,
      method: "post",
      data,
    });
  },
  //修改产品
  update(data: DeviceForm) {
    return request<any, any>({
      url: `${DEVICE_BASE_URL}/update`,
      method: "post",
      data,
    });
  },
  //新增产品
  create(data: DeviceForm) {
    return request<any, any>({
      url: `${DEVICE_BASE_URL}/create`,
      method: "post",
      data,
    });
  },
  delete(data: DeviceForm) {
    return request<any, any>({
      url: `${DEVICE_BASE_URL}/delete`,
      method: "post",
      data,
    });
  },
  forbidden(data: { ids: number[]; disabled: boolean }) {
    return request<any, any>({
      url: `${DEVICE_BASE_URL}/disable`,
      method: "post",
      data,
    });
  },
  /**
   * 查询设备总览
   */
  overview() {
    return request<any, any>({
      url: `${DEVICE_BASE_URL}/overview`,
      method: "post",
    });
  },
  /**
   * 导入产品
   *
   * @param deptId 部门ID
   * @param file 导入文件
   */
  import({ file, productId }: { file: File; productId: any }) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("productId", productId);
    return request<any, ExcelResult>({
      url: `${DEVICE_BASE_URL}/import`,
      method: "post",
      data: formData,
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },
  /** 下载用户导入模板 */
  downloadTemplate() {
    return request<any, any>({
      url: `${DEVICE_BASE_URL}/template/get`,
      method: "get",
      // responseType: "blob",
    });
  },
  /**
   * 批量导出设备配置
   *
   */
  exportDeviceConfig(data: any) {
    return request<any, any>({
      url: `${DEVICE_BASE_URL}/export`,
      method: "post",
      data,
    });
  },
  /**
   * 查询调试命令列表
   *
   */
  queryDebugCommandsList(data: any) {
    return request<any, any>({
      url: `${DEVICE_BASE_URL}/command/list`,
      method: "post",
      data,
    });
  },
  //执行调试命令
  commandExecute(data: any) {
    return request<any, any>({
      url: `${DEVICE_BASE_URL}/command/execute`,
      method: "post",
      data,
    });
  },
  //查询执行日志
  queryCommandLog(data: any) {
    return request<any, any>({
      url: `${DEVICE_BASE_URL}/command/log`,
      method: "post",
      data,
    });
  },
  //设备激活
  deviceActivate(data: any) {
    return request<any, any>({
      url: `${DEVICE_BASE_URL}/activate`,
      method: "post",
      data,
    });
  },
};

export interface DevicePageQuery extends PageQuery {
  deviceDesc?: string;
  /** 搜索关键字 */
  keywords?: string;
  //产品id
  productId?: any;
  //设备名称
  deviceName?: string;
  // 设备状态
  status?: string[] | number[];
  //产品搜索词
  productKeywords?: number;
}
export interface DeviceForm {
  productId?: number | string;
  deviceName?: string;
  id?: string;
  lastOnlineTime?: string;
  productDesc?: string;
  productKey?: string;
  deviceDesc?: string;
  status?: any;
  ids?: any[];
  deviceSecret?: string;
  machineCode?: string; //机器码
  create_time?: string; //创建事件
  address?: string;
  tenantId?: string; //租户id
  activate_time?: string;
  version?: string;
  tenantName?: string;
  deviceKey?: string;
}
export default DeviceAPI;

export enum DEVICE_STATUS {
  UNACTIVATED = 1, // 未激活
  OFFLINE = 2, // 离线
  ONLINE = 3, // 在线
  DISABLED = 4, // 禁用
}
type StatusTagType = "success" | "warning" | "primary" | "danger" | "info";
// 设备状态配置
export const DEVICE_STATUS_CONFIG: Record<number, { label: string; type: StatusTagType }> = {
  [DEVICE_STATUS.UNACTIVATED]: { label: "未激活", type: "warning" },
  [DEVICE_STATUS.OFFLINE]: { label: "离线", type: "info" },
  [DEVICE_STATUS.ONLINE]: { label: "在线", type: "success" },
  [DEVICE_STATUS.DISABLED]: { label: "禁用", type: "danger" },
};
