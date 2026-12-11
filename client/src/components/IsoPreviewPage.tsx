/**
 * 开发预览页:只展示等距插画与柔和双色胶囊图标组件,不读取任务、连接或配置。
 * 仅在 `import.meta.env.DEV` 且 URL 带 `?iso-preview` 时挂载。
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */
import { useState } from 'react';
import { BellRing, Palette, ScrollText, Settings2, Sparkles, Store } from 'lucide-react';

import {
  EMBLEM_ICON_SRC,
  IsoBadge,
  IsoCube,
  IsoDialogHeader,
  IsoEmblem,
  IsoEmptyState,
  IsoScene,
  IsoSprites,
  IsoStateMark,
  NAV_ICON_SRC,
  SETTINGS_TOC_ICON_SRC,
  TASK_ICON_SRC,
  TaskIconBadge,
  UiIconBadge,
  type IsoBadgeKind,
  type IsoEmblemKind,
  type IsoTaskState,
  type UiBadgeTone,
} from '@/components/iso';
import type { IsoMaterial, IsoSceneState } from '@/utils/iso';
import { isIsoMaterial } from '@/utils/iso';

const MATERIALS: IsoMaterial[] = ['grass', 'leaf', 'water', 'wood', 'stone', 'gold', 'skin', 'ok', 'bad'];
const SCENE_STATES: IsoSceneState[] = ['idle', 'connecting', 'running', 'success', 'failed'];
const TASK_STATES: IsoTaskState[] = ['idle', 'pending', 'running', 'succeeded', 'failed'];
const BADGES: Array<[IsoBadgeKind, string]> = [
  ['flower', '花朵杂交'],
  ['crop', '作物堆肥'],
  ['cooking', '料理食谱'],
  ['neighbor', '友邻手册'],
  ['creature', '生物手册'],
  ['starsea', '星海探索'],
];
const EXTRA_EMBLEMS: Array<[IsoEmblemKind, string]> = [
  ['fishing', '垂钓日报'],
  ['assist', '常驻辅助'],
  ['island', '品牌小岛'],
  ['scroll', '运行日志'],
];
const TONE_SAMPLES: Array<[UiBadgeTone, typeof Sparkles, string, string]> = [
  ['accent', Sparkles, 'accent', EMBLEM_ICON_SRC.assist],
  ['sky', BellRing, 'sky', NAV_ICON_SRC.bell],
  ['amber', Palette, 'amber', NAV_ICON_SRC.palette],
  ['emerald', Store, 'emerald', TASK_ICON_SRC.bazaar],
  ['indigo', ScrollText, 'indigo', EMBLEM_ICON_SRC.scroll],
  ['slate', Settings2, 'slate', SETTINGS_TOC_ICON_SRC.general],
];

export function IsoPreviewPage() {
  const [material, setMaterial] = useState<IsoMaterial>('grass');
  const [sceneState, setSceneState] = useState<IsoSceneState>('running');

  return (
    <div className="h-full min-h-0 overflow-auto bg-bg-primary p-5 text-text-primary">
      <IsoSprites />
      <header className="mb-4">
        <h1 className="text-lg font-semibold">等距插画与语义图标组件预览</h1>
        <p className="mt-1 text-xs text-text-secondary">
          仅开发环境可见。数据全部是预设值,不会启动任务或连接设备。
        </p>
      </header>

      <section className="space-y-3" aria-labelledby="iso-preview-materials">
        <h2 id="iso-preview-materials" className="text-sm font-semibold">
          材质立方体（基础令牌参考）
        </h2>
        <div className="flex flex-wrap items-end gap-3">
          {MATERIALS.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => isIsoMaterial(name) && setMaterial(name)}
              aria-pressed={material === name}
              className="iso-surface flex flex-col items-center gap-1 px-3 py-2 text-xs"
            >
              <IsoCube material={name} size={40} />
              <span>{name}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-6 space-y-3" aria-labelledby="iso-preview-scenes">
        <h2 id="iso-preview-scenes" className="text-sm font-semibold">
          精细小岛场景状态
        </h2>
        <div className="flex flex-wrap gap-2">
          {SCENE_STATES.map((state) => (
            <button
              key={state}
              type="button"
              onClick={() => setSceneState(state)}
              aria-pressed={sceneState === state}
              className="rounded-lg border border-border px-3 py-1 text-xs aria-pressed:border-accent aria-pressed:text-accent"
            >
              {state}
            </button>
          ))}
        </div>
        <div className="max-w-sm">
          <IsoScene state={sceneState} />
        </div>
      </section>

      <section className="mt-6 space-y-3" aria-labelledby="iso-preview-tasks">
        <h2 id="iso-preview-tasks" className="text-sm font-semibold">
          任务状态形状与语义胶囊图标
        </h2>
        <div className="flex flex-wrap gap-4">
          {TASK_STATES.map((state) => (
            <IsoStateMark key={state} state={state} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {['fishing_coastal', 'auto_cook', 'claim_mail', 'claim_events', 'claim_footprints', 'claim_encyclopedia', 'close_game'].map((name) => (
            <div key={name} className="iso-surface flex items-center gap-2 px-2.5 py-1.5 text-xs">
              <TaskIconBadge taskName={name} size="sm" />
              <span>{name}</span>
            </div>
          ))}
          {TONE_SAMPLES.map(([tone, Icon, label, src]) => (
            <div key={tone} className="iso-surface flex items-center gap-2 px-2.5 py-1.5 text-xs">
              <UiIconBadge src={src} icon={Icon} tone={tone} size="sm" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 space-y-3" aria-labelledby="iso-preview-badges">
        <h2 id="iso-preview-badges" className="text-sm font-semibold">
          工作台与模块具象微缩徽章（10 套）
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {BADGES.map(([kind, label]) => (
            <div key={kind} className="iso-surface p-3">
              <IsoBadge kind={kind} label={label} />
            </div>
          ))}
          {EXTRA_EMBLEMS.map(([kind, label]) => (
            <div key={kind} className="iso-surface flex items-center gap-2 p-3">
              <IsoEmblem kind={kind} size={30} />
              <span className="truncate text-xs text-text-secondary">{label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 space-y-3" aria-labelledby="iso-preview-empty">
        <h2 id="iso-preview-empty" className="text-sm font-semibold">
          空状态与弹窗头
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="iso-surface">
            <IsoEmptyState title="暂无任务" detail="点击添加任务，或导入已有配置。" />
          </div>
          <div className="iso-surface overflow-hidden">
            <IsoDialogHeader title="工作台示例标题" material="leaf" />
            <div className="p-4 text-xs text-text-secondary">弹窗内容区域示例文字。</div>
          </div>
        </div>
      </section>
    </div>
  );
}
