import { stdin as input, stdout as output } from "process";
import readline from "readline/promises";
import { styleText } from "util";

/**
 * Prompt the user for a Yes/No confirmation in an interactive terminal.
 * 在终端中发起 Yes/No 二次确认询问（回车采用默认值，非 TTY 环境自动放行）。
 *
 * @param {string} message - Question text to display / 询问提示文本
 * @param {boolean} [defaultYes=true] - Default choice on empty Enter / 直接回车时的默认选项（默认 true）
 * @returns {Promise<boolean>} User confirmation result / 用户确认结果
 */
export async function confirmPrompt(message, defaultYes = true) {
  if (!input.isTTY) return defaultYes;

  const hint = defaultYes ? "[Y/n]" : "[y/N]";
  const formattedQuestion = `${styleText("cyan", "?")} ${message} ${styleText("dim", hint)} `;

  const rl = readline.createInterface({ input, output });
  try {
    const answer = (await rl.question(formattedQuestion)).trim().toLowerCase();
    if (!answer) return defaultYes;
    return answer === "y" || answer === "yes";
  } finally {
    rl.close();
  }
}
