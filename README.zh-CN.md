# 异星工厂（Factorio）Mod 开发套件

专为 Winc 打造的《异星工厂》Mod 开发声明式插件，集成 **2.1+ 原生 DAP 断点调试**、**一键打包**、**更新日志日期**以及 **2 秒离线 LuaLS API 类型库生成**。

## 核心功能

- **原生断点调试（Factorio 2.1+）**：直接调用游戏本体 `--dap` 参数提供调试服务，内置注入 `SteamAppId=427520` 环境变量，彻底解决 Steam 版进程重启脱离断点的问题。
- **上下文感知工具栏**：检测到项目包含 `info.json` 时自动显示快捷按钮：
  - **打包 Mod**：一键调用 `fmtk package` 生成标准 `.zip` 发布包。
  - **更新日期**：一键更新 `changelog.txt` 最新版本的发布日期。
  - **生成API库**：自动读取本地游戏 `doc-html` 离线秒速生成 Factorio 类型定义库，并自动配置标准 `.luarc.json`。
- **三端通用与防误触**：支持 Windows、macOS 和 Linux，内置幂等依赖检测，已安装环境自动跳过重复下载。

## 前置依赖

1. **Node.js (v18+)**：用于运行 FMTK 与跨平台辅助脚本。
2. **Factorio Modding Tool Kit (`fmtk`)**：通过 `npm install -g factoriomod-debug` 全局安装（或直接在 Winc 缺失依赖弹窗中点击**「安装」**）。
3. **Factorio 2.1+**：使用原生 `--dap` 断点调试需要 2.1 及以上版本游戏本体。

## 快速上手

1. 按 `Ctrl+Shift+A` 打开命令面板，运行 **`Factorio: 查找游戏路径（自动复制）`**，自动探测本机游戏主程序路径并复制到剪贴板。
2. 打开 **设置 → 插件 → 异星工厂 Mod 开发套件**，将路径粘贴进 **Factorio 路径** 输入框。
3. 打开包含 `info.json` 的 Mod 文件夹，点击工具栏上的 **「生成API库」** 即可激活完整的 `game`、`script`、`defines` 等官方 API 智能提示。
4. 在项目 `.winc/run.json` 中添加调试配置即可开始断点调试：

```json
{
  "debug": [
    {
      "name": "Factorio Mod Debug",
      "type": "factorio",
      "request": "launch",
      "factorioArgs": [
        "--mod-directory",
        "\${workspaceFolder}"
      ]
    }
  ]
}
```
