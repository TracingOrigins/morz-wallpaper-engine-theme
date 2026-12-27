# 壁纸引擎

Morz 编辑器的壁纸主题：全屏壁纸背景 + 半透明界面层，支持亮/暗双模式、壁纸切换、遮罩浓度、毛玻璃模糊和弹出层背景模糊。主题设置可通过 Morz 的设置面板实时调节。

![预览](preview.png)

## 功能特性

- 全屏壁纸背景，亮色与暗色模式可使用不同壁纸
- 半透明界面层，壁纸与前景内容保持清晰分离
- 壁纸遮罩浓度可调，范围为 `0%`～`85%`
- 弹出层模糊程度可调，范围为 `0px`～`30px`
- 弹出层底色浓度可调，范围为 `0%`～`100%`
- 遮罩层模糊程度可调，范围为 `0px`～`30px`
- 可选开启遮罩层毛玻璃效果
- 可选在右键菜单或弹出菜单出现时模糊整个应用背景
- 内置社区插件兼容样式，统一应用玻璃模糊效果
- 支持移动端布局调整
- 支持关闭主题光标美化，恢复系统光标
- 支持 Morz 主题混搭：按 11 个槽位拆分为 `modules/`，可作为底主题或槽位来源

## 使用方法

1. 安装主题后，在 Morz 的主题设置中切换到「壁纸引擎」。
2. 打开主题设置面板，调节壁纸、遮罩浓度、模糊强度和弹出层效果。
3. 在「亮色壁纸」和「暗色壁纸」中选择喜欢的壁纸，设置会即时生效。
4. 如需混搭：在外观的「主题设置与混搭」中，可将「壁纸引擎」设为底主题并替换单个槽位，或把本主题的某个槽位（如 `colors` 壁纸配色、`sidebar` 半透明侧栏）混入其他底主题。所有设置按槽位分块声明在模块里：壁纸、强调色、遮罩浓度与模糊选项在 `colors` 槽位，关闭主题光标美化在 `misc` 槽位；壁纸图片的相对 `url("assets/…")` 保留在 `theme.css` / `theme-dark.css` base 中，保证路径解析与整包主题一致。

## 设置

| 设置项 | 默认值 | 说明 |
| --- | --- | --- |
| 亮色壁纸 / 暗色壁纸 | 第 1 张 | 可在亮色和暗色模式下分别选择壁纸 |
| 强调色 | 亮 `#3f6fb5` / 暗 `#7aa7f7` | 界面强调色 |
| 壁纸遮罩浓度 | `35%` | `0%`～`85%`，越高壁纸越暗 |
| 弹出层模糊程度 | `14px` | `0px`～`30px`，弹窗/菜单毛玻璃强度 |
| 弹出层底色浓度 | `72%` | `0%`～`100%`，越高越不透明 |
| 遮罩层模糊程度 | `10px` | `0px`～`30px`，遮罩背后的模糊强度 |
| 弹框背景模糊（遮罩层毛玻璃） | 关闭 | 给遮罩层启用毛玻璃效果 |
| 弹出菜单出现时模糊应用背景 | 关闭 | 右键/弹出菜单出现时模糊整个应用 |
| 关闭主题光标美化 | 关闭 | 恢复系统光标 |

> **提示：** 亮色壁纸和暗色壁纸分别生效，可随时切换。

## 下载安装

### 通过主题市场安装（推荐）

1. 打开 Morz 的 **设置 → 主题 → 主题市场**
2. 搜索 `壁纸引擎` 或 `Wallpaper Engine`
3. 点击安装，并切换到「壁纸引擎」
4. 按应用提示重启 Morz

如果市场里搜不到，也可以使用「从仓库安装…」输入仓库地址：

```text
TracingOrigins/morz-wallpaper-engine-theme
```

### 手动安装

1. 从 GitHub Release 下载 `wallpaper-engine-v<版本号>.zip` 并解压
2. 把解压后的文件复制到主题目录：

   ```text
   <appDataDir>/themes/wallpaper-engine/
   ```

3. 确认 `manifest.json`、`theme.css`、`theme-dark.css`、`modules/`、`preview.png` 和 `assets/` 位于同一级
4. 重启 Morz，并在主题设置中切换到「壁纸引擎」

## 开发指南

