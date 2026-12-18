const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '..');
const WALLPAPERS_DIR = path.join(ROOT, 'wallpapers');
const ASSETS_DIR = path.join(ROOT, 'assets');
const MODES = ['light', 'dark'];
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MAX_WIDTH = 1920;
const QUALITY = 78;

function kb(bytes) {
  return Math.round(bytes / 1024);
}

function listWallpapers(mode) {
  const sourceDir = path.join(WALLPAPERS_DIR, mode);
  if (!fs.existsSync(sourceDir)) return [];
  return fs
    .readdirSync(sourceDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
}

function wallpaperNames(mode) {
  return [...new Set(listWallpapers(mode).map((entry) => `${path.parse(entry.name).name}.jpg`))];
}

function hasWallpaperSources() {
  return MODES.every((mode) => listWallpapers(mode).length > 0);
}

async function compressImages() {
  let count = 0;

  if (!fs.existsSync(WALLPAPERS_DIR)) {
    console.log('SKIP  wallpapers 目录不存在，保留现有 assets/');
    return 0;
  }

  const filesByMode = Object.fromEntries(MODES.map((mode) => [mode, listWallpapers(mode)]));
  if (!hasWallpaperSources()) {
    console.log('SKIP  wallpapers 中的 light/dark 图片不完整，保留现有 assets/');
    return 0;
  }

  fs.rmSync(ASSETS_DIR, { recursive: true, force: true });
  fs.mkdirSync(ASSETS_DIR, { recursive: true });

  for (const mode of MODES) {
    const sourceDir = path.join(WALLPAPERS_DIR, mode);
    const outputDir = path.join(ASSETS_DIR, mode);
    fs.mkdirSync(outputDir, { recursive: true });

    const files = filesByMode[mode];

    for (const entry of files) {
      const source = path.join(sourceDir, entry.name);
      const outputName = `${path.parse(entry.name).name}.jpg`;
      const output = path.join(outputDir, outputName);
      const temporary = `${output}.tmp`;

      let pipeline = sharp(source)
        .rotate()
        .resize({ width: MAX_WIDTH, withoutEnlargement: true });

      if (['.png', '.webp'].includes(path.extname(entry.name).toLowerCase())) {
        pipeline = pipeline.flatten({ background: '#ffffff' });
      }

      try {
        await pipeline.jpeg({ quality: QUALITY, mozjpeg: true }).toFile(temporary);
        fs.renameSync(temporary, output);
      } finally {
        if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
      }

      const before = fs.statSync(source).size;
      let after = fs.statSync(output).size;
      let label = 'MADE';

      if (after >= before && ['.jpg', '.jpeg'].includes(path.extname(entry.name).toLowerCase())) {
        fs.copyFileSync(source, output);
        after = fs.statSync(output).size;
        label = 'KEEP';
      }

      console.log(`${label}  ${mode}/${outputName}  ${kb(before)} KB -> ${kb(after)} KB`);
      count++;
    }
  }

  return count;
}

if (require.main === module) {
  compressImages()
    .then((count) => console.log(`压缩完成：${count} 张图片`))
    .catch((error) => {
      console.error(`压缩失败：${error.message}`);
      process.exitCode = 1;
    });
}

module.exports = { listWallpapers, wallpaperNames, hasWallpaperSources, compressImages };
