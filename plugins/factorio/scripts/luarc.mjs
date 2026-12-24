import fs from "fs";
import path from "path";
import { LUALS_SCHEMA_URL } from "./constants.mjs";
import { readJsoncSafe, uniqueMerge } from "./utils.mjs";
import { applyEdits, modify } from "./vendor/jsonc-parser.mjs";

/**
 * Check whether `.luarc.json` already contains the target library path.
 * 检查当前 `.luarc.json` 是否已经包含了目标类型库路径（用于跳过重复写入提示）。
 */
export function hasLibraryInLuarc(libPath, targetFile = ".luarc.json") {
  const data = readJsoncSafe(targetFile);
  return (
    Array.isArray(data?.workspace?.library) &&
    data.workspace.library.includes(libPath)
  );
}

/**
 * Create a new `.luarc.json` containing only `$schema` and `workspace.library`.
 * 新建 `.luarc.json` 文件，仅写入 `$schema` 与 `workspace.library` 字段，并返回绝对路径。
 */
export function createLuarcFile(libPath, targetFile = ".luarc.json") {
  const initialConfig = {
    $schema: LUALS_SCHEMA_URL,
    workspace: {
      library: [libPath],
    },
  };
  fs.writeFileSync(targetFile, `${JSON.stringify(initialConfig, null, 2)}\n`, "utf8",);
  return path.resolve(targetFile);
}

/**
 * Patch `workspace.library` into an existing `.luarc.json` via `jsonc-parser`, preserving all comments.
 * 使用内置打包的 `jsonc-parser` 对现有 `.luarc.json` 进行局部路径修改，保留原有注释与排版格式。
 */
export function patchLuarcFile(libPath, targetFile = ".luarc.json") {
  const rawText = fs.readFileSync(targetFile, "utf8");
  const parsed = readJsoncSafe(targetFile) ?? {};
  const nextLibraries = uniqueMerge(parsed.workspace?.library, [libPath]);

  const edits = modify(rawText, ["workspace", "library"], nextLibraries, {
    formattingOptions: {
      insertSpaces: true,
      tabSize: 2,
      eol: "\n",
    },
  });

  const updatedText = applyEdits(rawText, edits);
  fs.writeFileSync(targetFile, updatedText, "utf8");
  return path.resolve(targetFile);
}
