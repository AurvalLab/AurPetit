<div align="center">

<img src="resource/icon.png" alt="AurPetit" width="160" height="160" />

# AurPetit

[简体中文](README.md) · **English**

An automation & offline planning companion for *Petit Planet* (《星布谷地》)<br/>
**An `AGPL-3.0-only` derivative of [MaaPetit](https://github.com/architect9331/MaaPetit) · Original 2:1 Isometric Visual System & Closed-Loop Coastal Fishing Engine**

[![Release](https://img.shields.io/github/v/release/AurvalLab/AurPetit?include_prereleases&label=release&color=2f7d57)](https://github.com/AurvalLab/AurPetit/releases)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20x64-237483)](https://github.com/AurvalLab/AurPetit/releases)
[![License](https://img.shields.io/badge/license-AGPL--3.0--only-54665e)](LICENSE)
[![Stars](https://img.shields.io/github/stars/AurvalLab/AurPetit?color=d6a24a)](https://github.com/AurvalLab/AurPetit/stargazers)
[![Downloads](https://img.shields.io/github/downloads/AurvalLab/AurPetit/total?color=4a9f76)](https://github.com/AurvalLab/AurPetit/releases)

[Original Enhancements](#-derivative-positioning--aurpetit-original-work) · [Screenshots](#️-screenshots-aurpetit-21-isometric-ui) · [Feature Matrix](#-feature-matrix) · [Install & Auto-Update](#-download-install--one-click-update) · [Documentation](#-documentation) · [Acknowledgements](#-acknowledgements)

<br/>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/aurpetit/assets/v030/home-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="docs/aurpetit/assets/v030/home-light.png" />
  <img src="docs/aurpetit/assets/v030/home-light.png" alt="AurPetit 2:1 Isometric Main Interface" width="960" />
</picture>

</div>

---

## ✨ Derivative Positioning & AurPetit Original Work

> [!NOTE]
> **AurPetit is a derivative project of [MaaPetit](https://github.com/architect9331/MaaPetit) (`AGPL-3.0-only`).**  
> Building on upstream MaaFramework automation foundations, AurPetit re-engineers the **desktop visual language**, **closed-loop coastal fishing control**, **anti-false-positive vision filtering**, and **clean incremental release tooling**.

### Original Work vs. Upstream Foundation

| Area | AurPetit Original Enhancements | Upstream Foundation |
| :--- | :--- | :--- |
| **Desktop UI System** | Original **2:1 isometric visual layer (M1–M5)**, island scene, semantic status badges, raster icon suite, wallpaper transparency denoising & hidden-tab animation pause | Tauri + React + Rust desktop shell & localization base |
| **Coastal Aim Engine** | Zero-dependency vendored **`OC-SORT` + critically-damped `simple-pid`** closed-loop reticle servo, first-frame camera-lock re-anchoring, near-zone micro-gliding & dual-rate YOLO scheduling | Offline ONNX models (`fish_det`, `coastal_seg`, `reticle_cls`) |
| **Anti-Miss & Reflection Filter** | Calibrated **`0.27 / 0.32`** detection thresholds, **`14px`** shore margin, bright-glint & shore-shadow rejection, dark-pill precheck + `30s` OCR fallback, high-conf yaw bypass & dual-anchor escape check | Coastal patrol, pond, bazaar bridge & spot fishing flows |
| **Anti-Snap & Pier Bypass** | **`2`-frame red-line entry debounce**, HDR/dusk ACES red purification, `16:10` short-line duty cycle, popup cooldown guard, **default `3-DOF` pier bypass** + hardened `2D Contour Hug` fallback | Bite detection, rod wheel switching & `3-DOF` pier pose base |
| **Distribution & Updates** | Clean promo-free branding, unified **`AurPetit`** package naming, local one-click release packager & legacy-wrapper-stripping `.patch.zip` delta generator | GitHub Releases full/delta auto-updater client |

### Four Pillars of Original Work

#### 1. 🎨 Original 2:1 Isometric Illustration Layer (M1–M5)
- Unified **2:1 isometric design system** with *Petit Planet* raster icons across the main dashboard, live settings preview, fishing reports, community aggregator stalls, all six offline workbenches, and global dialogs.
- Full support for **Light/Dark themes**, **8 built-in + custom accent colors**, **wallpaper transparency denoising**, `prefers-reduced-motion`, automatic pause on `document.hidden`, and `forced-colors` mode.

#### 2. 🎯 `OC-SORT + PID` Closed-Loop Coastal Aiming Engine
- Modules: [`agent/ocsort_tracker.py`](agent/ocsort_tracker.py) · [`agent/simple_pid.py`](agent/simple_pid.py) · [`agent/coastal_vision.py`](agent/coastal_vision.py)
- **OC-SORT Tracking**: 7-state Kalman filter with ORU occlusion freeze/unfreeze and `Δt=3` velocity estimation for smooth tracking through bobber occlusion and moving fish.
- **Critically-Damped PID Servo**: `Ki=0` anti-windup and `differential_on_measurement=True` to eliminate derivative kick on target re-anchor.
- **Camera-Lock Re-Anchoring & Dual-Rate Scheduling**: Survives 3D pan/zoom shifts (`225–415px`) on LMB hold and propagates OC-SORT poses between YOLO frames in the near zone.

#### 3. 🌊 Water-Reflection Filtering, High-FPS Patrol, Anti-Snap & Pier Reliability
- **Reflection & Glint Rejection**: Raises coastal `fish_det` thresholds to `0.27 / 0.32`, tightens shore margin to `14px`, and filters low/mid-confidence non-gold hits that behave like bright surface glare or shore-attached shadows.
- **High-FPS Patrol**: Replaces unconditional every-3s vitality OCR with a **dark-capsule visual precheck + `30s` fallback**; tightens cast confirmation polling to `0.05s` and skips redundant OCR when stamina is full.
- **Fewer Rejected Fish & False Escapes**: Skips disruptive `±65°` camera yaw for high-confidence open-ocean AI fish (`conf >= 0.48`), widens match radius to `175px` for lower-confidence rechecks, and restores **`pre_aim_xy + drop_xy` dual-anchor** escape checks (`10.5s` grace).
- **Anti-Snap & Harbor Bypass**: Adds `2`-frame red-line debouncing with HDR/ACES purification; defaults pier bypass to reliable **`3-DOF` inland detouring** while hardening optional **`2D Contour Hug`** (`76px` pad, `5`-frame flicker hold, sharp-turn guard & automatic `3-DOF` fallback).

#### 4. 📦 Clean Packaging & One-Click Incremental Updates
- Scripts: [`scripts/package_local_release.py`](scripts/package_local_release.py) · [`scripts/incremental.py`](scripts/incremental.py) · [`scripts/publish_release.py`](scripts/publish_release.py)
- Generates `AurPetit-vX.Y.Z-win-x86_64.zip`, `.patch.zip` delta updates (stripping legacy wrapped baseline folders automatically), rolling `update.json` manifests, and `SHA256SUMS.txt` so users can upgrade in one click while keeping `config/`, `logs/`, and `debug/`.

---

## 🖼️ Screenshots (AurPetit 2:1 Isometric UI)

<details open>
<summary><strong>🏠 Main Interface, Dark Theme, Wallpaper & Accents</strong></summary>

| Light Theme | Dark Theme |
| :---: | :---: |
| <img src="docs/aurpetit/assets/v030/home-light.png" alt="Light main interface" width="440" /> | <img src="docs/aurpetit/assets/v030/home-dark.png" alt="Dark main interface" width="440" /> |
| **Custom Wallpaper Denoising** | **Starlight Accent** |
| <img src="docs/aurpetit/assets/v030/home-wallpaper.png" alt="Custom wallpaper" width="440" /> | <img src="docs/aurpetit/assets/v030/home-accent-starlight.png" alt="Starlight accent" width="440" /> |

</details>

<details>
<summary><strong>📊 Fishing Reports & Community Aggregator</strong></summary>

| Daily Fishing Report | Statistics Overview |
| :---: | :---: |
| <img src="docs/aurpetit/assets/v030/stats-daily-light.png" alt="Daily fishing report" width="440" /> | <img src="docs/aurpetit/assets/v030/stats-overview-light.png" alt="Statistics overview" width="440" /> |
| **Aggregator Market Stalls (Light)** | **Aggregator Market Stalls (Dark)** |
| <img src="docs/aurpetit/assets/v030/aggregator-light.png" alt="Aggregator light" width="440" /> | <img src="docs/aurpetit/assets/v030/aggregator-dark.png" alt="Aggregator dark" width="440" /> |

</details>

<details>
<summary><strong>📚 Six-in-One Offline Handbooks & Planning Workbenches</strong></summary>

| Crop & Compost Workbench | Flower Hybrid Workbench |
| :---: | :---: |
| <img src="docs/aurpetit/assets/v030/workbench-crop-light.png" alt="Crop workbench" width="440" /> | <img src="docs/aurpetit/assets/v030/workbench-flower-light.png" alt="Flower workbench" width="440" /> |
| **Cooking Recipe Workbench** | **Creature Handbook** |
| <img src="docs/aurpetit/assets/v030/workbench-cooking-light.png" alt="Cooking workbench" width="440" /> | <img src="docs/aurpetit/assets/v030/workbench-creature-light.png" alt="Creature handbook" width="440" /> |
| **Neighbor Handbook Detail** | **Starsea Exploration** |
| <img src="docs/aurpetit/assets/v030/workbench-neighbor-detail-light.png" alt="Neighbor handbook detail" width="440" /> | <img src="docs/aurpetit/assets/v030/workbench-starsea-light.png" alt="Starsea exploration" width="440" /> |

</details>

<details>
<summary><strong>⚙️ Appearance Settings & Compact Layout</strong></summary>

| Settings (Light) | Settings (Dark) |
| :---: | :---: |
| <img src="docs/aurpetit/assets/v030/settings-light.png" alt="Settings light" width="440" /> | <img src="docs/aurpetit/assets/v030/settings-dark.png" alt="Settings dark" width="440" /> |
| **Compact Window (850×525)** | **Sakura Accent** |
| <img src="docs/aurpetit/assets/v030/home-compact.png" alt="Compact window" width="440" /> | <img src="docs/aurpetit/assets/v030/home-accent-sakura.png" alt="Sakura accent" width="440" /> |

</details>

---

## 🧭 Feature Matrix

| Category | Capabilities |
| :--- | :--- |
| **🎣 Auto-Fishing** | **Coastal Patrol** (original OC-SORT+PID closed-loop aim, water-reflection filter, default `3-DOF` pier bypass, *All / Golden-Rim Priority / Golden-Rim Only*), **Pond Auto-Fishing**, **Bazaar Bridge Fishing**, and **Spot Fishing**, paired with a liquid-glass overlay, debug HUD, and Radiant catch reports. |
| **📅 Daily & 3D Navigation** | Mailbox, Event Center check-ins, Loomi Footprints, Encyclopedia, Bazaar social claims & gift codes; 3D beacon auto-running with obstacle vaulting and optional auto game launch/close. |
| **🧭 Resident Assist & Cooking** | Global hotkey (`F9` or mouse side buttons) for 11 independent helpers (dialogue, pickup, auto-reel, auto-eat, auto-jump, clamming, bug catching, rhythm challenge, cooking assist, footprints & encyclopedia claims); standalone Safe Auto-Cooking with rarity caps. |
| **📚 Six Offline Workbenches** | **Neighbors** (10), **Creatures** (317), **Starsea** (45 islands), **Crops & Compost** (17 crops / 68 kings / N-P-K solver), **Flowers** (multi-family breeding trees & dual-constraint layout solver), and **Cooking** (165 dishes, buff rates & Pantry Matcher). |
| **🖥️ System & Tooling** | Windows WGC FP16 + GPU tone-mapped HDR capture, optional **DirectML** GPU acceleration, multi-core CPU thread cap for `reticle_cls`, window pin, keep-awake, scheduled runs, LAN Web UI, webhooks & local stdio MCP (`ai/mcp_server.py`). |

---

## 🚀 Download, Install & One-Click Update

### Fresh Install
1. Download **`AurPetit-vX.Y.Z-win-x86_64.zip`** from [Releases](https://github.com/AurvalLab/AurPetit/releases).
2. Extract the full archive into a dedicated user-writable folder (e.g. `D:\AurPetit-App`) and launch `AurPetit.exe`.
3. Follow [Quick Start](docs/en-us/manual/quick-start.md) and [Connection & HDR](docs/en-us/manual/connection.md) to select `16:9 Windowed` or `16:10 Fullscreen`.

### One-Click Upgrade
- Open **Settings → Updates → Check for Updates → Update Now** inside AurPetit.
- The updater automatically fetches the small **`AurPetit-vNEW-from-vOLD.patch.zip`** delta package from GitHub Releases when available (falling back to the full archive otherwise) while preserving `config/`, `logs/`, and `debug/`.

> [!WARNING]
> Do **not** extract `.patch.zip` or `*-update.json` files as a standalone install; they are strictly for the built-in one-click updater.

---

## 📚 Documentation

- **User Guides**: [Manual Index](docs/en-us/manual/README.md) · [Quick Start](docs/en-us/manual/quick-start.md) · [Connection & HDR](docs/en-us/manual/connection.md) · [Daily & Navigation](docs/en-us/manual/features/daily.md) · [Auto-Fishing](docs/en-us/manual/features/fishing.md) · [Safe Auto-Cooking](docs/en-us/manual/features/cooking.md) · [Resident Assist](docs/en-us/manual/features/resident-assist.md) · [Workbenches](docs/en-us/manual/features/workbenches.md) · [Settings & Updates](docs/en-us/manual/settings.md) · [AI Assistant & MCP](docs/en-us/manual/ai-assistant.md) · [FAQ](docs/en-us/manual/faq.md)
- **Specs & Dev**: [Protocol Overview](docs/en-us/protocol/README.md) · [Developer Guide](docs/en-us/develop/README.md) · [Architecture](docs/en-us/develop/architecture.md) · [Build & Packaging](docs/en-us/develop/build.md) · [Changelog](CHANGELOG.md)

## 🤝 Contributing & Feedback

Open a [GitHub Issue](https://github.com/AurvalLab/AurPetit/issues) to share logs, calibrated screenshots, or suggestions. If AurPetit saves you time, consider giving it a [⭐ Star](https://github.com/AurvalLab/AurPetit).

## 🙏 Acknowledgements

- **[MaaPetit](https://github.com/architect9331/MaaPetit)**: Upstream project (`AGPL-3.0-only`); AurPetit is a derivative work.
- **[MaaFramework](https://github.com/MaaXYZ/MaaFramework)**: Core automation engine.
- **[MXU](https://github.com/MistEO/MXU)**: Desktop client foundation.
- **[OC-SORT](https://github.com/noahcao/OC_SORT)** & **[simple-pid](https://github.com/m-lundberg/simple-pid)** (MIT): Closed-loop coastal target tracking and PID control.
- **[XXB](https://github.com/mywen35-beep/XXB)**: Reference inspiration for bite-icon and red-line tension detection.
- **[MaaCommonAssets](https://github.com/MaaXYZ/MaaCommonAssets)** / **[PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR)**: OCR models.

<a href="https://github.com/AurvalLab/AurPetit/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=AurvalLab/AurPetit" alt="Contributors" />
</a>

## ⭐ Star History

<a href="https://www.star-history.com/#AurvalLab/AurPetit&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=AurvalLab/AurPetit&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=AurvalLab/AurPetit&type=Date" />
   <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=AurvalLab/AurPetit&type=Date" />
 </picture>
</a>

## 📄 License

Licensed under **[AGPL-3.0-only](LICENSE)**. Third-party notices and licenses are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [licenses/](licenses/).
