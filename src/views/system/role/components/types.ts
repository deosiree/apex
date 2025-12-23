import { MenuTypeEnum } from "@/enums/system/menu.enum";

// 权限节点类型定义
export interface PermNode {
  id?: number | string;
  ID?: number | string;
  menuName?: string;
  type?: MenuTypeEnum;
  children?: PermNode[];
}

// 权限分配提交数据
export interface PermissionSubmitData {
  roleId: string | number;
  menuIds: number[];
}

// 统一ID类型
export type MenuId = number | string;
