import os from "node:os";
import path from "node:path";

/**
 * Minimum required Node.js version for FMTK 2.1+.
 * FMTK 2.1+ 要求的最低 Node.js 版本阈值。
 */
export const MIN_NODE_VERSION = { major: 22, minor: 7 };

/**
 * Global npm package name providing the fmtk CLI.
 * 提供 fmtk 命令行工具的全局 npm 包名。
 */
export const FMTK_PACKAGE_NAME = "factoriomod-debug";

/**
 * Official Steam Application ID for Factorio.
 * 《异星工厂》在 Steam 平台的官方应用 ID。
 */
export const STEAM_APP_ID = "427520";

/**
 * Official JSON Schema URL for Lua Language Server (.luarc.json).
 * Lua 语言服务器（LuaLS）配置文件的官方 JSON Schema 地址。
 */
export const LUALS_SCHEMA_URL = "https://raw.githubusercontent.com/LuaLS/vscode-lua/master/setting/schema.json";

/**
 * LuaLS configuration filenames.
 * LuaLS 配置文件名。
 */
export const LUARC_CANDIDATES = [".luarc.json", ".luarc.jsonc"];

/**
 * Supported LuaLS library configuration key paths ordered by detection priority.
 * 按检测优先级排列的 LuaLS 库路径配置键名列表（兼容扁平写法与标准嵌套写法）。
 */
export const LUARC_LIBRARY_KEY_PATHS = [
  ["workspace.library"],
  ["Lua.workspace.library"],
  ["workspace", "library"],
];

/**
 * Standard Factorio changelog formatting constants (strictly parsed by game engine).
 * 异星工厂更新日志标准格式常量（游戏引擎对分隔符长度与空格缩进有严格校验）。
 */
export const CHANGELOG_SPEC = {
  filename: "changelog.txt",
  infoFilename: "info.json",
  defaultVersion: "0.1.0",
  separator: "-".repeat(99), // Strictly 99 dashes / 严格 99 个短横线
  defaultCategory: "Features",
  defaultEntry: "Initial release.",
};

/**
 * Cross-platform installation paths, registry keys, and cache directories.
 * 跨平台默认安装路径、Windows 注册表键名及全局缓存目录常量。
 */
export const PATHS = {
  // Windows Steam uninstall registry key / Windows Steam 卸载注册表项
  winRegistryKey: `HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Steam App ${STEAM_APP_ID}`,

  // Default Windows Steam executable path / Windows 平台 Steam 默认主程序路径
  winDefaultExe: "C:/Program Files (x86)/Steam/steamapps/common/Factorio/bin/x64/factorio.exe",

  // Standard installation candidates on macOS & Linux / macOS 与 Linux 平台标准安装候选路径
  unixCandidates: [
    "/Applications/factorio.app/Contents/MacOS/factorio",
    path.join(
      os.homedir(),
      "Library/Application Support/Steam/steamapps/common/Factorio/factorio.app/Contents/MacOS/factorio",
    ),
    path.join(
      os.homedir(),
      ".local/share/Steam/steamapps/common/Factorio/bin/x64/factorio",
    ),
  ],

  // Global shared cache directory for generated LuaLS addon / 全局共享的 LuaLS 类型库缓存目录
  lualsAddonDir: process.platform === "win32"
    ? path.join(
      process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"),
      "factorio-luals-addon",
    )
    : path.join(os.homedir(), ".local", "share", "factorio-luals-addon"),
};
