import request from "@/utils/request";

// 组织管理基础URL
const ORG_BASE_URL = "/gtw/org";

const OrgAPI = {
  // 查询组织列表
  getList(data: any) {
    return request<any, any>({
      url: `${ORG_BASE_URL}/list`,
      method: "post",
      data,
    });
  },

  // 获取组织详情
  getFormData(id: string) {
    return request<any, any>({
      url: `${ORG_BASE_URL}/${id}`,
      method: "get",
    });
  },

  // 创建组织
  create(data: OrgForm) {
    return request<any, any>({
      url: `${ORG_BASE_URL}/create`,
      method: "post",
      data,
    });
  },

  // 更新组织
  update(id: string, data: OrgForm) {
    return request<any, any>({
      url: `${ORG_BASE_URL}/${id}`,
      method: "put",
      data,
    });
  },

  // 删除组织
  deleteByIds(ids: string) {
    return request<any, any>({
      url: `${ORG_BASE_URL}/delete`,
      method: "delete",
      params: { ids },
    });
  },

  // 获取组织选项（用于树形选择）
  getOptions() {
    return request<any, any>({
      url: `${ORG_BASE_URL}/options`,
      method: "get",
    });
  },
};

export default OrgAPI;

export interface OrgVO {
  id: string;
  name: string;
  category: string;
  initials: string;
  sort: number;
  status: number;
  remark: string;
  parentId: string;
  children?: OrgVO[];
}

export interface OrgForm {
  id?: string;
  name: string;
  category: string;
  initials: string;
  sort: number;
  status: number;
  remark: string;
  parentId: string;
}

export interface OrgQuery {
  keywords?: string;
  category?: string;
  status?: number;
}
