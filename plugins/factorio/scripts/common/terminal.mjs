import { stdin as input, stdout as output } from "node:process";
import readline from "node:readline/promises";
import { styleText } from "node:util";
import { tryCatchAsync } from './utils.mjs'

/**
 * Prompt the user for a Yes/No confirmation in an interactive terminal.
 * 在终端中发起 Yes/No 二次确认询问（回车采用默认值，非 TTY 环境自动放行）。
 *
 * @param {string} message - Question text to display / 询问提示文本
 * @param {boolean} [defaultYes=true] - Default choice on empty Enter / 直接回车时的默认选项（默认 true）
 * @param {number} [timeoutMs=15000] - Answer timeout in milliseconds. / 等待回答的超时毫秒数。
 * @returns {Promise<boolean>} User confirmation result / 用户确认结果
 */
export async function confirmPrompt(message, defaultYes = true, timeoutMs = 15000) {
  // Never auto-modify files when interactive terminal is unavailable / 无交互终端时默认拒绝，防止静默篡改用户配置
  if (!input.isTTY || !output.isTTY || (output.columns ?? 0) === 0) {
    return false;
  }

  const hint = defaultYes ? "[Y/n]" : "[y/N]";
  const formattedQuestion = `${styleText("yellow", `?${message}`, )} ${styleText("dim", hint)} `;
  const rl = readline.createInterface({ input, output });

  const [err, answer] = await tryCatchAsync(
    () => rl.question(formattedQuestion, { signal: AbortSignal.timeout(timeoutMs) }),
    () => rl.close(), // 无论成功、超时还是 Ctrl+C，都在 finally 中安全关闭接口
  );

  if (err) {
    output.write("\n");
    if (err.name !== "TimeoutError") process.exit(130);
    return false;
  }

  const normalized = answer.trim().toLowerCase();
  return normalized ? normalized === "y" || normalized === "yes" : defaultYes;
}

