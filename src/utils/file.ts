// utils/file.ts
/**
 * 文件处理工具函数
 */

/**
 * Base64字符串转Blob对象
 * @param base64Data Base64字符串
 * @param mimeType 文件MIME类型，默认为Excel
 * @returns Blob对象
 */
export const base64ToBlob = (
  base64Data: string,
  mimeType: string = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
): Blob => {
  try {
    // 移除可能的Base64前缀（如：data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,）
    const base64WithoutPrefix = base64Data.includes("base64,")
      ? base64Data.split("base64,")[1]
      : base64Data;

    const byteCharacters = atob(base64WithoutPrefix);
    const byteNumbers = new Array(byteCharacters.length);

    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }

    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: mimeType });
  } catch (error) {
    console.error("Base64转Blob失败:", error);
    throw new Error("文件数据格式错误");
  }
};

/**
 * 下载Blob文件
 * @param blob Blob对象
 * @param fileName 文件名
 */
export const downloadBlob = (blob: Blob, fileName: string): void => {
  const downloadUrl = window.URL.createObjectURL(blob);
  const downloadLink = document.createElement("a");
  downloadLink.href = downloadUrl;
  downloadLink.download = fileName;
  document.body.appendChild(downloadLink);
  downloadLink.click();
  document.body.removeChild(downloadLink);
  window.URL.revokeObjectURL(downloadUrl);
};

/**
 * 下载Base64文件
 * @param base64Data Base64字符串
 * @param fileName 文件名
 * @param mimeType 文件MIME类型
 */
export const downloadBase64File = (
  base64Data: string,
  fileName: string,
  mimeType?: string
): void => {
  const blob = base64ToBlob(base64Data, mimeType);
  downloadBlob(blob, fileName);
};

/**
 * 通用文件下载方法
 * @param fileData 文件数据（Base64字符串或Blob）
 * @param fileName 文件名
 * @param options 配置选项
 */
export const downloadFile = (
  fileData: string | Blob,
  fileName: string,
  options?: {
    mimeType?: string;
    onSuccess?: () => void;
    onError?: (error: Error) => void;
  }
): void => {
  try {
    if (typeof fileData === "string") {
      // Base64字符串
      downloadBase64File(fileData, fileName, options?.mimeType);
    } else {
      // Blob对象
      downloadBlob(fileData, fileName);
    }
    options?.onSuccess?.();
  } catch (error) {
    console.error("文件下载失败:", error);
    options?.onError?.(error as Error);
  }
};

export const fileToBase64 = (file: File) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      // reader.result 包含 base64 字符串
      const base64 = (reader.result as string)?.split(",")[1];
      resolve(base64);
    };
    reader.onerror = (error) => {
      reject(error);
    };
    // 读取文件为 Data URL (base64)
    reader.readAsDataURL(file);
  });
};

export function formatFileSize(bytes?: number | string) {
  if (!bytes || Number(bytes) <= 0) return "0 KB";

  const size = Number(bytes);
  const units = ["B", "KB", "MB", "GB", "TB"];

  let value = size;
  let index = 0;

  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index++;
  }

  return `${value.toFixed(2)} ${units[index]}`;
}
