import { execSync, spawnSync } from "child_process";
import fs from "fs";
import { MIN_NODE_VERSION, PATHS } from "./constants.mjs";
import { log } from "./logger.mjs";
import { normalizePath } from "./utils.mjs";

export const isWin = process.platform === "win32";
export const isMac = process.platform === "darwin";

/**
 * Verify that the current Node.js runtime meets the minimum version requirement.
 * 校验当前 Node.js 运行时是否满足最低版本要求，不满足时输出标准错误并退出。
 */
export function assertNodeVersion() {
  const [major, minor] = process.versions.node.split(".").map(Number);
  const { major: reqMajor, minor: reqMinor } = MIN_NODE_VERSION;
  const isSupported = major > reqMajor || (major === reqMajor && minor >= reqMinor);
  if (isSupported) return;
  log.error(`[Error] Node.js v${reqMajor}.${reqMinor}+ is required (current: v${process.versions.node}).`);
  process.exit(1);
}

/**
 * Execute a CLI command safely across Windows (.cmd wrapper) and Unix platforms.
 * 跨平台安全执行命令行工具（Windows 自动通过 cmd.exe 调用 .cmd 包装器，Unix 直接执行）。
 */
export function spawnCrossPlatform(cmd, args = [], options = { stdio: "inherit" },) {
  return isWin
    ? spawnSync("cmd.exe", ["/d", "/s", "/c", `${cmd}.cmd`, ...args], options)
    : spawnSync(cmd, args, options);
}

/**
 * Clipboard command strategies ordered by platform and preference.
 * 按平台与优先级排列的剪贴板写入策略表。
 */
const CLIPBOARD_STRATEGIES = isWin ? [{ cmd: "clip", args: [] }]
  : isMac ? [{ cmd: "pbcopy", args: [] }] : [
    { cmd: "wl-copy", args: [] },
    { cmd: "xclip", args: ["-selection", "clipboard"] },
    { cmd: "xsel", args: ["--clipboard", "--input"] },
  ];

/**
 * Copy text to system clipboard across Windows, macOS, and Linux (Wayland & X11).
 * 跨平台将文本写入系统剪贴板，自动匹配当前平台可用的剪贴板工具。
 */
export function copyToClipboard(text) {
  const strategy = CLIPBOARD_STRATEGIES.find(
    ({ cmd }) =>
      isWin ||
      isMac ||
      spawnSync("which", [cmd], { stdio: "ignore" }).status === 0,
  );
  if (!strategy) return false;
  const { error, status } = spawnSync(strategy.cmd, strategy.args, {
    input: text,
    encoding: "utf8",
  });
  return !error && status === 0;
}

/**
 * Query Windows Steam registry for Factorio executable path.
 * 查询 Windows Steam 注册表以获取异星工厂主程序路径。
 */
function detectFromWinRegistry() {
  try {
    const out = execSync(
      `reg query "${PATHS.winRegistryKey}" /v InstallLocation`,
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    );
    const rawDir = out.match(/InstallLocation\s+REG_SZ\s+(.+)/)?.[1];
    if (!rawDir) return "";
    const cleanDir = normalizePath(rawDir.replace(/[\x00-\x1F\s]+$/, ""));
    const exe = `${cleanDir}/bin/x64/factorio.exe`;
    return fs.existsSync(exe) ? exe : "";
  } catch {
    return "";
  }
}

/**
 * Auto-detect local Factorio executable path.
 * 自动探测游戏主程序路径（用户配置 -> Windows 注册表 -> 各平台标准路径）。
 */
export function detectFactorioExe(configuredPath = "") {
  if (configuredPath && fs.existsSync(configuredPath)) {
    return normalizePath(configuredPath);
  }
  if (isWin) {
    return detectFromWinRegistry() || (fs.existsSync(PATHS.winDefaultExe) ? PATHS.winDefaultExe : "");
  }
  return PATHS.unixCandidates.find((p) => fs.existsSync(p)) || "";
}
