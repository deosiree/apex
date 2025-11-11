/**
 * qiankun 配置入口
 * 统一导出 qiankun 相关功能
 */
export { registerQiankunLifecycle, isQiankunEnv, renderStandalone } from "./lifecycle";
export { setGlobalState, handleGlobalStateChange, notifyMainApp, setQiankunProps } from "./actions";
export type { GlobalState } from "./actions";
export { APP_NAME } from "./config";
