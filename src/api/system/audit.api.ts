import request from "@/utils/request";

const AUDIT_BASE_URL = "/gtw/audLog";

const AuditAPI = {
  getCondition() {
    return request<any, any>({
      url: `${AUDIT_BASE_URL}/getcondition`,
      method: "post",
    });
  },
  query(data: any) {
    return request<any, any>({
      url: `${AUDIT_BASE_URL}/query`,
      method: "post",
      data: {
        query_para: data,
      },
    });
  },
};

export default AuditAPI;

// --- 类型定义 ---

export interface AudEvent {
  id: string;
  eventName: string;
  eventDesc: string;
}

export interface AudLevel {
  id: string;
  levelName: string;
  levelDesc: string;
}

export interface AudLog {
  logTime: string;
  tenantId: string;
  subjectType: string;
  subjectId: string;
  subjectName: string;
  sourceIp: string;
  eventId: string;
  eventName: string;
  resourceType: string;
  resourceName: string;
  result: boolean;
  detail: string;
}

export interface QueryParams {
  page: number; // 当前页
  pageSize: number; // 每页数量 (对应 API 的 numPrePage)
  keyWord: string; // 关键字 (对应 API 的 keyword)
  eventId: string;
  levelId: string; // 对应 API 的 levels: [string]
  dateRange: [Date, Date] | []; // Element Plus DatePicker model
  startTime: string | null; // 实际传参
  endTime: string | null; // 实际传参
}
