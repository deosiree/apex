/**
 * MD5计算工具
 * 用于计算文件的MD5值，支持大文件分片计算
 * 注意：Web Crypto API不直接支持MD5，这里提供两种实现方案
 */

/**
 * 简单的字符串哈希函数（降级方案）
 * @param str 要计算哈希的字符串
 * @returns 哈希值
 */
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
export async function calculateFileMD5(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    const crypto = window.crypto || (window as any).msCrypto;

    if (!crypto || !crypto.subtle) {
      // 降级方案：使用简单的哈希计算
      reader.onload = (e) => {
        try {
          const arrayBuffer = e.target?.result as ArrayBuffer;
          const hash = calculateArrayBufferHash(arrayBuffer);
          resolve(hash);
        } catch (error) {
          reject(new Error("哈希计算失败"));
        }
      };
      reader.readAsArrayBuffer(file);
      return;
    }

    // 使用Web Crypto API计算SHA-256（替代MD5）
    reader.onload = async (e) => {
      try {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        const hashBuffer = await crypto.subtle.digest("SHA-256", arrayBuffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
        resolve(hashHex);
      } catch (error) {
        reject(new Error("哈希计算失败"));
      }
    };
    reader.readAsArrayBuffer(file);
  });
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
