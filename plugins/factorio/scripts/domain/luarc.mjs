import fs from "node:fs";
import { styleText } from 'node:util'
import { LUARC_CANDIDATES, LUALS_SCHEMA_URL, LUARC_LIBRARY_KEY_PATHS } from "../common/constants.mjs";
import { uniqueMerge, normalizePath, getByPath } from "../common/utils.mjs";
import { readJsoncFile, writeJsonFile, updateJsoncFile } from '../common/jsonc.mjs'
import { stdin as input } from "node:process";
import { log } from "../common/logger.mjs";

/**
* Print standardized manual configuration guidance without touching workspace files.
* 输出统一的手动配置引导提示，（当文件损坏、无交互终端或用户取消写入时复用）。
*/
export function printManualHint(prefix, libPath) {
  process.exitCode = 1;
  if (!input.isTTY) {
    log.error(
      `API library generated, but ${prefix.charAt(0).toLowerCase()}${prefix.slice(1)} Please manually add to workspace.library: `,
      styleText("cyan", `"${libPath}"`),
    );
    return;
  }
  log.error(`${prefix} Please manually add the following path to workspace.library in luarc.json: `, styleText("cyan", `"${libPath}"`));
}

/**
 * Resolve existing LuaLS config file (`.luarc.json` or `.luarc.jsonc`), or null if none exists.
 * 查找当前工作区中已存在的 LuaLS 配置文件（优先 `.luarc.json`，其次 `.luarc.jsonc`），均不存在时返回 null。
 */
export function getTargetLuarcFile() {
  return LUARC_CANDIDATES.find((file) => fs.existsSync(file)) ?? null;
}

/**
 * Detect the JSON key path used for `library` in an existing LuaLS config (flat vs nested).
 * 检测现有配置文件中 `library` 使用的键名风格（扁平或嵌套）。
 */
function detectLibraryKeyPath(data) {
  return (
    LUARC_LIBRARY_KEY_PATHS.find((keyPath) => getByPath(data, keyPath) !== undefined) ??
    ["workspace", "library"]
  );
}

/**
 * Verify that `library` field (if present) is an array matching LuaLS schema.
 * 校验配置中若已存在 `library` 字段，其值必须为数组（若为字符串、数字或对象等非法类型则返回 false）。
 */
export function hasValidLibraryShape(data) {
  const libs = getByPath(data, detectLibraryKeyPath(data));
  return libs === undefined || Array.isArray(libs);
}

/**
 * Check whether parsed `.luarc.json(c)` data already contains `libPath`.
 * 检查已解析的配置数据中是否已经包含目标类型库路径。
 *
 * @param {any} data - Parsed `.luarc.json(c)` configuration object. / 已解析的 `.luarc.json(c)` 配置对象。
 * @param {any} libPath - Normalized library path to look for. / 要查找的规范化类型库路径。
 * @returns {boolean} True if the library array contains the path. / 若类型库数组中包含该路径则返回 true。
 */
export function hasLibraryInData(data, libPath) {
  const libs = getByPath(data, detectLibraryKeyPath(data));
  return (
    Array.isArray(libs) &&
    libs.some((item) => typeof item === "string" && normalizePath(item) === libPath)
  );
}

/**
 * Read and parse an existing LuaLS config file. / 读取并解析现有的 LuaLS 配置文件。
 *
 * @param {string | number} [targetFile=".luarc.json"] - Path to the LuaLS config file. / LuaLS 配置文件路径。
 * @returns {[Error, null] | [null, any]} Tuple of an error or the parsed config object. / 错误或已解析配置对象的元组。
 */
export function readLuarcFile(targetFile = ".luarc.json") {
  return readJsoncFile(targetFile, { requireObject: true });
}

/**
 * Create a new `.luarc.json` containing only `$schema` and `workspace.library`.
 * 新建 `.luarc.json` 文件，仅写入 `$schema` 与 `workspace.library` 字段，并返回绝对路径。
 *
 * @param {any} libPath - Absolute library path to include. / 要包含的类型库绝对路径。
 * @param {string} [targetFile=".luarc.json"] - Path to the LuaLS config file. / LuaLS 配置文件路径。
 * @returns {[Error, null] | [null, any]} Tuple of an error or written configuration data. / 错误或已写入配置数据的元组。
 */
export function createLuarcFile(libPath, targetFile = ".luarc.json") {
  const initialConfig = {
    $schema: LUALS_SCHEMA_URL,
    workspace: { library: [libPath] },
  };
  return writeJsonFile(targetFile, initialConfig);
}

/**
 * Patch `workspace.library` into an existing `.luarc.json`, preserving all comments.
 * 对现有 `.luarc.json` 进行局部路径修改，保留原有注释与排版格式。
 *
 * @param {string} targetFile - Path to the LuaLS config file. / LuaLS 配置文件路径。
 * @param {any} data - Parsed .luarc.json configuration object. / 已解析的 .luarc.json 配置对象。
 * @param {any} libPath - Library path to merge into the config. / 要合并到配置中的类型库路径。
 * @returns {[Error, null] | [null, any]} Tuple of an error or updated configuration data. / 错误或更新后配置数据的元组。
 */
export function patchLuarcFile(targetFile, data, libPath) {
  const keyPath = detectLibraryKeyPath(data);
  const nextLibraries = uniqueMerge(getByPath(data, keyPath), [libPath]);
  return updateJsoncFile(targetFile, keyPath, nextLibraries);
}