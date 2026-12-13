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

1. 把原图（`.jpg/.jpeg/.png/.webp`）放进 `assets/light` 或 `assets/dark`。
2. 在项目目录运行压缩脚本（需先安装 `ffmpeg`）：

   ```powershell
   .\scripts\resize-wallpapers.ps1
   ```

3. 在对应 CSS 里按现有格式加一条 `body.<class> { --wp-image: url("..._s.jpg"); }`，并在 `@settings` 的壁纸下拉里补上 `value`。
