import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { log } from "../common/logger.mjs";
import { FMTK_PACKAGE_NAME, PATHS } from "../common/constants.mjs";
import { assertNodeVersion, isWin, spawnCrossPlatform, detectFactorioExe, spawnNodeScript } from "../common/platform.mjs";
import { readJsoncFile } from "../common/jsonc.mjs";
import { normalizePath } from '../common/utils.mjs'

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
  const [, pkg] = readJsoncFile(pkgPath, { requireObject: true });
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
 * Locate local offline doc-html folder relative to the Factorio executable path.
 * 根据游戏主程序路径推导并定位本地离线 doc-html 文档目录。
 */
function findLocalDocDir(exePath) {
  if (!exePath) return "";
  const roots = [
    path.dirname(path.dirname(path.dirname(exePath))), // Windows & Linux: .../Factorio/bin/x64/factorio
    path.dirname(path.dirname(exePath)),               // macOS .app: .../factorio.app/Contents/MacOS/factorio
  ];
  return roots
    .map((root) => path.join(root, "doc-html"))
    .find((dir) => fs.existsSync(path.join(dir, "runtime-api.json"))) ?? ""
}

/**
 * Execute global fmtk command safely with forwarded CLI arguments.
 * 校验 Node 版本后安全执行 fmtk 命令并透传所有命令行参数。
 *
 * @param {any[]} args - 参数说明
 * @returns {number} 返回值说明
 */
export function runFmtk(args) {
  assertNodeVersion();
  // 1. Prefer direct Node execution of fmtk-cli.js / 优先使用当前 Node 进程直接运行 fmtk-cli.js
  const cliScript = resolveFmtkCliScript();
  if (!cliScript) {
    log.error(`[Error] ${FMTK_PACKAGE_NAME} is not installed globally. Please run "Factorio: Install FMTK" first.`);
    return 1;
  }
  const res = spawnNodeScript(cliScript, args);
  return res.status ?? 1;
}

/**
 * Generate the LuaLS API library via fmtk docs, preferring local offline doc-html when the Factorio executable provides it and exiting the process on failure.
 * 通过 fmtk docs 生成 LuaLS API 库，优先使用由 Factorio 可执行文件定位到的本地离线 doc-html 文档，生成失败时直接终止进程。
 *
 * @param {string} configuredExe - User-configured path to the Factorio executable, used to detect the installation and locate the local offline doc-html directory (runtime-api.json / prototype-api.json). / 用户配置的 Factorio 可执行文件路径，用于探测游戏安装位置并定位本地离线 doc-html 文档目录（runtime-api.json / prototype-api.json）。
 * @returns {string} Normalized path to the generated LuaLS library directory (PATHS.lualsAddonDir/factorio/library). / 生成的 LuaLS 库目录的规范化路径（PATHS.lualsAddonDir/factorio/library）。
 */
export function generateApiLibrary(configuredExe) {
  const outDir = PATHS.lualsAddonDir;
  const libPath = normalizePath(path.join(outDir, "factorio", "library"));
  const docDir = findLocalDocDir(detectFactorioExe(configuredExe));

  const fmtkArgs = [
    "docs",
    ...(docDir ? [
      "-d", path.join(docDir, "runtime-api.json"),
      "-p", path.join(docDir, "prototype-api.json"),
    ] : []),
    outDir,
  ];
  
  docDir
    ? log.step.info(`Local game docs found at ${docDir}. Generating LuaLS library offline...`,)
    : log.step.warn("Local doc-html not found. Fetching API docs online...");

  const status = runFmtk(fmtkArgs);
  if (status !== 0) process.exit(status);

  // Only emit intermediate success log in terminal mode;
  // 仅在终端模式下输出中间成功日志；
  log.step.success(`API library generated at -> ${libPath}`);

  return libPath;
}
