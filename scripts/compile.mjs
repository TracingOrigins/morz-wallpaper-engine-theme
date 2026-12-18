/**
 * 编译脚本：把 SCSS 源码编译为 dist/theme.css 与 dist/theme-dark.css。
 * 仅写入 dist/；根目录 CSS 由 sync.mjs 从 dist/ 同步。
 */

import fs from 'node:fs';
import path from 'node:path';
import * as sass from 'sass';
import { ROOT, DIST, formatSize, isMain, logDetail } from './lib.mjs';

const TARGETS = [
  ['scss/theme.scss', 'theme.css'],
  ['scss/theme-dark.scss', 'theme-dark.css'],
];

export function runCompile() {
  fs.mkdirSync(DIST, { recursive: true });

  const files = [];
  let bytes = 0;

  for (const [input, output] of TARGETS) {
    const source = path.join(ROOT, input);
    if (!fs.existsSync(source)) throw new Error(`缺少样式源码：${input}`);

    const result = sass.compile(source, { style: 'expanded', sourceMap: false });
    const destination = path.join(DIST, output);
    fs.writeFileSync(destination, result.css, 'utf8');

    files.push(output);
    bytes += fs.statSync(destination).size;
  }

  return { files, bytes };
}

if (isMain(import.meta.url)) {
  try {
    const { files, bytes } = runCompile();
    console.log(`样式编译完成：dist/${files.join('、dist/')}（${formatSize(bytes)}）`);
    logDetail('仅写入 dist；如需更新根目录，请运行 npm run sync 或 npm run build');
  } catch (error) {
    console.error('样式编译失败：', error.message || error);
    process.exitCode = 1;
  }
}
