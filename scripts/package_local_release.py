"""Build a local AurPetit Windows release bundle (full zip, patches, manifest, notes).

Uses only Python stdlib plus `scripts/incremental.py`, without modifying git state or
publishing to GitHub automatically.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import re
import sys
import zipfile

SCRIPT_DIR = Path(__file__).resolve().parent
ROOT = SCRIPT_DIR.parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from incremental import (  # noqa: E402
    archive_files,
    build_updates,
    parse_semver_key,
    validate_snapshot,
)

EXCLUDED_TOP_DIRS = {
    "config",
    "cache",
    "logs",
    "debug",
    "old",
    ".git",
    ".build",
    "artifacts",
}
EXCLUDED_SUFFIXES = (".pyc", ".pyo", ".log")
RESERVED_NAMES = {"changes.json"}
SECTION_RE = re.compile(
    r"^## \[([^\]]+)\](?:[ \t]*-[ \t]*([^\n]*))?[ \t]*\n(.*?)(?=^## \[|\Z)",
    re.MULTILINE | re.DOTALL,
)


def sha256_file(path: Path) -> str:
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def should_include(rel: Path) -> bool:
    parts = rel.parts
    if not parts:
        return False
    if parts[0].lower() in EXCLUDED_TOP_DIRS:
        return False
    if "__pycache__" in parts:
        return False
    name_lower = rel.name.lower()
    if name_lower in RESERVED_NAMES:
        return False
    if name_lower.endswith(EXCLUDED_SUFFIXES):
        return False
    return True


def package_runtime_zip(app_dir: Path, out_zip: Path) -> int:
    app_dir = app_dir.resolve()
    files = sorted(
        (p for p in app_dir.rglob("*") if p.is_file() and should_include(p.relative_to(app_dir))),
        key=lambda p: p.relative_to(app_dir).as_posix().lower(),
    )
    out_zip.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(out_zip, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for path in files:
            arcname = path.relative_to(app_dir).as_posix()
            zf.write(path, arcname=arcname)
    return len(files)


def infer_baseline_version(path: Path) -> str | None:
    if path.suffix.lower() == ".zip":
        with zipfile.ZipFile(path) as zf:
            names = zf.namelist()
            candidates = [n for n in names if n == "interface.json" or (n.count("/") == 1 and n.endswith("/interface.json"))]
            if len(candidates) == 1:
                data = json.loads(zf.read(candidates[0]).decode("utf-8-sig"))
                ver = data.get("version")
                if isinstance(ver, str) and parse_semver_key(ver) is not None:
                    return ver
    m = re.search(r"v(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)", path.name)
    return m.group(1) if m else None


def load_baselines(paths: list[Path], current_version: str) -> list[dict]:
    current_key = parse_semver_key(current_version)
    if current_key is None:
        raise ValueError(f"Invalid current version: {current_version}")
    unique: dict[str, dict] = {}
    for raw_path in paths:
        path = raw_path.resolve()
        if not path.is_file():
            raise FileNotFoundError(f"Baseline file not found: {path}")
        if path.suffix.lower() == ".json":
            data = json.loads(path.read_text(encoding="utf-8-sig"))
            candidates = [data, *data.get("baselines", [])]
            for item in candidates:
                snap = validate_snapshot(item)
                key = parse_semver_key(snap["version"])
                if key is not None and key < current_key:
                    unique[snap["version"]] = snap
        elif path.suffix.lower() == ".zip":
            ver = infer_baseline_version(path)
            if not ver:
                raise ValueError(f"Cannot determine version for baseline zip: {path}")
            key = parse_semver_key(ver)
            if key is not None and key < current_key:
                unique[ver] = {"version": ver, "files": archive_files(path)}
        else:
            raise ValueError(f"Unsupported baseline type: {path}")
    return sorted(unique.values(), key=lambda item: parse_semver_key(item["version"]), reverse=True)


def build_release_notes(changelog_path: Path, version: str) -> str:
    text = changelog_path.read_text(encoding="utf-8-sig").replace("\r\n", "\n")
    for match in SECTION_RE.finditer(text):
        if match.group(1).strip() == version:
            body = match.group(3).strip()
            break
    else:
        raise ValueError(f"CHANGELOG.md has no section for version {version}")
    download_notice = (
        "> [!IMPORTANT]\n"
        f"> **下载指引**：下载绿色便携包 **`AurPetit-v{version}-win-x86_64.zip`**，完整解压到独立文件夹运行。\n"
        "> 带 `*.patch.zip`、`*-update.json` 后缀的文件仅供软件内自动更新使用，**请勿手动下载直接解压**。\n\n"
    )
    notes = download_notice + body + "\n"
    if "maapetit" in notes.lower():
        raise ValueError(f"Release notes for v{version} must not mention MaaPetit")
    return notes


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--app-dir", type=Path, default=Path(r"D:\AurPetit-App"))
    parser.add_argument("--output-dir", type=Path, default=None)
    parser.add_argument("--baseline", type=Path, action="append", default=[])
    parser.add_argument("--changelog", type=Path, default=ROOT / "CHANGELOG.md")
    args = parser.parse_args()

    app_dir = args.app_dir.resolve()
    if not (app_dir / "AurPetit.exe").is_file():
        raise FileNotFoundError(f"AurPetit.exe not found in {app_dir}")
    iface = json.loads((app_dir / "interface.json").read_text(encoding="utf-8-sig"))
    version = iface.get("version")
    if not isinstance(version, str) or parse_semver_key(version) is None:
        raise ValueError(f"Invalid version in {app_dir / 'interface.json'}: {version!r}")

    out_dir = (args.output_dir or Path(rf"D:\AurPetit-Share\release-v{version}")).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    full_zip = out_dir / f"AurPetit-v{version}-win-x86_64.zip"
    print(f"Packaging {app_dir} -> {full_zip} ...", flush=True)
    file_count = package_runtime_zip(app_dir, full_zip)
    print(f"Packaged {file_count} files ({full_zip.stat().st_size / 1024**2:.2f} MiB)", flush=True)

    baselines = load_baselines(args.baseline, version) if args.baseline else []
    extras = build_updates(full_zip, version, baselines, out_dir)

    artifacts = [full_zip, *extras]
    sums_path = out_dir / f"AurPetit-v{version}-SHA256SUMS.txt"
    sums_lines = [f"{sha256_file(p)}  {p.name}\n" for p in sorted(artifacts, key=lambda item: item.name)]
    sums_path.write_text("".join(sums_lines), encoding="utf-8")

    notes = build_release_notes(args.changelog.resolve(), version)
    notes_path = out_dir / f"RELEASE_NOTES-v{version}.md"
    notes_path.write_text(notes, encoding="utf-8")

    upload_files = [*artifacts, sums_path]
    print("\n=== Release Bundle Ready ===")
    for p in [*upload_files, notes_path]:
        print(f"  {p.name:<48} {p.stat().st_size / 1024**2:7.2f} MiB  {sha256_file(p)[:12]}...")

    file_args = " ".join(f'"{p}"' for p in upload_files)
    print("\n=== Publish Command (manual) ===")
    print(
        f'gh release create v{version} {file_args} '
        f'--repo AurvalLab/AurPetit --title "AurPetit v{version}" --notes-file "{notes_path}"'
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
