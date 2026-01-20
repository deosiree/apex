import { createApp, h, reactive } from "vue";
import UploadProgress from "./index.vue";
export interface UploadProgressInstance {
  update: (percentage: number, uploadedSize?: number) => void;
  setUploading?: (uploading: boolean) => void;
  destroy: () => void;
}
export function showUploadProgress(options: {
  fileName: string;
  fileSize: number;
  uploadedSize?: number;
  percentage?: number;
  container?: HTMLElement | string;
  canCancel?: boolean;
  onCancel?: () => void;
  onRetry?: () => void;
}): UploadProgressInstance {
  const { container = "body", canCancel, ...rest } = options;
  const parentEl = typeof container === "string" ? document.querySelector(container)! : container;

  // 核心：响应式状态
  const state = reactive({
    percentage: rest.percentage ?? 0,
    uploadedSize: rest.uploadedSize ?? 0,
    isUploading: true,
  });

  const app = createApp({
    render() {
      return h(UploadProgress, {
        ...rest,
        percentage: state.percentage,
        uploadedSize: state.uploadedSize,
        isUploading: state.isUploading,
        canCancel,
      });
    },
  });

  const mountEl = document.createElement("div");
  parentEl.appendChild(mountEl);
  app.mount(mountEl);

  return {
    /** 更新进度 */
    update(percentage: number, uploadedSize?: number) {
      state.percentage = percentage;
      if (uploadedSize !== undefined) {
        state.uploadedSize = uploadedSize;
      }
    },

    /** 更新上传状态（可选） */
    setUploading(uploading: boolean) {
      state.isUploading = uploading;
    },

    /** 销毁 */
    destroy() {
      app.unmount();
      mountEl.remove();
    },
  };
}
