import { defineMock } from "./base";

export default defineMock([
  {
    url: "gtw/dbres/devicebind/list",
    method: ["POST"],
    body: {
      code: 0,
      data: {
        total: 2,
        deviceBinds: [
          //每个元素为 一个设备的绑定信息
          {
            binds: [
              {
                name: "ems4_v2_4_0",
                description: "xx设备绑定xx项目资源",
                id: "DEVICE_BINDING--1",
                pvrId: "PVR--1",
              },
            ],
            deviceId: "148o40g1000devx8awp24xu2009f41r4",
          },
        ],
      },
      message: "OK",
    },
  },

  // 查询设备总览 - POST gtw/device/overview
  {
    url: "gtw/device/overview",
    method: ["POST"],
    body({ body }) {
      // 可以根据 deviceTypeId 返回不同的数据
      const deviceTypeId = body?.deviceTypeId;

      // 模拟设备概览数据
      const mockData = {
        total: 150,
        online: 85,
        offline: 35,
        activated: 20,
        disabled: 5,
        unactivated: 5,
      };

      // 如果指定了设备类型ID，可以返回不同的数据
      if (deviceTypeId) {
        // 可以根据不同的设备类型返回不同的数据
        return {
          code: "0",
          result: {
            total: 50,
            online: 30,
            offline: 10,
            activated: 5,
            disabled: 2,
            unactivated: 3,
          },
          msg: "获取设备概览成功",
        };
      }

      return {
        code: "0",
        result: mockData,
        msg: "获取设备概览成功",
      };
    },
  },
]);
