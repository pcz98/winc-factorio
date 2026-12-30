import fs from "node:fs";
import { execSync, spawnSync } from "node:child_process";
import { MIN_NODE_VERSION, PATHS } from "./constants.mjs";
import { log } from "./logger.mjs";
import { normalizePath } from "./utils.mjs";
import { stdin as input, stderr } from "node:process";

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
 * Clipboard command strategies ordered by platform and preference.
 * 按平台与优先级排列的剪贴板写入策略表。
 *
 * @type {{ cmd: string; args: string[]; }[]}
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
 *
 * @param {string | NodeJS.ArrayBufferView<ArrayBufferLike>} text - Text or buffer view to copy. / 待复制的文本或缓冲区视图。
 * @returns {boolean} True when clipboard write succeeds. / 写入剪贴板成功时返回 true。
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
 *
 * @returns {string} 返回值说明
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
 *
 * @param {string} [configuredPath=""] - 参数说明
 * @returns {string} 返回值说明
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

/**
 * - Interactive TTY: streams live stdio directly to terminal.
 * - Non-TTY bubble mode: silences intermediate output on success so the final result owns the single bubble; flushes error details on failure.
 * 进程启动器：有终端时实时透传进度，无终端气泡模式下静默成功过程日志、仅在失败时输出错误详情。
 *
 * @param {string} executable - 参数说明
 * @param {any[]} args - 参数说明
 * @param {Record<string, any>} [options={}] - 参数说明
 * @returns {import("node:child_process").SpawnSyncReturns<NonSharedBuffer> | import("node:child_process").SpawnSyncReturns<string>} 返回值说明
 */
function spawnTtyAware(executable, args, options = {}) {
  if (input.isTTY) {
    return spawnSync(executable, args, {
      stdio: "inherit",
      ...options,
    });
  }

  const res = spawnSync(executable, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    ...options,
  });

  if ((res.status ?? 1) !== 0) {
    const detail = (res.stderr || res.stdout || "").trim();
    if (detail) stderr.write(`${detail}\n`);
  }

  return res;
}

/**
 * Spawn an external CLI command cross-platform with TTY-aware stdio handling.
 * 跨平台启动外部 CLI 命令（Windows 自动通过 cmd.exe 执行 .cmd 包装器）。
 *
 * @param {string} cmd - 参数说明
 * @param {any} args - 参数说明
 * @param {Record<string, any>} [options={}] - 参数说明
 * @returns {import("node:child_process").SpawnSyncReturns<NonSharedBuffer> | import("node:child_process").SpawnSyncReturns<string>} 返回值说明
 */
export function spawnCrossPlatform(cmd, args, options = {}) {
  const executable = isWin ? "cmd.exe" : cmd;
  const spawnArgs = isWin ? ["/d", "/s", "/c", `${cmd}.cmd`, ...args] : args;
  return spawnTtyAware(executable, spawnArgs, options);
}

/**
 * Spawn a local Node.js script directly via the current Node binary with TTY-aware stdio handling.
 * 直接使用当前 Node 解释器运行指定 JS 脚本（绕过外壳解析，支持双模输出）。
 */
export function spawnNodeScript(scriptPath, args = [], options = {}) {
  return spawnTtyAware(process.execPath, [scriptPath, ...args], options);
}