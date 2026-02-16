import { defineMock } from "./base";

/**
 * 标准化版本号格式：将 "版本1" 转换为 "版本1.0"，"版本1.0" 保持不变
 */
function normalizeVersion(version: string): string {
  if (!version) return version;
  // 如果已经是 "版本X.Y" 格式，直接返回
  if (/版本\d+\.\d+/.test(version)) {
    return version;
  }
  // 如果是 "版本X" 格式，转换为 "版本X.0"
  const match = version.match(/版本(\d+)/);
  if (match) {
    return `版本${match[1]}.0`;
  }
  return version;
}

// 版本映射表数据（内存存储）
interface VersionMappingTableItem {
  id: string;
  menuId: string;
  menuName: string;
  version: string;
  componentPath?: string;
  apiUrl?: string;
  type?: number;
  parentId?: string;
  createTime?: string;
  updateTime?: string;
}

/**
 * 生成菜单的版本映射数据（版本1.0 ~ 版本10.0）
 */
function generateMenuVersions(
  menuId: string,
  menuName: string,
  baseComponentPath: string,
  type: number
): VersionMappingTableItem[] {
  const versions: VersionMappingTableItem[] = [];
  for (let i = 1; i <= 10; i++) {
    const version = `版本${i}.0`;
    // 将组件路径中的版本号替换为对应版本
    // 例如：system/user/v1/index -> system/user/v1.0/index
    const versionedPath = baseComponentPath.replace(/v\d+(\/|$)/, `v${i}.0$1`);
    versions.push({
      id: `vm_${menuId}_${i}.0`,
      menuId,
      menuName,
      version,
      componentPath: versionedPath,
      type,
      createTime: new Date().toISOString(),
      updateTime: new Date().toISOString(),
    });
  }
  return versions;
}

/**
 * 生成按钮权限的版本映射数据（版本1.0 ~ 版本10.0）
 */
function generateButtonPermissionVersions(
  buttonId: string,
  buttonName: string,
  baseApiUrl: string,
  parentId: string
): VersionMappingTableItem[] {
  const versions: VersionMappingTableItem[] = [];
  for (let i = 1; i <= 10; i++) {
    const version = `版本${i}.0`;
    // 为不同版本生成不同的接口URL
    // 例如：system/user/add -> system/user/v1.0/add
    // 如果baseApiUrl已经包含版本号，则替换；否则在路径中插入版本号
    let versionedApiUrl = baseApiUrl;
    if (baseApiUrl && !baseApiUrl.includes("/v")) {
      // 如果URL中没有版本号，在第一个路径后插入版本号
      versionedApiUrl = baseApiUrl.replace(/^([^/]+\/[^/]+)/, `$1/v${i}.0`);
    } else if (baseApiUrl) {
      // 如果URL中已有版本号，替换为当前版本
      versionedApiUrl = baseApiUrl.replace(/\/v\d+\.\d+/, `/v${i}.0`);
    }

    versions.push({
      id: `vm_${buttonId}_${i}.0`,
      menuId: buttonId,
      menuName: buttonName,
      version,
      apiUrl: versionedApiUrl,
      type: 2,
      parentId,
      createTime: new Date().toISOString(),
      updateTime: new Date().toISOString(),
    });
  }
  return versions;
}

