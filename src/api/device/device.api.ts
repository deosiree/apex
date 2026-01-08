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
  //修改设备型号
  update(data: DeviceForm) {
    return request<any, any>({
      url: `${DEVICE_BASE_URL}/update`,
      method: "post",
      data,
    });
  },
  //新增设备型号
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
  overview(data?: { deviceTypeId?: string | number }) {
    return request<any, any>({
      url: `${DEVICE_BASE_URL}/overview`,
      method: "post",
      data,
    });
  },
  /**
   * 导入设备型号
   *
   * @param deptId 部门ID
   * @param file 导入文件
   */
  import({ file, deviceTypeId }: { file: any; deviceTypeId: any }) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("deviceTypeId", deviceTypeId);
    return request<any, ExcelResult>({
      url: `${DEVICE_BASE_URL}/import`,
      method: "post",
      data: formData,
    });
  },
  /** 下载用户导入模板 */
  downloadTemplate() {
    return request<any, any>({
      url: `${DEVICE_BASE_URL}/template/get`,
      method: "get",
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
  //获取数据上下文--根据设备ID和模板获取一颗表树
  getDeviceTreeByTemplateNameAndDeviceId(data: any) {
    return request<any, any>({
      url: `/gtw/devicedata/context`,
      method: "post",
      data,
    });
  },
  //获取关系数据库数据
  getRdbData(data: any) {
    return request<any, any>({
      url: `/gtw/devicedata/rdb/get`,
      method: "post",
      data,
    });
  },
  //获取时序数据库
  getTsdbData(data: any) {
    return request<any, any>({
      url: `/gtw/devicedata/tsdb/get`,
      method: "post",
      data,
    });
  },
  //获取缓存库数据
  getCdbData(data: any) {
    return request<any, any>({
      url: `/gtw/devicedata/cdb/get`,
      method: "post",
      data,
    });
  },
  //获取缓存库键的值
  getRedisKeyValue(data: any) {
    return request<any, any>({
      url: `/gtw/devicedata/cdb/getValues`,
      method: "post",
      data,
    });
  },
  //获取设备绑定的项目及模板信息
  getDeviceBindProjectAndTemplate(data: any) {
    return request<any, any>({
      url: `/gtw/dbres/bind/projects`,
      method: "post",
      data,
    });
  },
};

export interface DevicePageQuery extends PageQuery {
  /** 搜索关键字 */
  keyword?: string;
  // 设备型号
  deviceTypeId?: number | string;
  // 设备状态
  status?: string[] | number[];
  tenantId?: number | string;
  sortKey?: string;
  sortOrder?: string;
}
export interface DeviceForm {
  deviceTypeId?: number | string;
  deviceName?: string;
  deviceMark?: string;
  id?: number;
  lastOnlineTime?: string;
  deviceTypeDesc?: string;
  deviceTypeName?: string;
  deviceDesc?: string;
  status?: any;
  ids?: any[];
  deviceSecret?: string;
  machineCode?: string; //机器码
  createTime?: string; //创建事件
  address?: string;
  tenantId?: string; //租户id
  activateTime?: string;
  version?: string;
  tenantName?: string;
  deviceKey?: string;
  activateDeviceIds?: number[];
  editing?: boolean;
  editingDeviceDesc?: string;
  batchDevices?: DeviceForm[];
  autoDeviceKey?: boolean;
  ips?: string[];
}
export default DeviceAPI;

export enum DEVICE_STATUS {
  UNACTIVATED = 1, // 未分配
  ACTIVATED = 2, // 未投运
  OFFLINE = 3, // 离线
  ONLINE = 4, // 在线
  DISABLED = 5, // 禁用
}
type StatusTagType = "success" | "warning" | "primary" | "danger" | "info";
// 设备状态配置
export const DEVICE_STATUS_CONFIG: Record<number, { label: string; type: StatusTagType }> = {
  [DEVICE_STATUS.UNACTIVATED]: { label: "未分配", type: "info" },
  [DEVICE_STATUS.ACTIVATED]: { label: "未投运", type: "primary" },
  [DEVICE_STATUS.OFFLINE]: { label: "离线", type: "warning" },
  [DEVICE_STATUS.ONLINE]: { label: "在线", type: "success" },
  [DEVICE_STATUS.DISABLED]: { label: "禁用", type: "danger" },
};
