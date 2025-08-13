import JSEncrypt from "jsencrypt";
import { config } from "@/../public/config";

const encryptor = new JSEncrypt();
encryptor.setPublicKey(config.publicKey);

/**
 * 加密密码
 * @param password 原始密码
 * @returns 加密后的密码，如果加密失败返回 null
 */
export function encryptPassword(password: string): string | false | null {
  if (!password) {
    return null;
  }
  const encrypted = encryptor.encrypt(password);
  return encrypted;
}

/**
 * 加密密码并抛出错误（用于表单提交）
 * @param password 原始密码
 * @returns 加密后的密码
 * @throws 如果加密失败会抛出错误
 */
export function encryptPasswordOrThrow(password: string): string {
  const encrypted = encryptPassword(password);
  if (!encrypted) {
    throw new Error("密码加密失败，请重试");
  }
  return encrypted;
}
