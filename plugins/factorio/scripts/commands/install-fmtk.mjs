import { log } from "../common/logger.mjs";
import { FMTK_PACKAGE_NAME } from "../common/constants.mjs";
import { assertNodeVersion } from "../common/platform.mjs";
import { getInstalledFmtkVersion, installFmtkGlobal } from "../domain/fmtk.mjs";
import { setupGlobalErrorGuard } from '../common/process.mjs'

// Register a global exception / 注册全局异常
setupGlobalErrorGuard();

/**
 * Entry point: check environment and install factoriomod-debug globally if missing.
 * 入口脚本：校验 Node.js 环境，若本机尚未安装 factoriomod-debug 则自动执行全局安装。
 */
assertNodeVersion();

const existingVersion = getInstalledFmtkVersion();
if (existingVersion) {
  log.success(`FMTK is already installed (${existingVersion}). Skipping installation.`);
  log.step.info(`Tip: To upgrade to the latest version, run: npm install -g ${FMTK_PACKAGE_NAME}@latest`);
  process.exit(0);
}

log.step.info(`Installing ${FMTK_PACKAGE_NAME} globally via npm...`);
const status = installFmtkGlobal();
if (status !== 0) {
  log.error("Failed to install FMTK globally. Please check your npm/network setup.");
  process.exit(status);
}

const installedVersion = getInstalledFmtkVersion() ?? "latest";
log.success(`FMTK installed successfully (${installedVersion}).`);
process.exit(0);
