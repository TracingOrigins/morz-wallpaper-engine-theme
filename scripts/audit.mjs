import fs from 'node:fs';
import path from 'node:path';
import { ROOT, DIST, isMain } from './lib.mjs';

const REQUIRED_FILES = ['manifest.json', 'theme.css', 'theme-dark.css', 'preview.png'];
const REQUIRED_DIRS = ['assets', 'assets/light', 'assets/dark', 'modules'];
const SLOTS = [
  'colors',
  'typography',
  'headings',
  'code',
  'lists',
  'quote',
  'tables',
  'misc',
  'sidebar',
  'titlebar',
  'statusbar',
];
const MODULE_NAME = new RegExp(`^(${SLOTS.join('|')})(?:-(dark|light))?\\.css$`);
const MODES = ['light', 'dark'];

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function readCss(file) {
  return fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
}

function auditManifest(manifest, pkg, failures) {
  const required = ['id', 'name', 'nameEn', 'version', 'author', 'description', 'repo', 'homepage'];
  for (const key of required) {
    if (!manifest[key]) failures.push(`manifest.${key} 缺失`);
  }

  if (!Array.isArray(manifest.modes) || !MODES.every((mode) => manifest.modes.includes(mode))) {
    failures.push('manifest.modes 必须包含 light 和 dark');
  }
  if (manifest.dark !== 'theme-dark.css') failures.push('manifest.dark 必须为 theme-dark.css');
  if (pkg.version !== manifest.version) {
    failures.push(`package.json 版本 ${pkg.version} 与 manifest ${manifest.version} 不一致`);
  }

  if (!Array.isArray(manifest.slots) || SLOTS.some((slot) => !manifest.slots.includes(slot))) {
    failures.push('manifest.slots 必须包含全部 11 个槽位');
  } else {
    const unknown = manifest.slots.filter((slot) => !SLOTS.includes(slot));
    if (unknown.length) failures.push(`manifest.slots 包含未知槽位：${unknown.join(', ')}`);
  }
}

function auditDistFiles(failures) {
  for (const name of REQUIRED_FILES) {
    const file = path.join(DIST, name);
    if (!fs.existsSync(file)) {
      failures.push(`缺少文件：dist/${name}`);
    } else if (fs.statSync(file).size === 0) {
      failures.push(`dist/${name} 为空`);
    }
  }

  for (const dir of REQUIRED_DIRS) {
    const target = path.join(DIST, dir);
    if (!fs.existsSync(target) || !fs.statSync(target).isDirectory()) {
      failures.push(`缺少目录：dist/${dir}`);
    }
  }

  const entries = fs.readdirSync(DIST, { withFileTypes: true });
  const unexpected = entries
    .map((entry) => entry.name)
    .filter((name) => !REQUIRED_FILES.includes(name) && !['assets', 'modules'].includes(name));
  if (unexpected.length) failures.push(`dist/ 包含多余条目：${unexpected.join(', ')}`);
}

