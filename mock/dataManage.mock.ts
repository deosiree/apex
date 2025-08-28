import { defineMock } from "./base";

export default defineMock([
  // {
  //   url: "gtw/dbres/field",
  //   method: ["POST"],
  //   body: (req: any) => {
  //     const { id } = req.body || {};
  //
  //     // 根据不同的表ID返回不同的字段数据
  //
  //     const isrdb = id.includes("0");
  //     if (isrdb) {
  //       const fields = [];
  //       fields.push({
  //         id: "uuid",
  //         name: "name",
  //         type: 12,
  //         length: 0,
  //         isKey: true,
  //         isNullable: true,
  //         description: "string",
  //       });
  //       fields.push({
  //         id: "dddd",
  //         name: "phone",
  //         type: 12,
  //         length: 0,
  //         isKey: false,
  //         isNullable: false,
  //         description: "phone字段",
  //       });
  //       return {
  //         code: 0,
  //         data: {
  //           type: "rdbField",
  //           fields,
  //         },
  //         message: "OK",
  //       };
  //     } else {
  //       const fields = [];
  //       fields.push({
  //         id: "uuid",
  //         name: "string",
  //         type: 12,
  //         description: "string",
  //       });
  //       return {
  //         code: 0,
  //         data: {
  //           type: "rdbField",
  //           fields,
  //           tagName: ["n", "adj", "adv"],
  //         },
  //         message: "OK",
  //       };
  //     }
  //   },
  // },
  // {
  //   url: "gtw/dbres/tree",
  //   method: ["POST"],
  //   body: {
  //     code: 0,
  //     message: "OK",
  //     data: {
  //       instances: [
  //         {
  //           id: "0000",
  //           name: "postgres",
  //           type: "instance",
  //           instanceType: "rdb",
  //           description: "实例",
  //           children: [
  //             {
  //               id: "1111",
  //               name: "postgres",
  //               type: "database",
  //               description: "库",
  //               children: [
  //                 {
  //                   id: "uuid-3",
  //                   name: "public",
  //                   type: "schema",
  //                   description: "模式",
  //                   children: [
  //                     {
  //                       id: "uuid-07",
  //                       name: "sys_api",
  //                       type: "table",
  //                       description: "表",
  //                     },
  //                   ],
  //                 },
  //               ],
  //             },
  //           ],
  //         },
  //         {
  //           id: "44444",
  //           name: "influxdb",
  //           type: "instance",
  //           instanceType: "hisdb",
  //           description: "实例",
  //           children: [
  //             {
  //               id: "67544",
  //               name: "string",
  //               type: "database",
  //               description: "库",
  //               children: [
  //                 {
  //                   id: "ddddd",
  //                   name: "history",
  //                   type: "table",
  //                   description: "表",
  //                 },
  //               ],
  //             },
  //           ],
  //         },
  //       ],
  //     },
  //   },
  // },
  // {
  //   url: "gtw/dbres/instance/create",
  //   method: ["POST"],
  //   body: {
  //     code: 0,
  //     message: "OK",
  //     data: {
  //       id: Math.random().toString(36).substring(2, 10),
  //     },
  //   },
  // },
  // {
  //   url: "gtw/dbres/instance/update",
  //   method: ["POST"],
  //   body: {
  //     code: 0,
  //     message: "OK",
  //   },
  // },
  // {
  //   url: "gtw/dbres/database/update",
  //   method: ["POST"],
  //   body: {
  //     code: 0,
  //     message: "OK",
  //   },
  // },
  // {
  //   url: "gtw/dbres/schema/update",
  //   method: ["POST"],
  //   body: {
  //     code: 0,
  //     message: "OK",
  //   },
  // },
  // {
  //   url: "gtw/dbres/delete",
  //   method: ["POST"],
  //   body: {
  //     code: 0,
  //     message: "OK",
  //   },
  // },
  // {
  //   url: "gtw/dbres/database/create",
  //   method: ["POST"],
  //   body: {
  //     code: 0,
  //     message: "OK",
  //     data: {
  //       id: Math.random().toString(36).substring(2, 10),
  //     },
  //   },
  // },
]);
