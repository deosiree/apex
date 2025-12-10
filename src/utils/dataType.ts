/**
 * 数据类型工具函数
 */

/**
 * 将数字类型转换为字符串类型名称
 * @param typeNumber 类型数字
 * @returns 类型名称字符串
 */
export function getFieldTypeName(typeNumber: number): string {
  const typeMap: Record<number, string> = {
    0: "UNKNOWN",
    1: "BOOL",
    2: "BYTE",
    3: "OCTET",
    4: "SHORT",
    5: "USHORT",
    6: "LONG",
    7: "ULONG",
    8: "LONGLONG",
    9: "ULONGLONG",
    10: "FLOAT",
    11: "DOUBLE",
    12: "STRING",
    13: "TIMESTAMP",
    14: "TIME",
    15: "RTIME",
    16: "STIME",
    17: "RSTIME",
    18: "DATE",
    19: "JSON",
  };
  return typeMap[typeNumber] || "无";
}
