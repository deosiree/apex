export const enum DataType {
  UNKNOWN = 0,
  BOOL = 1, // 值为 true 或 false
  BYTE = 2,
  OCTET = 3,
  SHORT = 4,
  USHORT = 5,
  LONG = 6,
  ULONG = 7,
  LONGLONG = 8,
  ULONGLONG = 9,
  FLOAT = 10, // 32 位浮点数
  DOUBLE = 11, // 64 位浮点数
  STRING = 12, // 字符串
  TIMESTAMP = 13, // 时间戳
  TIME = 14, // 毫秒级绝对时间
  RTIME = 15, // 相对时间，单位为毫秒
  STIME = 16, // 相对时间，单位为秒
  RSTIME = 17, // 相对时间，单位为秒
  DATE = 18, // 日期类型，1970年到现在的秒数
  JSON = 19, // JSON 类型
}
