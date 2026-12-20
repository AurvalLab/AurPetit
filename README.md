<div align="center">

<img src="resource/icon.png" alt="AurPetit" width="160" height="160" />

# AurPetit

**简体中文** · [English](README.en.md)

《星布谷地》（*Petit Planet*）自动化与离线规划助手<br/>
**基于 [MaaPetit](https://github.com/architect9331/MaaPetit)（`AGPL-3.0-only`）深度演进的衍生版本 · 自研 2:1 等距视觉体系与海钓闭环控制引擎**

[![Release](https://img.shields.io/github/v/release/AurvalLab/AurPetit?include_prereleases&label=release&color=2f7d57)](https://github.com/AurvalLab/AurPetit/releases)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20x64-237483)](https://github.com/AurvalLab/AurPetit/releases)
[![License](https://img.shields.io/badge/license-AGPL--3.0--only-54665e)](LICENSE)
[![Stars](https://img.shields.io/github/stars/AurvalLab/AurPetit?color=d6a24a)](https://github.com/AurvalLab/AurPetit/stargazers)
[![Downloads](https://img.shields.io/github/downloads/AurvalLab/AurPetit/total?color=4a9f76)](https://github.com/AurvalLab/AurPetit/releases)

[自研重塑](#-衍生定位与-aurpetit-自研重塑) · [界面实拍](#️-界面实拍aurpetit-21-等距视觉) · [功能矩阵](#-完整功能矩阵) · [安装与一键更新](#-下载安装与一键更新) · [文档导航](#-文档导航) · [致谢与许可](#-致谢)

<br/>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/aurpetit/assets/v030/home-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="docs/aurpetit/assets/v030/home-light.png" />
  <img src="docs/aurpetit/assets/v030/home-light.png" alt="AurPetit 2:1 等距视觉主界面" width="960" />
</picture>

</div>

---

## ✨ 衍生定位与 AurPetit 自研重塑

> [!NOTE]
> **AurPetit 是 [MaaPetit](https://github.com/architect9331/MaaPetit)（`AGPL-3.0-only`）的衍生作。**  
> 在完整保留上游 MaaFramework 自动化框架与日常/图鉴基础能力之上，AurPetit 围绕**桌面视觉重塑**、**海钓实机稳定性**与**纯净增量分发**进行了系统性自研改造。

### 自研与上游分工一览

| 维度 | AurPetit 自研与重点重塑 | 继承自上游基础 |
| :--- | :--- | :--- |
| **桌面视觉体系** | 原创 **2:1 等距插画视觉层（M1–M5）**、小岛场景、语义化状态徽章、光栅图标体系、壁纸透明降噪与后台动画自动休眠 | Tauri + React + Rust 桌面框架与多语言基础 |
| **海钓闭环瞄准** | 零额外依赖移植定制 **`OC-SORT` + 临界阻尼 `simple-pid`** 闭环瞄准引擎、锁镜首帧重锚、近距微滑与双速率 YOLO 调度 | `fish_det` / `coastal_seg` / `reticle_cls` 离线 ONNX 模型 |
| **防漏鱼与水影过滤** | 校准检出阈值 **`0.27 / 0.32`**、贴岸缓冲 **`14px`**、水影/亮反光与贴岸暗影物理过滤、炭黑提示胶囊预检 + `30s` OCR 兜底、高置信深海 AI 鱼免 `±65°` 转头、双锚点防误脱钩 | 海岸巡逻、鱼塘、星空街市与定点钓鱼任务流程 |
| **防断线与绕港口** | **`2` 帧红线入线防抖**、HDR/黄昏 ACES 真红线提纯、`16:10` 短红线/高难鱼占空比优化、弹窗误判冷却修复、**默认 `3-DOF` 绕港口** + 加固可选 `2D 绿线贴边绕行` 自动降级 | 咬钩识别、工具轮盘切换与 `3-DOF` 码头位姿底座 |
| **发布与一键更新** | 清理社群推广入口、全链路对齐 **`AurPetit`** 品牌包名、新增本机一键打包脚本与旧包外层目录自动剥离增量补丁生成器 | GitHub Releases 全量/增量热更新客户端骨架 |

### 四大自研核心详解

#### 1. 🎨 原创 2:1 等距插画视觉层（M1–M5）
- 重塑主界面、设置实时预览、渔获统计日报、社区聚合站五摊位、六大离线工作台与全局弹窗，统一采用 **2:1 等距透视语言** 与《星布谷地》光栅图标。
- 完整适配 **浅色 / 深色双主题**、**8 套内置 + 自定义强调色**、**自定义壁纸透明降噪**、`prefers-reduced-motion`、`document.hidden` 后台动画自动暂停与 `forced-colors` 高对比度模式。

#### 2. 🎯 `OC-SORT + PID` 闭环海钓瞄准引擎
- 涉及模块：[`agent/ocsort_tracker.py`](agent/ocsort_tracker.py) · [`agent/simple_pid.py`](agent/simple_pid.py) · [`agent/coastal_vision.py`](agent/coastal_vision.py)
- **OC-SORT 目标追踪**：7 状态卡尔曼滤波 + ORU 遮挡冻结/回补 + 跨 `Δt=3` 速度估计，稳定应对白圈遮挡与游动鱼影。
- **临界阻尼 PID 控线**：`Ki=0` 抗积分饱和、`differential_on_measurement=True` 消除目标重锚微分冲击。
- **锁镜重锚与双速率调度**：解决按住抛竿时 3D 镜头平移 225–415px 丢锁痛点；近距微滑消惯性配合 `<120ms` 走 OC-SORT 推演，兼顾丝滑度与精度。

#### 3. 🌊 水影物理过滤、高帧巡逻、防断线与绕港口稳态
- **水影 / 反光去误检**：将海钓 `fish_det` 门槛校准为 `0.27 / 0.32`、贴岸缓冲收紧至 `14px`，并对低中置信非金边 AI 候选追加贴岸连通暗影与亮反光环带比对。
- **高帧率巡逻防漏鱼**：生机值检测由每 `3s` 无条件 OCR 改为「**炭黑提示胶囊视觉预检 + `30s` 兜底**」；抛竿确认轮询收紧至 `0.05s` 并跳过体力充沛时的冗余 OCR。
- **少拒鱼、防误脱钩**：高置信深海 AI 鱼（`conf >= 0.48`）免有害 `±65°` 硬转头复核，低置信候选二次确认半径放宽至 `175px`；恢复 **`pre_aim_xy + drop_xy` 双锚点**（宽限 `10.5s`）。
- **防断线与绕港口加固**：拉线新增 `2` 帧入线防抖与 HDR/黄昏 ACES 真红线提纯；默认切回更稳的 **`3-DOF` 内陆绕港口**，并对可选 **`2D 绿线贴边绕行`** 做宽外扩（`76px`）、`5` 帧防闪烁保持、急弯误掉头隔离与踩桥/超时自动降级 `3-DOF`。

#### 4. 📦 纯净分发与一键增量热更新链路
- 涉及脚本：[`scripts/package_local_release.py`](scripts/package_local_release.py) · [`scripts/incremental.py`](scripts/incremental.py) · [`scripts/publish_release.py`](scripts/publish_release.py)
- 自动产出 `AurPetit-vX.Y.Z-win-x86_64.zip` 完整包、`.patch.zip` 增量补丁、滚动 `update.json` 清单与 `SHA256SUMS.txt`；客户端点击更新后优先拉取极小体积的增量补丁并保留本地 `config/`、`logs/` 与 `debug/`。

---

## 🖼️ 界面实拍（AurPetit 2:1 等距视觉）

<details open>
<summary><strong>🏠 主界面、深色模式、壁纸与强调色</strong></summary>

| 浅色主界面 | 深色主界面 |
| :---: | :---: |
| <img src="docs/aurpetit/assets/v030/home-light.png" alt="浅色主界面" width="440" /> | <img src="docs/aurpetit/assets/v030/home-dark.png" alt="深色主界面" width="440" /> |
| **自定义壁纸透明降噪** | **星光强调色主题** |
| <img src="docs/aurpetit/assets/v030/home-wallpaper.png" alt="自定义壁纸" width="440" /> | <img src="docs/aurpetit/assets/v030/home-accent-starlight.png" alt="星光强调色" width="440" /> |

</details>

<details>
<summary><strong>📊 渔获统计日报与社区聚合站</strong></summary>

| 渔获日报（浅色） | 统计总览（浅色） |
| :---: | :---: |
| <img src="docs/aurpetit/assets/v030/stats-daily-light.png" alt="渔获日报" width="440" /> | <img src="docs/aurpetit/assets/v030/stats-overview-light.png" alt="统计总览" width="440" /> |
| **社区聚合站摊位（浅色）** | **社区聚合站摊位（深色）** |
| <img src="docs/aurpetit/assets/v030/aggregator-light.png" alt="社区聚合站浅色" width="440" /> | <img src="docs/aurpetit/assets/v030/aggregator-dark.png" alt="社区聚合站深色" width="440" /> |

</details>

<details>
<summary><strong>📚 六合一离线图鉴与规划工作台</strong></summary>

| 农作物与堆肥工作台 | 花朵杂交工作台 |
| :---: | :---: |
| <img src="docs/aurpetit/assets/v030/workbench-crop-light.png" alt="农作物工作台" width="440" /> | <img src="docs/aurpetit/assets/v030/workbench-flower-light.png" alt="花朵杂交工作台" width="440" /> |
| **料理食谱工作台** | **生物手册** |
| <img src="docs/aurpetit/assets/v030/workbench-cooking-light.png" alt="料理食谱工作台" width="440" /> | <img src="docs/aurpetit/assets/v030/workbench-creature-light.png" alt="生物手册" width="440" /> |
| **友邻手册详情** | **星海探索** |
| <img src="docs/aurpetit/assets/v030/workbench-neighbor-detail-light.png" alt="友邻手册详情" width="440" /> | <img src="docs/aurpetit/assets/v030/workbench-starsea-light.png" alt="星海探索" width="440" /> |

</details>

<details>
<summary><strong>⚙️ 外观设置与紧凑布局</strong></summary>

| 设置页（浅色） | 设置页（深色） |
| :---: | :---: |
| <img src="docs/aurpetit/assets/v030/settings-light.png" alt="设置浅色" width="440" /> | <img src="docs/aurpetit/assets/v030/settings-dark.png" alt="设置深色" width="440" /> |
| **紧凑窗口（850×525）** | **樱粉强调色** |
| <img src="docs/aurpetit/assets/v030/home-compact.png" alt="紧凑窗口" width="440" /> | <img src="docs/aurpetit/assets/v030/home-accent-sakura.png" alt="樱粉强调色" width="440" /> |

</details>

---

## 🧭 完整功能矩阵

| 模块 | 核心能力 |
| :--- | :--- |
| **🎣 多场景自动钓鱼** | **海岸巡逻**（自研 OC-SORT+PID 闭环瞄准、水影物理过滤、默认 `3-DOF` 绕码头、全部/金边优先/仅金边筛选）、**鱼塘自动钓鱼**、**星空街市绕桥**、**定点钓鱼**；配合极光液态玻璃钓鱼悬浮窗、独立调试 HUD、品质与「焕彩个体」分日统计。 |
| **📅 日常领奖与 3D 寻路** | 飞件箱、活动中心签到领奖、络米足迹、万象收藏、街市交游与兑换码；支持大地图信标自动奔跑、跳过低矮障碍与自动启停游戏。 |
| **🧭 常驻辅助与安全做菜** | 全局快捷键（默认 `F9`）或鼠标侧键启停 11 项独立辅助（自动对话、自动拾取、自动提竿、自动进食、自动跳跃、赶海、捕虫、节奏挑战、辅助做菜、足迹与收藏自动领取）；独立「自动做菜」支持食材品质上限与高品质弹窗确认。 |
| **📚 六合一离线工作台** | **友邻手册**（10 位友邻）、**生物手册**（317 种生物）、**星海探索**（45 座星屿交互星图）、**农作物与堆肥**（17 作物 / 68 果王 / N-P-K 计算器）、**花朵杂交**（多花系多代配方与双约束排阵）、**料理食谱**（165 道料理、Buff 概率与手头食材反查）。 |
| **🖥️ 系统与扩展能力** | Windows WGC FP16 + GPU 色调映射 HDR 采集、可选 **DirectML** 硬件推理加速、多核 CPU 落点分类线程上限优化、窗口置顶、防自动睡眠、定时任务、局域网 Web 面板、Webhook 推送与本地 stdio MCP 服务（`ai/mcp_server.py`）。 |

---

## 🚀 下载、安装与一键更新

### 首次安装
1. 前往 [Releases](https://github.com/AurvalLab/AurPetit/releases) 下载 **`AurPetit-vX.Y.Z-win-x86_64.zip`** 完整便携包。
2. 完整解压到无特殊权限限制的独立目录（如 `D:\AurPetit-App`），双击运行 `AurPetit.exe`。
3. 参考[快速开始与安装](docs/zh-cn/manual/quick-start.md)与[连接、画面与 HDR](docs/zh-cn/manual/connection.md)选择 `16:9 窗口` 或 `16:10 全屏` 配置。

### 一键同步升级
- 已安装用户直接在软件内打开 **设置 → 更新 → 检查更新 → 立即更新**。
- 客户端会自动从 GitHub Releases 匹配并优先下载极小体积的 **`AurPetit-v新版本-from-v旧版本.patch.zip`** 增量补丁（无对应增量包时自动回退下载完整包），原地替换程序并完整保留 `config/`、`logs/` 与 `debug/`。

> [!WARNING]
> **切勿**将 `*.patch.zip` 增量补丁或 `*-update.json` 直接解压作为全新安装使用；它们缺少核心运行环境，仅供客户端内一键自动更新调用。

---

## 📚 文档导航

- **使用指南**：[手册导览](docs/zh-cn/manual/README.md) · [快速开始](docs/zh-cn/manual/quick-start.md) · [连接与 HDR](docs/zh-cn/manual/connection.md) · [日常与寻路](docs/zh-cn/manual/features/daily.md) · [自动钓鱼](docs/zh-cn/manual/features/fishing.md) · [自动做菜](docs/zh-cn/manual/features/cooking.md) · [常驻辅助](docs/zh-cn/manual/features/resident-assist.md) · [规划工作台](docs/zh-cn/manual/features/workbenches.md) · [设置与更新](docs/zh-cn/manual/settings.md) · [AI 助手](docs/zh-cn/manual/ai-assistant.md) · [常见问题](docs/zh-cn/manual/faq.md)
- **协议与开发**：[协议总览](docs/zh-cn/protocol/README.md) · [开发者导览](docs/zh-cn/develop/README.md) · [系统架构](docs/zh-cn/develop/architecture.md) · [本地构建与打包](docs/zh-cn/develop/build.md) · [更新日志](CHANGELOG.md)

## 🤝 参与开发与反馈

欢迎提交 [GitHub Issue](https://github.com/AurvalLab/AurPetit/issues) 反馈实机日志、截图或改进建议。如果 AurPetit 对你有帮助，欢迎点个 [⭐ Star](https://github.com/AurvalLab/AurPetit)。

## 🙏 致谢

- **[MaaPetit](https://github.com/architect9331/MaaPetit)**：上游项目（`AGPL-3.0-only`），AurPetit 为其衍生作。
- **[MaaFramework](https://github.com/MaaXYZ/MaaFramework)**：核心自动化框架。
- **[MXU](https://github.com/MistEO/MXU)**：桌面客户端基础架构。
- **[OC-SORT](https://github.com/noahcao/OC_SORT)** & **[simple-pid](https://github.com/m-lundberg/simple-pid)**（MIT）：海钓闭环瞄准追踪与 PID 控制算法来源。
- **[XXB](https://github.com/mywen35-beep/XXB)**：钓鱼咬钩图标与红线张力检测思路参考。
- **[MaaCommonAssets](https://github.com/MaaXYZ/MaaCommonAssets)** / **[PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR)**：OCR 模型资源。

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

## 📄 开源许可

本项目源代码采用 **[AGPL-3.0-only](LICENSE)**。第三方组件与素材的许可与来源说明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 与 [licenses/](licenses/)。
