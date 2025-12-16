import request from "@/utils/request";

const APP_BASE_URL = "gtw/frontApp";

const AppAPI = {
  //获取前端子应用列表
  getAppList() {
    return request<any, any>({
      url: `${APP_BASE_URL}/list`,
      method: "post",
    });
  },
  //更新前端子应用
  updateApp(data: any) {
    return request<any, any>({
      url: `${APP_BASE_URL}/update`,
      method: "post",
      data,
    });
  },
  //删除前端子应用
  deleteApp(data: any) {
    return request<any, any>({
      url: `${APP_BASE_URL}/delete`,
      method: "post",
      data,
    });
  },
  //新增前端子应用
  addApp(data: any) {
    return request<any, any>({
      url: `${APP_BASE_URL}/add`,
      method: "post",
      data,
    });
  },
};

export default AppAPI;
