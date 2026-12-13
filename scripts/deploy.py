#!/usr/bin/env python3
r"""把主题文件复制到 Morz 主题目录。

用法：
    python scripts/deploy.py

只复制 assets/、manifest.json、theme.css、theme-dark.css，不做其他改动。
"""
import json
import shutil
import sys
from pathlib import Path

# Windows 控制台默认 GBK，重配置为 UTF-8，避免打印中文路径报错
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent
ENV_FILE = ROOT / ".env"


def load_themes_path():
    """只从 .env 读取 MORZ_THEMES_PATH。"""
    if not ENV_FILE.exists():
        return None
    for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        if key.strip() == "MORZ_THEMES_PATH":
            return value.strip().strip('"').strip("'")
    return None


def main():
    base = load_themes_path()
    if not base:
        print("错误：请在 .env 中设置 MORZ_THEMES_PATH")
        return 1

    manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    theme_id = manifest.get("id")
    if not theme_id:
        print("错误：manifest.json 缺少 id")
        return 1

    target = (ROOT / base / theme_id).resolve()
    if target == ROOT:
        print("错误：目标目录不能是项目根目录")
        return 1

    target.mkdir(parents=True, exist_ok=True)

    for name in ("assets", "manifest.json", "theme.css", "theme-dark.css"):
        src = ROOT / name
        if not src.exists():
            print(f"错误：缺少文件 {name}")
            return 1
        dst = target / name
        if src.is_dir():
            shutil.copytree(src, dst, dirs_exist_ok=True)
        else:
            shutil.copy2(src, dst)

    print(f"部署完成：{target}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
