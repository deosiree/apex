import axios, { type InternalAxiosRequestConfig, type AxiosResponse } from "axios";
import qs from "qs";
import { useUserStoreHook } from "@/store/modules/user.store";
import { ResultEnum } from "@/enums/api/result.enum";
import { Auth } from "@/utils/auth";
import router from "@/router";
import { showNotification } from "@/utils/notification";
const DEFAULT_TIMEOUT = 30000; // 30秒默认超时
/**
 * 创建 HTTP 请求实例
 */
const httpRequest = axios.create({
  baseURL: import.meta.env.VITE_APP_BASE_API,
  timeout: DEFAULT_TIMEOUT,
  headers: { "Content-Type": "application/json;charset=utf-8" },
  paramsSerializer: (params) => qs.stringify(params),
});
function checkUserLoginStatus(): boolean {
  try {
    const userInfoStr = sessionStorage.getItem("userInfo");
    if (!userInfoStr) {
      return false;
    }
    const userInfo = JSON.parse(userInfoStr);
    if (!userInfo || typeof userInfo !== "object") {
      return false;
    }
    if (!userInfo.id) {
      return false;
    }
    return true;
  } catch (error) {
    console.error("解析 userInfo 失败:", error);
    return false;
  }
}
/**
 * 请求拦截器 - 添加 Authorization 头
 */
httpRequest.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const accessToken = Auth.getAccessToken();
    // 如果 Authorization 设置为 no-auth，则不携带 Token
    if (config.headers.Authorization !== "no-auth" && accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
      //带token的请求就是需要用户信息的，
      // 假设手动清掉了用户信息，比如清楚浏览器历史记录，用户信息就会删掉，登录异常状态需要重新登录
      if (checkUserLoginStatus()) {
        await redirectToLogin();
        return config;
      }
    } else {
      delete config.headers.Authorization;
    }
    return config;
  },
  (error) => {
    console.error("Request interceptor error:", error);
    return Promise.reject(error);
  }
);

/**
 * 响应拦截器 - 统一处理响应和错误
 */
httpRequest.interceptors.response.use(
  async (response: AxiosResponse<ApiResponse>) => {
    const { status, config, data } = response;
    // 处理特殊状态码：文件上传成功（204）
    if (status === Number(ResultEnum.FILEUPLOAD_SUCCESS)) {
      return;
    }
    // HTTP 状态码非 200 直接走到失败处理
    if (status !== 200) {
      const errorMessage = data?.message || `请求失败，状态码：${status}`;
      showNotification(errorMessage, { type: "error" }); //201 / 202 / 203 / 205 / 206
      return Promise.reject(new Error(errorMessage));
    }

    // 如果响应是二进制流，则直接返回（用于文件下载、Excel 导出等）
    if (config.responseType === "blob") {
      return response;
    }
    // 解析响应数据
    const { code, result, message } = data || {};
    // 业务成功（code 为 0）
    if (Number(code) === Number(ResultEnum.SUCCESS)) {
      // 优先返回 result，其次返回 data
      if (result !== undefined) {
        return result;
      }
      if (data?.data !== undefined) {
        return data.data;
      }
      return;
    }
    // 其他业务错误
    return Promise.reject({
      type: "business",
      error: new Error(message || "Business Error"),
      response,
    });
  },
  async (error) => {
    const { response } = error;
    // 取消上传，直接返回error
    if (error.code === "ERR_CANCELED") {
      return Promise.reject(error);
    }
    // 网络错误或服务器无响应
    if (!response) {
      showNotification("网络连接失败，请检查网络设置", { type: "error" });
      return Promise.reject(error);
    }

    const { status, data } = response;
    const errorMessage = (data as ApiResponse)?.message || "请求失败";

    // 统一处理 HTTP 状态码：400、401、403、500
    if ([400, 401, 403, 500].includes(status)) {
      // 401 需要跳转登录页
      if (status === 401) {
        await redirectToLogin(errorMessage || "登录已过期，请重新登录");
        return Promise.reject(new Error(errorMessage || "登录已过期，请重新登录"));
      }
      // 其他状态码（400、403、500）统一弹窗显示错误
      showNotification(errorMessage, {
        type: "error",
        title: "提示",
      });
      return Promise.reject(new Error(errorMessage));
    } else {
      return Promise.reject(data);
    }
  }
);

/**
 * 重试请求的回调函数类型
 */
type RetryCallback = () => void;

// Token 刷新相关状态
let isRefreshingToken = false;
const pendingRequests: RetryCallback[] = [];

/**
 * 刷新 Token 并重试请求
 */
async function refreshTokenAndRetry(config: InternalAxiosRequestConfig): Promise<any> {
  return new Promise((resolve, reject) => {
    // 封装需要重试的请求
    const retryRequest = () => {
      const newToken = Auth.getAccessToken();
      if (newToken && config.headers) {
        config.headers.Authorization = `Bearer ${newToken}`;
      }
      httpRequest(config).then(resolve).catch(reject);
    };

    // 将请求加入等待队列
    pendingRequests.push(retryRequest);

    // 如果没有正在刷新，则开始刷新流程
    if (!isRefreshingToken) {
      isRefreshingToken = true;

      useUserStoreHook()
        .refreshToken()
        .then(() => {
          // 刷新成功，重试所有等待的请求
          pendingRequests.forEach((callback) => {
            try {
              callback();
            } catch (error) {
              console.error("Retry request error:", error);
            }
          });
          // 清空队列
          pendingRequests.length = 0;
        })
        .catch(async (error) => {
          console.error("Token refresh failed:", error);
          // 刷新失败，清空队列并跳转登录页
          pendingRequests.length = 0;
          await redirectToLogin("登录状态已失效，请重新登录");
          // 拒绝所有等待的请求
          pendingRequests.forEach(() => {
            reject(new Error("Token refresh failed"));
          });
        })
        .finally(() => {
          isRefreshingToken = false;
        });
    }
  });
}

/**
 * 重定向到登录页面
 */
async function redirectToLogin(message: string = ""): Promise<void> {
  try {
    if (message) {
      showNotification(message, { title: "提示", type: "error" });
    }

    await useUserStoreHook().resetAllState();

    // 跳转到登录页，保留当前路由用于登录后跳转
    const currentPath = router.currentRoute.value.fullPath;
    await router.push(`/login?redirect=${encodeURIComponent(currentPath)}`);
  } catch (error) {
    console.error("Redirect to login error:", error);
  }
}

export default httpRequest;
