const fs = require('node:fs/promises');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const ENV_PATH = path.join(ROOT, '.env');
const DIST = path.join(ROOT, 'dist');
const THEMES_PATH_KEY = 'MORZ_THEMES_PATH=';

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

async function syncDir(source, target) {
  await fs.mkdir(target, { recursive: true });

  const sourceEntries = await fs.readdir(source, { withFileTypes: true });
  const sourceNames = new Set(sourceEntries.map((entry) => entry.name));
  const targetEntries = await fs.readdir(target, { withFileTypes: true });

  for (const entry of targetEntries) {
    if (!sourceNames.has(entry.name)) {
      await fs.rm(path.join(target, entry.name), { recursive: true, force: true });
    }
  }

  await fs.cp(source, target, { recursive: true, force: true });
  return sourceEntries.length;
}

async function main() {
  // 没有 .env 时静默跳过部署，便于 CI/CD 场景。
  if (!(await envExists())) {
    console.warn("警告：未检测到 .env 文件，跳过部署。");
    return 0;
  }

  try {
    await fs.access(DIST);
  } catch {
    console.error('错误：dist 不存在，请先运行 npm run build');
    return 1;
  }

  const base = await themesPath();
  if (!base) {
    console.error('错误：请在 .env 中设置 MORZ_THEMES_PATH');
    return 1;
  }

  const manifest = JSON.parse(await fs.readFile(path.join(DIST, 'manifest.json'), 'utf8'));
  const target = path.resolve(ROOT, base, manifest.id);

  if (target === ROOT || target === DIST || ROOT.startsWith(`${target}${path.sep}`)) {
    console.error('错误：MORZ_THEMES_PATH 不能指向项目根目录或 dist 的上级目录');
    return 1;
  }

  const count = await syncDir(DIST, target);
  console.log(`部署完成：${target}`);
  console.log(`已同步：${count} 个文件/目录`);
  return 0;
}

module.exports = { syncDir, themesPath };

if (require.main === module) {
  main()
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      console.error('部署失败：', error);
      process.exitCode = 1;
    });
}
