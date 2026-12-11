/**
 * 材质立方体、具象等轴测微缩徽章与精细小岛场景（全光栅透明 PNG）。
 * 所有组件均只读 props，不访问 store、不发起任务。
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */
import type { CSSProperties } from 'react';
import clsx from 'clsx';

import {
  EMBLEM_ICON_SRC,
  ISO_CUBE_SRC,
  SCENE_ISLAND_SRC,
  type EmblemAssetKey,
} from './iconAssets';
import type { IsoMaterial, IsoSceneState } from '@/utils/iso';
import { sceneStateLabel } from '@/utils/iso';

const MATERIAL_VARS: Record<IsoMaterial, { top: string; left: string; right: string }> = {
  grass: { top: 'var(--iso-grass-top)', left: 'var(--iso-grass-left)', right: 'var(--iso-grass-right)' },
  leaf: { top: 'var(--iso-leaf-top)', left: 'var(--iso-leaf-left)', right: 'var(--iso-leaf-right)' },
  water: { top: 'var(--iso-water-top)', left: 'var(--iso-water-left)', right: 'var(--iso-water-right)' },
  wood: { top: 'var(--iso-wood-top)', left: 'var(--iso-wood-left)', right: 'var(--iso-wood-right)' },
  stone: { top: 'var(--iso-stone-top)', left: 'var(--iso-stone-left)', right: 'var(--iso-stone-right)' },
  gold: { top: 'var(--iso-gold-top)', left: 'var(--iso-gold-left)', right: 'var(--iso-gold-right)' },
  skin: { top: 'var(--iso-skin-top)', left: 'var(--iso-skin-left)', right: 'var(--iso-skin-right)' },
  ok: { top: 'var(--iso-ok-top)', left: 'var(--iso-ok-left)', right: 'var(--iso-ok-right)' },
  bad: { top: 'var(--iso-bad-top)', left: 'var(--iso-bad-left)', right: 'var(--iso-bad-right)' },
};

const MATERIAL_FILTER: Record<IsoMaterial, string | undefined> = {
  grass: undefined,
  leaf: 'saturate(1.15) hue-rotate(-12deg)',
  water: 'hue-rotate(105deg) saturate(1.1)',
  wood: 'sepia(0.42) saturate(1.1)',
  stone: 'grayscale(0.75) brightness(0.95)',
  gold: 'sepia(0.55) saturate(1.6) brightness(1.08)',
  skin: 'sepia(0.32) hue-rotate(-14deg)',
  ok: 'saturate(1.25)',
  bad: 'hue-rotate(-85deg) saturate(1.2)',
};

export function materialVars(material: IsoMaterial): CSSProperties & Record<string, string> {
  const colors = MATERIAL_VARS[material];
  return { '--iso-top': colors.top, '--iso-left': colors.left, '--iso-right': colors.right };
}

export interface IsoCubeProps {
  material: IsoMaterial;
  /** 像素高度,宽度按 96:80 自动计算。 */
  size?: number;
  className?: string;
}

/** 单个材质种植箱/地形方块（光栅插画）。装饰用途,无障碍名称由外层元素提供。 */
export function IsoCube({ material, size = 40, className }: IsoCubeProps) {
  return (
    <img
      src={ISO_CUBE_SRC}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      data-iso-material={material}
      className={clsx('iso-emblem-img select-none object-contain', className)}
      style={{
        width: (size * 96) / 80,
        height: size,
        filter: MATERIAL_FILTER[material],
      }}
    />
  );
}

export type IsoEmblemKind = EmblemAssetKey;

export interface IsoEmblemProps {
  kind: IsoEmblemKind;
  /** 像素宽高（方形画布）。 */
  size?: number;
  /** 仅部分支持状态灰化的徽章（如 assist）使用。 */
  material?: IsoMaterial;
  title?: string;
  className?: string;
}

/** 《星布谷地》风格具象微缩徽章，使用透明 PNG 光栅资源渲染。 */
export function IsoEmblem({ kind, size = 28, material, title, className }: IsoEmblemProps) {
  const labelled = Boolean(title);
  return (
    <img
      src={EMBLEM_ICON_SRC[kind]}
      alt={title ?? ''}
      aria-hidden={labelled ? undefined : true}
      draggable={false}
      decoding="async"
      data-iso-emblem={kind}
      data-iso-material={material}
      className={clsx('iso-emblem-img select-none object-contain', className)}
      style={{
        width: size,
        height: size,
        ...(material === 'stone' ? { filter: 'grayscale(0.85) opacity(0.68)' } : undefined),
      }}
    />
  );
}

export interface IsoSceneProps {
  state: IsoSceneState;
  /** 场景说明文字,会显示在画面左下角并用于屏幕阅读器。 */
  caption?: string;
  /** 外层已有相邻文字说明时隐藏视觉角标,仍保留 aria-label。 */
  hideCaption?: boolean;
  className?: string;
}

/**
 * 精细浮空小岛场景：光栅 3D 粘土小岛立体插画 + 非 SVG 状态徽标。
 * 动效克制且服从 prefers-reduced-motion 与页面失焦暂停；文字对比独立于插画。
 */
export function IsoScene({ state, caption, hideCaption = false, className }: IsoSceneProps) {
  const label = caption ?? sceneStateLabel(state);

  return (
    <div
      className={clsx('iso-scene', className)}
      data-state={state}
      role="status"
      aria-label={label}
    >
      <div className="iso-scene__stage">
        <img
          src={SCENE_ISLAND_SRC}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className="iso-scene__img iso-scene__bob"
        />
      </div>
      <span className="iso-scene__status-dot" data-state={state} aria-hidden="true" />
      {!hideCaption && <span className="iso-scene__caption">{label}</span>}
    </div>
  );
}
