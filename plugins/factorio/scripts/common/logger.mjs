import { styleText } from "node:util";
import { stdin as input } from "node:process";

/**
 * Standard terminal logger built on Node.js native util.styleText (respects NO_COLOR & TTY).
 * `log.step` outputs progress lines only in interactive TTY terminals, keeping non-TTY bubble notifications clean.
 * 基于 Node.js 原生 util.styleText 的标准终端日志工具（自动遵守 NO_COLOR 环境变量与 TTY 检测）。
 * 其中 `log.step` 仅在开启交互式终端时输出中间进度，避免无终端模式下多行过程日志占满单行气泡提示。
 */
export const log = {
  info: (...lines) => lines.forEach((line) => console.log(styleText("cyan", line))),
  success: (...lines) => lines.forEach((line) => console.log(styleText("green", line))),
  warn: (...lines) => lines.forEach((line) => console.warn(styleText("yellow", line))),
  error: (...lines) => lines.forEach((line) => console.error(styleText("red", line))),

  // TTY-only intermediate progress logs (silent in non-TTY bubble mode)
  // 仅在有终端模式下输出的中间进度日志（无终端气泡模式下自动静默）
  step: {
    info: (...lines) => input.isTTY && log.info(...lines),
    success: (...lines) => input.isTTY && log.success(...lines),
    warn: (...lines) => input.isTTY && log.warn(...lines),
  }
};
