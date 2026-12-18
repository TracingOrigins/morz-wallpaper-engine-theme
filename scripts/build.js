const fs = require('node:fs');
const path = require('node:path');
const { wallpaperNames, hasWallpaperSources, compressImages } = require('./compress');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const THEME_FILES = ['manifest.json', 'theme.css', 'theme-dark.css'];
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

function updateGeneratedCss(namesByMode) {
  const lightFile = path.join(ROOT, 'theme.css');
  const darkFile = path.join(ROOT, 'theme-dark.css');

  let light = fs.readFileSync(lightFile, 'utf8');
  const originalLight = light;
  light = replaceBetween(light, SETTINGS_BEGIN, SETTINGS_END, buildSettingsBlock(namesByMode));
  light = replaceBetween(light, CSS_BEGIN, CSS_END, buildWallpaperCss('light', namesByMode.light));
  if (light !== originalLight) fs.writeFileSync(lightFile, light);

  let dark = fs.readFileSync(darkFile, 'utf8');
  const originalDark = dark;
  dark = replaceBetween(dark, CSS_BEGIN, CSS_END, buildWallpaperCss('dark', namesByMode.dark));
  if (dark !== originalDark) fs.writeFileSync(darkFile, dark);
}

function buildDist() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  for (const name of THEME_FILES) {
    const source = path.join(ROOT, name);
    if (!fs.existsSync(source)) throw new Error(`缺少文件：${name}`);
    fs.copyFileSync(source, path.join(DIST, name));
  }

  const assetsSource = path.join(ROOT, 'assets');
  if (!fs.existsSync(assetsSource)) throw new Error('缺少 assets 目录');
  fs.cpSync(assetsSource, path.join(DIST, 'assets'), { recursive: true, force: true });

  return THEME_FILES.length + 1;
}

async function main() {
  let summary;

  if (hasWallpaperSources()) {
    const namesByMode = {
      light: wallpaperNames('light'),
      dark: wallpaperNames('dark'),
    };
    const count = await compressImages();
    updateGeneratedCss(namesByMode);
    const options = namesByMode.light.length + namesByMode.dark.length;
    summary = `压缩 ${count} 张图片，生成 ${options} 个壁纸选项`;
  } else {
    console.log('SKIP  wallpapers 中没有完整图片，保留现有 assets/ 与 CSS');
    summary = '保留现有 assets/ 与 CSS';
  }

  buildDist();
  console.log(`构建完成：${DIST}（${summary}）`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(`构建失败：${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { updateGeneratedCss, buildDist };
