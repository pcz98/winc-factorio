import { spawnSync } from "child_process";
import { checkNodeVersion, detectFactorioExe } from "./utils.mjs";

/**
 * Copy text to system clipboard across Windows, macOS, and Linux.
 * 跨平台将文本写入系统剪贴板（支持 Windows / macOS / Linux Wayland & X11）。
 */
function copyToClipboard(text) {
  try {
    if (process.platform === "win32") {
      spawnSync("clip", [], { input: text, encoding: "utf8" });
    } else if (process.platform === "darwin") {
      spawnSync("pbcopy", [], { input: text, encoding: "utf8" });
    } else {
      const tool = ["wl-copy", "xclip", "xsel"].find(
        (t) => spawnSync("which", [t]).status === 0,
      );
      if (tool === "xclip")
        spawnSync("xclip", ["-selection", "clipboard"], { input: text });
      else if (tool === "xsel")
        spawnSync("xsel", ["--clipboard", "--input"], { input: text });
      else if (tool) spawnSync(tool, [], { input: text });
      else return false;
    }
    return true;
  } catch {
    return false;
  }
}

checkNodeVersion();
const found = detectFactorioExe();

if (found) {
  const copied = copyToClipboard(found);
  console.log(`\x1b[32mFactorio Path: ${found}\x1b[0m`);
  if (copied) {
    console.log(
      "\x1b[36m(Copied to clipboard! Paste it into Plugin Settings -> factorioPath)\x1b[0m",
    );
  }
} else {
  console.log(
    "\x1b[33mFactorio executable not found automatically. Please configure factorioPath manually in Plugin Settings.\x1b[0m",
  );
}
