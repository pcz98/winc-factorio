import { styleText } from "util";

/**
 * Standard terminal logger built on Node.js native util.styleText (respects NO_COLOR & TTY).
 * 基于 Node.js 原生 util.styleText 的标准终端日志工具（自动遵守 NO_COLOR 环境变量与 TTY 检测）。
 */
export const log = {
  info: (...lines) => lines.forEach((line) => console.log(styleText("cyan", line))),
  success: (...lines) => lines.forEach((line) => console.log(styleText("green", line))),
  warn: (...lines) => lines.forEach((line) => console.warn(styleText("yellow", line))),
  error: (...lines) => lines.forEach((line) => console.error(styleText("red", line))),
};
