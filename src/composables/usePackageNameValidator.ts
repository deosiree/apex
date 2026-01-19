/**
 * 升级包命名校验 & 解析
 * 规则：
 * <设备型号标识>_<说明>_<版本号>_<编译时间>.tar.gz
 * 例：SY_install_v1.0.0_20260114.tar.gz
 */

const PACKAGE_SUFFIX = ".tar.gz";
const VERSION_REGEX = /^v\d+\.\d+\.\d+$/;
type DateTimeParts = {
  year: number;
  month: number;
  day: number;
  hour?: number;
  minute?: number;
  second?: number;
  millisecond?: number;
};
const SUPPORTED_LENGTHS: Record<number, (keyof DateTimeParts)[]> = {
  8: ["year", "month", "day"], // yyyyMMdd
  12: ["year", "month", "day", "hour", "minute"], // yyyyMMddHHmm
  14: ["year", "month", "day", "hour", "minute", "second"], // yyyyMMddHHmmss
  17: ["year", "month", "day", "hour", "minute", "second", "millisecond"], // yyyyMMddHHmmssSSS
};
/**
 * 通用 Result 判别联合
 */
type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export interface ParsedPackageInfo {
  deviceTypeMark: string;
  packageName: string;
  packageVersion: string;
  buildDate: string; // yyyyMMdd
}

interface SplitPackageData {
  deviceTypeMark: string;
  desc: string;
  version: string;
  buildDate: string;
  packageName: string;
}

/**
 * yyyyMMdd → Date
 */
export const parseBuildDateToDate = (dateStr: string): Date => {
  const y = Number(dateStr.slice(0, 4));
  const m = Number(dateStr.slice(4, 6)) - 1;
  const d = Number(dateStr.slice(6, 8));
  const hh = dateStr.length >= 10 ? Number(dateStr.slice(8, 10)) : 0;
  const mm = dateStr.length >= 12 ? Number(dateStr.slice(10, 12)) : 0;
  const ss = dateStr.length >= 14 ? Number(dateStr.slice(12, 14)) : 0;

  return new Date(y, m, d, hh, mm, ss);
};

export const usePackageNameValidator = () => {
  /**
   * 拆包名（⚠️ 关键：返回 Result<SplitPackageData>）
   */
  const splitPackageName = (fileName: string): Result<SplitPackageData> => {
    if (!fileName.endsWith(PACKAGE_SUFFIX)) {
      return { ok: false, error: "文件后缀必须为 .tar.gz" };
    }

    const pureName = fileName.slice(0, -PACKAGE_SUFFIX.length);
    const parts = pureName.split("_");

    if (parts.length < 4) {
      return {
        ok: false,
        error: "包名结构不正确，应为：<设备型号标识>_<说明>_<版本号>_<编译时间>.tar.gz",
      };
    }

    const deviceTypeMark = parts[0];
    const buildDate = parts[parts.length - 1];
    const version = parts[parts.length - 2];
    const desc = parts.slice(1, parts.length - 2).join("_");

    return {
      ok: true,
      data: {
        deviceTypeMark,
        desc,
        version,
        buildDate,
        packageName: pureName,
      },
    };
  };

  /**
   * 校验设备型号标识
   */
  const validateDeviceTypeMark = (actual: string, expected: string): string | null => {
    if (!actual) return "设备型号标识为空";
    if (actual !== expected) {
      return `设备型号标识不匹配，应为 ${expected}，实际为 ${actual}`;
    }
    return null;
  };

  /**
   * 校验版本号
   */
  const validateVersion = (version: string): string | null => {
    if (!VERSION_REGEX.test(version)) {
      return "版本号格式错误，应为 v主版本.次版本.修订号，如 v1.0.0";
    }
    return null;
  };

  /**
   * 校验编译时间
   */
  const validateBuildDate = (dateStr: string): string | null => {
    // 1️⃣ 必须全是数字
    if (!/^\d+$/.test(dateStr)) {
      return "编译时间只能包含数字";
    }

    const format = SUPPORTED_LENGTHS[dateStr.length];
    if (!format) {
      return "编译时间长度不合法，支持 yyyyMMdd / yyyyMMddHHmm / yyyyMMddHHmmss / yyyyMMddHHmmssSSS";
    }

    // 2️⃣ 按格式拆字段
    let offset = 0;
    const parts: Partial<DateTimeParts> = {};

    for (const key of format) {
      const len = key === "year" ? 4 : key === "millisecond" ? 3 : 2;

      parts[key] = Number(dateStr.slice(offset, offset + len));
      offset += len;
    }

    const {
      year,
      month,
      day,
      hour = 0,
      minute = 0,
      second = 0,
      millisecond = 0,
    } = parts as DateTimeParts;

    // 3️⃣ 快速范围校验
    if (month < 1 || month > 12) return "月份不合法";
    if (day < 1 || day > 31) return "日期不合法";
    if (hour < 0 || hour > 23) return "小时不合法";
    if (minute < 0 || minute > 59) return "分钟不合法";
    if (second < 0 || second > 59) return "秒不合法";
    if (millisecond < 0 || millisecond > 999) return "毫秒不合法";

    // 4️⃣ Date 反校验（终极兜底）
    const date = new Date(year, month - 1, day, hour, minute, second, millisecond);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day ||
      date.getHours() !== hour ||
      date.getMinutes() !== minute ||
      date.getSeconds() !== second ||
      date.getMilliseconds() !== millisecond
    ) {
      return "编译时间不是一个合法的日期时间";
    }

    return null;
  };

  /**
   * 对外统一校验 & 解析
   */
  const validateAndParse = (
    fileName: string,
    expectedDeviceTypeMark: string
  ): Result<ParsedPackageInfo> => {
    const split = splitPackageName(fileName);
    if (!split.ok) return split;

    // 👇 这里 TS 已 100% 确认 split.data 存在
    const { deviceTypeMark, version, buildDate, packageName } = split.data;

    const deviceErr = validateDeviceTypeMark(deviceTypeMark, expectedDeviceTypeMark);
    if (deviceErr) return { ok: false, error: deviceErr };

    const versionErr = validateVersion(version);
    if (versionErr) return { ok: false, error: versionErr };

    const dateErr = validateBuildDate(buildDate);
    if (dateErr) return { ok: false, error: dateErr };

    return {
      ok: true,
      data: {
        deviceTypeMark,
        packageName,
        packageVersion: version,
        buildDate,
      },
    };
  };

  return {
    validateAndParse,
  };
};
