import request from "@/utils/request";

const DATA_PROJECT_BASE_URL = "/gtw/dbres/project";

const ProjectAPI = {
  //项目列表
  getProjectList(data: any) {
    return request<any, any>({
      url: `${DATA_PROJECT_BASE_URL}/list`,
      method: "post",
      data,
    });
  },
};

export default ProjectAPI;
