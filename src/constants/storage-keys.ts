/**
 * 存储键常量统一管理
 * 包括 localStorage、sessionStorage 等各种存储的键名
 */

//标题
export const logoName = "Sieyuan Nebula";

// 🔐 用户认证相关
export const ACCESS_TOKEN_KEY = "access_token";
export const REFRESH_TOKEN_KEY = "refresh_token";
export const REMEMBER_ME_KEY = "remember_me";

// 📊 数据缓存相关
export const DICT_CACHE_KEY = "dict_cache";

// 🎨 系统设置相关
export const SHOW_TAGS_VIEW_KEY = "showTagsView";
export const SHOW_APP_LOGO_KEY = "showAppLogo";
export const SHOW_WATERMARK_KEY = "showWatermark";
export const LAYOUT_KEY = "layout";
export const SIDEBAR_COLOR_SCHEME_KEY = "sidebarColorScheme";
export const THEME_KEY = "theme";
export const THEME_COLOR_KEY = "themeColor";

// 🎯 功能分组的键映射对象

// 认证相关键集合
export const AUTH_KEYS = {
  ACCESS_TOKEN: ACCESS_TOKEN_KEY,
  REFRESH_TOKEN: REFRESH_TOKEN_KEY,
  REMEMBER_ME: REMEMBER_ME_KEY,
} as const;

// 缓存相关键集合
export const CACHE_KEYS = {
  DICT_CACHE: DICT_CACHE_KEY,
} as const;

// 设置相关键集合
export const SETTINGS_KEYS = {
  SHOW_TAGS_VIEW: SHOW_TAGS_VIEW_KEY,
  SHOW_APP_LOGO: SHOW_APP_LOGO_KEY,
  SHOW_WATERMARK: SHOW_WATERMARK_KEY,
  SIDEBAR_COLOR_SCHEME: SIDEBAR_COLOR_SCHEME_KEY,
  LAYOUT: LAYOUT_KEY,
  THEME_COLOR: THEME_COLOR_KEY,
  THEME: THEME_KEY,
} as const;

// 📦 所有存储键的统一集合
export const ALL_STORAGE_KEYS = {
  ...AUTH_KEYS,
  ...CACHE_KEYS,
  ...SETTINGS_KEYS,
} as const;

//自定义表格的字段对照
export const DATA_TYPE_OPTIONS = [
  { label: "UNKNOWN", value: 0 },
  { label: "BOOL", value: 1 },
  { label: "BYTE", value: 2 },
  { label: "OCTET", value: 3 },
  { label: "SHORT", value: 4 },
  { label: "USHORT", value: 5 },
  { label: "LONG", value: 6 },
  { label: "ULONG", value: 7 },
  { label: "LONGLONG", value: 8 },
  { label: "ULONGLONG", value: 9 },
  { label: "FLOAT", value: 10 },
  { label: "DOUBLE", value: 11 },
  { label: "STRING", value: 12 },
  { label: "TIMESTAMP", value: 13 },
  { label: "TIME", value: 14 },
  { label: "RTIME", value: 15 },
  { label: "STIME", value: 16 },
  { label: "RSTIME", value: 17 },
  { label: "DATE", value: 18 },
  { label: "JSON", value: 19 },
];

export const DEFAULT_HIS_TABLE_COLUMNS = [
  { field: "name", title: "名称", width: 200, editRender: { name: "input" } },
  {
    field: "type",
    title: "类型",
    width: 150,
    editRender: {
      name: "select",
      options: [
        { label: "UNKNOWN", value: 0 },
        { label: "BOOL", value: 1 },
        { label: "BYTE", value: 2 },
        { label: "OCTET", value: 3 },
        { label: "SHORT", value: 4 },
        { label: "USHORT", value: 5 },
        { label: "LONG", value: 6 },
        { label: "ULONG", value: 7 },
        { label: "LONGLONG", value: 8 },
        { label: "ULONGLONG", value: 9 },
        { label: "FLOAT", value: 10 },
        { label: "DOUBLE", value: 11 },
        { label: "STRING", value: 12 },
        { label: "TIMESTAMP", value: 13 },
        { label: "TIME", value: 14 },
        { label: "RTIME", value: 15 },
        { label: "STIME", value: 16 },
        { label: "RSTIME", value: 17 },
        { label: "DATE", value: 18 },
        { label: "JSON", value: 19 },
      ],
      immediate: true,
      autofocus: true,
    },
  },
  { field: "description", title: "字段描述", width: 200, editRender: { name: "input" } },
];

export const Device_STATUS = [
  {
    label: "未激活",
    value: 1,
  },
  {
    label: "离线",
    value: 2,
  },
  {
    label: "在线",
    value: 3,
  },
];
//映射设备状态
export const STATUS_MAP = {
  "0": "全部",
  "1": "待确认",
  "2": "待推送",
  "3": "已推送",
  "4": "升级中",
  "5": "升级成功",
  "6": "升级失败",
  "7": "已取消",
};

export const specialRoles = [
  "超级管理员",
  "运维管理员",
  "系统管理员",
  "开发人员",
  "审计管理员",
  "系统审计员",
  "系统运维员",
  "系统开发员",
];
export const specialTreeRoot = ["管理中心", "运维中心", "开发中心"];

/**
 * 角色与必选菜单的映射关系
 * key: 角色名称
 * value: 必选菜单名称数组
 */
export const roleRequiredMenus: Record<string, string[]> = {
  运维管理员: ["运维中心"],
  系统运维员: ["运维中心"], // 系统运维员默认全选运维中心
  开发人员: ["开发中心"],
  系统开发员: ["开发中心"], // 系统开发员默认全选开发中心
  系统管理员: ["管理中心"], // 系统管理员默认全选管理中心
  审计管理员: ["审计日志"],
  系统审计员: ["审计日志"], // 系统审计员默认全选审计日志
};

/**
 * 角色在必选范围内要排除的菜单（例如：系统管理员必选管理中心下除审计日志外）
 * key: 角色名称
 * value: 要排除的菜单名称数组
 */
export const roleExcludeMenus: Record<string, string[]> = {
  系统管理员: ["审计日志"],
};
