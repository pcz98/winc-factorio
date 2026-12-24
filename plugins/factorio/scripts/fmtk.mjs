import { execSync, spawnSync } from "child_process";
import fs from "fs";
import path from "path";
import { FMTK_PACKAGE_NAME } from "./constants.mjs";
import { assertNodeVersion, isWin, spawnCrossPlatform } from "./platform.mjs";
import { readJsoncSafe } from "./utils.mjs";

/**
 * Resolve the underlying fmtk-cli.js entry point from global npm modules.
 * 从全局 npm 根目录定位底层 fmtk-cli.js 入口文件路径（避免受系统 PATH 或 .cmd 包装器影响）。
 */
export function resolveFmtkCliScript() {
  try {
    const npmCmd = isWin ? "npm.cmd" : "npm";
    const root = execSync(`${npmCmd} root -g`, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    const cliPath = path.join(root, FMTK_PACKAGE_NAME, "dist", "fmtk-cli.js");
    if (fs.existsSync(cliPath)) return cliPath;
  } catch {
    // Fallback if npm root lookup fails / 获取全局目录失败时返回空字符串
  }
  return "";
}

/**
 * Read installed FMTK version string from its package.json, or null if not installed.
 * 直接读取全局 factoriomod-debug 的 package.json 获取已安装版本号，未安装时返回 null。
 */
export function getInstalledFmtkVersion() {
  const cliScript = resolveFmtkCliScript();
  if (!cliScript) return null;

  const pkgPath = path.join(
    path.dirname(path.dirname(cliScript)),
    "package.json",
  );
  const pkg = readJsoncSafe(pkgPath);
  return pkg?.version ? `v${pkg.version}` : "installed";
}

/**
 * Install factoriomod-debug globally via npm.
 * 通过全局 npm 安装 factoriomod-debug 工具包。
 */
export function installFmtkGlobal() {
  const res = spawnCrossPlatform("npm", ["install", "-g", FMTK_PACKAGE_NAME]);
  return res.status ?? 1;
}

/**
 * Execute global fmtk command safely with forwarded CLI arguments.
 * 校验 Node 版本后安全执行 fmtk 命令并透传所有命令行参数。
 */
export function runFmtk(args) {
  assertNodeVersion();

  // 1. Prefer direct Node execution of fmtk-cli.js / 优先使用当前 Node 进程直接运行 fmtk-cli.js
  const cliScript = resolveFmtkCliScript();
  if (cliScript) {
    const res = spawnSync(process.execPath, [cliScript, ...args], {
      stdio: "inherit",
    });
    return res.status ?? 1;
  }

  // 2. Fallback to system fmtk binary / 兜底方案：回退调用系统环境中的 fmtk 命令
  const res = spawnCrossPlatform("fmtk", args);
  return res.status ?? 1;
}
