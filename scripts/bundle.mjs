import fs from 'node:fs';
import path from 'node:path';
import { ROOT, DIST, formatSize, isMain, logDetail } from './lib.mjs';
import { hasWallpaperSources, runCompress, wallpaperNames } from './compress.mjs';
import { runCompile } from './compile.mjs';

const STATIC_FILES = ['manifest.json', 'preview.png'];
const OUTPUT_FILES = ['theme.css', 'theme-dark.css', 'modules', 'assets', ...STATIC_FILES];
const SETTINGS_BEGIN = '  # BEGIN GENERATED WALLPAPER SETTINGS';
const SETTINGS_END = '  # END GENERATED WALLPAPER SETTINGS';
const CSS_BEGIN = '/* BEGIN GENERATED WALLPAPERS */';
const CSS_END = '/* END GENERATED WALLPAPERS */';

function replaceBetween(text, begin, end, replacement) {
  const start = text.indexOf(begin);
  if (start < 0) throw new Error(`找不到生成标记：${begin}`);
  const finish = text.indexOf(end, start + begin.length);
  if (finish < 0) throw new Error(`找不到生成标记：${end}`);
  const newline = text.includes('\r\n') ? '\r\n' : '\n';
  const block = replacement.split('\n').join(newline);
  return `${text.slice(0, start + begin.length)}${newline}${block}${newline}${text.slice(finish)}`;
}

function cssUrl(mode, name) {
  const escaped = name.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `url("assets/${mode}/${escaped}")`;
}

function buildSettingsBlock(namesByMode) {
  const lines = [];
  const settings = [
    ['light', 'wallpaper-light', 'wp-l', 'Light wallpaper', '亮色壁纸'],
    ['dark', 'wallpaper-dark', 'wp-d', 'Dark wallpaper', '暗色壁纸'],
  ];

  for (const [mode, id, prefix, title, titleZh] of settings) {
    const names = namesByMode[mode];
    if (names.length === 0) throw new Error(`wallpapers/${mode} 下没有图片`);

    lines.push(
      '  -',
      `    id: ${id}`,
      `    title: ${title}`,
      `    title.zh: ${titleZh}`,
      '    slot: colors',
      '    type: class-select',
      '    allowEmpty: false',
      `    default: ${prefix}-1`,
      '    options:',
    );

    names.forEach((name, index) => {
      lines.push(
        '      -',
        `        label: ${JSON.stringify(path.parse(name).name)}`,
        `        value: ${prefix}-${index + 1}`,
      );
    });
  }
  return lines.join('\n');
}

function buildWallpaperCss(mode, names) {
  const prefix = mode === 'light' ? 'wp-l' : 'wp-d';
  const defaultSelector = mode === 'light' ? 'body' : 'body.theme-dark';
  const selector = mode === 'light' ? 'body:not(.theme-dark)' : 'body.theme-dark';
  const lines = [`${defaultSelector} { --wp-default-image: ${cssUrl(mode, names[0])}; }`];

  names.forEach((name, index) => {
    lines.push(`${selector}.${prefix}-${index + 1} { --wp-image: ${cssUrl(mode, name)}; }`);
  });
  return lines.join('\n');
}

function replaceInFile(file, begin, end, replacement) {
  const text = fs.readFileSync(file, 'utf8');
  const updated = replaceBetween(text, begin, end, replacement);
  if (updated !== text) fs.writeFileSync(file, updated, 'utf8');
}

function updateGeneratedCss(namesByMode) {
  replaceInFile(
    path.join(ROOT, 'scss', 'slots', 'colors.scss'),
    SETTINGS_BEGIN,
    SETTINGS_END,
    buildSettingsBlock(namesByMode),
  );
  replaceInFile(
    path.join(ROOT, 'scss', 'generated', '_wallpapers-light.scss'),
    CSS_BEGIN,
    CSS_END,
    buildWallpaperCss('light', namesByMode.light),
  );
  replaceInFile(
    path.join(ROOT, 'scss', 'generated', '_wallpapers-dark.scss'),
    CSS_BEGIN,
    CSS_END,
    buildWallpaperCss('dark', namesByMode.dark),
  );
}

function copyExistingAssets() {
  const source = path.join(ROOT, 'assets');
  if (!fs.existsSync(source)) throw new Error('缺少 assets 目录');

  for (const mode of ['light', 'dark']) {
    const dir = path.join(source, mode);
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
      throw new Error(`缺少 assets/${mode} 目录`);
    }
  }

  fs.cpSync(source, path.join(DIST, 'assets'), { recursive: true, force: true });
}

function copyStaticFiles() {
  for (const name of STATIC_FILES) {
    const source = path.join(ROOT, name);
    if (!fs.existsSync(source)) throw new Error(`缺少文件：${name}`);
    fs.copyFileSync(source, path.join(DIST, name));
  }
}

function dirSize(dir) {
  let bytes = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const target = path.join(dir, entry.name);
    if (entry.isDirectory()) bytes += dirSize(target);
    else if (entry.isFile()) bytes += fs.statSync(target).size;
  }
  return bytes;
}

export async function runBundle() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  let compressed = { skipped: true, source: 'assets', count: 0, files: [], bytes: 0 };
  let options = 0;

  if (hasWallpaperSources()) {
    const namesByMode = {
      light: wallpaperNames('light'),
      dark: wallpaperNames('dark'),
    };
    updateGeneratedCss(namesByMode);
    compressed = await runCompress();
    options = namesByMode.light.length + namesByMode.dark.length;
  } else {
    copyExistingAssets();
    compressed = { skipped: true, source: 'assets', count: 0, files: [], bytes: 0 };
  }

  const compiled = runCompile();
  copyStaticFiles();

  return {
    files: OUTPUT_FILES,
    compressed,
    options,
    compiled,
    size: dirSize(DIST),
  };
}

if (isMain(import.meta.url)) {
  runBundle()
    .then(({ files, compressed, options, size }) => {
      console.log('构建完成：dist');
      logDetail(`已打包：${files.join('、')}`);
      logDetail(
        compressed.source === 'wallpapers'
          ? `壁纸：压缩 ${compressed.count} 张，生成 ${options} 个选项`
          : '壁纸：使用根目录 assets/ 作为基线生成 dist/assets/',
      );
      logDetail(`dist 总大小：${formatSize(size)}`);
      logDetail('仅构建 dist，尚未同步根目录；请运行 npm run sync 或 npm run build');
    })
    .catch((error) => {
      console.error('构建失败：', error.message || error);
      process.exitCode = 1;
    });
}
