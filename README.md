# 壁纸引擎（Wallpaper Engine）

Morz 编辑器的壁纸主题：全屏壁纸背景 + 半透明界面层，支持亮/暗双模式，壁纸与遮罩浓度、模糊效果均可在设置面板实时调节。

![预览](preview.png)

## 安装

主题市场搜索「壁纸引擎」安装，或把本目录放进 `<appDataDir>/themes`。

## 设置项

| 设置项 | 默认值 |
| --- | --- |
| 亮色壁纸 / 暗色壁纸 | 各 5 张可选 |
| 强调色 | 亮 `#3f6fb5` / 暗 `#7aa7f7` |
| 壁纸遮罩浓度 | `35%` |
| 弹出层模糊程度 | `14px` |
| 弹出层底色浓度 | `72%` |
| 遮罩层模糊程度 | `10px` |
| 弹出菜单出现时模糊应用背景 | 关闭 |
| 关闭主题光标美化 | 关闭 |

## 更换壁纸

1. 把原图（`.jpg/.jpeg/.png/.webp`）放进 `wallpapers/light` 或 `wallpapers/dark`，数量和文件名都不限。`wallpapers/` 是本地原图目录，已加入 `.gitignore`。
2. 首次使用先执行 `npm install`；之后在项目目录运行（需 Node.js）：

   ```bash
   npm run build
   ```

   它等价于：

   - `npm run version`：把 `manifest.json` 的 `version` 同步到 `package.json` / `package-lock.json`，不会自动升版本
   - `node scripts/build.js`：若 `wallpapers/light` 和 `wallpapers/dark` 都有图片，则清空并重新生成 `assets/`、按实际图片自动生成 CSS 引用和下拉选项；否则保留仓库中的 `assets/` 和现有 CSS。最后组装 `dist/`
   - `node scripts/deploy.js`：若 `.env` 存在，把 `dist/` 同步到 `MORZ_THEMES_PATH` 指定的主题目录；否则静默跳过，便于 CI/CD

   也可以单独运行 `npm run compress` 只压缩图片。`assets/` 需要提交，因为 Morz 会读取仓库根目录的 `assets/`。