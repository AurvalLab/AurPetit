"""Build file-level Windows update packages from verified release archives."""
from __future__ import annotations

from copy import copy
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import zipfile

HISTORY_LIMIT = 10
PROTECTED = {"config", "cache", "logs", "debug", ".git", ".build", "artifacts"}
_VERSION_RE = re.compile(r"^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$")


def parse_semver_key(version: str) -> tuple[tuple[int, int, int], int, tuple[tuple[int, int | str], ...]] | None:
    """Return a SemVer 2.0.0 ordering key where 0.1.16 < 0.1.17-beta.1 < 0.1.17-beta.2 < 0.1.17."""
    match = _VERSION_RE.fullmatch(version)
    if match is None:
        return None
    core = (int(match.group(1)), int(match.group(2)), int(match.group(3)))
    prerelease = match.group(4)
    if not prerelease:
        return (core, 1, ())
    parts = tuple((0, int(part)) if part.isdigit() else (1, part) for part in prerelease.split("."))
    return (core, 0, parts)


def checked_path(name: str) -> str:
    path = PurePosixPath(name)
    if (not name or path.is_absolute() or any(part in {".", "..", ""} for part in name.split("/"))
            or "\\" in name or ":" in name or name.rstrip(". ") != name
            or path.parts[0].lower() in PROTECTED):
        raise ValueError(f"Invalid runtime file path: {name}")
    return name


EXE_NAMES = ("AurPetit.exe", "MaaPetit.exe")


def _strip_single_wrapper(members: list[zipfile.ZipInfo]) -> str:
    """Return a single top-level wrapper folder prefix (e.g. 'AurPetit/') if present."""
    file_entries = [m for m in members if not m.is_dir()]
    if not file_entries:
        return ""
    roots = {m.filename.split("/", 1)[0] for m in file_entries if "/" in m.filename}
    has_root_file = any("/" not in m.filename for m in file_entries)
    if has_root_file or len(roots) != 1:
        return ""
    prefix = next(iter(roots)) + "/"
    names = {m.filename[len(prefix):] for m in file_entries}
    if "interface.json" in names and any(exe in names for exe in EXE_NAMES):
        return prefix
    return ""


def archive_files(path: Path) -> dict[str, str]:
    files = {}
    seen = set()
    with zipfile.ZipFile(path) as archive:
        members = archive.infolist()
        strip_prefix = _strip_single_wrapper(members)
        for member in members:
            if member.is_dir():
                continue
            raw_name = member.filename[len(strip_prefix):] if strip_prefix else member.filename
            if not raw_name:
                continue
            parts = PurePosixPath(raw_name).parts
            if strip_prefix and (
                parts[0].lower() in PROTECTED
                or "__pycache__" in parts
                or raw_name.endswith((".pyc", ".pyo"))
            ):
                continue
            name = checked_path(raw_name)
            if name.lower() in seen or name == "changes.json":
                raise ValueError(f"Duplicate or reserved runtime file: {name}")
            seen.add(name.lower())
            with archive.open(member) as stream:
                files[name] = hashlib.file_digest(stream, "sha256").hexdigest()
    if "interface.json" not in files or not any(exe in files for exe in EXE_NAMES):
        raise ValueError("Archive is not an AurPetit Windows runtime")
    return dict(sorted(files.items()))


def validate_snapshot(snapshot):
    if not isinstance(snapshot, dict) or parse_semver_key(snapshot.get("version", "")) is None:
        raise ValueError("Invalid baseline version")
    files = snapshot.get("files")
    if not isinstance(files, dict) or "interface.json" not in files or not any(exe in files for exe in EXE_NAMES):
        raise ValueError("Invalid baseline files")
    seen = set()
    for name, checksum in files.items():
        checked_path(name)
        if name.lower() in seen or not isinstance(checksum, str) or not re.fullmatch(r"[0-9a-f]{64}", checksum):
            raise ValueError("Invalid baseline file hash")
        seen.add(name.lower())
    return {"version": snapshot["version"], "files": files}


def build_updates(runtime: Path, version: str, baselines: list[dict], output: Path) -> list[Path]:
    current = {"version": version, "files": archive_files(runtime)}
    baselines = [validate_snapshot(item) for item in baselines[:HISTORY_LIMIT]]
    patches = []
    with zipfile.ZipFile(runtime) as archive:
        for baseline in baselines:
            before, after = baseline["files"], current["files"]
            added = sorted(after.keys() - before.keys())
            deleted = sorted(before.keys() - after.keys())
            modified = sorted(name for name in before.keys() & after.keys() if before[name] != after[name])
            changes = {
                "maapetit_patch": 1, "from_version": baseline["version"], "to_version": version,
                "added": added, "modified": modified, "deleted": deleted,
                "base_files": before, "target_files": after,
            }
            path = output / f"AurPetit-v{version}-from-v{baseline['version']}.patch.zip"
            with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as patch:
                patch.writestr("changes.json", json.dumps(changes, ensure_ascii=False, separators=(",", ":")))
                for name in sorted(added + modified):
                    # ZipFile updates header offsets on the supplied ZipInfo.
                    # Keep the source archive intact for other baseline patches.
                    patch.writestr(copy(archive.getinfo(name)), archive.read(name))
            if path.stat().st_size >= runtime.stat().st_size:
                path.unlink()
                continue
            print(f"Incremental {baseline['version']} -> {version}: {path.stat().st_size / 1024**2:.2f} MiB "
                  f"({len(added)} added, {len(modified)} modified, {len(deleted)} deleted)", flush=True)
            patches.append(path)
    manifest = output / f"AurPetit-v{version}-update.json"
    manifest.write_text(json.dumps({"schema_version": 1, **current, "baselines": baselines},
                                   ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    return [manifest, *patches]
