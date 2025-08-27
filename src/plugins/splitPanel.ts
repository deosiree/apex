import VueSplit from "vue3-split-panel";

import type { App } from "vue";
export function setupSplitPanel(app: App) {
  app.use(VueSplit);
}
