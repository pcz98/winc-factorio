import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { checkNodeVersion, isWin, resolveFmtkCliScript } from './utils.mjs';

checkNodeVersion();

// Check if factoriomod-debug is already installed by reading its package.json
// 直接通过读取全局 factoriomod-debug 的 package.json 检测是否已安装及版本号（无需执行子进程）
const cliScript = resolveFmtkCliScript();
if (cliScript) {
  let version = 'installed';
  try {
    const pkgPath = path.join(path.dirname(path.dirname(cliScript)), 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    if (pkg.version) version = `v${pkg.version}`;
  } catch {}
  console.log(`\x1b[32mFMTK is already installed (${version}). Skipping installation.\x1b[0m`);
  console.log(`\x1b[32m检测到本机已安装 FMTK (${version})，已自动跳过重复安装。\x1b[0m`);
  process.exit(0);
}

console.log('\x1b[36mInstalling factoriomod-debug globally...\x1b[0m');
const res = isWin
  ? spawnSync('cmd.exe', ['/d', '/s', '/c', 'npm.cmd', 'install', '-g', 'factoriomod-debug'], { stdio: 'inherit' })
  : spawnSync('npm', ['install', '-g', 'factoriomod-debug'], { stdio: 'inherit' });

process.exit(res.status ?? 1);
