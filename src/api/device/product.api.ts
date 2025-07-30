import request from "@/utils/request";
import { RouteVO } from "@/api/system/menu.api";
// 菜单基础URL
const PRODUCT_BASE_URL = "/dev/product";

const ProductAPI = {
  get(data: any) {
    return request<any, any>({
      url: `${PRODUCT_BASE_URL}/list`,
      method: "post",
      data,
    });
  },
  //修改产品
  update(data: ProductForm) {
    return request<any, any>({
      url: `${PRODUCT_BASE_URL}/update`,
      method: "put",
      data,
    });
  },
  //新增产品
  create(data: ProductForm) {
    return request<any, any>({
      url: `${PRODUCT_BASE_URL}/create`,
      method: "post",
      data,
    });
  },
  delete(data: any) {
    return request<any, any>({
      url: `${PRODUCT_BASE_URL}/delete`,
      method: "delete",
      data,
    });
  },
};
export default ProductAPI;
/** 产品表单对象 */
export interface ProductForm {
  /** 产品标识 */
  productKey?: string;
  /** 产品描述 */
  productDesc?: string;
  id?: string;
  Id?: string;
  Key?: string;
  Desc?: string;
}

/** 产品分页对象分页对象 */
export interface ProductPageVO {
  id?: string;
}

export interface ProductPageQuery extends PageQuery {
  /** 搜索关键字 */
  keywords?: string;
}
