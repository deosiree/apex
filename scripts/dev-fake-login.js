import { chromium } from "playwright";

/**
 * 简单命令行参数解析
 * 现在只提供一个 token，同时赋值给 access_token 和 refresh_token。
 *
 * 支持两种用法：
 * 1）位置参数：
 *    pnpm fake-login -- <token>
 * 2）命名参数：
 *    pnpm fake-login -- --token xxx [--url http://localhost:8081]
 */
function parseArgs(argv) {
  const result = {
    token: null,
    url: "http://localhost:8081",
  };

  const positionals = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    if (arg === "--token" && i + 1 < argv.length) {
      result.token = argv[++i];
    } else if (arg.startsWith("--token=")) {
      result.token = arg.substring("--token=".length);
    } else if (arg === "--url" && i + 1 < argv.length) {
      result.url = argv[++i];
    } else if (arg.startsWith("--url=")) {
      result.url = arg.substring("--url=".length);
    } else {
      // 其他参数当作位置参数
      positionals.push(arg);
    }
  }

  // 如果命名参数没传，尝试使用位置参数
  if (!result.token && positionals.length >= 1) {
    result.token = positionals[0];
  }

  if (!result.token) {
    console.error(
      "[dev-fake-login] 缺少 token 参数。\n" +
        "用法示例：\n" +
        "  pnpm fake-login -- <token>\n" +
        "或：\n" +
        "  pnpm fake-login -- --token xxx [--url http://localhost:8081]\n",
    );
    process.exit(1);
  }

  return result;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForServer(page, url) {
  const maxRetries = 5;
  const retryDelayMs = 3000;

  for (let i = 0; i < maxRetries; i++) {
    try {
      console.log(`[dev-fake-login] 尝试访问：${url}（第 ${i + 1}/${maxRetries} 次）`);
      await page.goto(url, {
        waitUntil: "networkidle",
        timeout: 10000,
      });
      console.log("[dev-fake-login] 页面访问成功。");
      return;
    } catch (error) {
      console.warn(
        `[dev-fake-login] 访问 ${url} 失败：${error?.message || error}.`,
      );
      if (i === maxRetries - 1) {
        throw new Error(
          `[dev-fake-login] 多次重试仍无法访问 ${url}，请确认 dev 服务已通过 npm run dev / pnpm dev 启动。`,
        );
      }
      console.log(
        `[dev-fake-login] ${retryDelayMs}ms 后重试...`,
      );
      await sleep(retryDelayMs);
    }
  }
}

async function main() {
  const { token, url } = parseArgs(process.argv.slice(2));

  console.log("[dev-fake-login] 目标地址：", url);
  console.log("[dev-fake-login] 准备启动浏览器并执行假登录...");

  const browser = await chromium.launch({
    headless: false, // 保持有界面，方便调试
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await waitForServer(page, url);

    // 在页面上下文中写入 sessionStorage
    await page.evaluate(
      ({ token }) => {
        sessionStorage.setItem("access_token", token);
        sessionStorage.setItem("refresh_token", token);
        sessionStorage.setItem("dev_fake_login", "1");
        console.log(
          "[dev-fake-login] 已通过脚本写入 sessionStorage 中的 access_token / refresh_token（同一 token）。",
        );
      },
      { token },
    );

    // 刷新一次页面，让现有业务逻辑按「已登录」状态重新初始化
    await page.reload({ waitUntil: "networkidle" });

    console.log(
      "[dev-fake-login] 假登录流程已完成，浏览器窗口已保持打开，您可以继续在页面中调试。",
    );

    // 注意：这里不主动关闭 browser，让你保持当前会话
  } catch (error) {
    console.error("[dev-fake-login] 执行失败：", error);
    await browser.close();
    process.exit(1);
  }
}

main().catch(async (error) => {
  console.error("[dev-fake-login] 未捕获异常：", error);
  process.exit(1);
});

