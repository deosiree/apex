import { defineMock } from "./base";

export default defineMock([
  {
    url: "gtw/device/list",
    method: ["POST"],
    body: {
      code: "0",
      data: {
        list: [
          {
            id: 0,
            productId: 1,
            productDesc: "测试产品11",
            tenantId: 0,
            deviceKey: "aaer234243awe",
            deviceName: "设备一",
            deviceDesc: "网管及",
            deviceSecret: "43",
            status: 0,
            lastOnlineTime: "2025/07/31 12:32:32",
            deleted: false,
          },
          {
            id: 1,
            productId: 3,
            productDesc: "测试产品22",
            tenantId: 0,
            deviceKey: "sadsa",
            deviceName: "设备er",
            deviceDesc: "dfsd",
            deviceSecret: "43",
            status: 1,
            lastOnlineTime: "2025/07/31 12:32:32",
            deleted: false,
          },
        ],
        total: 2,
      },
      message: "成功",
    },
  },
  {
    url: "gtw/device/overview",
    method: ["GET"],
    body: {
      code: "0",
      data: {
        Total: 20,
        Online: 0,
        Activated: 0,
      },
      message: "成功",
    },
  },
  {
    url: "gtw/device/import",
    method: ["POST"],
    body: {
      code: "0",
      data: {},
      message: "OK",
    },
  },
]);