// 初始化版本映射表数据
// 为所有主要菜单（目录和菜单，不包括按钮）创建版本1.0 ~ 版本10.0
// 为所有按钮权限创建版本1.0 ~ 版本10.0
const versionMappingTable: VersionMappingTableItem[] = [
  // 安全管理（目录）- menuId: 1
  ...generateMenuVersions("1", "安全管理", "Layout", 0),

  // 用户管理（菜单）- menuId: 2
  ...generateMenuVersions("2", "用户管理", "system/user/v1.0/index", 1),

  // 角色管理（菜单）- menuId: 3
  ...generateMenuVersions("3", "角色管理", "system/role/index", 1),

  // 菜单管理（菜单）- menuId: 4
  ...generateMenuVersions("4", "菜单管理", "system/menu/index", 1),

  // 审计日志（菜单）- menuId: 5
  ...generateMenuVersions("5", "审计日志", "system/auditLog/index", 1),

  // 告警配置（菜单）- menuId: 6
  ...generateMenuVersions("6", "告警配置", "system/alarmConfig/index", 1),

  // 首页（菜单）- menuId: 100
  ...generateMenuVersions("100", "首页", "dashboard/index", 1),

  // 租户管理（菜单）- menuId: 200
  ...generateMenuVersions("200", "租户管理", "tenant/index", 1),

  // 设备管理（菜单）- menuId: 300
  ...generateMenuVersions("300", "设备管理", "deviceManage/device/index", 1),

  // 运维中心（目录）- menuId: 400
  ...generateMenuVersions("400", "运维中心", "Layout", 0),

  // 监控大屏（菜单）- menuId: 401
  ...generateMenuVersions("401", "监控大屏", "operation/monitor/index", 1),

  // 告警管理（菜单）- menuId: 402
  ...generateMenuVersions("402", "告警管理", "operation/alarm/index", 1),

  // 数据查询（目录）- menuId: 500
  ...generateMenuVersions("500", "数据查询", "Layout", 0),

  // 实时数据（菜单）- menuId: 501
  ...generateMenuVersions("501", "实时数据", "data/realtime/index", 1),

  // 历史数据（菜单）- menuId: 502
  ...generateMenuVersions("502", "历史数据", "data/history/index", 1),

  // 工商（目录）- menuId: 600
  ...generateMenuVersions("600", "工商", "Layout", 0),

  // 首页（菜单）- menuId: 601
  ...generateMenuVersions("601", "首页", "business/dashboard/index", 1),

  // 设备管理（菜单）- menuId: 602
  ...generateMenuVersions("602", "设备管理", "business/device/index", 1),

  // 工商管理（目录）- menuId: 603
  ...generateMenuVersions("603", "工商管理", "Layout", 0),

  // 用户管理（菜单）- menuId: 604
  ...generateMenuVersions("604", "用户管理", "business/manage/user/index", 1),

  // 角色管理（菜单）- menuId: 605
  ...generateMenuVersions("605", "角色管理", "business/manage/role/v1.0/index", 1),

  // 配置管理（菜单）- menuId: 606
  ...generateMenuVersions("606", "配置管理", "business/manage/config/index", 1),

  // ========== 按钮权限版本映射 ==========
  // 租户管理下的按钮权限
  ...generateButtonPermissionVersions("201", "租户查询", "tenant/query", "200"),
  ...generateButtonPermissionVersions("202", "租户新增", "tenant/add", "200"),
  ...generateButtonPermissionVersions("203", "租户编辑", "tenant/edit", "200"),
  ...generateButtonPermissionVersions("204", "租户删除", "tenant/delete", "200"),

  // 用户管理下的按钮权限
  ...generateButtonPermissionVersions("105", "用户查询", "system/user/query", "2"),
  ...generateButtonPermissionVersions("31", "用户新增", "system/user/add", "2"),
  ...generateButtonPermissionVersions("32", "用户编辑", "system/user/edit", "2"),
  ...generateButtonPermissionVersions("33", "用户删除", "system/user/delete", "2"),
  ...generateButtonPermissionVersions("34", "用户导入", "system/user/import", "2"),
  ...generateButtonPermissionVersions("35", "用户导出", "system/user/export", "2"),

  // 角色管理下的按钮权限
  ...generateButtonPermissionVersions("70", "角色查询", "system/role/query", "3"),
  ...generateButtonPermissionVersions("71", "角色新增", "system/role/add", "3"),
  ...generateButtonPermissionVersions("72", "角色编辑", "system/role/edit", "3"),
  ...generateButtonPermissionVersions("73", "角色删除", "system/role/delete", "3"),
  ...generateButtonPermissionVersions("74", "权限分配", "system/role/assign", "3"),

  // 菜单管理下的按钮权限
  ...generateButtonPermissionVersions("75", "菜单查询", "system/menu/query", "4"),
  ...generateButtonPermissionVersions("76", "菜单新增", "system/menu/add", "4"),
  ...generateButtonPermissionVersions("77", "菜单编辑", "system/menu/edit", "4"),
  ...generateButtonPermissionVersions("78", "菜单删除", "system/menu/delete", "4"),

  // 审计日志下的按钮权限
  ...generateButtonPermissionVersions("79", "日志查询", "system/audit/query", "5"),
  ...generateButtonPermissionVersions("80", "日志导出", "system/audit/export", "5"),
  ...generateButtonPermissionVersions("81", "日志删除", "system/audit/delete", "5"),

  // 告警配置下的按钮权限
  ...generateButtonPermissionVersions("82", "告警查询", "system/alarm/query", "6"),
  ...generateButtonPermissionVersions("83", "告警新增", "system/alarm/add", "6"),
  ...generateButtonPermissionVersions("84", "告警编辑", "system/alarm/edit", "6"),
  ...generateButtonPermissionVersions("85", "告警删除", "system/alarm/delete", "6"),

  // 设备管理下的按钮权限
  ...generateButtonPermissionVersions("301", "设备查询", "device/query", "300"),
  ...generateButtonPermissionVersions("302", "设备新增", "device/add", "300"),
  ...generateButtonPermissionVersions("303", "设备编辑", "device/edit", "300"),
  ...generateButtonPermissionVersions("304", "设备删除", "device/delete", "300"),
  ...generateButtonPermissionVersions("305", "设备激活", "device/activate", "300"),
  ...generateButtonPermissionVersions("306", "设备禁用", "device/disable", "300"),

  // 监控大屏下的按钮权限
  ...generateButtonPermissionVersions("4011", "查看大屏", "operation/monitor/view", "401"),
  ...generateButtonPermissionVersions("4012", "配置大屏", "operation/monitor/config", "401"),

  // 告警管理下的按钮权限
  ...generateButtonPermissionVersions("4021", "告警查询", "operation/alarm/query", "402"),
  ...generateButtonPermissionVersions("4022", "告警处理", "operation/alarm/handle", "402"),
  ...generateButtonPermissionVersions("4023", "告警确认", "operation/alarm/confirm", "402"),

  // 实时数据下的按钮权限
  ...generateButtonPermissionVersions("5011", "数据查询", "data/realtime/query", "501"),
  ...generateButtonPermissionVersions("5012", "数据导出", "data/realtime/export", "501"),

  // 历史数据下的按钮权限
  ...generateButtonPermissionVersions("5021", "数据查询", "data/history/query", "502"),
  ...generateButtonPermissionVersions("5022", "数据导出", "data/history/export", "502"),
  ...generateButtonPermissionVersions("5023", "数据删除", "data/history/delete", "502"),

  // 工商首页下的按钮权限
  ...generateButtonPermissionVersions("6011", "查询首页", "business/dashboard/query", "601"),
  ...generateButtonPermissionVersions("6012", "新增首页", "business/dashboard/add", "601"),
  ...generateButtonPermissionVersions("6013", "批量添加首页", "business/dashboard/batchAdd", "601"),
  ...generateButtonPermissionVersions("6014", "导入首页", "business/dashboard/import", "601"),
  ...generateButtonPermissionVersions("6015", "导出首页", "business/dashboard/export", "601"),

  // 工商设备管理下的按钮权限
  ...generateButtonPermissionVersions("6021", "查询设备管理", "business/device/query", "602"),
  ...generateButtonPermissionVersions("6022", "新增设备管理", "business/device/add", "602"),
  ...generateButtonPermissionVersions(
    "6023",
    "批量添加设备管理",
    "business/device/batchAdd",
    "602"
  ),
  ...generateButtonPermissionVersions("6024", "导入设备管理", "business/device/import", "602"),
  ...generateButtonPermissionVersions("6025", "导出设备管理", "business/device/export", "602"),

  // 工商用户管理下的按钮权限
  ...generateButtonPermissionVersions("6041", "查询用户管理", "business/manage/user/query", "604"),
  ...generateButtonPermissionVersions("6042", "新增用户管理", "business/manage/user/add", "604"),
  ...generateButtonPermissionVersions(
    "6043",
    "批量添加用户管理",
    "business/manage/user/batchAdd",
    "604"
  ),
  ...generateButtonPermissionVersions("6044", "导入用户管理", "business/manage/user/import", "604"),
  ...generateButtonPermissionVersions("6045", "导出用户管理", "business/manage/user/export", "604"),

  // 工商角色管理下的按钮权限
  ...generateButtonPermissionVersions("6051", "查询角色管理", "business/manage/role/query", "605"),
  ...generateButtonPermissionVersions("6052", "新增角色管理", "business/manage/role/add", "605"),
  ...generateButtonPermissionVersions(
    "6053",
    "批量添加角色管理",
    "business/manage/role/batchAdd",
    "605"
  ),
  ...generateButtonPermissionVersions("6054", "导入角色管理", "business/manage/role/import", "605"),
  ...generateButtonPermissionVersions("6055", "导出角色管理", "business/manage/role/export", "605"),

  // 配置管理下的按钮权限
  ...generateButtonPermissionVersions(
    "6061",
    "查询配置管理",
    "business/manage/config/query",
    "606"
  ),
  ...generateButtonPermissionVersions("6062", "新增配置管理", "business/manage/config/add", "606"),
  ...generateButtonPermissionVersions(
    "6063",
    "批量添加配置管理",
    "business/manage/config/batchAdd",
    "606"
  ),
  ...generateButtonPermissionVersions(
    "6064",
    "导入配置管理",
    "business/manage/config/import",
    "606"
  ),
  ...generateButtonPermissionVersions(
    "6065",
    "导出配置管理",
    "business/manage/config/export",
    "606"
  ),
];

