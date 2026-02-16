/**
 * 版本号工具函数
 * 版本号格式：版本X.Y（X为大版本号，Y为小版本号）
 * 示例：版本1.0, 版本1.1, 版本2.0, 版本2.1
 */

/**
 * 解析版本号，提取大版本号和小版本号
 * 支持格式：
 * - "版本1.0" -> { major: 1, minor: 0 }
 * - "版本1" -> { major: 1, minor: 0 } (向后兼容)
 * @param version 版本号字符串，如 "版本1.0" 或 "版本1"
 * @returns { major: number, minor: number } 或 null
 */
export function parseVersion(version: string): { major: number; minor: number } | null {
  if (!version) return null;

  // 尝试匹配 "版本X.Y" 格式
  let match = version.match(/版本(\d+)\.(\d+)/);
  if (match) {
    return {
      major: parseInt(match[1], 10),
      minor: parseInt(match[2], 10),
    };
  }

  // 向后兼容：尝试匹配 "版本X" 格式（视为 "版本X.0"）
  match = version.match(/版本(\d+)/);
  if (match) {
    return {
      major: parseInt(match[1], 10),
      minor: 0,
    };
  }

  return null;
}

/**
 * 生成版本号字符串
 * @param major 大版本号
 * @param minor 小版本号
 * @returns 版本号字符串，如 "版本1.0"
 */
export function formatVersion(major: number, minor: number): string {
  return `版本${major}.${minor}`;
}

/**
 * 获取下一个小版本号
 * @param currentVersion 当前版本号，如 "版本1.0"
 * @returns 下一个小版本号，如 "版本1.1"
 */
export function getNextMinorVersion(currentVersion: string): string {
  const parsed = parseVersion(currentVersion);
  if (!parsed) return "版本1.0"; // 默认
  return formatVersion(parsed.major, parsed.minor + 1);
}

/**
 * 获取下一个大版本号
 * @param currentVersion 当前版本号，如 "版本1.1"
 * @returns 下一个大版本号，如 "版本2.0"
 */
export function getNextMajorVersion(currentVersion: string): string {
  const parsed = parseVersion(currentVersion);
  if (!parsed) return "版本1.0"; // 默认
  return formatVersion(parsed.major + 1, 0);
}

/**
 * 获取菜单的最大版本号
 * @param versions 版本号数组，如 ["版本1.0", "版本1.1", "版本2.0"]
 * @returns 最大版本号，如 "版本2.0"
 */
export function getMaxVersion(versions: string[]): string | null {
  if (versions.length === 0) return null;

  const parsedVersions = versions
    .map((v) => ({ original: v, parsed: parseVersion(v) }))
    .filter((v) => v.parsed !== null)
    .sort((a, b) => {
      const pa = a.parsed!;
      const pb = b.parsed!;
      if (pa.major !== pb.major) return pb.major - pa.major;
      return pb.minor - pa.minor;
    });

  return parsedVersions.length > 0 ? parsedVersions[0].original : null;
}

/**
 * 获取初始版本号
 * @returns 初始版本号 "版本1.0"
 */
export function getInitialVersion(): string {
  return "版本1.0";
}

/**
 * 比较两个版本号
 * @param versionA 版本号A，如 "版本1.0"
 * @param versionB 版本号B，如 "版本2.0"
 * @returns 负数表示 versionA < versionB，正数表示 versionA > versionB，0表示相等
 */
export function compareVersions(versionA: string, versionB: string): number {
  const parsedA = parseVersion(versionA);
  const parsedB = parseVersion(versionB);

  // 如果无法解析，使用字典序作为后备
  if (!parsedA || !parsedB) {
    return (versionA || "").localeCompare(versionB || "");
  }

  // 先比较大版本号
  if (parsedA.major !== parsedB.major) {
    return parsedA.major - parsedB.major;
  }

  // 大版本号相同，比较小版本号
  return parsedA.minor - parsedB.minor;
}

/**
 * 删除版本后获取下一个可用版本
 * @param deletedVersion 被删除的版本号
 * @param allVersions 所有可用版本号数组
 * @returns 下一个可用版本号
 */
export function getNextVersionAfterDelete(deletedVersion: string, allVersions: string[]): string {
  const parsed = parseVersion(deletedVersion);
  if (!parsed) return "版本1.0";

  // 1. 尝试上一个小版本
  const prevMinor = formatVersion(parsed.major, parsed.minor - 1);
  if (allVersions.includes(prevMinor)) return prevMinor;

  // 2. 尝试上一个大版本
  const prevMajor = formatVersion(parsed.major - 1, 0);
  if (allVersions.includes(prevMajor)) return prevMajor;

  // 3. 返回第一个版本
  return allVersions[0] || "版本1.0";
}

/**
 * 规范化版本号，统一格式为 "版本X.Y"
 * @param version 版本号字符串，如 "版本1" 或 "版本1.0"
 * @returns 规范化后的版本号，如 "版本1.0"
 */
export function normalizeVersion(version: string): string {
  if (!version) return "版本1.0";

  const parsed = parseVersion(version);
  if (!parsed) return version; // 如果无法解析，返回原值

  return formatVersion(parsed.major, parsed.minor);
}
