#!/usr/bin/env python3
"""将壁纸源图缩放为 `*_s.jpg` 副本，供 CSS 引用；原图保持不变。

Morz 会把主题 CSS 中相对 `url(...)` 的本地资源内联为 data URL，
单资源上限 12 MB（`themeFolderScan.ts` 的 `MAX_ASSET_BYTES`）。
超过上限的图片不会被内联，仍保留相对地址；应用层按 `tauri://localhost/`
解析时会加载失败，看起来像壁纸没生效。因此先把图片压到上限内再引用。

注：主题市场的 `.theme.css` 另有 4 MB 上限，内联后 CSS 超限会导致安装失败。

依赖：ffmpeg（需加入 PATH，或位于 %LOCALAPPDATA%/Microsoft/WinGet/Links/ffmpeg.exe）。

用法：
    python scripts/resize-wallpapers.py
"""

import argparse
import os
import shutil
import subprocess
import sys
from pathlib import Path

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def find_ffmpeg():
    ffmpeg = shutil.which("ffmpeg")
    if ffmpeg:
        return ffmpeg

    local_app_data = os.environ.get("LOCALAPPDATA")
    if local_app_data:
        winget_link = Path(local_app_data) / "Microsoft" / "WinGet" / "Links" / "ffmpeg.exe"
        if winget_link.is_file():
            return str(winget_link)

    return None


def kb(size):
    return round(size / 1024)


def parse_args():
    parser = argparse.ArgumentParser(
        description="Resize wallpaper source images into *_s.jpg copies."
    )
    parser.add_argument(
        "-MaxSize",
        "--max-size",
        "-m",
        dest="max_size",
        type=int,
        default=1920,
        help="Maximum width; images wider than this are scaled down (default: 1920).",
    )
    parser.add_argument(
        "-Quality",
        "--quality",
        "-q",
        dest="quality",
        type=int,
        default=6,
        help="ffmpeg JPEG quality value (default: 6).",
    )
    parser.add_argument(
        "-Force",
        "--force",
        "-f",
        dest="force",
        action="store_true",
        help="Overwrite existing *_s.jpg files.",
    )
    return parser.parse_args()


def main():
    args = parse_args()

    ffmpeg = find_ffmpeg()
    if not ffmpeg:
        print("ffmpeg not found. Install it or add it to PATH.", file=sys.stderr)
        return 1

    assets_dir = Path(__file__).resolve().parent.parent / "assets"
    if not assets_dir.is_dir():
        print(f"assets directory not found: {assets_dir}", file=sys.stderr)
        return 1

    total = 0
    vf = f"scale='min({args.max_size},iw)':-2"

    for mode in ("light", "dark"):
        directory = assets_dir / mode
        if not directory.is_dir():
            print(f"Skip missing dir: {directory}", file=sys.stderr)
            continue

        for src in sorted(directory.iterdir(), key=lambda p: p.name.lower()):
            if not src.is_file():
                continue
            if src.suffix.lower() not in IMAGE_EXTENSIONS:
                continue
            if src.stem.lower().endswith("_s"):
                continue

            out = directory / f"{src.stem}_s.jpg"

            if out.exists() and not args.force:
                print(
                    f"SKIP  {mode}/{out.name}  "
                    f"(exists {kb(out.stat().st_size)} KB; use -Force to overwrite)"
                )
                continue

            result = subprocess.run(
                [
                    ffmpeg,
                    "-y",
                    "-loglevel",
                    "error",
                    "-i",
                    str(src),
                    "-vf",
                    vf,
                    "-q:v",
                    str(args.quality),
                    str(out),
                ],
                check=False,
            )

            if result.returncode != 0 or not out.is_file():
                print(f"FAIL  {mode}/{src.name}", file=sys.stderr)
                continue

            print(
                f"MADE  {mode}/{out.name}  "
                f"{kb(src.stat().st_size)} KB -> {kb(out.stat().st_size)} KB"
            )
            total += 1

    print(f"Done: {total} copies generated/updated.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
