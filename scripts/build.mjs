import { formatSize, isMain, logDetail, logStep } from './lib.mjs';
import { runVersion } from './version.mjs';
import { runBundle } from './bundle.mjs';
import { runAudit } from './audit.mjs';
import { runSync } from './sync.mjs';
import { runDeploy } from './deploy.mjs';

const TOTAL = 5;

export async function runBuild() {
  logStep(1, TOTAL, '版本同步');
  const version = await runVersion();
  logDetail(`${version.changed ? '版本已同步' : '版本已一致'}：${version.version}`);

  logStep(2, TOTAL, '构建 dist');
  const bundle = await runBundle();
  logDetail(`已打包：${bundle.files.join('、')}`);
  logDetail(
    bundle.compressed.source === 'wallpapers'
      ? `壁纸：压缩 ${bundle.compressed.count} 张，生成 ${bundle.options} 个选项`
      : '壁纸：使用根目录 assets/ 作为基线生成 dist/assets/',
  );
  logDetail(`dist 总大小：${formatSize(bundle.size)}`);

  logStep(3, TOTAL, '审计 dist');
  const failures = runAudit();
  if (failures.length) {
    throw new Error(`dist 审计失败：\n${failures.map((message) => `    - ${message}`).join('\n')}`);
  }
  logDetail('dist 审计通过');

  logStep(4, TOTAL, '同步根目录');
  const synced = await runSync();
  logDetail(`已同步：${[...synced.files, ...synced.dirs].join('、')}`);

  logStep(5, TOTAL, '部署');
  const deployed = await runDeploy();
  if (deployed.skipped) {
    logDetail('未检测到 .env，跳过部署');
  } else {
    logDetail(`目标：${deployed.target}`);
    logDetail(`已复制：${deployed.files.join('、')}`);
  }
}

if (isMain(import.meta.url)) {
  runBuild()
    .catch((error) => {
      console.error('构建失败：', error.message || error);
      process.exitCode = 1;
    });
}
