import { defineMock } from "./base";

export default defineMock([
  {
    url: "gtw/product/list",
    method: ["POST"],
    body: {
      code: "0",
      data: {
        list: [
          {
            id: 3,
            productKey: "product2",
            productDesc: "测试产品2",
            deleted: false,
          },
          {
            id: 1,
            productKey: "product1",
            productDesc: "测试产品11",
            deleted: false,
          },
          {
            id: 4,
            productKey: "aa",
            productDesc: "bb",
            deleted: false,
          },
        ],
        total: 3,
      },
      message: "成功",
    },
  },
]);
