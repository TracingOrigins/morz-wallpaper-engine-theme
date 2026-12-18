const { execSync } = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const MANIFEST_PATH = path.join(ROOT, 'manifest.json');
const PACKAGE_PATH = path.join(ROOT, 'package.json');
const LOCK_PATH = path.join(ROOT, 'package-lock.json');

async function readJson(file) {
  return JSON.parse(await fs.readFile(file, 'utf8'));
}

async function exists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

function lockVersion(lock) {
  return lock?.packages?.['']?.version || lock?.version || '';
}

async function refreshLock() {
  // --ignore-scripts 避免在 prebuild 中再次触发 npm 生命周期脚本。
  execSync('npm install --package-lock-only --ignore-scripts --no-audit --no-fund', {
    cwd: ROOT,
    stdio: 'inherit',
  });
}

async function main() {
  const manifest = await readJson(MANIFEST_PATH);
  const version = String(manifest.version || '').trim();
  if (!version) {
    throw new Error('manifest.json 缺少 version');
  }

  const pkg = await readJson(PACKAGE_PATH);
  let packageChanged = false;

  if (pkg.version !== version) {
    pkg.version = version;
    await fs.writeFile(PACKAGE_PATH, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
    packageChanged = true;
  }

  let lockStale = !(await exists(LOCK_PATH));
  if (!lockStale) {
    const lock = await readJson(LOCK_PATH);
    lockStale = lockVersion(lock) !== version;
  }

  if (packageChanged || lockStale) {
    await refreshLock();
    console.log(`版本已同步：${version}`);
  } else {
    console.log(`版本已一致：${version}`);
  }
}

main().catch((error) => {
  console.error('版本同步失败：', error);
  process.exitCode = 1;
});
