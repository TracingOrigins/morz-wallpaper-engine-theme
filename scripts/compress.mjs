import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT, DIST, formatSize, isMain, logDetail } from './lib.mjs';

const WALLPAPERS_DIR = path.join(ROOT, 'wallpapers');
const ASSETS_DIR = path.join(DIST, 'assets');
const MODES = ['light', 'dark'];
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MAX_WIDTH = 1920;
const QUALITY = 78;

function listWallpapers(mode) {
  const sourceDir = path.join(WALLPAPERS_DIR, mode);
  if (!fs.existsSync(sourceDir)) return [];
  return fs
    .readdirSync(sourceDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
}

export function wallpaperNames(mode) {
  return [...new Set(listWallpapers(mode).map((entry) => `${path.parse(entry.name).name}.jpg`))];
}

export function hasWallpaperSources() {
  return MODES.every((mode) => listWallpapers(mode).length > 0);
}

export async function runCompress() {
  if (!fs.existsSync(WALLPAPERS_DIR) || !hasWallpaperSources()) {
    return { skipped: true, source: 'wallpapers', count: 0, files: [], bytes: 0 };
  }

  fs.rmSync(ASSETS_DIR, { recursive: true, force: true });
  fs.mkdirSync(ASSETS_DIR, { recursive: true });

  const files = [];
  let bytes = 0;

  for (const mode of MODES) {
    const sourceDir = path.join(WALLPAPERS_DIR, mode);
    const outputDir = path.join(ASSETS_DIR, mode);
    fs.mkdirSync(outputDir, { recursive: true });

    for (const entry of listWallpapers(mode)) {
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

      if (['.jpg', '.jpeg'].includes(path.extname(entry.name).toLowerCase())) {
        if (fs.statSync(output).size >= fs.statSync(source).size) {
          fs.copyFileSync(source, output);
        }
      }

      bytes += fs.statSync(output).size;
      files.push(`assets/${mode}/${outputName}`);
    }
  }

  return { skipped: false, source: 'wallpapers', count: files.length, files, bytes };
}

if (isMain(import.meta.url)) {
  runCompress()
    .then((result) => {
      if (result.skipped) {
        console.log('压缩跳过：wallpapers 中没有完整图片，根目录 assets/ 未修改');
        return;
      }
      console.log(`压缩完成：dist/assets（${result.count} 张，${formatSize(result.bytes)}）`);
      logDetail('仅写入 dist/assets；如需更新根目录，请运行 npm run sync 或 npm run build');
    })
    .catch((error) => {
      console.error('压缩失败：', error.message || error);
      process.exitCode = 1;
    });
}
