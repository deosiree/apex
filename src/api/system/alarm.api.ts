import request from "@/utils/request";
const ALARM_BASE_URL = "/gtw/alarm";

const AlarmAPI = {
  // 查询告警配置信息
  list(data: any) {
    return request<any, any>({
      url: `${ALARM_BASE_URL}/group/tree/list`,
      method: "post",
      data,
    });
  },
  // 查询告警背景信息
  condition(data: any = {}) {
    return request<any, any>({
      url: `${ALARM_BASE_URL}/condition`,
      method: "post",
      data,
    });
  },
  // 创建告警组
  createGroup(data: any) {
    return request<any, any>({
      url: `${ALARM_BASE_URL}/group/create`,
      method: "post",
      data,
    });
  },
  // 更新告警组
  updateGroup(data: any) {
    return request<any, any>({
      url: `${ALARM_BASE_URL}/group/update`,
      method: "post",
      data,
    });
  },
  // 删除告警组
  deleteGroup(data: any) {
    return request<any, any>({
      url: `${ALARM_BASE_URL}/group/delete`,
      method: "post",
      data,
    });
  },
  // 删除告警项和告警组
  deleteGroupAndItem(data: any) {
    return request<any, any>({
      url: `${ALARM_BASE_URL}/groupItem/delete`,
      method: "post",
      data,
    });
  },
  // 创建告警项
  createItem(data: any) {
    return request<any, any>({
      url: `${ALARM_BASE_URL}/item/create`,
      method: "post",
      data,
    });
  },
  // 更新告警组
  updateItem(data: any) {
    return request<any, any>({
      url: `${ALARM_BASE_URL}/item/update`,
      method: "post",
      data,
    });
  },
  // 删除告警组
  deleteItem(data: any) {
    return request<any, any>({
      url: `${ALARM_BASE_URL}/item/delete`,
      method: "post",
      data,
    });
  },
  // 查询订阅情况
  querySub(data: any) {
    return request<any, any>({
      url: `${ALARM_BASE_URL}/forward/query`,
      method: "post",
      data,
    });
  },
  // 查询告警项订阅情况
  queryItemSub(data: any) {
    return request<any, any>({
      url: `${ALARM_BASE_URL}/forward/item/query`,
      method: "post",
      data,
    });
  },
  // 更新订阅情况
  updateSub(data: any) {
    return request<any, any>({
      url: `${ALARM_BASE_URL}/forward/update`,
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
}

// 告警规则
export interface AlarmRule {
  id: number;
  ruleName: string;
  channels: Record<string, boolean>;
  startTime: string;
  endTime: string;
  receiverType?: RECEIVER_TYPE_CODE;
  receiverId?: string | number;
  receiverName?: string;
  // 编辑时用的临时字段
  originalName?: string;
  // 其他可能需要的字段
  enabled?: boolean;
  createTime?: string;
  updateTime?: string;
  tenantId?: string;
}

// 告警规则项（规则和告警项的关联）
export interface AlarmRuleItem {
  id?: number;
  ruleId: number;
  alarmItemId: number;
  alarmItemCode: string;
  alarmGroupId: number;
  // 其他可能需要的字段
  createTime?: string;
  updateTime?: string;
}

// 告警分组（包含告警项列表）
export interface AlarmGroup {
  group: {
    id: number;
    groupName: string;
    groupCode: string;
    description?: string;
    enabled?: boolean;
    createTime?: string;
    updateTime?: string;
  };
  items: AlarmItem[];
}
// 告警项
export interface AlarmItem {
  id: number;
  alarmName: string;
  alarmCode: string;
  defaultLevel: string; // 告警等级
  groupId: number;
  description?: string;
  enabled?: boolean;
  threshold?: number;
  unit?: string;
  createTime?: string;
  updateTime?: string;
}
export enum RECEIVER_TYPE {
  "USER" = "user",
  "ROLE" = "role",
}

export enum RECEIVER_TYPE_CODE {
  USER = 1,
  ROLE = 2,
}

// 告警接收方式
export enum ALARM_RECEIVER_TYPE {
  // "EMAIL" = "email",
  "SMS" = "sms",
}

// 接收方式对应的中文标签
export const ALARM_CHANNEL_LABELS: Record<ALARM_RECEIVER_TYPE, string> = {
  // [ALARM_RECEIVER_TYPE.EMAIL]: "邮件",
  [ALARM_RECEIVER_TYPE.SMS]: "短信",
};
// 接收者类型映射函数
export const getReceiverTypeCode = (type: RECEIVER_TYPE): RECEIVER_TYPE_CODE => {
  return type === RECEIVER_TYPE.USER ? RECEIVER_TYPE_CODE.USER : RECEIVER_TYPE_CODE.ROLE;
};

export const getReceiverTypeFromCode = (code: RECEIVER_TYPE_CODE): RECEIVER_TYPE => {
  return code === RECEIVER_TYPE_CODE.USER ? RECEIVER_TYPE.USER : RECEIVER_TYPE.ROLE;
};
export default AlarmAPI;
