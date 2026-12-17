"""Application root discovery and runtime data directory helpers."""
from __future__ import annotations

import os
from pathlib import Path
import sys


def app_root() -> Path:
    """Resolve the AurPetit runtime/repository root directory."""
    for env_var in ("MAAPETIT_ROOT", "MAAPETIT_DEV_HOME"):
        if configured := os.environ.get(env_var, "").strip():
            return Path(configured).resolve()

    cwd = Path.cwd().resolve()
    if (cwd / "interface.json").is_file():
        return cwd

    for base in (Path(sys.prefix).resolve().parent, Path(sys.executable).resolve().parents[1]):
        if (base / "interface.json").is_file():
            return base

    for parent in Path(__file__).resolve().parents:
        if (parent / "interface.json").is_file():
            return parent

    return cwd


def data_directory(root: Path) -> Path:
    configured = os.environ.get("MAAPETIT_DATA_DIR")
    if configured:
        return Path(configured).expanduser()
    if any(parent.suffix == ".app" for parent in root.parents):
        return Path.home() / "Library/Application Support/MXU"
    return root
