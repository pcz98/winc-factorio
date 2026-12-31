# Factorio Modding for Winc

**English** | [简体中文](./README.zh-CN.md)

Factorio mod development support for **Winc**, powered by [Factorio Modding Tool Kit (FMTK)](https://github.com/justarandomgeek/vscode-factoriomod-debug).

## Features

- **LuaLS API IntelliSense**: Generates Factorio runtime & prototype LuaLS type definitions (preferring local offline `doc-html` when available) and configures `.luarc.json` / `.luarc.jsonc`.
- **Non-Destructive Config Updates**: Preserves comments, formatting, UTF-8 BOM, and existing flat/nested `workspace.library` styles when updating `.luarc.json(c)`.
- **Mod Packaging & Changelog**: One-click mod packaging (`fmtk package`) and changelog date stamping (`fmtk datestamp`, auto-creating `changelog.txt` if missing).
- **Integrated Debugging**: Pre-configured `factorio` DAP debugger adapter (`factorio --dap`).

## Prerequisites

- [Node.js](https://nodejs.org) **v22.7.0 or higher**
- [Factorio](https://factorio.com) installed locally
- **FMTK** (`factoriomod-debug`) — can be installed directly via the built-in plugin command

## Quick Start

1. **Install FMTK**: Open the Command Palette and run **`Factorio: Install FMTK`**, or click the **Install** button in **`Settings → Plugins → Factorio Modding`** (or when prompted for missing dependencies).

2. **Locate Factorio Executable**: Run **`Factorio: Find Game Path`** to auto-detect your Factorio binary (automatically copied to clipboard), then paste it into **`Settings → Plugins → Factorio Modding → Factorio Executable Path`**.
3. **Open a Mod Project**: Open any folder containing `info.json`.
4. **Generate LuaLS API Docs**: Click **`Generate API Docs`** on the toolbar:
   - If `.luarc.json` / `.luarc.jsonc` does not exist, `.luarc.json` is created automatically.
   - If an existing config is found, confirm `[Y/n]` in the terminal to merge `workspace.library` (a `.bak` backup is saved automatically; if Winc's terminal module is disabled or the file has syntax errors, the file is left untouched and the manual path is printed).
     (_restart LuaLS if IntelliSense does not appear immediately_)

## Debugging

1. Create `.winc/run.json` in your mod project folder:

```json
{
  "debug": [
    {
      "name": "Factorio Mod Debug",
      "type": "factorio",
      "request": "launch",
      // Optional Factorio debug parameters
      "factorioArgs": ["--mod-directory", "Your mod directory"]
    }
  ]
}
```

2. Set breakpoints in your `.lua` files and press **`Debug`** to launch Factorio with the DAP debugger attached.

## Security Note

- Only run **`Factorio: Package Mod`** on trusted mod workspaces, as `fmtk package` executes custom `package.scripts` hooks defined in `info.json`.

## License

MIT
