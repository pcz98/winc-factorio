# Factorio Mod Kit for Winc

**English** | [简体中文](./plugins/factorio/README.zh-CN.md)

A declarative Winc plugin providing complete tooling for **Factorio (2.0 & 2.1+)** mod development, including native DAP breakpoint debugging, one-click packaging, changelog datestamping, and fast offline LuaLS API library generation.

## Features

- **Native DAP Debugging (Factorio 2.1+)**: Launches Factorio directly with `--dap`.
- **One-Click Toolbar Actions**: toolbar buttons (automatically shown when `info.json` is present):
  - **Package**: Build standard `.zip` mod packages via `fmtk package`.
  - **Datestamp**: Update `changelog.txt` dates via `fmtk datestamp`.
  - **API Docs**: Generate Factorio LuaLS type definitions offline from your local `doc-html` folder in ~2 seconds and configure `.luarc.json` automatically.
- **Cross-Platform**: Works seamlessly on Windows, macOS, and Linux with idempotent dependency installers.

## Prerequisites

1. **Node.js (v22.7+)**: Required to run FMTK and helper scripts.
2. **Factorio Modding Tool Kit (`fmtk`)**: Installed globally via `npm install -g factoriomod-debug` (or click the **Install** prompt in Winc).
3. **Factorio 2.1+**: Required if you want to use native `--dap` debugging.

## Setup & Usage

1. Run **`Factorio: Find Game Path (Copy to Clipboard)`** from the Command Palette (`Ctrl+Shift+A`) to locate your local Factorio binary.
2. Open **Settings → Plugins → Factorio Mod Kit** and paste the path into **Factorio Path** (`pcz.factorio.factorioPath`).
3. Open any Factorio mod folder containing `info.json` and click **API Docs** on the toolbar to enable full Lua autocomplete and type checking.
    (_restart LuaLS if IntelliSense does not appear immediately_)
5. Add a debug configuration in `.winc/run.json`:

```json
{
  "debug": [
    {
      "name": "Factorio Mod Debug",
      "type": "factorio",
      "request": "launch",
      // Optional Factorio debug parameters
      "factorioArgs": [
        "--mod-directory", "Your mod directory"
      ]
    }
  ]
}
```
