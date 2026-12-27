import fs from 'node:fs/promises';
import path from 'node:path';
import { ROOT, DIST, isMain, logDetail } from './lib.mjs';

const SYNC_FILES = ['manifest.json', 'theme.css', 'theme-dark.css', 'preview.png'];
const SYNC_DIRS = ['assets', 'modules'];

export async function runSync() {
  try {
    await fs.access(DIST);
  } catch {
    throw new Error('dist 不存在，请先运行 npm run build');
  }

  for (const name of SYNC_FILES) {
    await fs.copyFile(path.join(DIST, name), path.join(ROOT, name));
  }

  for (const name of SYNC_DIRS) {
    await fs.cp(path.join(DIST, name), path.join(ROOT, name), { recursive: true, force: true });
  }

  return { files: SYNC_FILES, dirs: SYNC_DIRS };
}

if (isMain(import.meta.url)) {
  runSync()
    .then(({ files, dirs }) => {
      console.log(`根目录同步完成：${[...files, ...dirs].join('、')}`);
      logDetail('来源：dist；未做一致性校验');
    })
    .catch((error) => {
      console.error('根目录同步失败：', error.message || error);
      process.exitCode = 1;
    });
}
