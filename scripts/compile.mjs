/**
 * 编译脚本：把 SCSS 源码编译为 dist/theme.css、dist/theme-dark.css
 * 以及 dist/modules/<slot>.css（11 个可混搭槽位及 -dark/-light 补丁）。
 * 仅写入 dist/；根目录 CSS 由 sync.mjs 从 dist/ 同步。
 */

import fs from 'node:fs';
import path from 'node:path';
import * as sass from 'sass';
import { ROOT, DIST, formatSize, isMain, logDetail } from './lib.mjs';

const BASE_TARGETS = [
  ['scss/theme.scss', 'theme.css'],
  ['scss/theme-dark.scss', 'theme-dark.css'],
];
const SLOTS_SOURCE = path.join(ROOT, 'scss', 'slots');

function slotTargets() {
  if (!fs.existsSync(SLOTS_SOURCE)) throw new Error('缺少槽位源码目录：scss/slots');

  return fs
    .readdirSync(SLOTS_SOURCE, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.scss') && !entry.name.startsWith('_'))
    .map((entry) => [
      path.join('scss', 'slots', entry.name),
      path.join('modules', `${path.parse(entry.name).name}.css`),
    ])
    .sort((a, b) => a[1].localeCompare(b[1]));
}

function compileEntry(input, output) {
  const source = path.join(ROOT, input);
  if (!fs.existsSync(source)) throw new Error(`缺少样式源码：${input}`);

  const result = sass.compile(source, { style: 'expanded', sourceMap: false });
  const destination = path.join(DIST, output);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, result.css, 'utf8');
  return fs.statSync(destination).size;
}

export function runCompile() {
  fs.mkdirSync(DIST, { recursive: true });

  const files = [];
  let bytes = 0;

  for (const [input, output] of [...BASE_TARGETS, ...slotTargets()]) {
    bytes += compileEntry(input, output);
    files.push(output);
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
