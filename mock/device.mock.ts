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
            deviceDesc: "网关机1",
            deviceSecret: "43",
            status: 0,
            lastOnlineTime: "2025/07/31 12:32:32",
            deleted: false,
            machineCode: "cccc",
          },
          {
            id: 1,
            productId: 3,
            productDesc: "测试产品22",
            tenantId: 0,
            deviceKey: "sadsa",
            deviceName: "设备二",
            deviceDesc: "dfsd",
            deviceSecret: "43",
            status: 1,
            lastOnlineTime: "2025/07/31 12:32:32",
            deleted: false,
            machineCode: "cccc",
          },
          {
            id: 2,
            productId: 5,
            productDesc: "测试产品22234354",
            tenantId: 0,
            deviceKey: "sad55sa",
            deviceName: "设备三",
            deviceDesc: "网关机三",
            deviceSecret: "43",
            status: 2,
            lastOnlineTime: "2025/07/31 12:32:32",
            deleted: false,
            machineCode: "cccc",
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
