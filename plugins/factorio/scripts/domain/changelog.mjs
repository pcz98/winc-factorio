import fs from "node:fs";
import { stdin as input } from "node:process";
import { CHANGELOG_SPEC } from "../common/constants.mjs";
import { readJsoncFile } from "../common/jsonc.mjs";
import { log } from "../common/logger.mjs";
import { confirmPrompt } from "../common/terminal.mjs";
import { tryCatch,normalizeText, applyTextMeta, writeFileSafeSync } from "../common/utils.mjs";

/**
 * Build a compliant Factorio changelog.txt content string for a given version.
 * 根据指定版本号构建符合异星工厂官方缩进规范的 changelog.txt 文本内容。
 *
 * @param {string} version - Mod semantic version / 模组语义化版本号
 * @returns {string} Formatted changelog content / 格式化后的更新日志内容
 */
const buildTemplate = (version) =>
  [
    CHANGELOG_SPEC.separator,
    `Version: ${version}`,
    "Date: ????",
    `  ${CHANGELOG_SPEC.defaultCategory}:`,
    `    - ${CHANGELOG_SPEC.defaultEntry}`,
    "",
  ].join("\n");

/**
 * Read mod version from `info.json` or fall back to default.
 * 从 info.json 读取模组版本号，缺失时回退至默认版本号。
 *
 * @returns {string} Semantic version string / 语义化版本号
 */
function readModVersion() {
  const [, info] = readJsoncFile(CHANGELOG_SPEC.infoFilename, { requireObject: true });
  return typeof info?.version === "string"
    ? info.version.trim()
    : CHANGELOG_SPEC.defaultVersion;
}

/**
 * Write UTF-8 text safely (preserving optional BOM) and emit an optional TTY progress message.
 * 安全写入 UTF-8 文本文件（支持还原 BOM 头）并可选输出终端进度提示，失败时设置错误退出码。
 *
 * @param {string} filename - Target file path / 目标文件路径
 * @param {string} content - Content without BOM / 不含 BOM 的正文内容
 * @param {{ backup?: boolean; infoMsg?: string }} [options={}] -
 *   Write options: backup flag and info message. / 配置项：备份开关与提示消息。
 * @returns {boolean} True if write succeeded / 是否写入成功
 */
function saveChangelog(filename, content, { backup = false, infoMsg = "" } = {}) {
  const [err] = tryCatch(() => writeFileSafeSync(filename, content, { backup }))
  if (err) {
    return fail(`Failed to write ${filename} (${err.message}).`)
  }
  if (infoMsg) log.step.info(infoMsg);
  return true;
}

/**
 * Report an error message and set non-zero exit code without modifying files.
 * 输出错误提示并标记非零退出码（不修改任何文件），统一返回 false。
 *
 * @param {string} message - Error text / 错误提示文本
 * @returns {false} Always returns false / 固定返回 false
 */
function fail(message) {
  process.exitCode = 1;
  log.error(message);
  return false;
}

/**
 * Inspect `changelog.txt` metadata, line endings, BOM, and target version entry.
 * 探测并解析 changelog.txt 的存在状态、BOM 头、换行符以及当前版本号对应的日期行。
 *
 * @param {string} filename - Target changelog filename / 更新日志文件名
 * @param {string} version - Current mod version / 当前模组版本号
 * @returns {object} Parsed file inspection snapshot / 解析快照上下文
 */
function loadChangelogContext(filename, version) {
  const [readErr, text] = tryCatch(() => fs.readFileSync(filename, "utf8"));
  if (readErr) return { exists: true, readErr };

  const { cleanText, meta, finalize } = normalizeText(text);
  const lines = cleanText.split("\n");
  const versionLineIdx = lines.findIndex((line) => line.trim() === `Version: ${version}`);
  const dateLineIdx = versionLineIdx + 1;
  const dateMatch = versionLineIdx !== -1 ? lines[dateLineIdx]?.match(/^Date:\s*(.+)$/) : null;

  return {
    exists: true,
    text,
    cleanText: cleanText,
    hasBom: meta.hasBom,
    eol: meta.eol,
    finalize,
    lines,
    versionLineIdx,
    dateLineIdx,
    existingDate: dateMatch?.[1]?.trim() ?? null,
  };
}

