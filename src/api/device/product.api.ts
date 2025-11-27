import request from "@/utils/request";
// 菜单基础URL
const PRODUCT_BASE_URL = "/gtw/product";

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
      method: "post",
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
      method: "post",
      data,
    });
  },
  /**
   * 导入产品
   *
   * @param deptId 部门ID
   * @param file 导入文件
   */
  import(file: File) {
    const formData = new FormData();
    formData.append("file", file);
    return request<any, ExcelResult>({
      url: `${PRODUCT_BASE_URL}/import`,
      method: "post",
      data: formData,
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },
  /** 下载用户导入模板 */
  downloadTemplate() {
    return request({
      url: `${PRODUCT_BASE_URL}/template`,
      method: "get",
      responseType: "blob",
    });
  },
};
export default ProductAPI;
/** 产品表单对象 */
export interface ProductForm {
  /** 产品型号 */
  productType?: string;
  /** 产品名称 */
  productKey?: string;
  /** 产品别名 */
  productAlias?: string;
  /** 产品描述 */
  productDesc?: string;
  id?: string | number | undefined | null;
  Id?: string;
  Key?: string;
  Desc?: string;
}

/** 产品分页对象分页对象 */
export interface ProductPageVO {
  id?: number | string;
}

export interface ProductPageQuery extends PageQuery {
  /** 搜索关键字 */
  keywords?: string;
  productId?: number | null | undefined;
}

export enum PACKAGE_STATUS {
  DRAFT = 1, // 草稿
}
