import fs from "fs";
import { CHANGELOG_SPEC } from "./constants.mjs";
import { log } from "./logger.mjs";
import { readJsoncSafe } from "./utils.mjs";

/**
 * Build a compliant Factorio changelog.txt content string for a given version.
 * 根据指定版本号构建符合异星工厂官方缩进规范的 changelog.txt 文本内容。
 *
 * @param {string} version - Mod semantic version / 模组语义化版本号
 * @returns {string} Formatted changelog content / 格式化后的更新日志内容
 */
function buildChangelogTemplate(version) {
  return [
    CHANGELOG_SPEC.separator,
    `Version: ${version}`,
    "Date: ????",
    `  ${CHANGELOG_SPEC.defaultCategory}:`,
    `    - ${CHANGELOG_SPEC.defaultEntry}`,
    "",
  ].join("\n");
}

/**
 * Ensure changelog.txt exists in the workspace, initializing a standard template if missing.
 * 确保当前工作区存在 changelog.txt，若缺失则读取 info.json 版本号并自动创建官方标准模板。
 *
 * @returns {boolean} True if a new file was created, false if it already existed / 是否新建了文件
 */
export function ensureChangelogExists() {
  if (fs.existsSync(CHANGELOG_SPEC.filename)) return false;

  const info = readJsoncSafe(CHANGELOG_SPEC.infoFilename);
  const version = info?.version || CHANGELOG_SPEC.defaultVersion;
  const content = buildChangelogTemplate(version);

  fs.writeFileSync(CHANGELOG_SPEC.filename, content, "utf8");
  log.info(
    `Created standard ${CHANGELOG_SPEC.filename} template for v${version}.`,
  );
  return true;
}
