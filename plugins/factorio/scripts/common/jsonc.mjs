import fs from "node:fs";
import path from "node:path";
import { isPlainObject, normalizeText, writeFileSafeSync, tryCatch } from "../common/utils.mjs";
import { applyEdits, modify, parse } from "../../vendor/jsonc-parser.mjs";

/**
 * Default JSONC formatting options for edits.
 * JSONC 编辑的默认格式化选项。
 *
 * @type {{ insertSpaces: true; tabSize: 2; eol: "\n" }}
 */
const DEFAULT_FORMAT_OPTIONS = {
  insertSpaces: true,
  tabSize: 2,
  eol: "\n",
};

/**
 * Parse a JSON/JSONC string (auto-strips BOM & allows trailing commas).
 * 解析 JSON/JSONC 字符串（自动剥离 BOM 头并兼容尾随逗号）。
 *
 * @param {string} rawText - Raw JSON/JSONC text to parse. / 待解析的原始 JSON/JSONC 文本。
 * @param {boolean} [requireObject=false] -
 *   Whether the root value must be a plain object. / 是否要求根节点必须为普通对象。
 * @throws {Error} If syntax is invalid or root is not a plain object. / 语法无效或根节点非普通对象时抛出。
 * @returns {any} Parsed JavaScript value. / 解析后的 JavaScript 值。
 */
function parseJsoncRaw(rawText, requireObject = false) {
  const { cleanText } = normalizeText(rawText);
  const errors = [];
  const data = parse(cleanText, errors, { allowTrailingComma: true });
  if (errors.length > 0) {
    throw new Error(`Invalid JSONC syntax (error code: ${errors[0].error})`);
  }
  if (requireObject && !isPlainObject(data)) {
    throw new Error("Root JSON value must be a plain object");
  }
  return data;
}

/**
 * Apply a non-destructive property edit to a JSONC string, preserving comments, formatting, and BOM.
 * 对 JSONC 字符串执行非破坏性局部属性修改，完整保留原有注释、缩进格式与 UTF-8 BOM 头。
 *
 * @param {string} rawText -
 *   Raw JSONC text to patch; BOM is stripped and restored. / 待修改的原始 JSONC 文本，自动剥离并还原 BOM 头。
 * @param {any} keyPath -
 *   Property path segments to modify. / 待修改的属性路径（分段数组或单键）。
 * @param {any} value -
 *   New value assigned at the target path. / 写入目标路径的新值。
 * @param {Record<string, any>} [formatOptions={}] -
 *   Formatting overrides merged with default options. / 格式化选项，与默认配置合并。
 * @returns {string} Updated JSONC text with edits applied. / 应用修改后的 JSONC 字符串。
 */
function applyJsoncPatch(rawText, keyPath, value, formatOptions = {}) {
  const { cleanText, finalize } = normalizeText(rawText);
  const edits = modify(cleanText, keyPath, value, {
    formattingOptions: { ...DEFAULT_FORMAT_OPTIONS, ...formatOptions },
  });
  const updatedText = applyEdits(cleanText, edits);
  return finalize(updatedText);
}

// ===============================================================

/**
 * Read and parse a JSON/JSONC file.
 * 读取并解析 JSON/JSONC 文件（可选要求根节点必须为普通对象）。
 *
 * @param {string | number} filePath - Path to the JSON/JSONC file to read. / 待读取的 JSON/JSONC 文件路径。
 * @param {{ requireObject?: boolean }} [options={}] -
 *   Options; requireObject enforces plain object root. / 配置项，requireObject 强制根节点为普通对象。
 * @returns {[Error, null] | [null, any]} Tuple of error or parsed value. / 错误或解析结果的元组。
 */
export function readJsoncFile(filePath, { requireObject = false } = {}) {
  return tryCatch(() => {
    const raw = fs.readFileSync(filePath, "utf8");
    return parseJsoncRaw(raw, requireObject);
  });
}

/**
 * Write a new formatted JSON file from scratch and return its resolved path.
 * 从零序列化对象并写入全新的格式化 JSON 文件，返回解析后的绝对路径）。
 *
 * @param {string} filePath - Target file path to write. / 待写入的目标文件路径。
 * @param {any} content -
 *   Value serialized as formatted JSON. / 待序列化为格式化 JSON 的值。
 * @returns {[Error, null] | [null, any]} Tuple of error or resolved absolute path. / 错误或解析后绝对路径的元组。
 */
export function writeJsonFile(filePath, content) {
  const contentJson = `${JSON.stringify(content, null, 2)}\n`;
  return tryCatch(() => {
    return writeFileSafeSync(filePath, contentJson)
  });
}

/**
 * Update a JSONC file at a key path, preserving comments.
 * 按路径更新 JSONC 文件，并保留原有注释。
 *
 * @param {string} filePath - Target JSONC file path. / 目标 JSONC 文件路径。
 * @param {any} keyPath - Property path segments to modify. / 待修改的属性路径段。
 * @param {any} value - New value for the target path. / 写入目标路径的新值。
 * @param {undefined | Record<string, any>} [formatOptions={}] -
 *   Formatting overrides merged with defaults. / 与默认值合并的格式化选项。
 * @returns {[Error, null] | [null, any]} Tuple of error or resolved file path. / 错误或解析后文件路径的元组。
 */
export function updateJsoncFile(filePath, keyPath, value, formatOptions = {}) {
  return tryCatch(() => {
    const rawText = fs.readFileSync(filePath, "utf8");
    const updatedText = applyJsoncPatch(rawText, keyPath, value, formatOptions);
    parseJsoncRaw(updatedText, true);
    return writeFileSafeSync(filePath, updatedText, { backup: true });
  });
}