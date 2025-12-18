/**
 * 数据类型定义
 */

export interface TreeNode {
  id: string;
  name: string;
  alias?: string;
  type: string;
  description: string;
  children?: TreeNode[];
  fields?: TableField[]; // 添加字段数据存储
  tagNames?: string[]; // 可选：表的标签集合
  typeName?: string; // keyInfo 的类型名称，用于区分图标
  keyName?: string; // keyInfo 的显示名称
}

export interface QueryColumn {
  prop: string;
  name: string;
  type?: string;
}

export interface ListItem {
  id: string;
  value: string;
  score?: number; // zset 类型的分数
  key?: string; // hash 类型的键
}

export interface TabItem {
  id: string;
  name: string;
  type: string;
  tabType?: "open" | "query" | "string" | "hash" | "zset" | "list" | "set"; // 打开表、查询页面、string编辑页面或其他Redis类型
  queryContent?: string; // 查询页面的SQL内容
  queryResults?: any[]; // 查询结果数据
  queryError?: string; // 查询错误信息
  queryColumns?: QueryColumn[]; // 查询结果的列定义
  queryInfo?: {
    executionTime?: number; // 执行时间（毫秒）
    rowCount?: number; // 行数
    columnCount?: number; // 列数
    executedAt?: string; // 执行时间
  }; // 查询信息
  queryActiveTab?: string; // 查询结果区域的激活tab（data/info）
  stringKey?: string; // string类型的key
  stringValue?: string; // string类型的value
  stringDataId?: string; // string类型的数据ID
  listItems?: ListItem[]; // list/set/zset/hash 类型的数据项
  listDataId?: string; // list/set/zset/hash 类型的数据ID
  filterMode?: string; // 筛选模式：全文匹配等
  ttl?: any;
}

export interface TableField {
  id: string | number;
  name: string;
  type: string;
  length?: string | number;
  isKey?: boolean;
  isNullable?: boolean;
  description: string;
  dataType?: number;
  isIndex?: boolean;
  isTag?: boolean;
  hasMapping?: boolean; //是否做了关联
  cdbDataId?: string; //关联的缓存库数据ID
  cdbKeyPattern?: string; //关联的缓存库数据keyPattern
  tsdbDataId?: string; //关联的时序数据库数据ID
  tsdbFieldName?: string; //关联的时序数据库数据字段名
}

export interface SelectionRange {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
}

// 打开表的分页信息（每个 tab 对应自己的分页信息）
export interface TablePagination {
  page: number;
  limit: number;
  total: number;
}
