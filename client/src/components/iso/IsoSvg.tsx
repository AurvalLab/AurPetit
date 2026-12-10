/**
 * AurPetit 等距插画组件的基础 SVG 外壳与共享 symbol。
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */
import type { CSSProperties, ReactNode, SVGAttributes } from 'react';

export type IsoIconTone = 'ink' | 'accent';

export interface IsoSvgProps extends Omit<SVGAttributes<SVGSVGElement>, 'title'> {
  /** 有语义时提供标题;装饰插画保持缺省,由 aria-hidden 隐藏。 */
  title?: string;
  children: ReactNode;
  viewBox: string;
  className?: string;
  style?: CSSProperties;
}

/** 统一的等距插画 SVG 外壳。装饰插画默认不进入无障碍树。 */
export function IsoSvg({ title, children, viewBox, className, style, ...rest }: IsoSvgProps) {
  const labelled = Boolean(title);
  return (
    <svg
      viewBox={viewBox}
      className={className}
      style={style}
      role={labelled ? 'img' : undefined}
      aria-hidden={labelled ? undefined : true}
      aria-label={title}
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

/**
 * 在页面中只渲染一次的 symbol 仓库。
 * 其他组件用 <use href="#iso-cube"> 引用,避免重复路径。
 */
export function IsoSprites() {
  return (
    <svg
      width="0"
      height="0"
      style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <symbol id="iso-cube" viewBox="0 0 96 80">
          <ellipse cx="48" cy="70" rx="35" ry="7" fill="currentColor" opacity=".14" />
          <path d="M48 4 88 24 48 44 8 24Z" fill="var(--iso-top, var(--iso-grass-top))" />
          <path d="M8 24 48 44v22L8 46Z" fill="var(--iso-left, var(--iso-grass-left))" />
          <path d="M48 44 88 24v22L48 66Z" fill="var(--iso-right, var(--iso-grass-right))" />
          <path d="M20 26.5 48 40" fill="none" stroke="var(--iso-highlight)" strokeOpacity=".5" strokeWidth="1.5" />
        </symbol>

        <symbol id="iso-tree" viewBox="0 0 100 110">
          <ellipse cx="50" cy="98" rx="34" ry="7" fill="currentColor" opacity=".14" />
          <path d="M50 60 88 80 50 100 12 80Z" fill="var(--iso-grass-top)" />
          <path d="M12 80v10l38 20V90Z" fill="var(--iso-grass-left)" />
          <path d="M50 100 88 80v10l-38 20Z" fill="var(--iso-grass-right)" />
          <rect x="46" y="42" width="9" height="34" rx="2" fill="var(--iso-wood-left)" />
          <circle cx="50" cy="34" r="23" fill="var(--iso-leaf-top)" />
          <path
            d="M30 29a23 23 0 0 0 38 15c-3 9-11 15-20 15A22 22 0 0 1 30 29Z"
            fill="var(--iso-leaf-left)"
          />
        </symbol>

        <symbol id="iso-pond" viewBox="0 0 140 100">
          <ellipse cx="70" cy="86" rx="52" ry="9" fill="currentColor" opacity=".13" />
          <path d="M16 52 70 80l54-28-54-30Z" fill="var(--iso-grass-top)" />
          <path d="M16 52v18l54 30V80Z" fill="var(--iso-grass-left)" />
          <path d="M70 80l54-28v18L70 100Z" fill="var(--iso-grass-right)" />
          <path d="M30 52 70 72l40-20-40-22Z" fill="var(--iso-water-top)" />
          <path
            d="M40 51l22-11M66 61l24-12"
            fill="none"
            stroke="var(--iso-highlight)"
            strokeOpacity=".65"
            strokeWidth="2.4"
          />
        </symbol>

        <symbol id="iso-house" viewBox="0 0 150 140">
          <ellipse cx="76" cy="126" rx="54" ry="10" fill="currentColor" opacity=".13" />
          <path d="M18 100 76 128l58-28-58-30Z" fill="var(--iso-stone-top)" />
          <path d="M18 100v10l58 28v-10Z" fill="var(--iso-stone-left)" />
          <path d="M76 128l58-28v10l-58 28Z" fill="var(--iso-stone-right)" />
          <path d="M36 80 76 100l40-20v-34l-40 20-40-20Z" fill="var(--iso-wood-top)" />
          <path d="M36 80v-34l40 20v34Z" fill="var(--iso-wood-left)" />
          <path d="M76 100l40-20V46l-40 20Z" fill="var(--iso-wood-right)" />
          <path d="M28 50 76 24l48 28-48 28Z" fill="var(--iso-gold-left)" />
          <path d="M28 50v9l48 29v-9Z" fill="var(--iso-gold-top)" />
          <path d="M76 88l48-28v9l-48 28Z" fill="var(--iso-gold-right)" />
          <path d="M66 88v-28l12-6v28Z" fill="var(--iso-ink)" opacity=".75" />
        </symbol>

        <symbol id="iso-flowers" viewBox="0 0 96 80">
          <ellipse cx="48" cy="68" rx="34" ry="7" fill="currentColor" opacity=".13" />
          <path d="M48 40 80 56 48 72 16 56Z" fill="var(--iso-grass-top)" />
          <path d="M16 56v8l32 16V72Z" fill="var(--iso-grass-left)" />
          <path d="M48 72l32-16v8L48 80Z" fill="var(--iso-grass-right)" />
          <path d="M30 50v-18M49 56V32M67 51V37" stroke="var(--iso-leaf-right)" strokeWidth="3" />
          <path
            d="M30 40c-6-5-11-1-8 3 2 3 7 1 8-3Zm19 2c-6-5-11-1-8 3 2 3 7 1 8-3Zm18 4c-6-5-11-1-8 3 2 3 7 1 8-3Z"
            fill="var(--iso-gold-top)"
          />
          <path d="M40 33c-6-5-11-1-8 3 2 3 7 1 8-3Z" fill="var(--iso-bad-top)" />
        </symbol>
      </defs>
    </svg>
  );
}
