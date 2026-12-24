import fs from "fs";
import path from "path";
import { PATHS } from "./constants.mjs";
import { runFmtk } from "./fmtk.mjs";
import { log } from "./logger.mjs";
import { createLuarcFile, hasLibraryInLuarc, patchLuarcFile, } from "./luarc.mjs";
import { detectFactorioExe } from "./platform.mjs";
import { confirmPrompt } from "./prompt.mjs";
import { normalizePath } from "./utils.mjs";

const LUARC_FILE = ".luarc.json";

/**
 * Locate local offline doc-html folder relative to the Factorio executable path.
 * 根据游戏主程序路径推导并定位本地离线 doc-html 文档目录。
 */
function findLocalDocDir(exePath) {
  if (!exePath) return "";
  const roots = [
    path.dirname(path.dirname(path.dirname(exePath))), // Windows & Linux: .../Factorio/bin/x64/factorio
    path.dirname(path.dirname(exePath)),               // macOS .app: .../factorio.app/Contents/MacOS/factorio
  ];
  return (
    roots
      .map((root) => path.join(root, "doc-html"))
      .find((dir) => fs.existsSync(path.join(dir, "runtime-api.json"))) ?? ""
  );
}

/**
 * Call fmtk to generate the API type library.
 * 调用 fmtk 生成API 类型库。
 */
function generateApiLibrary(configuredExe) {
  const outDir = PATHS.lualsAddonDir;
  const libPath = normalizePath(path.join(outDir, "factorio", "library"));
  const exePath = detectFactorioExe(configuredExe);
  const docDir = findLocalDocDir(exePath);

  const fmtkArgs = docDir
    ? ["docs",
      "-d",
      path.join(docDir, "runtime-api.json"),
      "-p",
      path.join(docDir, "prototype-api.json"),
      outDir,
    ]
    : ["docs", outDir];

  docDir
    ? log.info(`Local game docs found at ${docDir}. Generating LuaLS library offline...`)
    : log.warn("Local doc-html not found. Fetching API docs online...");

  const status = runFmtk(fmtkArgs);
  if (status !== 0) process.exit(status);

  log.success(`API library generated at -> ${libPath}`);
  return libPath;
}

/**
 * Entry point: create or interactively update .luarc.json.
 * 入口脚本：.luarc.json 不存在则直接创建，若已存在则询问后无损合并。
 */
async function main() {
  const configuredExe = process.argv[2] || "";

  // Generate API library / 生成类型库
  const libPath = generateApiLibrary(configuredExe);

  // If .luarc.json does not exist, create it directly / 不存在 .luarc.json 时直接创建
  if (!fs.existsSync(LUARC_FILE)) {
    const createdPath = createLuarcFile(libPath, LUARC_FILE);
    log.success(
      `Created ${LUARC_FILE} with workspace.library -> ${createdPath}`,
    );
    return;
  }

  // Skip prompt if already configured / 已存在且已包含该路径时直接跳过
  if (hasLibraryInLuarc(libPath, LUARC_FILE)) {
    log.info(
      `Library path is already configured in ${path.resolve(LUARC_FILE)}.`,
    );
    return;
  }

  // Ask confirmation before modifying existing .luarc.json / 修改已有文件前询问确认
  const shouldWrite = await confirmPrompt(
    `Existing ${LUARC_FILE} detected. Write library path into workspace.library only?`,
    true,
  );
  if (!shouldWrite) {
    log.info(`Skipped updating ${LUARC_FILE}. You can manually add "${libPath}" to workspace.library.`);
    return;
  }

  // Update .luarc.json / 更新.luarc.json
  const updatedPath = patchLuarcFile(libPath, LUARC_FILE);
  log.success(`Updated workspace.library in -> ${updatedPath}.`);
}

main().then(() => {
  log.info(`If code completion is not working, please restart the Lua language server.`)
  process.exit(0)
});