export default defineMock([
  // 获取所有可用版本号列表 - GET gtw/version-mapping/versions
  {
    url: "gtw/version-mapping/versions",
    method: ["GET"],
    body() {
      // 获取所有版本号并标准化，确保格式一致
      const allVersions = Array.from(
        new Set(versionMappingTable.map((item) => normalizeVersion(item.version)))
      );
      // 排序版本号
      const sortedVersions = allVersions.sort((a, b) => {
        const matchA = a.match(/版本(\d+)\.(\d+)/);
        const matchB = b.match(/版本(\d+)\.(\d+)/);
        if (!matchA || !matchB) return 0;
        const majorA = parseInt(matchA[1], 10);
        const minorA = parseInt(matchA[2], 10);
        const majorB = parseInt(matchB[1], 10);
        const minorB = parseInt(matchB[2], 10);
        if (majorA !== majorB) return majorA - majorB;
        return minorA - minorB;
      });
      return {
        code: "0",
        result: sortedVersions,
        msg: "一切ok",
      };
    },
  },

  // 查询菜单的所有版本 - GET gtw/version-mapping/list
  {
    url: "gtw/version-mapping/list",
    method: ["GET"],
    body({ query }) {
      const menuId = query?.menuId;
      if (!menuId) {
        return {
          code: "0",
          result: [],
          msg: "一切ok",
        };
      }

      // 确保 menuId 类型一致（都转为字符串）
      const menuIdStr = String(menuId);
      const filtered = versionMappingTable.filter((item) => String(item.menuId) === menuIdStr);

      return {
        code: "0",
        result: filtered,
        msg: "一切ok",
      };
    },
  },

  // 查询菜单的特定版本 - GET gtw/version-mapping/get
  {
    url: "gtw/version-mapping/get",
    method: ["GET"],
    body({ query }) {
      const menuId = query?.menuId;
      const version = query?.version;

      if (!menuId || !version) {
        return {
          code: "0",
          result: null,
          msg: "一切ok",
        };
      }

      // 确保 menuId 类型一致（都转为字符串）
      const menuIdStr = String(menuId);
      const normalizedVersion = normalizeVersion(version);
      const found = versionMappingTable.find(
        (item) =>
          String(item.menuId) === menuIdStr && normalizeVersion(item.version) === normalizedVersion
      );

      return {
        code: "0",
        result: found || null,
        msg: "一切ok",
      };
    },
  },

  // 查询指定版本的所有菜单映射 - GET gtw/version-mapping/by-version
  {
    url: "gtw/version-mapping/by-version",
    method: ["GET"],
    body({ query }) {
      const version = query?.version;

      if (!version) {
        return {
          code: "0",
          result: [],
          msg: "一切ok",
        };
      }

      const normalizedVersion = normalizeVersion(version);
      const filtered = versionMappingTable.filter(
        (item) => normalizeVersion(item.version) === normalizedVersion
      );

      return {
        code: "0",
        result: filtered,
        msg: "一切ok",
      };
    },
  },

  // 条件查询版本映射 - POST gtw/version-mapping/query
  {
    url: "gtw/version-mapping/query",
    method: ["POST"],
    body({ body }) {
      const query = body || {};
      let filtered = [...versionMappingTable];

      if (query.menuId) {
        filtered = filtered.filter((item) => String(item.menuId) === String(query.menuId));
      }
      if (query.version) {
        // 版本号匹配：支持 "版本1" 和 "版本1.0" 格式的兼容
        const normalizedQueryVersion = normalizeVersion(query.version);
        filtered = filtered.filter((item) => {
          const itemVersion = normalizeVersion(item.version);
          return itemVersion === normalizedQueryVersion;
        });
      }

      return {
        code: "0",
        result: filtered,
        msg: "一切ok",
      };
    },
  },

  // 创建版本映射 - POST gtw/version-mapping/create
  {
    url: "gtw/version-mapping/create",
    method: ["POST"],
    body({ body }) {
      // #region agent log
      fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location: "version-mapping.mock.ts:425",
          message: "create API接收到请求",
          data: {
            body,
            versionOriginal: body?.version,
            parentIdOriginal: body?.parentId,
            parentIdType: typeof body?.parentId,
          },
          timestamp: Date.now(),
          runId: "run1",
          hypothesisId: "H1,H2",
        }),
      }).catch(() => {});
      // #endregion

      // 确保 menuId 类型一致（都转为字符串）
      const menuIdStr = body?.menuId ? String(body.menuId) : undefined;
      // 标准化版本号，确保存储格式一致
      const normalizedVersion = body?.version ? normalizeVersion(body.version) : body?.version;
      // 确保 parentId 类型一致（都转为字符串）
      const parentIdStr = body?.parentId ? String(body.parentId) : body?.parentId;
      // 确保 menuName 存在（必填字段）
      const menuNameStr = body?.menuName || "";

      const newItem: VersionMappingTableItem = {
        id: `vm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        ...body,
        menuId: menuIdStr || body?.menuId,
        menuName: menuNameStr,
        version: normalizedVersion,
        parentId: parentIdStr,
        createTime: new Date().toISOString(),
        updateTime: new Date().toISOString(),
      };

      // #region agent log
      fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location: "version-mapping.mock.ts:437",
          message: "创建版本映射项，标准化后",
          data: {
            newItem,
            normalizedVersion,
            parentIdStr,
            tableSizeBefore: versionMappingTable.length,
          },
          timestamp: Date.now(),
          runId: "run1",
          hypothesisId: "H1,H2,H3",
        }),
      }).catch(() => {});
      // #endregion

      versionMappingTable.push(newItem);

      // #region agent log
      fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location: "version-mapping.mock.ts:443",
          message: "版本映射已推入表",
          data: {
            tableSizeAfter: versionMappingTable.length,
            newItemId: newItem.id,
            newItemMenuId: newItem.menuId,
            newItemVersion: newItem.version,
            newItemParentId: newItem.parentId,
          },
          timestamp: Date.now(),
          runId: "run1",
          hypothesisId: "H3",
        }),
      }).catch(() => {});
      // #endregion

      return {
        code: "0",
        result: newItem,
        msg: "创建成功",
      };
    },
  },

  // 批量创建版本映射 - POST gtw/version-mapping/batch-create
  {
    url: "gtw/version-mapping/batch-create",
    method: ["POST"],
    body({ body }) {
      const items = Array.isArray(body) ? body : [];
      const newItems: VersionMappingTableItem[] = items.map((item: any, index: number) => ({
        id: `vm_${Date.now()}_${index}_${Math.random().toString(36).substr(2, 9)}`,
        ...item,
        menuId: item.menuId ? String(item.menuId) : item.menuId,
        createTime: new Date().toISOString(),
        updateTime: new Date().toISOString(),
      }));

      versionMappingTable.push(...newItems);

      return {
        code: "0",
        result: newItems,
        msg: "批量创建成功",
      };
    },
  },

  // 更新版本映射 - POST gtw/version-mapping/update
  {
    url: "gtw/version-mapping/update",
    method: ["POST"],
    body({ body }) {
      const id = body?.id;
      if (!id) {
        return {
          code: "1",
          result: null,
          msg: "ID不能为空",
        };
      }

      const index = versionMappingTable.findIndex((item) => item.id === id);
      if (index === -1) {
        return {
          code: "1",
          result: null,
          msg: "未找到对应的版本映射",
        };
      }

      versionMappingTable[index] = {
        ...versionMappingTable[index],
        ...body,
        updateTime: new Date().toISOString(),
      };

      return {
        code: "0",
        result: versionMappingTable[index],
        msg: "更新成功",
      };
    },
  },

  // 删除版本映射 - POST gtw/version-mapping/delete
  {
    url: "gtw/version-mapping/delete",
    method: ["POST"],
    body({ body }) {
      const ids = body?.ids || [];
      if (!Array.isArray(ids) || ids.length === 0) {
        return {
          code: "1",
          result: null,
          msg: "ID列表不能为空",
        };
      }

      const deletedCount = ids.reduce((count, id) => {
        const index = versionMappingTable.findIndex((item) => item.id === id);
        if (index !== -1) {
          versionMappingTable.splice(index, 1);
          return count + 1;
        }
        return count;
      }, 0);

      return {
        code: "0",
        result: { deletedCount },
        msg: `成功删除 ${deletedCount} 条记录`,
      };
    },
  },

  // 删除版本（删除该版本所有菜单的映射）- POST gtw/version-mapping/delete-version
  {
    url: "gtw/version-mapping/delete-version",
    method: ["POST"],
    body({ body }) {
      const version = body?.version;
      if (!version) {
        return {
          code: "1",
          result: null,
          msg: "版本号不能为空",
        };
      }

      const normalizedVersion = normalizeVersion(version);
      let deletedCount = 0;

      // 从后往前删除，避免索引问题
      for (let i = versionMappingTable.length - 1; i >= 0; i--) {
        if (normalizeVersion(versionMappingTable[i].version) === normalizedVersion) {
          versionMappingTable.splice(i, 1);
          deletedCount++;
        }
      }

      return {
        code: "0",
        result: { deletedCount },
        msg: `成功删除版本 ${version} 的 ${deletedCount} 条记录`,
      };
    },
  },

  // 获取所有可用版本号列表 - GET gtw/version-mapping/versions
  {
    url: "gtw/version-mapping/versions",
    method: ["GET"],
    body() {
      // 获取所有版本号并标准化，确保格式一致
      const allVersions = Array.from(
        new Set(versionMappingTable.map((item) => normalizeVersion(item.version)))
      );
      // 排序版本号
      const sortedVersions = allVersions.sort((a, b) => {
        const matchA = a.match(/版本(\d+)\.(\d+)/);
        const matchB = b.match(/版本(\d+)\.(\d+)/);
        if (!matchA || !matchB) return 0;
        const majorA = parseInt(matchA[1], 10);
        const minorA = parseInt(matchA[2], 10);
        const majorB = parseInt(matchB[1], 10);
        const minorB = parseInt(matchB[2], 10);
        if (majorA !== majorB) return majorA - majorB;
        return minorA - minorB;
      });
      return {
        code: "0",
        result: sortedVersions,
        msg: "一切ok",
      };
    },
  },

  // 获取指定版本的所有菜单映射 - GET gtw/version-mapping/by-version
  {
    url: "gtw/version-mapping/by-version",
    method: ["GET"],
    body({ query }) {
      const version = query?.version;
      if (!version) {
        return {
          code: "0",
          result: [],
          msg: "版本号不能为空",
        };
      }
      const normalizedVersion = normalizeVersion(version);
      const filtered = versionMappingTable.filter(
        (item) => normalizeVersion(item.version) === normalizedVersion
      );
      return {
        code: "0",
        result: filtered,
        msg: "一切ok",
      };
    },
  },

  // 创建新版本（为所有菜单和按钮权限创建该版本的映射，基于当前版本）- POST gtw/version-mapping/create-version
  {
    url: "gtw/version-mapping/create-version",
    method: ["POST"],
    body({ body }) {
      const newVersion = body?.newVersion;
      const baseVersion = body?.baseVersion;
      if (!newVersion || !baseVersion) {
        return {
          code: "1",
          result: null,
          msg: "新版本号和基础版本号不能为空",
        };
      }

      const normalizedNewVersion = normalizeVersion(newVersion);
      const normalizedBaseVersion = normalizeVersion(baseVersion);

      // 检查新版本是否已存在
      const existingVersions = Array.from(
        new Set(versionMappingTable.map((item) => normalizeVersion(item.version)))
      );
      if (existingVersions.includes(normalizedNewVersion)) {
        return {
          code: "1",
          result: null,
          msg: `版本 ${newVersion} 已存在`,
        };
      }

      // 获取基础版本的所有映射（包括菜单和按钮权限）
      const baseMappings = versionMappingTable.filter(
        (item) => normalizeVersion(item.version) === normalizedBaseVersion
      );

      if (baseMappings.length === 0) {
        return {
          code: "1",
          result: null,
          msg: `基础版本 ${baseVersion} 不存在或没有映射`,
        };
      }

      // 为所有菜单和按钮权限创建新版本映射
      const newMappings: VersionMappingTableItem[] = baseMappings.map((baseMapping) => ({
        id: `vm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}_${baseMapping.menuId}`,
        menuId: baseMapping.menuId,
        menuName: baseMapping.menuName,
        version: normalizedNewVersion,
        componentPath: baseMapping.componentPath,
        apiUrl: baseMapping.apiUrl,
        type: baseMapping.type,
        parentId: baseMapping.parentId,
        createTime: new Date().toISOString(),
        updateTime: new Date().toISOString(),
      }));

      versionMappingTable.push(...newMappings);

      return {
        code: "0",
        result: { createdCount: newMappings.length },
        msg: `成功为所有菜单和按钮权限创建版本 ${newVersion}`,
      };
    },
  },

  // 更新指定菜单指定版本的组件路径 - POST gtw/version-mapping/update-component-path
  {
    url: "gtw/version-mapping/update-component-path",
    method: ["POST"],
    body({ body }) {
      const menuId = body?.menuId ? String(body.menuId) : undefined;
      const version = body?.version;
      const componentPath = body?.componentPath;

      if (!menuId || !version || !componentPath) {
        return {
          code: "1",
          result: null,
          msg: "菜单ID、版本号和组件路径不能为空",
        };
      }

      const normalizedVersion = normalizeVersion(version);
      const index = versionMappingTable.findIndex(
        (item) =>
          String(item.menuId) === menuId && normalizeVersion(item.version) === normalizedVersion
      );

      if (index === -1) {
        return {
          code: "1",
          result: null,
          msg: "未找到对应的版本映射",
        };
      }

      versionMappingTable[index].componentPath = componentPath;
      versionMappingTable[index].updateTime = new Date().toISOString();

      return {
        code: "0",
        result: versionMappingTable[index],
        msg: "更新成功",
      };
    },
  },

  // 根据父菜单ID和版本查询按钮权限的版本映射 - GET gtw/version-mapping/by-parent-id
  {
    url: "gtw/version-mapping/by-parent-id",
    method: ["GET"],
    body({ query }) {
      const parentId = query?.parentId;
      const version = query?.version;

      if (!parentId) {
        return {
          code: "0",
          result: [],
          msg: "一切ok",
        };
      }

      const parentIdStr = String(parentId);

      // #region agent log
      fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location: "version-mapping.mock.ts:755",
          message: "getByParentId接收到查询请求",
          data: {
            parentId,
            parentIdStr,
            version,
            versionType: typeof version,
            tableSize: versionMappingTable.length,
            buttonCount: versionMappingTable.filter((item) => item.type === 2).length,
          },
          timestamp: Date.now(),
          runId: "run1",
          hypothesisId: "H1,H2,H5",
        }),
      }).catch(() => {});
      // #endregion

      // 先过滤出所有按钮权限（type === 2）且 parentId 匹配的项
      let filtered = versionMappingTable.filter(
        (item) => item.type === 2 && String(item.parentId) === parentIdStr
      );

      // #region agent log
      fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location: "version-mapping.mock.ts:760",
          message: "按parentId过滤后",
          data: {
            filteredCount: filtered.length,
            filteredItems: filtered.map((item) => ({
              menuId: item.menuId,
              version: item.version,
              parentId: item.parentId,
            })),
          },
          timestamp: Date.now(),
          runId: "run1",
          hypothesisId: "H2",
        }),
      }).catch(() => {});
      // #endregion

      // 如果指定了版本，则只返回该版本的按钮权限映射
      if (version) {
        const normalizedVersion = normalizeVersion(version);
        // #region agent log
        fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            location: "version-mapping.mock.ts:763",
            message: "版本号标准化",
            data: {
              versionOriginal: version,
              normalizedVersion,
              filteredBeforeVersion: filtered.length,
              filteredVersions: filtered.map((item) => item.version),
            },
            timestamp: Date.now(),
            runId: "run1",
            hypothesisId: "H1,H5",
          }),
        }).catch(() => {});
        // #endregion
        filtered = filtered.filter((item) => normalizeVersion(item.version) === normalizedVersion);
        // #region agent log
        fetch("http://127.0.0.1:7243/ingest/ea212c6f-5c3e-48a1-bef8-152bbd218e9d", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            location: "version-mapping.mock.ts:766",
            message: "按版本过滤后",
            data: {
              filteredCount: filtered.length,
              filteredItems: filtered.map((item) => ({
                menuId: item.menuId,
                version: item.version,
                normalizedItemVersion: normalizeVersion(item.version),
              })),
            },
            timestamp: Date.now(),
            runId: "run1",
            hypothesisId: "H1,H5",
          }),
        }).catch(() => {});
        // #endregion
      }

      // 调试日志（仅在开发环境）
      if (typeof process !== "undefined" && process.env?.NODE_ENV === "development") {
        console.log(
          `[getByParentId] parentId: ${parentIdStr}, version: ${version}, 找到 ${filtered.length} 条记录`
        );
        console.log(
          `[getByParentId] 版本映射表总数: ${versionMappingTable.length}, 按钮权限总数: ${versionMappingTable.filter((item) => item.type === 2).length}`
        );
      }

      return {
        code: "0",
        result: filtered,
        msg: "一切ok",
      };
    },
  },

  // 更新指定按钮权限指定版本的接口URL - POST gtw/version-mapping/update-api-url
  {
    url: "gtw/version-mapping/update-api-url",
    method: ["POST"],
    body({ body }) {
      const menuId = body?.menuId ? String(body.menuId) : undefined;
      const version = body?.version;
      const apiUrl = body?.apiUrl;

      if (!menuId || !version || !apiUrl) {
        return {
          code: "1",
          result: null,
          msg: "按钮权限ID、版本号和接口URL不能为空",
        };
      }

      const normalizedVersion = normalizeVersion(version);
      const index = versionMappingTable.findIndex(
        (item) =>
          String(item.menuId) === menuId && normalizeVersion(item.version) === normalizedVersion
      );

      if (index === -1) {
        return {
          code: "1",
          result: null,
          msg: "未找到对应的版本映射",
        };
      }

      versionMappingTable[index].apiUrl = apiUrl;
      versionMappingTable[index].updateTime = new Date().toISOString();

      return {
        code: "0",
        result: versionMappingTable[index],
        msg: "更新成功",
      };
    },
  },
]);
