import fs from "node:fs";
import path from "node:path";
import { log } from "./logger.mjs";

/**
* Format the text according to the format metadata or restore it to the target format.
* 根据格式元信息格式化文本或还原为目标格式
* @param {string} normalizedText
* @param {{ hasBom?: boolean, eol?: "\r\n" | "\n" }} [meta]
* @returns {string}
*/
export function applyTextMeta(normalizedText, { hasBom = false, eol = "\n" } = {}) {
  let result = normalizedText.replace(/\r\n/g, "\n");
  if (eol === "\r\n") {
    result = result.replace(/\n/g, "\r\n");
  }
  return hasBom ? `\uFEFF${result}` : result;
}

/**
 * Strip BOM and normalize line endings while capturing format metadata.
 * 去除 BOM 并统一换行符，同时记录原始格式元信息。
 *
 * @param {string} rawText - Input text to normalize. / 待标准化的原始文本。
 * @throws {TypeError} If rawText is not a string. / 当 rawText 不是字符串时抛出。
 * @returns {{
 *   cleanText: string,
 *   meta: Readonly<{ hasBom: boolean; eol: "\r\n" | "\n"; }>,
 *   finalize: (normalizedText: string, overrideMeta?: { eol?: "\r\n" | "\n"; hasBom?: boolean; }) => string
 * }}
 */
export function normalizeText(rawText) {
  if (typeof rawText !== "string") {
    throw new TypeError(`Expected string, got ${rawText === null ? "null" : typeof rawText}`);
  }
  const hasBom = rawText.charCodeAt(0) === 0xfeff;
  const detectedEol = rawText.includes("\r\n") ? "\r\n" : "\n";
  const meta = Object.freeze({ hasBom, eol: detectedEol });

  const withoutBom = hasBom ? rawText.slice(1) : rawText;
  const text = detectedEol === "\r\n" ? withoutBom.replace(/\r\n/g, "\n") : withoutBom;

  return {
    cleanText: text,
    meta,
    finalize: (normalizedText, overrideMeta = {}) => {
      const { eol = detectedEol, hasBom: finalBom = hasBom } = overrideMeta;
      return applyTextMeta(normalizedText, { hasBom: finalBom, eol });
    },
  };
}

/**
 * Check if a value is a non-null plain JSON object (excluding arrays).
 * 判断给定值是否为非空普通对象（排除 null 与数组）。
 */
export function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/**
 * Normalize file system path separators to forward slashes.
 * 将文件系统路径分隔符统一标准化为正斜杠，避免 Windows 反斜杠转义问题。
 *
 * @param {string} [filePath] - Raw file path / 原始文件路径
 * @returns {string} Normalized path / 标准化后的路径
 */
export function normalizePath(filePath) {
  return filePath?.replace(/\\/g, "/") || "";
}

/**
 * Merge multiple arrays and deduplicate elements while preserving insertion order.
 * 合并多个数组并去重，同时保留元素首次出现的顺序。
 *
 * @param {...any[]} arrays - Arrays to merge; non-array entries ignored. / 待合并的数组；非数组项将被忽略。
 * @returns {any[]} Deduplicated elements in first-seen order. / 按首次出现顺序去重后的元素数组。
 */
export function uniqueMerge(...arrays) {
  const validItems = arrays.flatMap((arr) => (Array.isArray(arr) ? arr : []));
  return Array.from(new Set(validItems));
}

/**
 * Safely read a nested or flat property from an object using a key path array.
 * 根据路标数组从对象中安全读取深层或扁平属性（任意中间层级缺失时返回 undefined）。
 *
 * @param {Record<string, any> | null | undefined} obj - Source object to traverse. / 待遍历的源对象。
 * @param {(string | number)[]} keyPath - Keys describing the traversal path. / 描述访问路径的键数组。
 * @returns {any} Value at path, or undefined if absent. / 路径对应的值，缺失时为 undefined。
 */
export function getByPath(obj, keyPath) {
  return keyPath.reduce((cur, key) => cur?.[key], obj);
}

/**
 * Check whether the file is a symbolic link.
 * 检测文件是否符号链接。
 *
 * @param {string} filePath - Path to verify before writing. / 写入前需校验的文件路径。
 * @throws {Error} If the path is a symbolic link. / 路径为符号链接时抛出。
 */
function assertNotSymlink(filePath) {
  if (fs.existsSync(filePath) && fs.lstatSync(filePath).isSymbolicLink()) {
    throw new Error(`Refusing to write to symbolic link: ${filePath}`);
  }
}

/**
 * Write UTF-8 content directly to disk, optionally saving a `.bak` copy of the existing file first.
 * 直接写入 UTF-8 文本到磁盘，支持在覆盖现有文件前先生成 `.bak` 备份副本。
 *
 * @param {string} filePath - Target file path / 目标文件路径
 * @param {string} content - UTF-8 text content to write / 待写入的文本内容
 * @param {{ backup?: boolean }} [options={}] - Write options / 写入选项
 * @returns {string} Resolved absolute path / 解析后的绝对路径
 */
export function writeFileSafeSync(filePath, content, { backup = false } = {}) {
  assertNotSymlink(filePath);
  const resolved = path.resolve(filePath);

  if (backup && fs.existsSync(resolved)) {
    const backupPath = `${resolved}.bak`;
    assertNotSymlink(backupPath);
    fs.copyFileSync(resolved, backupPath);
    log.step.info(`Backup saved -> ${path.basename(backupPath)}`);
  }

  fs.writeFileSync(resolved, content, "utf8");
  return resolved;
}

/**
 * Exception handling.
 * 异常处理。
 *
 * @template T
 * @param {() => T} fn - Synchronous operation to execute / 待执行的同步函数
 * @param {() => void} [onFinally] - Optional cleanup callback run in finally / 可选的 finally 清理回调
 * @throws {Error} 异常说明
 * @returns {[null, T] | [Error, null]} 返回值说明
 */
export function tryCatch(fn, onFinally) {
  try {
    return [null, fn()];
  } catch (err) {
    if (
      err instanceof ReferenceError ||
      err instanceof TypeError ||
      err instanceof RangeError
    ) {
      throw err;
    }
    return [err instanceof Error ? err : new Error(String(err)), null];
  } finally {
    onFinally?.();
  }
}

/**
 * TODO: Try catch async
 *
 * @param {() => Promise<any> | any} fn - 参数说明
 * @param {() => Promise<any> | any} [onFinally] - 参数说明
 * @throws {Error} 异常说明
 * @returns {Promise<any[]>} 返回值说明
 */
export async function tryCatchAsync(fn, onFinally) {
  try {
    return [null, await fn()];
  } catch (err) {
    if (
      err instanceof ReferenceError ||
      err instanceof TypeError ||
      err instanceof RangeError
    ) {
      throw err;
    }
    return [err instanceof Error ? err : new Error(String(err)), null];
  } finally {
    await onFinally?.();
  }
}
