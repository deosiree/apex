import type { NotificationOptions } from "element-plus";

// 对应用户封装的 showNotification 函数签名
// 它接收一个消息和一个可选的 Partial<NotificationOptions>
type ShowNotification = (message: string, options?: Partial<NotificationOptions>) => void;

// --- 内部函数 ---

/**
 * 回退方案：使用 document.execCommand('copy')
 */
function fallbackCopyTextToClipboard(
  text: string,
  showNotification: ShowNotification,
  successMessage: string
): void {
  let textArea: HTMLTextAreaElement | null = null;

  try {
    textArea = document.createElement("textarea");
    textArea.value = text;

    // 样式设置：使其不可见但可选中
    textArea.style.position = "fixed";
    textArea.style.top = "0";
    textArea.style.left = "0";
    textArea.style.zIndex = "-9999";
    textArea.style.opacity = "0";

    document.body.appendChild(textArea);
    textArea.select();

    const successful = document.execCommand("copy");

    if (successful) {
      // 注意：这里传入的 { type: "success" } 匹配 Element Plus NotificationOptions 的 'type' 属性
      showNotification(successMessage, { type: "success" });
    } else {
      showNotification("复制失败 (execCommand 失败)", { type: "warning" });
    }
  } catch (err) {
    console.error("复制失败 (execCommand 抛出异常): ", err);
    showNotification("复制失败 (发生异常)", { type: "error" }); // 建议改为 error type
  } finally {
    if (textArea && textArea.parentNode) {
      document.body.removeChild(textArea);
    }
  }
}

// --- 导出函数 ---

/**
 * 通用复制函数：优先使用 Clipboard API，回退到 execCommand
 * @param {string} text 要复制的文本
 * @param {ShowNotification} showNotification 提示函数
 * @param {string} successMessage 成功时显示的提示信息
 * @param {string} [emptyMessage="内容为空，无法复制"] 内容为空时显示的提示信息
 * @returns {void}
 */
export const copyToClipboard = (
  text: string,
  showNotification: ShowNotification,
  successMessage: string,
  emptyMessage: string = "内容为空，无法复制"
): void => {
  if (!text) {
    showNotification(emptyMessage, { type: "warning" });
    return;
  }

  // 1. 尝试使用现代 Clipboard API
  if (navigator.clipboard && (window.isSecureContext || window.location.protocol === "https:")) {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        showNotification(successMessage, { type: "success" });
      })
      .catch((err) => {
        console.warn("Clipboard API 复制失败或被拒绝，切换至 execCommand 回退方案:", err);
        fallbackCopyTextToClipboard(text, showNotification, successMessage);
      });
  } else {
    // 2. 如果环境不支持 Clipboard API 或不在安全上下文，直接使用回退方案
    console.warn("环境不支持 Clipboard API 或不在安全上下文，直接使用 execCommand 回退方案");
    fallbackCopyTextToClipboard(text, showNotification, successMessage);
  }
};
