import fs from "fs";
import { parse } from "./vendor/jsonc-parser.mjs";

/**
 * Normalize file system path separators to forward slashes.
 * 将文件系统路径分隔符统一标准化为正斜杠，避免 Windows 反斜杠转义问题。
 *
 * @param {string} filePath - Raw file path / 原始文件路径
 * @returns {string} Normalized path / 标准化后的路径
 */
export function normalizePath(filePath) {
  return filePath ? filePath.replace(/\\/g, "/") : "";
}

/**
 * Safely read and parse a UTF-8 JSON or JSONC file using bundled jsonc-parser.
 * 使用内置打包的 jsonc-parser 安全读取并解析 JSON/JSONC 文件，文件缺失或非法时返回 null。
 *
 * @param {string} filePath - Path to the JSON/JSONC file / JSON 或 JSONC 文件路径
 * @returns {any | null} Parsed object or null / 解析后的对象或 null
 */
export function readJsoncSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf8");
    const errors = [];
    const data = parse(raw, errors, { allowTrailingComma: true });
    return errors.length === 0 ? data : null;
  } catch {
    return null;
  }
}

/**
 * Merge multiple arrays and deduplicate elements while preserving insertion order.
 * 合并多个数组并去重，同时保留元素首次出现的顺序。
 *
 * @template T
 * @param {...(T[] | undefined | null)} arrays - Arrays to merge / 待合并的数组列表
 * @returns {T[]} Deduplicated array / 去重后的新数组
 */
export function uniqueMerge(...arrays) {
  const validItems = arrays.flatMap((arr) => (Array.isArray(arr) ? arr : []));
  return Array.from(new Set(validItems));
}
