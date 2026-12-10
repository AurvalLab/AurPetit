<!-- SPDX-License-Identifier: AGPL-3.0-only -->
# AurPetit 等距界面 M5 验收与实测报告

分支：`feat/iso-m5-polish`（基线 `main`：`aca81ae`）

## 1. 分期与提交总览（M1–M5）

| 阶段 | 核心内容 | 关键提交 |
| --- | --- | --- |
| M1 基础层 | 等距令牌、自绘 SVG `<symbol>`、几何/状态纯函数、`?iso-preview` 预览页与单测 | `f4c95ad`（并入 `92b2515`） |
| M2 主界面 | 标题栏、标签栏、任务列表/卡片/添加面板、工具栏、状态卡、右栏小岛与日志外壳 | `2b7ba54`、`10f65ad`、`a8ef5f9`、`09f8849`、`da7a8fb` |
| 品牌与衍生 | AurPetit 界面与元数据重命名、保留上游致谢与 `maapetit` MCP 标识 | `3cb185f`、`cbd5ba1` |
| M3 页面壳 | 设置实时预览、关于页衍生说明、统计/渔获横幅、聚合站五摊位与空/错态 | `253c024`、`4d14c02`、`7f1c624`、`9508bf1` |
| M4 工作台 | 六大工作台 `IsoDialogHeader` 统一（含多标签换行修复）及加载/全局弹窗等距外壳 | `12ca352`、`d2e5783`、`695d0a6`、`50d24f3`、`f7bb6a3` |
| M5 打磨 | 五语小岛状态文案、去重、零十六进制回退、`document.hidden` 暂停、壁纸/对比度样式与全量实测 | `6fcbda0`、`b0f4a53`（及本报告提交） |

## 2. 产物与性能实测记录

### 2.1 客户端样式与构建体积（实测）

| 文件 / 产物 | 原始大小 | Gzip 大小 |
| --- | --- | --- |
| `client/src/iso-ui.css` | 10,205 B | 3,102 B |
| `client/src/utils/iso.ts` | 3,746 B | 1,799 B |
| `client/src/components/iso/IsoSvg.tsx` | 4,994 B | 1,753 B |
| `client/src/components/iso/IsoCube.tsx` | 4,344 B | 1,739 B |
| `client/src/components/iso/IsoState.tsx` | 3,607 B | 1,511 B |
| `client/src/components/iso/index.ts` | 544 B | 299 B |
| `client/src/components/IsoPreviewPage.tsx`（开发预览） | 4,742 B | 1,729 B |
| `dist/assets/index-Bt7qp5Fd.css` | 123,638 B | 19,693 B |
| `dist/assets/index-DEbb6nP0.js` | 955,080 B | 316,981 B |
| `dist/assets/IsoPreviewPage-CVWqBf_S.js` | 3,520 B | 1,427 B |

### 2.2 运行时渲染、动效与日志滚动（Playwright 无头实测，`1000×618`）

- **主界面冷加载耗时**：`domContentLoaded` `201 ms`，`loadEvent` `203 ms`，`firstContentfulPaint` `1,568 ms`，页面 `#connection-panel` 可交互就绪 `1,042 ms`（本地 Vite 开发服务 + 模拟测试后端）。
- **持续动画收敛与后台暂停**：`?iso-preview` 运行态下仅 `.iso-scene__bob` 存在 `1` 个持续无限动画，`.iso-tab-flag` 持续动画数为 `0`；向 `<html>` 切换 `iso-paused`（由 `document.hidden` / `visibilitychange` 驱动）后，动画状态切换为 `paused`。
- **500 条日志滚动帧耗时**：向 `#logs-panel` 滚动容器临时注入 500 条合成日志行（总可滚高度 `18,361 px`）并以 `requestAnimationFrame` 连续滚动 20 帧观测：平均帧耗时 `16.59 ms`，峰值帧耗时 `18.1 ms`（未启动真实 MAA 任务）。

## 3. 覆盖矩阵（R1–R17 验收项）

- **五语本地化与无溢出（R14）**：`zh-CN`（`小岛待命中`）、`zh-TW`（`小島待命中`）、`en-US`（`Island standing by`）、`ja-JP`（`島は待機中です`）、`ko-KR`（`섬 대기 중`）均匹配预期且水平无溢出（`scrollWidth === 1000`）。
- **浅/深色、8 内置强调色 + 2 自定义强调色（R13）**：`quece`（`#2b83cf`）、`petit`（`#2e8558`）、`starlight`（`#b57816`）、`sakura`（`#cf4d79`）、`terracotta`（`#d15832`）、`violet`（`#7352c8`）、`twilight`（`#3c5bb5`）、`crimson`（`#c43b4b`）及 2 个通过设置弹窗创建的自定义强调色（`#00a896`、`#d97706`）均实时同步至 `--iso-accent-left`；深色模式 `html.dark` 切换 `--iso-ink` 为 `#0b0e16`。
- **壁纸半透明、减少动效与强制颜色（R11）**：启用 `.has-background-image` 时 `.iso-scene__canvas` 计算透明度为 `0.78`、场景底色转为半透明；`prefers-reduced-motion: reduce` 下 `--iso-duration` 为 `0ms` 且运行态动画数为 `0`；`forced-colors: active` 下 `.iso-scene__canvas` 计算样式为 `display: none`。
- **键盘走查与引导锚点（R10）**：`#tab-bar-area`、`#add-task-panel`、`#connection-panel`、`#logs-panel` 均存在；85 步 `Tab` 连续走查可到达标签栏/设置按钮、左侧任务栏、工具栏、连接面板与日志面板。
- **未在当前环境实机验证项**：连接真实游戏的自动化任务运行流（R3 真实鼠标拖拽与游戏识别、R4 启动执行后行为、R5 真实窗口连接）、Tauri 原生窗口行为（R1 拖动/托盘、`ResidentAssistModal`、文件对话框选图）及部分全局提示弹窗实机触发（`LoadingScreen`、`FirstRunSetup`、`ConnectionLostOverlay`），上述逻辑均通过 TypeScript 编译、Vitest 单测与生产构建检查。

## 4. M5 实测截图归档

- 五语主界面：[简体中文](assets/m5/home-lang-zh-CN.png) · [繁體中文](assets/m5/home-lang-zh-TW.png) · [English](assets/m5/home-lang-en-US.png) · [日本語](assets/m5/home-lang-ja-JP.png) · [한국어](assets/m5/home-lang-ko-KR.png)
- 深色与壁纸：[深色模式](assets/m5/home-dark.png) · [背景图半透明](assets/m5/home-wallpaper.png)
- 8 套内置强调色：[鹊可羽蓝](assets/m5/home-accent-quece.png) · [星布谷地](assets/m5/home-accent-petit.png) · [络米星金](assets/m5/home-accent-starlight.png) · [绯樱粉霞](assets/m5/home-accent-sakura.png) · [飞件暖橙](assets/m5/home-accent-terracotta.png) · [紫藤梦境](assets/m5/home-accent-violet.png) · [星夜靛蓝](assets/m5/home-accent-twilight.png) · [莓果绯红](assets/m5/home-accent-crimson.png)
- 2 个自定义强调色：[自定义青绿 #00a896](assets/m5/home-accent-custom-teal.png) · [自定义琥珀 #d97706](assets/m5/home-accent-custom-amber.png)
