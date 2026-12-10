/**
 * 材质立方体与小岛场景。两者都只读 props,不访问 store、不发起任务。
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

export interface IsoSceneProps {
  state: IsoSceneState;
  /** 场景说明文字,会显示在画面左下角并用于屏幕阅读器。 */
  caption?: string;
  className?: string;
}

const SCENE_TITLE: Record<IsoSceneState, string> = {
  idle: '待命',
  connecting: '连接中',
  running: '运行中',
  success: '已完成',
  failed: '失败',
};

/**
 * 小岛场景:房屋 + 树 + 池塘。状态只改变一个小标识和文字,
 * 不改变文字对比,也不把颜色当作唯一状态信号。
 */
export function IsoScene({ state, caption, className }: IsoSceneProps) {
  const label = caption ?? sceneStateLabel(state);
  return (
    <div
      className={`iso-scene${className ? ` ${className}` : ''}`}
      data-state={state}
      role="status"
      aria-label={`${SCENE_TITLE[state]}：${label}`}
    >
      <IsoSvg viewBox="0 0 320 190" className="iso-scene__canvas" preserveAspectRatio="xMidYMid meet">
        <path d="M20 132 158 62l142 70-138 70Z" fill="var(--iso-floor-a)" />
        <path d="M20 132v14l138 70v-14Z" fill="var(--iso-floor-b)" />
        <path d="M158 202l142-70v14l-142 70Z" fill="var(--iso-grid)" />
        <g transform="translate(92 14) scale(1.02)" style={{ color: 'var(--iso-ink)' }}>
          <g className="iso-scene__bob">
            <use href="#iso-house" width="150" height="140" />
            <path
              d="M74 26v-16l18 7-18 6"
              fill="var(--iso-accent-left)"
              stroke="var(--iso-ink)"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </g>
        </g>
        <g transform="translate(14 76) scale(.6)" style={{ color: 'var(--iso-ink)' }}>
          <use href="#iso-tree" width="100" height="110" />
        </g>
        <g transform="translate(232 84) scale(.56)" style={{ color: 'var(--iso-ink)' }}>
          <use href="#iso-tree" width="100" height="110" />
        </g>
        <g
          className="iso-scene__water-shimmer"
          transform="translate(150 118) scale(.7)"
          style={{ color: 'var(--iso-ink)' }}
        >
          <use href="#iso-pond" width="140" height="100" />
        </g>
      </IsoSvg>
      <span className="iso-scene__caption">{label}</span>
    </div>
  );
}
