import fs from 'node:fs/promises';
import path from 'node:path';
import { ROOT, DIST, isMain, logDetail, readJson } from './lib.mjs';

const ENV_PATH = path.join(ROOT, '.env');
const THEMES_PATH_KEY = 'MORZ_THEMES_PATH=';
const DEPLOY_FILES = ['manifest.json', 'theme.css', 'theme-dark.css'];
const DEPLOY_DIRS = ['assets', 'modules'];
const DEPLOY_ENTRIES = [...DEPLOY_FILES, ...DEPLOY_DIRS];

async function envExists() {
  try {
    await fs.access(ENV_PATH);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

async function themesPath() {
  let text;
  try {
    text = await fs.readFile(ENV_PATH, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return '';
    throw error;
  }

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith(THEMES_PATH_KEY)) {
      return trimmed.slice(THEMES_PATH_KEY.length).trim().replace(/^["']|["']$/g, '');
    }
  }
  return '';
}

export async function syncDir(source, target) {
  await fs.mkdir(target, { recursive: true });

  const allowed = new Set(DEPLOY_ENTRIES);
  const targetEntries = await fs.readdir(target, { withFileTypes: true });

  for (const entry of targetEntries) {
    if (!allowed.has(entry.name)) {
      await fs.rm(path.join(target, entry.name), { recursive: true, force: true });
    }
  }

  for (const name of DEPLOY_FILES) {
    await fs.copyFile(path.join(source, name), path.join(target, name));
  }

  for (const name of DEPLOY_DIRS) {
    await fs.cp(path.join(source, name), path.join(target, name), {
      recursive: true,
      force: true,
    });
  }

  return { files: DEPLOY_ENTRIES, count: DEPLOY_ENTRIES.length };
}

export async function runDeploy() {
  if (!(await envExists())) return { skipped: true };

  try {
    await fs.access(DIST);
  } catch {
    throw new Error('dist 不存在，请先运行 npm run build');
  }

  const base = await themesPath();
  if (!base) throw new Error('请在 .env 中设置 MORZ_THEMES_PATH');

  const manifest = await readJson(path.join(DIST, 'manifest.json'));
  const target = path.resolve(ROOT, base, manifest.id);

  if (target === ROOT || target === DIST || ROOT.startsWith(`${target}${path.sep}`)) {
    throw new Error('MORZ_THEMES_PATH 不能指向项目根目录或 dist 的上级目录');
  }

  const { files, count } = await syncDir(DIST, target);
  return { skipped: false, target, files, count };
}

if (isMain(import.meta.url)) {
  runDeploy()
    .then((result) => {
      if (result.skipped) {
        console.warn('警告：未检测到 .env，跳过部署。');
        return;
      }
      console.log(`部署完成：${result.target}`);
      logDetail(`已同步：${result.files.join('、')}`);
      logDetail(`共 ${result.count} 个文件/目录`);
    })
    .catch((error) => {
      console.error('部署失败：', error.message || error);
      process.exitCode = 1;
    });
}
