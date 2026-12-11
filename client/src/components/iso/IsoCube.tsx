/**
 * 材质立方体、具象等轴测微缩徽章与精细小岛场景。
 * 所有组件均只读 props，不访问 store、不发起任务。
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */
import type { CSSProperties } from 'react';

import { IsoSvg } from './IsoSvg';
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

/** 单个材质立方体。装饰用途,无障碍名称由外层元素提供。 */
export function IsoCube({ material, size = 40, className }: IsoCubeProps) {
  return (
    <IsoSvg
      viewBox="0 0 96 80"
      data-iso-material={material}
      className={className}
      style={{ width: (size * 96) / 80, height: size, color: 'var(--iso-ink)' }}
    >
      <use href="#iso-cube" />
    </IsoSvg>
  );
}

export type IsoEmblemKind =
  | 'flower'
  | 'crop'
  | 'cooking'
  | 'neighbor'
  | 'creature'
  | 'starsea'
  | 'fishing'
  | 'assist'
  | 'island'
  | 'scroll';

const EMBLEM_SYMBOL: Record<IsoEmblemKind, string> = {
  flower: '#iso-badge-flower',
  crop: '#iso-badge-crop',
  cooking: '#iso-badge-cooking',
  neighbor: '#iso-badge-neighbor',
  creature: '#iso-badge-creature',
  starsea: '#iso-badge-starsea',
  fishing: '#iso-badge-fishing',
  assist: '#iso-badge-assist',
  island: '#iso-badge-island',
  scroll: '#iso-badge-scroll',
};

export interface IsoEmblemProps {
  kind: IsoEmblemKind;
  /** 像素宽高（方形 64:64 画布）。 */
  size?: number;
  /** 仅部分支持材质覆盖的徽章（如 assist）使用。 */
  material?: IsoMaterial;
  title?: string;
  className?: string;
}

/** 2:1 等轴测具象微缩徽章，复用 IsoSprites symbol 并跟随亮/暗主题令牌。 */
export function IsoEmblem({ kind, size = 28, material, title, className }: IsoEmblemProps) {
  return (
    <IsoSvg
      viewBox="0 0 64 64"
      title={title}
      data-iso-emblem={kind}
      data-iso-material={material}
      className={className}
      style={{ width: size, height: size, color: 'var(--iso-ink)' }}
    >
      <use href={EMBLEM_SYMBOL[kind]} />
    </IsoSvg>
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
 * 精细浮空小岛场景：双层草土岛屿 + 暖光小屋 + 层次松树 + 栈桥海岸 + 花丛与状态标识。
 * 动效克制且服从 prefers-reduced-motion 与页面失焦暂停；文字对比独立于插画。
 */
export function IsoScene({ state, caption, hideCaption = false, className }: IsoSceneProps) {
  const label = caption ?? sceneStateLabel(state);
  const flagFill =
    state === 'failed'
      ? 'var(--iso-bad-left)'
      : state === 'success'
        ? 'var(--iso-ok-left)'
        : 'var(--iso-accent-left)';

  return (
    <div
      className={`iso-scene${className ? ` ${className}` : ''}`}
      data-state={state}
      role="status"
      aria-label={label}
    >
      <IsoSvg viewBox="0 0 340 200" className="iso-scene__canvas" preserveAspectRatio="xMidYMid meet">
        <ellipse cx="170" cy="184" rx="116" ry="12" fill="var(--iso-ink)" opacity=".09" />

        <g opacity=".55" fill="var(--iso-highlight)">
          <path d="M36 42h24a6 6 0 0 0 0-12 8 8 0 0 0-15-2 6 6 0 0 0-9 14Z" />
          <path d="M274 36h20a5 5 0 0 0 0-10 7 7 0 0 0-13-1.5A5 5 0 0 0 274 36Z" />
        </g>

        <path d="M24 122 170 49l146 73-146 73Z" fill="var(--iso-floor-a)" />
        <path d="M24 122v12l146 73v-12Z" fill="var(--iso-floor-b)" />
        <path d="M170 195l146-73v12l-146 73Z" fill="var(--iso-grid)" />
        <path d="M48 122 170 61l122 61-122 61Z" fill="var(--iso-grass-top)" opacity=".22" />
        <path
          d="M28 122 170 193 312 122"
          fill="none"
          stroke="var(--iso-highlight)"
          strokeOpacity=".48"
          strokeWidth="1.5"
        />
        <g fill="var(--iso-stone-top)" opacity=".75">
          <path d="M196 124 206 119l10 5-10 5Z" />
          <path d="M210 131 220 126l10 5-10 5Z" />
          <path d="M180 132 189 127.5l9 4.5-9 4.5Z" />
        </g>

        <g transform="translate(52 108) scale(.56)" style={{ color: 'var(--iso-ink)' }}>
          <use href="#iso-flowers" width="96" height="82" />
        </g>

        <g transform="translate(22 58) scale(.62)" style={{ color: 'var(--iso-ink)' }}>
          <use href="#iso-tree" width="100" height="116" />
        </g>
        <g transform="translate(248 64) scale(.58)" style={{ color: 'var(--iso-ink)' }}>
          <use href="#iso-tree" width="100" height="116" />
        </g>

        <g transform="translate(92 8) scale(1.0)" style={{ color: 'var(--iso-ink)' }}>
          <g className="iso-scene__bob">
            <use href="#iso-house" width="156" height="148" />
            <path
              d="M78 26V10l20 7.5-20 6.5"
              fill={flagFill}
              stroke="var(--iso-ink)"
              strokeOpacity=".55"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {state === 'running' && (
              <g fill="var(--iso-highlight)" opacity=".75">
                <circle cx="105" cy="31" r="3.4" />
                <circle cx="111" cy="24" r="4.6" opacity=".6" />
                <circle cx="119" cy="18" r="3.2" opacity=".4" />
              </g>
            )}
            {state === 'success' && (
              <path
                d="M126 16l2.5 5.5 5.5 2.5-5.5 2.5L126 32l-2.5-5.5-5.5-2.5 5.5-2.5Z"
                fill="var(--iso-gold-top)"
              />
            )}
            {state === 'failed' && (
              <g>
                <circle cx="126" cy="24" r="7.5" fill="var(--iso-bad-top)" />
                <path d="M126 20v4.8M126 27.6v.6" stroke="var(--iso-highlight)" strokeWidth="2.2" strokeLinecap="round" />
              </g>
            )}
          </g>
        </g>

        <g
          className="iso-scene__water-shimmer"
          transform="translate(158 112) scale(.74)"
          style={{ color: 'var(--iso-ink)' }}
        >
          <use href="#iso-pond" width="144" height="106" />
        </g>
      </IsoSvg>
      {!hideCaption && <span className="iso-scene__caption">{label}</span>}
    </div>
  );
}
