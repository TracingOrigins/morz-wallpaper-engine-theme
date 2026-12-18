import { execSync } from 'node:child_process';
import path from 'node:path';
import { ROOT, exists, isMain, readJson, writeJson } from './lib.mjs';

const MANIFEST_PATH = path.join(ROOT, 'manifest.json');
const PACKAGE_PATH = path.join(ROOT, 'package.json');
const LOCK_PATH = path.join(ROOT, 'package-lock.json');

function lockVersion(lock) {
  return lock?.packages?.['']?.version || lock?.version || '';
}

function refreshLock() {
  execSync('npm install --package-lock-only --ignore-scripts --no-audit --no-fund', {
    cwd: ROOT,
    stdio: 'ignore',
  });
}

export async function runVersion() {
  const manifest = await readJson(MANIFEST_PATH);
  const version = String(manifest.version || '').trim();
  if (!version) throw new Error('manifest.json 缺少 version');

  const pkg = await readJson(PACKAGE_PATH);
  let packageChanged = false;

  if (pkg.version !== version) {
    pkg.version = version;
    await writeJson(PACKAGE_PATH, pkg);
    packageChanged = true;
  }

  let lockStale = !(await exists(LOCK_PATH));
  if (!lockStale) {
    const lock = await readJson(LOCK_PATH);
    lockStale = lockVersion(lock) !== version;
  }

  if (packageChanged || lockStale) refreshLock();

  return { version, changed: packageChanged || lockStale };
}

if (isMain(import.meta.url)) {
  runVersion()
    .then(({ version, changed }) => {
      console.log(`${changed ? '版本已同步' : '版本已一致'}：${version}`);
    })
    .catch((error) => {
      console.error('版本同步失败：', error.message || error);
      process.exitCode = 1;
    });
}
