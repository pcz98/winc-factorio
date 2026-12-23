import fs from "fs";
import os from "os";
import path from "path";
import { detectFactorioExe, isWin, runFmtk } from "./utils.mjs";

const configuredExe = process.argv[2] || "";
const exePath = detectFactorioExe(configuredExe);

// Global shared cache directory for LuaLS addon / 全局共享的 LuaLS 类型库缓存目录
const outDir = isWin
  ? path.join(
      process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"),
      "factorio-luals-addon",
    )
  : path.join(os.homedir(), ".local", "share", "factorio-luals-addon");

// Locate offline doc-html folder relative to executable / 根据可执行文件路径定位本地离线 doc-html 目录
let docDir = "";
if (exePath) {
  const root3 = path.dirname(path.dirname(path.dirname(exePath))); // Windows & Linux: .../Factorio/bin/x64/factorio
  const root2 = path.dirname(path.dirname(exePath)); // macOS .app: .../factorio.app/Contents/MacOS/factorio
  if (fs.existsSync(path.join(root3, "doc-html", "runtime-api.json"))) {
    docDir = path.join(root3, "doc-html");
  } else if (fs.existsSync(path.join(root2, "doc-html", "runtime-api.json"))) {
    docDir = path.join(root2, "doc-html");
  }
}

// Prefer local offline JSONs (1-2s) over online download / 优先使用本地离线 JSON（秒级完成），找不到再在线拉取
const fmtkArgs = docDir
  ? [
      "docs",
      "-d",
      path.join(docDir, "runtime-api.json"),
      "-p",
      path.join(docDir, "prototype-api.json"),
      outDir,
    ]
  : ["docs", outDir];

console.log(
  docDir
    ? `\x1b[36mLocal game docs found at ${docDir}. Generating LuaLS library offline...\x1b[0m`
    : "\x1b[33mLocal doc-html not found. Fetching API docs online...\x1b[0m",
);

const status = runFmtk(fmtkArgs);
if (status !== 0) process.exit(status);

// Write standard nested .luarc.json with 2-space indentation / 写入标准 2 空格缩进的嵌套 .luarc.json
const libPath = path.join(outDir, "factorio", "library").replace(/\\/g, "/");
const luarc = {
  $schema: "https://githubusercontent.com",
  runtime: {
    version: "Lua 5.2",
  },
  diagnostics: {
    globals: [
      "game",
      "script",
      "defines",
      "data",
      "mods",
      "settings",
      "log",
      "serpent",
    ],
  },
  workspace: {
    checkThirdParty: false,
    library: [libPath],
  },
};

fs.writeFileSync(".luarc.json", JSON.stringify(luarc, null, 2) + "\n", "utf8");
console.log(
  `\x1b[32mAPI library generated and .luarc.json configured -> ${libPath}\x1b[0m`,
);
