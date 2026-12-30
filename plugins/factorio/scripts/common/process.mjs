import { log } from "./logger.mjs";

// Prevent Windows from executing binaries/scripts in the current workspace directory first (e.g., local npm.cmd)
// 防止 Windows 在查找可执行文件（如 npm.cmd）时优先执行当前 Mod 目录下的同名文件
if (process.platform === "win32") {
  process.env.NoDefaultCurrentDirectoryInExePath = "1";
}

/**
 * Format fatal uncaught errors and terminate the process cleanly.
 * 格式化致命未捕获异常并安全终止进程（仅在发生未预料崩溃时触发）。
 */
function handleFatalError(err) {
  const message = err instanceof Error ? err.message : String(err);
  log.error(`\n[Plugin Bug] Unexpected error: ${message}`);
  if (err instanceof Error && err.stack) {
    console.error(err.stack);
  }
  process.exit(1);
}

/**
 * Register global uncaughtException and unhandledRejection handlers for CLI entrypoints.
 * 为 CLI 入口脚本注册全局未捕获异常安全网。
 */
export function setupGlobalErrorGuard() {
  process.on("uncaughtException", handleFatalError);
  process.on("unhandledRejection", handleFatalError);
}

/**
 * Extract user CLI arguments and parse `--key=value` flags.
 * 从 process.argv 提取用户命令行参数，支持 `--key=value` 具名读取。
 *
 * @returns {{ args: string[], flags: Record<string, string | boolean> }} Parsed CLI arguments / 解析结果
 */
export function getCliArgs() {
  const args = process.argv.slice(2);
  const flags = Object.fromEntries(
    args
      .filter((arg) => arg.startsWith("--"))
      .map((arg) => {
        const [key, ...rest] = arg.slice(2).split("=");
        return [key, rest.length > 0 ? rest.join("=") : true];
      }),
  );
  return { args, flags };
}
