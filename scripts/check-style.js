#!/usr/bin/env node
// 样式红线自检：扫描 public/ 与 templates/ 下的 css/html，
// 命中 蓝紫色系关键词 或 border-left 即以非零退出
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const DIRS = ['public', 'templates'];
const PATTERN = /blue|purple|violet|indigo|border-left/i;

let hits = 0;
function scan(dir) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const stat = fs.statSync(p);
    if (stat.isDirectory()) { scan(p); continue; }
    if (!/\.(css|html)$/.test(name)) continue;
    const lines = fs.readFileSync(p, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (PATTERN.test(line)) {
        hits++;
        console.error(`✗ ${path.relative(ROOT, p)}:${i + 1}: ${line.trim()}`);
      }
    });
  }
}

for (const d of DIRS) {
  const abs = path.join(ROOT, d);
  if (fs.existsSync(abs)) scan(abs);
}

if (hits > 0) {
  console.error(`\n样式红线检查失败：共 ${hits} 处命中禁用样式`);
  process.exit(1);
}
console.log('样式红线检查通过：public/ 与 templates/ 未发现禁用样式');
