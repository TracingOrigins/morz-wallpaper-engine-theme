# Wallpaper Engine

A wallpaper theme for the Morz editor: full-screen wallpaper background + translucent interface layers, with light/dark modes, wallpaper switching, adjustable veil opacity, frosted-glass blur, and dialog backdrop blur. All theme settings can be adjusted live in Morz's settings panel.

![Preview](preview.png)

## Features

- Full-screen wallpaper background, with separate wallpapers for light and dark modes
- Translucent interface layers that keep the wallpaper and foreground content clearly separated
- Adjustable wallpaper veil opacity, from `0%` to `85%`
- Adjustable popover blur, from `0px` to `30px`
- Adjustable popover background opacity, from `0%` to `100%`
- Adjustable backdrop blur, from `0px` to `30px`
- Optional frosted-glass effect for dialog backdrops
- Optional blur of the entire application background when a context or popup menu appears
- Built-in compatibility styles for community plugins, applying the same glass blur
- Mobile layout adjustments
- Option to disable the themed caret and restore the system caret
- Morz theme mix-and-match support: split into 11 slots under `modules/`, usable as a base theme or as a slot source

## Usage

1. After installing the theme, switch to "Wallpaper Engine" in Morz's theme settings.
2. Open the theme settings panel to adjust the wallpaper, veil opacity, blur strength, and popover effects.
3. Choose your favorite wallpaper under "Light wallpaper" and "Dark wallpaper"; changes take effect immediately.
4. For mix-and-match: in Appearance → "Theme settings & mix-and-match" (`主题设置与混搭`), you can use "Wallpaper Engine" as the base theme and replace individual slots, or mix one of this theme's slots (such as `colors` for the wallpaper palette or `sidebar` for the translucent sidebar) into another base theme. All settings are declared per slot in the modules: wallpaper, accent color, veil opacity and blur options live in the `colors` slot, and "Disable theme cursor" lives in the `misc` slot. The wallpaper images' relative `url("assets/…")` references stay in the `theme.css` / `theme-dark.css` base so path resolution matches standalone themes.

## Settings

| Setting | Default | Description |
| --- | --- | --- |
| Light wallpaper / Dark wallpaper | 1st image | Separate wallpapers for light and dark modes |
| Accent color | Light `#3f6fb5` / Dark `#7aa7f7` | Interface accent color |
| Wallpaper veil | `35%` | `0%`–`85%`; higher values darken the wallpaper |
| Glass blur | `14px` | `0px`–`30px`; frosted-glass strength for dialogs/menus |
| Glass opacity | `72%` | `0%`–`100%`; higher values are more opaque |
| Backdrop blur | `10px` | `0px`–`30px`; blur strength behind dialog backdrops |
| Blur dialog backdrops | Off | Enable frosted-glass effect on dialog backdrops |
| Blur app background when a popup menu appears | Off | Blur the entire app when a context/popup menu appears |
| Disable theme cursor | Off | Restore the system caret |

> **Tip:** Light and dark wallpapers apply independently and can be switched at any time.

## Download & install

### Install from the theme market (recommended)

1. Open Morz's **Settings → Themes → Theme market**
2. Search for `壁纸引擎` or `Wallpaper Engine`
3. Click Install and switch to "Wallpaper Engine"
4. Restart Morz if prompted

If it can't be found in the market, use "Install from repository…" and enter:

```text
TracingOrigins/morz-wallpaper-engine-theme
```

### Manual installation

1. Download `wallpaper-engine-v<version>.zip` from a GitHub Release and extract it
2. Copy the extracted files to the themes directory:

   ```text
   <appDataDir>/themes/wallpaper-engine/
   ```

3. Make sure `manifest.json`, `theme.css`, `theme-dark.css`, `modules/`, `preview.png`, and `assets/` are at the same level
4. Restart Morz and switch to "Wallpaper Engine" in theme settings

## Development guide

1. Clone the repository:

   ```bash
   git clone https://github.com/TracingOrigins/morz-wallpaper-engine-theme.git
   cd morz-wallpaper-engine-theme
   ```

