import request from "@/utils/request";

const DATA_MANAGE_BASE_URL = "/gtw/dbres";

const DataManageAPI = {
  //根据id获取表里面的字段
  getFieldsById(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/field`,
      method: "post",
      data,
    });
  },
  //获取历史库树结构
  getHisResourceTree() {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/hisdbtree`,
      method: "post",
    });
  },
  getRelationResourceTree() {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/rdbtree`,
      method: "post",
    });
  },
  /**
   * 根节点创建实例
   * @param data
   */
  createInstance(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/instance/create`,
      method: "post",
      data,
    });
  },
  /**
   * 修改实例
   */
  updateInstance(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/instance/update`,
      method: "post",
      data,
    });
  },
  /**
   * 创建数据库
   */
  createDatabase(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/database/create`,
      method: "post",
      data,
    });
  },
  /**
   * 更新数据库
   */
  updateDatabase(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/database/update`,
      method: "post",
      data,
    });
  },
  /**
   * 创建模式(schema)
   */
  createSchema(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/schema/create`,
      method: "post",
      data,
    });
  },
  /**
   * 更新模式(schema)
   */
  updateSchema(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/schema/update`,
      method: "post",
      data,
    });
  },
  createRDBTable(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/rdb-table/create`,
      method: "post",
      data,
    });
  },
  createHisTable(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/hisdb-table/create`,
      method: "post",
      data,
    });
  },
  /**
   * 更新rdb表
   */
  updateRDBTable(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/rdb-table/update`,
      method: "post",
      data,
    });
  },
    /**
   * 更新his表
   */
    updateHisTable(data: any) {
      return request<any, any>({
        url: `${DATA_MANAGE_BASE_URL}/hisdb-table/update`,
        method: "post",
        data,
      });
    },
  /**
   * 删除资源
   */
  deleteResource(data: any) {
    return request<any, any>({
      url: `${DATA_MANAGE_BASE_URL}/delete`,
      method: "post",
      data,
    });
  },
  /**
   * 关系库chun
   */
};

export default DataManageAPI;
