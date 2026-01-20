import request from "@/utils/request";
export interface UploadOptions {
  url: string;
  payload: FormData;
  md5?: string;
  timeout?: number;
  signal?: AbortSignal;
  onProgress?: (percent: number) => void;
}
const FileAPI = {
  /**
   * 上传文件
   *
   * @param formData
   */
  upload(formData: any) {
    const { payload } = formData;
    return request<any, FileInfo>({
      url: formData.url,
      method: "post",
      data: payload,
      headers: {
        "Content-Type": "multipart/form-data",
        "Content-MD5": formData.md5,
        Authorization: "no-auth",
      },
    });
  },
  /**
   * 上传文件进度版
   */
  uploadByPorgress({
    url,
    payload,
    md5,
    timeout = 0,
    signal,
    onProgress,
  }: UploadOptions): Promise<void> {
    return request({
      url,
      method: "post",
      data: payload,
      timeout,
      signal,
      headers: {
        "Content-Type": "multipart/form-data",
        "Content-MD5": md5,
        Authorization: "no-auth",
      },
      onUploadProgress: (e) => {
        if (!e.total) return;
        const percent = Math.round((e.loaded * 100) / e.total);
        onProgress?.(percent);
      },
    }).then(() => void 0);
  },
  /**
   * 上传文件
   */
  uploadFile(file: File) {
    const formData = new FormData();
    formData.append("file", file);
    return request<any, FileInfo>({
      url: "/api/v1/files",
      method: "post",
      data: formData,
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },

  /**
   * 删除文件
   *
   * @param filePath 文件完整路径
   */
  delete(filePath?: string) {
    return request({
      url: "/api/v1/files",
      method: "delete",
      params: { filePath },
    });
  },

  /**
   * 下载文件
   * @param url
   * @param fileName
   */
  download(url: string, fileName?: string) {
    return request({
      url,
      method: "get",
      responseType: "blob",
    }).then((res) => {
      const blob = new Blob([res.data]);
      const a = document.createElement("a");
      const url = window.URL.createObjectURL(blob);
      a.href = url;
      a.download = fileName || "下载文件";
      a.click();
      window.URL.revokeObjectURL(url);
    });
  },
};

export default FileAPI;

/**
 * 文件API类型声明
 */
export interface FileInfo {
  /** 文件名 */
  name: string;
  /** 文件路径 */
  url: string;
}
