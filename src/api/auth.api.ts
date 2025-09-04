import request from "@/utils/request";
import { MobileUpdateForm } from "@/api/system/user.api";

const AUTH_BASE_URL = process.env.NODE_ENV === "development" ? "gtw/auth" : "gtw/auth";

const AuthAPI = {
  /** 登录接口*/
  login(data: LoginFormData) {
    const payload = {
      userName: data.username,
      password: data.password,
      captchaKey: data.captchaKey,
      captchaCode: data.captchaCode,
      loginType: data.loginType,
      authCode: data.authCode,
    };
    return request<any, LoginResult>({
      url: `${AUTH_BASE_URL}/login`,
      method: "post",
      data: payload,
      headers: {
        "Content-Type": "application/json",
      },
    });
  },

  /** 刷新 token 接口*/
  refreshToken(refreshToken: string) {
    return request<any, LoginResult>({
      url: `${AUTH_BASE_URL}/refreshToken`,
      method: "post",
      data: { refreshToken },
      headers: {
        "Content-Type": "application/json",
        Authorization: "no-auth",
      },
    });
  },

  /** 退出登录接口 */
  logout() {
    return request({
      url: `${AUTH_BASE_URL}/logout`,
      method: "post",
    });
  },

  /** 获取验证码接口*/
  getCaptcha() {
    return request<any, CaptchaInfo>({
      url: `${AUTH_BASE_URL}/captcha`,
      method: "post",
    });
  },
  /** 发送验证码*/
  sendAuthCode(data: any) {
    return request({
      url: `${AUTH_BASE_URL}/code`,
      method: "post",
      data,
    });
  },
};

export default AuthAPI;

/** 登录表单数据 */
export interface LoginFormData {
  /** 用户名 */
  username: string;
  /** 密码 */
  password: string;
  /** 验证码缓存key */
  captchaKey: string;
  /** 验证码 */
  captchaCode: string;
  /** 记住我 */
  rememberMe: boolean;
  loginType: number; //登录类型
  authCode?: string;
}

/** 登录响应 */
export interface LoginResult {
  /** 访问令牌 */
  accessToken: string;
  /** 刷新令牌 */
  refreshToken: string;
  /** 令牌类型 */
  tokenType: string;
  /** 过期时间(秒) */
  expiresIn: number;
  //用户信息
  userInfo?: any;
  result?: any;
}

/** 验证码信息 */
export interface CaptchaInfo {
  /** 验证码缓存key */
  captchaKey: string;
  /** 验证码图片Base64字符串 */
  captchaCode: string;
  captchaBase64?: string;
}