/**
 * Ordered rule decision table governing changelog preparation prior to `fmtk datestamp`.
 * 有序规则决策表：按优先级依次匹配 changelog.txt 状态并执行对应动作。
 *
 * @type {({ match: (ctx: any) => boolean; run: (ctx: any) => boolean; }
 *   | { match: () => boolean; run: (ctx: any) => Promise<boolean>; })[]}
 */
const CHANGELOG_RULES = [
  {// 1. Missing file -> create initial template / 文件不存在 -> 初始化标准模板
    match: (ctx) => !ctx.exists,
    run: (ctx) => {
      const content = applyTextMeta(buildTemplate(ctx.version));
      const infoMsg = `Created standard ${ctx.filename} template for v${ctx.version}.`;
      return saveChangelog(ctx.filename, content, { infoMsg });
    },
  },
  {// 2. Read error -> report and abort / 读取异常 -> 报错中止
    match: (ctx) => Boolean(ctx.readErr),
    run: (ctx) => {
      return fail(`Failed to read ${ctx.filename} (${ctx.readErr.message}).`);
    },
  },
  {// 3. Missing current version -> prepend block at top / 缺少当前版本号 -> 顶部插入新版本区块
    match: (ctx) => ctx.versionLineIdx === -1,
    run: (ctx) => {
      const newBlock = buildTemplate(ctx.version);
      const existingBody = ctx.cleanText.replace(/^\n+/, "");
      const updated = ctx.finalize(`${newBlock}${existingBody}`);
      const infoMsg = `Prepended Version: ${ctx.version} template to ${ctx.filename} (remember to fill in your changes).`;
      return saveChangelog(ctx.filename, updated, { backup: true, infoMsg });
    },
  },
  {// 4. Missing `Date:` line after `Version:` -> refuse to modify / 缺失 Date 行 -> 拒绝修改
    match: (ctx) => ctx.existingDate === null,
    run: (ctx) => {
      return fail(`Invalid format in ${ctx.filename}: missing "Date:" line after "Version: ${ctx.version}". File was NOT modified.`);
    },
  },
  {// 5. Undated "????" -> proceed directly / 占位符问号 -> 直接放行盖戳
    match: (ctx) => ctx.existingDate === "????",
    run: () => true,
  },
  {// 6. Already dated today -> skip / 已是今日日期 -> 跳过
    match: (ctx) => ctx.existingDate === ctx.today,
    run: (ctx) => {
      log.info(`Version ${ctx.version} in ${ctx.filename} is already dated ${ctx.today}.`,);
      return false;
    },
  },
  {// 7. Historical date in non-TTY -> refuse overwrite / 无终端下已有旧日期 -> 拒绝覆盖
    match: () => !input.isTTY,
    run: (ctx) => {
      return fail(`Version ${ctx.version} already has date ${ctx.existingDate} (today: ${ctx.today}).Interactive terminal required to confirm overwrite.`);
    },
  },
  {// 8. Historical date in TTY -> prompt confirmation / 有终端下已有旧日期 -> 二次确认覆盖
    match: () => true,
    run: async (ctx) => {
      const question = `Version ${ctx.version} already has date "${ctx.existingDate}". Overwrite with today's date "${ctx.today}"?`;
      const ok = await confirmPrompt(question, false);
      if (!ok) {
        log.info(`Kept existing date "${ctx.existingDate}" for Version ${ctx.version}.`,);
        return false;
      }
      ctx.lines[ctx.dateLineIdx] = "Date: ????";
      // Reset back to "Date: ????" and restore BOM/EOL so fmtk datestamp can stamp today's date
      // 还原为占位符并恢复原有 BOM/换行符，交由后续 fmtk datestamp 正式盖上今日日期
      const updated = ctx.finalize(ctx.lines.join("\n"));
      return saveChangelog(ctx.filename, updated, { backup: true });
    },
  },
];

/**
 * Prepare and validate `changelog.txt` before executing `fmtk datestamp`.
 * 在执行 fmtk datestamp 前按规则表准备并校验 changelog.txt，返回 boolean 表示是否继续执行日期覆盖。
 *
 * @returns {Promise<boolean | undefined>} 返回值说明
 */
export async function prepareChangelogForDatestamp() {
  const filename = CHANGELOG_SPEC.filename;
  const version = readModVersion();
  const today = new Date().toLocaleDateString("sv-SE");
  const ctx = { filename, version, today, ...loadChangelogContext(filename, version), };
  return CHANGELOG_RULES.find((rule) => rule.match(ctx))?.run(ctx);
}
