import type { Directive, DirectiveBinding } from "vue";

import { useUserStore } from "@/store";
import { ROLE_ROOT } from "@/constants";

/**
 * 按钮权限
 */
export const hasPerm: Directive = {
  mounted(el: HTMLElement, binding: DirectiveBinding) {
    const requiredPerms = binding.value;
    // 校验传入的权限值是否合法
    if (!requiredPerms || (typeof requiredPerms !== "string" && !Array.isArray(requiredPerms))) {
      throw new Error(
        "需要提供权限标识！例如：v-has-perm=\"'sys:user:add'\" 或 v-has-perm=\"['sys:user:add', 'sys:user:edit']\""
      );
    }

    const { roles, perms, authorityId } = useUserStore().userInfo;
    // console.log(roles, "roles", perms, authorityId);

    //超级管理员拥有所有权限，如果是"*:*:*"权限标识，则不需要进行权限校验
    // if (roles.includes(ROLE_ROOT) || requiredPerms.includes("*:*:*")) {
    //   return;
    // }

    // 检查权限
    if (perms) {
      const hasAuth = Array.isArray(requiredPerms)
        ? requiredPerms.some((perm) => perms.includes(perm))
        : perms.includes(requiredPerms);

      // 如果没有权限，移除该元素
      if (!hasAuth && el.parentNode) {
        el.parentNode.removeChild(el);
      }
    } else {
      const perms = [
        "sys:user:query",
        "sys:user:add",
        "sys:user:edit",
        "sys:user:delete",
        "sys:user:import",
        "sys:user:export",
        "sys:user:reset-password",

        "sys:role:query",
        "sys:role:add",
        "sys:role:edit",
        "sys:role:delete",

        "sys:config:query",
        "sys:config:add",
        "sys:config:update",
        "sys:config:delete",
        "sys:config:refresh",
      ];
      const hasAuth = Array.isArray(requiredPerms)
        ? requiredPerms.some((perm) => perms.includes(perm))
        : perms.includes(requiredPerms);

      // 如果没有权限，移除该元素
      if (!hasAuth && el.parentNode) {
        el.parentNode.removeChild(el);
      }
    }
  },
};

/**
 * 角色权限指令
 */
export const hasRole: Directive = {
  mounted(el: HTMLElement, binding: DirectiveBinding) {
    const requiredRoles = binding.value;

    // 校验传入的角色值是否合法
    if (!requiredRoles || (typeof requiredRoles !== "string" && !Array.isArray(requiredRoles))) {
      throw new Error(
        "需要提供角色标识！例如：v-has-role=\"'ADMIN'\" 或 v-has-role=\"['ADMIN', 'TEST']\""
      );
    }

    const { roles } = useUserStore().userInfo;

    // 检查是否有对应角色权限
    const hasAuth = Array.isArray(requiredRoles)
      ? requiredRoles.some((role) => roles.includes(role))
      : roles.includes(requiredRoles);

    // 如果没有权限，移除元素
    if (!hasAuth && el.parentNode) {
      el.parentNode.removeChild(el);
    }
  },
};
