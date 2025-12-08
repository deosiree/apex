import { ElNotification } from "element-plus";
import type { NotificationOptions } from "element-plus";

/**
 * 封装 ElNotification 组件
 * @param message 通知消息内容
 * @param option 可选配置项，传入的话会覆盖默认配置
 */
export function showNotification(message: string, option?: Partial<NotificationOptions>) {
  const defaultOptions: Partial<NotificationOptions> = {
    position: "bottom-right",
    duration: 3000,
  };

  const finalOptions: NotificationOptions = {
    ...defaultOptions,
    ...option,
    message, // 确保 message 始终使用传入的值
  } as NotificationOptions;

  ElNotification(finalOptions);
}
