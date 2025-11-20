import { createApp } from "vue";
import App from "./App.vue";
import setupPlugins from "@/plugins";

// 暗黑主题样式
import "element-plus/theme-chalk/dark/css-vars.css";
import "vxe-table/lib/style.css";
// 暗黑模式自定义变量
import "@/styles/dark/css-vars.css";
import "@/styles/index.scss";
import "uno.css";

// 过渡动画
import "animate.css";

// 自动为某些默认事件（如 touchstart、wheel 等）添加 { passive: true },提升滚动性能并消除控制台的非被动事件监听警告
import "default-passive-events";
import "@/assets/iconfont/iconfont.css";
import { registerQiankunLifecycle, renderStandalone } from "@/plugins/qiankun"; // 引入阿里云字体图标css

// 显式导入布局组件，确保样式在打包时被包含（side-effect import）
import "@/layouts/views/QianKunLayout.vue";
import "@/layouts/views/LeftLayout.vue";
// 将原有配置逻辑封装成函数
function createAppInstance() {
  const app = createApp(App);
  app.use(setupPlugins);
  return app;
}

// 注册 qiankun 生命周期钩子
registerQiankunLifecycle(createAppInstance);

// 独立运行时直接挂载
renderStandalone(createAppInstance);
