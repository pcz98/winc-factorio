import { ensureChangelogExists } from "./changelog.mjs";
import { runFmtk } from "./fmtk.mjs";

/**
 * Subcommand pre-flight hooks executed before forwarding arguments to fmtk.
 * 透传参数给 fmtk 执行前触发的子命令前置增强钩子映射表。
 */
const PRE_HOOKS = {
  datestamp: ensureChangelogExists,
};

/**
 * Entry point: run optional subcommand pre-hook and forward CLI arguments to fmtk.
 * 入口脚本：通过可选链触发对应子命令的前置钩子，并将全部命令行参数透传给 fmtk 运行。
 */
const args = process.argv.slice(2);
PRE_HOOKS[args[0]]?.();

process.exit(runFmtk(args));