2. For local deployment, copy `.env.example` to `.env` and set `MORZ_THEMES_PATH`:

   ```text
   MORZ_THEMES_PATH=C:/Users/YourName/AppData/Roaming/com.morz.editor/themes
   ```

3. Install dependencies and build:

   ```bash
   npm install
   npm run build
   ```

`npm run build` runs the full pipeline: version sync, build `dist/`, audit `dist/`, sync back to the repository root, and deploy to the Morz themes directory. Deployment is skipped automatically when `.env` is missing. Deployment clears the target directory using a whitelist, keeping only `manifest.json`, `theme.css`, `theme-dark.css`, `modules/`, and `assets/`; all other files are removed. `preview.png` is only used for README and Release display and is not deployed.

### Build pipeline

```text
npm run version
  -> npm run bundle
      -> update generated blocks in scss/
      -> compress wallpapers/ into dist/assets/
      -> compile dist/theme.css, dist/theme-dark.css and dist/modules/*.css
      -> copy manifest.json and preview.png to dist/
  -> npm run check
  -> npm run sync
  -> deploy
```

Individual commands are also available:

| Command | Purpose |
| --- | --- |
| `npm run version` | Sync the version from `manifest.json` to `package.json` / `package-lock.json` |
| `npm run bundle` | Build `dist/` only, without updating the repository root |
| `npm run check` | Audit `dist/` only |
| `npm run sync` | Sync release files from `dist/` back to the repository root |
| `npm run build` | Full build pipeline, recommended for daily use |

Note: running `bundle` alone only writes `dist/` and does not update the root; run `npm run sync` or the full `npm run build` to update the root.

### Adding or replacing wallpapers

1. Put source images (`.jpg/.jpeg/.png/.webp`) into `wallpapers/light` or `wallpapers/dark`; any number and filenames are supported.
2. `wallpapers/` is the local source directory and is listed in `.gitignore`.
3. Run `npm run build`.
4. The build script will:

   - Update the generated blocks in `scss/` according to the actual images;
   - Compress images into `dist/assets/`;
   - Compile `dist/theme.css`, `dist/theme-dark.css`, and `dist/modules/*.css`;
   - Sync the CSS, `modules/`, and `assets/` from `dist/` back to the repository root.

### Source structure

Styles live in `scss/`: `scss/base/` holds base and shared partials, `scss/slots/` holds the 11 mix-and-match slot sources, and `scss/generated/` holds the generated wallpaper blocks.

- `scss/`: style sources (`theme.scss` / `theme-dark.scss` are the base, `slots/` are the mix-and-match slots)
- `scripts/`: build, compression, audit, sync, and deploy scripts
- `assets/`: release assets in the repository root, synced from `dist/`
- `dist/`: build output and the source for root syncing
- `theme.css` / `theme-dark.css` / `modules/`: compiled and synced release CSS — do not edit manually

The mix-and-match slots correspond to `slots` in `manifest.json`: `colors` (with `colors-dark.css`), `typography`, `headings` (with `headings-dark.css`), `code`, `lists`, `quote`, `tables`, `misc`, `sidebar`, `titlebar`, `statusbar`. `theme.css` keeps the wallpaper image URLs, themed caret, and chrome rules that are not yet slots; all `@settings` are declared per slot in the corresponding modules.

The regions between `BEGIN GENERATED ...` and `END GENERATED ...` markers in `scss/` are generated blocks maintained by the build scripts.

## Support & help

If this theme is useful to you, please consider:

- Starring the repository
- Filing a bug report using the [bug report template](https://github.com/TracingOrigins/morz-wallpaper-engine-theme/issues/new?template=bug_report.md)
- Suggesting a feature using the [feature request template](https://github.com/TracingOrigins/morz-wallpaper-engine-theme/issues/new?template=feature_request.md)
- Asking questions or sharing ideas in [Discussions](https://github.com/TracingOrigins/morz-wallpaper-engine-theme/discussions)
