import { runFmtk } from './utils.mjs';

// Forward CLI arguments directly to fmtk (e.g., "package", "datestamp")
// 将命令行参数透传给 fmtk（例如 "package" 打包或 "datestamp" 更新日期）
const args = process.argv.slice(2);
process.exit(runFmtk(args));
