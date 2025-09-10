import SparkMD5 from "spark-md5";

export function calculateStringHash(str: string): string {
  let hash = 0;
  if (str.length === 0) return hash.toString();

  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // 转换为32位整数
  }

  return hash.toString(16);
}

/**
 * 计算文件的MD5值
 * 注意：由于Web Crypto API不直接支持MD5，这里使用SHA-256作为替代
 * 如果需要真正的MD5，建议使用专门的MD5库如spark-md5
 * @param file 要计算MD5的文件
 * @returns Promise<string> 哈希值
 */
/**
 * 计算文件的 MD5 值（不分片，一次性读入内存）
 * @param file 需要计算的文件
 * @returns Promise<string> 16 进制 MD5 字符串
 */
export async function calculateFileMD5(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  return SparkMD5.ArrayBuffer.hash(buffer, false);
}

/**
 * 兼容旧签名：传入文件与回调，回调拿到 MD5 值
 * @param file 文件
 * @param handleFileMd5 回调函数，参数为 MD5 字符串
 */
export async function getFileMd5(file: File, handleFileMd5: (md5: string) => void): Promise<void> {
  const md5 = await calculateFileMD5(file);
  handleFileMd5(md5);
}

/**
 * 计算ArrayBuffer的哈希值（降级方案）
 * @param buffer ArrayBuffer
 * @returns 哈希值
 */
function calculateArrayBufferHash(buffer: ArrayBuffer): string {
  const uint8Array = new Uint8Array(buffer);
  let hash = 0;

  for (let i = 0; i < uint8Array.length; i++) {
    const byte = uint8Array[i];
    hash = (hash << 5) - hash + byte;
    hash = hash & hash; // 转换为32位整数
  }

  return hash.toString(16);
}

/**
 * 计算分片的MD5值
 * @param blob 分片数据
 * @returns Promise<string> 哈希值
 */
export async function calculateChunkMD5(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    const crypto = window.crypto || (window as any).msCrypto;

    if (!crypto || !crypto.subtle) {
      // 降级方案
      reader.onload = (e) => {
        try {
          const arrayBuffer = e.target?.result as ArrayBuffer;
          const hash = calculateArrayBufferHash(arrayBuffer);
          resolve(hash);
        } catch (error) {
          reject(new Error("分片哈希计算失败"));
        }
      };
      reader.readAsArrayBuffer(blob);
      return;
    }

    // 使用Web Crypto API
    reader.onload = async (e) => {
      try {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        const hashBuffer = await crypto.subtle.digest("SHA-256", arrayBuffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
        resolve(hashHex);
      } catch (error) {
        reject(new Error("分片哈希计算失败"));
      }
    };
    reader.readAsArrayBuffer(blob);
  });
}

/**
 * 将十六进制字符串转换为Base64编码
 * @param hexString 十六进制字符串
 * @returns Base64编码字符串
 */
export function hexToBase64(hexString: string): string {
  const bytes = new Uint8Array(hexString.length / 2);
  for (let i = 0; i < hexString.length; i += 2) {
    bytes[i / 2] = parseInt(hexString.substr(i, 2), 16);
  }
  return btoa(String.fromCharCode(...bytes));
}

/**
 * 计算文件的MD5值并返回Base64编码（符合HTTP Content-MD5头要求）
 * @param file 要计算MD5的文件
 * @returns Promise<string> Base64编码的MD5值
 */
export async function calculateFileMD5Base64(file: File): Promise<string> {
  const hash = await calculateFileMD5(file);
  return hexToBase64(hash);
}

/**
 * 计算分片的MD5值并返回Base64编码
 * @param blob 分片数据
 * @returns Promise<string> Base64编码的MD5值
 */
export async function calculateChunkMD5Base64(blob: Blob): Promise<string> {
  const hash = await calculateChunkMD5(blob);
  return hexToBase64(hash);
}
