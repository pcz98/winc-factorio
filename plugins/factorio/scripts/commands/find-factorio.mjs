import { log } from "../common/logger.mjs";
import { copyToClipboard, detectFactorioExe, isMac, isWin } from "../common/platform.mjs";
import { setupGlobalErrorGuard } from '../common/process.mjs'

// Register a global exception / 注册全局异常
setupGlobalErrorGuard();

/**
 * Platform-specific fallback path examples when auto-detection fails.
 * 自动探测失败时各平台对应的默认可执行文件路径格式示例。
 */
/**
 * TODO: Example paths
 *
 * @type {{ when: () => boolean; path: string; }[]}
 */
const EXAMPLE_PATHS = [
  { when: () => isWin, path: ".../Factorio/bin/x64/factorio.exe" },
  { when: () => isMac, path: ".../factorio.app/Contents/MacOS/factorio" },
  { when: () => true, path: ".../factorio/bin/x64/factorio" },
];

/**
 * Output rule definitions evaluated in priority order against the detection result.
 * 按优先级匹配探测结果的声明式输出规则表。
 *
 * @type {{
 *   name: string,
 *   when: (found: any) => boolean,
 *   run: (found: any) => void
 * }[]}
 */
const OUTPUT_RULES = [
  {
    name: "FOUND_AND_COPIED",
    when: (found) => Boolean(found) && copyToClipboard(found),
    run: (found) => {
      log.success(`Factorio Path: ${found}`);
      log.info("(Copied to clipboard! Paste it into Plugin Settings -> factorioPath)");
    },
  },
  {
    name: "FOUND_ONLY",
    when: (found) => Boolean(found),
    run: (found) => {
      log.success(`Factorio Path: ${found}`);
      log.warn("(Clipboard unavailable. Please copy the path above into Plugin Settings -> factorioPath)");
    },
  },
  {
    name: "NOT_FOUND",
    when: () => true,
    run: () => {
      const example = EXAMPLE_PATHS.find((item) => item.when())?.path;
      log.warn(`Factorio executable not found automatically. Please set factorioPath manually in Plugin Settings (e.g. ${example}).`);
    },
  },
];

/**
 * Entry point: locate local Factorio executable and execute the first matching output rule.
 * 入口脚本：探测本地异星工厂主程序路径，并按优先级匹配执行对应的规则动作。
 */
const found = detectFactorioExe();
OUTPUT_RULES.find((rule) => rule.when(found))?.run(found);

