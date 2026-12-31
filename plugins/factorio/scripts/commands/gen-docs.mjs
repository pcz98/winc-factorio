import path from "node:path";
import { stdin as input } from "node:process";
import { generateApiLibrary } from "../domain/fmtk.mjs";
import { log } from "../common/logger.mjs";
import { confirmPrompt } from "../common/terminal.mjs";
import { getCliArgs, setupGlobalErrorGuard } from '../common/process.mjs'
import {
  getTargetLuarcFile,
  readLuarcFile,
  createLuarcFile,
  hasLibraryInData,
  hasValidLibraryShape,
  patchLuarcFile,
  printManualHint
} from "../domain/luarc.mjs";

// Register a global exception / 注册全局异常
setupGlobalErrorGuard();

/**
 * State resolver: determine the exact action state for .luarc.json(c).
 * 状态解析器：根据当前文件与终端环境计算唯一的状态枚举值。
 *
 * @param {string | null | undefined} targetFile
 *   Existing .luarc file path, or null if absent. / 现有 .luarc 文件路径，缺失时为 null。
 * @param {any} parsedData - Parsed .luarc JSON content, or null. / 已解析的 .luarc JSON 内容，或 null。
 * @param {string} libPath - API library path to check or write. / 待检查或写入的 API 库路径。
 * @returns {"CREATE" | "INVALID_SYNTAX" | "ALREADY_SET" | "NO_TTY" | "READY_TO_PROMPT"}
 *   Resolved action state enum value. / 解析得到的动作状态枚举值。
 */
function resolveLuarcState(targetFile, parsedData, libPath) {
  if (!targetFile) return "CREATE";
  if (!parsedData || !hasValidLibraryShape(parsedData)) return "INVALID_SYNTAX";
  if (hasLibraryInData(parsedData, libPath)) return "ALREADY_SET";
  if (!input.isTTY) return "NO_TTY";
  return "READY_TO_PROMPT";
}

/**
 * Compact action handlers keyed by state.
 * 按状态枚举直接索引的紧凑动作分发器（状态判定与具体 I/O 动作）。
 */
const STATE_HANDLERS = {
  CREATE: ({ libPath }) => {
    const [err, savedPath] = createLuarcFile(libPath);
    if (err) {
      return printManualHint(`Failed to create .luarc.json (${err.message}).`, libPath);
    }
    log.success(`Created .luarc.json with workspace.library -> ${savedPath} (restart LuaLS if IntelliSense does not appear).`);
  },

  INVALID_SYNTAX: ({ targetFile, libPath }) =>
    printManualHint(
      `Existing ${targetFile} has syntax errors or an invalid workspace.library type and was NOT modified.`
      , libPath
    ),

  ALREADY_SET: ({ targetFile }) =>
    log.info(`Library path is already configured in ${path.resolve(targetFile)}.`),

  NO_TTY: ({ targetFile, libPath }) =>
    printManualHint(`Interactive terminal is unavailable; existing ${targetFile} was NOT modified.`, libPath),

  READY_TO_PROMPT: async ({ targetFile, parsedData, libPath }) => {
    const ok = await confirmPrompt(
      `Existing ${targetFile} detected. Write library path into workspace.library only?`,
      true,
    );
    if (!ok) {
      return printManualHint(`Skipped updating ${targetFile}.`, libPath);
    }
    const [err, savedPath] = patchLuarcFile(targetFile, parsedData, libPath);
    if (err) {
      return printManualHint(`Failed to update ${targetFile} (${err.message}).`, libPath);
    }
    log.success(`Updated workspace.library in -> ${savedPath} (restart LuaLS if IntelliSense does not appear).`);
  },
};

/**
 * Entry point: create or interactively update .luarc.json.
 * 入口脚本：.luarc.json 不存在则直接创建，若已存在则询问后无损合并。
 */
async function main() {
  const { args: [configuredExe = ""], } = getCliArgs();
  const libPath = generateApiLibrary(configuredExe);
  const targetFile = getTargetLuarcFile();
  const [, parsedData] = targetFile ? readLuarcFile(targetFile) : [null, null];

  const state = resolveLuarcState(targetFile, parsedData, libPath);
  await STATE_HANDLERS[state]({ targetFile, parsedData, libPath });
}

main();