1. 克隆仓库：

   ```bash
   git clone https://github.com/TracingOrigins/morz-wallpaper-engine-theme.git
   cd morz-wallpaper-engine-theme
   ```

2. 如需本地部署，将 `.env.example` 复制为 `.env`，并设置 `MORZ_THEMES_PATH`：

   ```text
   MORZ_THEMES_PATH=C:/Users/YourName/AppData/Roaming/com.morz.editor/themes
   ```

3. 安装依赖并构建：

   ```bash
   npm install
   npm run build
   ```

`npm run build` 会执行完整流程：版本同步、构建 `dist/`、审计 `dist/`、同步回根目录、部署到 Morz 主题目录。没有 `.env` 时会自动跳过部署。部署采用白名单清理目标目录，只保留 `manifest.json`、`theme.css`、`theme-dark.css`、`modules/` 和 `assets/`，其余文件会被删除；`preview.png` 只用于 README 和 Release 展示，不会部署。

### 构建流程

```text
npm run version
  -> npm run bundle
      -> 更新 scss/ 中的生成区
      -> 压缩 wallpapers/ 到 dist/assets/
      -> 编译 dist/theme.css、dist/theme-dark.css 与 dist/modules/*.css
      -> 复制 manifest.json 与 preview.png 到 dist/
  -> npm run check
  -> npm run sync
  -> 部署
```

也可以单独运行：

| 命令 | 作用 |
| --- | --- |
| `npm run version` | 把 `manifest.json` 的版本同步到 `package.json` / `package-lock.json` |
| `npm run bundle` | 只构建 `dist/`，不会更新根目录 |
| `npm run check` | 只审计 `dist/` |
| `npm run sync` | 把 `dist/` 中的发布文件同步回根目录 |
| `npm run build` | 完整构建流程，推荐日常使用 |

注意：`bundle` 单独运行时只写 `dist/`，不会更新根目录；如需更新根目录，请运行 `npm run sync` 或完整的 `npm run build`。

### 新增或更换壁纸

1. 把原图（`.jpg/.jpeg/.png/.webp`）放进 `wallpapers/light` 或 `wallpapers/dark`，数量和文件名都不限。
2. `wallpapers/` 是本地原图目录，已加入 `.gitignore`。
3. 运行 `npm run build`。
4. 构建脚本会：

   - 按实际图片更新 `scss/` 中的生成区；
   - 压缩图片到 `dist/assets/`；
   - 编译 `dist/theme.css`、`dist/theme-dark.css` 与 `dist/modules/*.css`；
   - 把 `dist/` 中的 CSS、`modules/` 和 `assets/` 同步回仓库根目录。

### 源码结构

源码位于 `scss/`，其中 `scss/base/` 为 base 与公共 partial，`scss/slots/` 为 11 个混搭槽位源码，`scss/generated/` 为壁纸生成区。

- `scss/`：样式源码（`theme.scss` / `theme-dark.scss` 为 base，`slots/` 为混搭槽位）
- `scripts/`：构建、压缩、审计、同步和部署脚本
- `assets/`：仓库根目录中的发布资源，由 `dist/` 同步
- `dist/`：发布产物，也是根目录同步的来源
- `theme.css` / `theme-dark.css` / `modules/`：编译并同步后的发布 CSS，不要手动编辑

混搭槽位与 `manifest.json` 的 `slots` 对应：`colors`（含 `colors-dark.css`）、`typography`、`headings`（含 `headings-dark.css`）、`code`、`lists`、`quote`、`tables`、`misc`、`sidebar`、`titlebar`、`statusbar`。`theme.css` 保留壁纸图片 URL、主题光标与尚未成为槽位的外壳规则，所有 `@settings` 按槽位声明在对应模块中。

`scss/` 中的 `BEGIN GENERATED ...` 与 `END GENERATED ...` 标记之间是生成区，由构建脚本维护。

## 支持与帮助

如果这个主题对您有帮助，请考虑：

- 给仓库点星
- 使用 [bug 报告模板](https://github.com/TracingOrigins/morz-wallpaper-engine-theme/issues/new?template=bug_report.md) 提交错误报告
- 使用 [功能请求模板](https://github.com/TracingOrigins/morz-wallpaper-engine-theme/issues/new?template=feature_request.md) 提交功能建议
- 在 [讨论区](https://github.com/TracingOrigins/morz-wallpaper-engine-theme/discussions) 提问或分享想法
