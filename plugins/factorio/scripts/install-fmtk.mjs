import { FMTK_PACKAGE_NAME } from "./constants.mjs";
import { getInstalledFmtkVersion, installFmtkGlobal } from "./fmtk.mjs";
import { log } from "./logger.mjs";
import { assertNodeVersion } from "./platform.mjs";

/**
 * Entry point: check environment and install factoriomod-debug globally if missing.
 * 入口脚本：校验 Node.js 环境，若本机尚未安装 factoriomod-debug 则自动执行全局安装。
 */
assertNodeVersion();

const version = getInstalledFmtkVersion();
if (version) {
  log.success(`FMTK is already installed (${version}). Skipping installation.`);
  log.info(
    `Tip: To upgrade to the latest version, run: npm install -g ${FMTK_PACKAGE_NAME}@latest`,
  );
  process.exit(0);
}

log.info(`Installing ${FMTK_PACKAGE_NAME} globally...`);
process.exit(installFmtkGlobal());
