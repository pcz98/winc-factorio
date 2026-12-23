import { execSync, spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

export const isWin = process.platform === 'win32';

/**
 * Check if Node.js meets minimum version requirement (v18+ for FMTK 2.1+).
 * 检查当前 Node.js 是否满足最低版本要求（FMTK 2.1+ 需要 v18 及以上）。
 */
export function checkNodeVersion() {
  const major = Number(process.versions.node.split('.')[0]);
  if (major < 18) {
    console.error(`\x1b[31m[Error] Node.js v18+ is required (current: v${process.versions.node}).\x1b[0m`);
    console.error(`\x1b[31m[错误] 需要 Node.js v18 或更高版本（当前版本：v${process.versions.node}）。\x1b[0m`);
    process.exit(1);
  }
}

/**
 * Resolve the underlying fmtk-cli.js entry point from global npm modules.
 * 从全局 npm 目录定位底层 fmtk-cli.js 入口文件（避免使用 shell: true 触发安全警告）。
 */
export function resolveFmtkCliScript() {
  try {
    const npmCmd = isWin ? 'npm.cmd' : 'npm';
    const root = execSync(`${npmCmd} root -g`, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim();
    const cliPath = path.join(root, 'factoriomod-debug', 'dist', 'fmtk-cli.js');
    if (fs.existsSync(cliPath)) return cliPath;
  } catch {
    // Fallback if npm root lookup fails / 获取失败时回退
  }
  return '';
}

/**
 * Execute global fmtk command safely without shell: true (avoids Node DEP0190 warning).
 * 跨平台安全执行全局 fmtk 命令（直接通过当前 Node 进程驱动 JS 入口，零 shell 安全警告）。
 */
export function runFmtk(args) {
  checkNodeVersion();

  // 1. Prefer direct Node execution of fmtk-cli.js (no shell required)
  // 优先直接用当前 node 可执行文件运行 fmtk-cli.js（无需经过 shell，彻底消除安全警告）
  const cliScript = resolveFmtkCliScript();
  if (cliScript) {
    const res = spawnSync(process.execPath, [cliScript, ...args], {
      stdio: 'inherit'
    });
    return res.status ?? 1;
  }

  // 2. Fallback to cmd.exe /c on Windows or direct binary on Unix
  // 兜底方案：Windows 通过 cmd.exe /c 调用，Unix 直接调用
  const res = isWin
    ? spawnSync('cmd.exe', ['/d', '/s', '/c', 'fmtk.cmd', ...args], { stdio: 'inherit' })
    : spawnSync('fmtk', args, { stdio: 'inherit' });
  return res.status ?? 1;
}

/**
 * Auto-detect local Factorio executable path from registry or standard install directories.
 * 从 Windows 注册表或 macOS/Linux 标准安装目录自动探测本地 Factorio 可执行文件路径。
 */
export function detectFactorioExe(configuredPath = "") {
  // 1. Prefer user-configured path if valid / 优先使用用户已配置且存在的路径
  if (configuredPath && fs.existsSync(configuredPath)) {
    return configuredPath.replace(/\\/g, "/");
  }

  // 2. Windows: query Steam App 427520 uninstall registry / 查询 Windows Steam 注册表
  if (isWin) {
    try {
      const out = execSync(
        'reg query "HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Steam App 427520" /v InstallLocation',
        { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
      );
      const match = out.match(/InstallLocation\s+REG_SZ\s+(.+)/);
      if (match) {
        // Strip trailing whitespace and null characters (\0) / 清除末尾空白及隐藏空字符
        const cleanDir = match[1]
          .replace(/[\x00-\x1F\s]+$/, "")
          .replace(/\\/g, "/");
        const exe = `${cleanDir}/bin/x64/factorio.exe`;
        if (fs.existsSync(exe)) return exe;
      }
    } catch {
      // Registry key not found / 未找到注册表项
    }
    const defaultWin =
      "C:/Program Files (x86)/Steam/steamapps/common/Factorio/bin/x64/factorio.exe";
    return fs.existsSync(defaultWin) ? defaultWin : "";
  }

  // 3. macOS & Linux: check standard Steam & standalone paths / 检查标准安装目录
  const home = os.homedir();
  const candidates = [
    "/Applications/factorio.app/Contents/MacOS/factorio",
    `${home}/Library/Application Support/Steam/steamapps/common/Factorio/factorio.app/Contents/MacOS/factorio`,
    `${home}/.local/share/Steam/steamapps/common/Factorio/bin/x64/factorio`,
  ];
  return candidates.find((p) => fs.existsSync(p)) || "";
}
