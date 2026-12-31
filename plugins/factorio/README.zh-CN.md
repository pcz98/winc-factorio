# Factorio 模组开发工具（Winc 插件）

[English](./README.md) | **简体中文**

基于 [Factorio Modding Tool Kit (FMTK)](https://github.com/justarandomgeek/vscode-factoriomod-debug) 的《异星工厂》（Factorio）模组开发扩展。

## 核心功能

- **LuaLS API 智能提示**：一键生成《异星工厂》运行时与原型定义类型库（优先读取本地游戏目录 `doc-html` 离线生成），并自动配置 `.luarc.json` / `.luarc.jsonc`。
- **无损配置合并**：更新 `.luarc.json(c)` 时完整保留原有注释、缩进、UTF-8 BOM 头以及扁平/嵌套 `workspace.library` 写法，修改前自动保留 `.bak` 备份。
- **打包与更新日志**：工具栏一键打包模组（`fmtk package`）与更新日志日期戳（`fmtk datestamp`，缺失 `changelog.txt` 时自动初始化标准模板，升级新版本时自动追加区块，覆盖已有日期前二次确认）。
- **断点调试支持**：内置 `factorio` DAP 调试器配置（`factorio --dap`）。

## 环境要求

- [Node.js](https://nodejs.org) **v22.7.0 及以上版本**
- 本地已安装《异星工厂》（Factorio）
- **FMTK**（`factoriomod-debug`）—— 可直接通过本插件内置命令一键安装

## 快速上手

1. **安装 FMTK**：打开命令面板运行 **`Factorio：安装 FMTK`**，或在 **`设置 → 插件 → Factorio 模组开发`** 页面的依赖检查处（以及缺少依赖弹窗提示中）直接点击 **安装**。
2. **配置游戏路径**：运行 **`Factorio：查找游戏路径`** 自动探测游戏主程序位置（结果自动复制到剪贴板），随后粘贴至 **`设置 → 插件 → Factorio 模组开发 → Factorio 主程序路径`**。
3. **打开模组工程**：打开任意包含 `info.json` 的模组目录。
4. **生成 API 类型库**：点击顶部工具栏的 **`生成 API 库`**：
   - 若项目尚无 `.luarc.json` / `.luarc.jsonc`，将自动新建 `.luarc.json`；
   - 若已存在配置文件，在终端中输入 `Y` 确认后无损合并 `workspace.library`（修改前自动留存 `.bak` 备份；若未开启 Winc 终端模块或原文件存在语法错误，脚本不会修改原文件，仅输出需手动添加的路径）。
     （_若代码提示未立即生效，重启 LuaLS 即可_）

## 断点调试

1. 在你的模组项目根目录下创建 `.winc/run.json`：

```json
{
  "debug": [
    {
      "name": "Factorio 模组调试",
      "type": "factorio",
      "request": "launch",
      // 可选的 Factorio 调试启动参数
      "factorioArgs": ["--mod-directory", "你的模组目录"]
    }
  ]
}
```

2. 在 `.lua` 代码中打上断点，点击 **`调试`** 即可启动《异星工厂》并自动挂载 DAP 调试器。

## 安全提示

- 仅在受信任的模组项目中运行 **`打包 Mod`** 命令，因为 `fmtk package` 会执行 `info.json` 中定义的 `package.scripts` 自定义脚本。

## 开源协议

MIT