function auditCssRules(css, label, failures) {
  if (/@layer\b/i.test(css)) failures.push(`${label} 不允许使用 @layer`);
  if (/--mz-[a-z0-9-]+\s*:/i.test(css)) failures.push(`${label} 不允许覆盖 --mz-* 结构 token`);
  if (/@import\b[^;]*(?:https?:)?\/\//i.test(css)) failures.push(`${label} 不允许远程 @import`);
  if (/@font-face\b[^}]*(?:https?:)?\/\//i.test(css)) failures.push(`${label} 不允许远程 @font-face`);

  for (const match of css.matchAll(/([^{}]+)\{/g)) {
    const selectors = match[1].split(',').map((part) => part.trim());
    const wildcard = selectors.some(
      (selector) => selector === '*' || selector === 'html' || selector === 'body' || selector.startsWith('*.'),
    );
    if (wildcard) failures.push(`${label} 不允许 * / html / body 通配规则：${selectors.join(', ')}`);
  }
}

function auditModules(failures) {
  const modulesDir = path.join(DIST, 'modules');
  if (!fs.existsSync(modulesDir) || !fs.statSync(modulesDir).isDirectory()) return;

  for (const slot of SLOTS) {
    const file = path.join(modulesDir, `${slot}.css`);
    if (!fs.existsSync(file)) failures.push(`缺少槽位：dist/modules/${slot}.css`);
    else if (fs.statSync(file).size === 0) failures.push(`dist/modules/${slot}.css 为空`);
  }

  for (const entry of fs.readdirSync(modulesDir, { withFileTypes: true })) {
    if (!entry.isFile()) {
      failures.push(`dist/modules/ 包含非文件条目：${entry.name}`);
      continue;
    }
    const match = MODULE_NAME.exec(entry.name);
    if (!match) {
      failures.push(`dist/modules/ 文件名不合法：${entry.name}`);
      continue;
    }
    const [slot, patch] = [match[1], match[2]];
    if (patch) {
      const base = path.join(modulesDir, `${slot}.css`);
      if (!fs.existsSync(base)) failures.push(`dist/modules/${entry.name} 缺少对应主文件 ${slot}.css`);
    }
    auditCssRules(readCss(path.join(modulesDir, entry.name)), `dist/modules/${entry.name}`, failures);
  }
}

function auditBaseCss(failures) {
  for (const name of ['theme.css', 'theme-dark.css']) {
    const file = path.join(DIST, name);
    if (fs.existsSync(file)) auditCssRules(readCss(file), `dist/${name}`, failures);
  }
}

function auditWallpapers(failures) {
  const cssByMode = {
    light: 'theme.css',
    dark: 'theme-dark.css',
  };

  for (const mode of MODES) {
    const dir = path.join(DIST, 'assets', mode);
    const cssName = cssByMode[mode];
    const cssFile = path.join(DIST, cssName);
    if (!fs.existsSync(dir) || !fs.existsSync(cssFile)) continue;

    const names = fs
      .readdirSync(dir)
      .filter((name) => name.toLowerCase().endsWith('.jpg'))
      .sort();
    if (names.length === 0) {
      failures.push(`dist/assets/${mode} 没有图片`);
      continue;
    }

    const css = fs.readFileSync(cssFile, 'utf8');
    if (!/--wp-default-image:\s*url\(/.test(css)) {
      failures.push(`dist/${cssName} 缺少默认壁纸变量`);
    }

    const pattern = new RegExp(`url\\(["']?assets/${mode}/([^"')]+)["']?\\)`, 'g');
    const referenced = [...css.matchAll(pattern)].map((match) => match[1]);

    for (const name of names) {
      if (!referenced.includes(name)) {
        failures.push(`dist/${cssName} 未引用 assets/${mode}/${name}`);
      }
    }
    for (const name of referenced) {
      if (!names.includes(name)) {
        failures.push(`dist/${cssName} 引用了不存在的 assets/${mode}/${name}`);
      }
    }
  }
}

export function runAudit() {
  if (!fs.existsSync(DIST)) throw new Error('dist 不存在，请先运行 npm run build');

  const failures = [];
  const manifestPath = path.join(DIST, 'manifest.json');
  if (!fs.existsSync(manifestPath)) throw new Error('dist/manifest.json 不存在，请先运行 npm run bundle');

  const manifest = readJson(manifestPath);
  const pkg = readJson(path.join(ROOT, 'package.json'));

  auditManifest(manifest, pkg, failures);
  auditDistFiles(failures);
  auditBaseCss(failures);
  auditModules(failures);
  auditWallpapers(failures);

  return failures;
}

if (isMain(import.meta.url)) {
  try {
    const failures = runAudit();
    if (failures.length) {
      console.error('dist 审计失败：');
      failures.forEach((message) => console.error(`- ${message}`));
      process.exitCode = 1;
    } else {
      console.log('dist 审计通过');
    }
  } catch (error) {
    console.error('dist 审计异常：', error.message || error);
    process.exitCode = 1;
  }
}
