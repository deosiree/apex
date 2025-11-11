import { ref } from "vue";
import { ElMessage } from "element-plus";
import productApi from "@/api/device/product.api";
import deviceApi from "@/api/device/device.api";

export function useProductData() {
  const productOptions = ref<Array<{ label: string; value: string }>>([]);
  const versionOptions = ref<Array<{ label: string; value: string }>>([]);

  // 获取产品列表
  const loadProductOptions = async (): Promise<void> => {
    try {
      const res = await productApi.get({
        page: 1,
      });
      if (res.list && Array.isArray(res.list)) {
        productOptions.value = res.list.map((product: any) => ({
          label: product.productDesc || product.productKey,
          value: product.id,
        }));
      }
    } catch (error) {
      console.error("获取产品列表失败:", error);
      ElMessage.error("获取产品列表失败");
    }
  };

  // 获取版本列表
  const getVersionList = async (productId: string): Promise<void> => {
    if (!productId) {
      versionOptions.value = [];
      return;
    }
    try {
      const res = await deviceApi.getDeviceVersionList({ productId });
      if (res.list && Array.isArray(res.list)) {
        versionOptions.value = res.list.map((item: any) => ({
          label: item,
          value: item,
        }));
      } else {
        versionOptions.value = [];
      }
    } catch (error) {
      console.error("获取版本列表失败:", error);
      ElMessage.error("获取版本列表失败");
      versionOptions.value = [];
    }
  };

  return {
    productOptions,
    versionOptions,
    loadProductOptions,
    getVersionList,
  };
}
