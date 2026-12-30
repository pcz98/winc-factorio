import { log } from "../common/logger.mjs";
import { prepareChangelogForDatestamp } from "../domain/changelog.mjs";
import { getCliArgs, setupGlobalErrorGuard } from '../common/process.mjs'
import { runFmtk } from "../domain/fmtk.mjs";

// Register a global exception / 注册全局异常
setupGlobalErrorGuard();

/**
 * Subcommand pre-flight hooks executed before forwarding arguments to fmtk.
 * 透传参数给 fmtk 执行前触发的子命令前置增强钩子映射表。
 *
 * @type {{ datestamp: () => Promise<boolean | undefined> }}
 */
const PRE_HOOKS = {
  datestamp: prepareChangelogForDatestamp,
};

/**
 * Entry point: run optional subcommand pre-hook and forward CLI arguments to fmtk.
 * 入口脚本：通过可选链触发对应子命令的前置钩子，并将全部命令行参数透传给 fmtk 运行。
 */
async function main() {
  const { args } = getCliArgs();
  const [subcommand] = args;

  const hook = PRE_HOOKS[subcommand] ?? (() => true);
  if ((await hook()) === false) return;

  const status = runFmtk(args);
  if (status === 0 && subcommand) {
    log.step.success(`FMTK "${subcommand}" completed successfully.`);
  }
  process.exitCode = status;
}

main();
