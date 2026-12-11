/**
 * 等距插画兼容外壳与零 SVG 空挂载点。
 * 原有手绘矢量 symbol 已全部替换为《星布谷地》风格光栅透明 PNG。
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

/** 保留最小兼容外壳类型；内部不再内联任何手绘 SVG symbol 仓库。 */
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

/** 已切换为光栅 PNG 资源，不再向 DOM 注入手绘 SVG symbol。 */
export function IsoSprites() {
  return null;
}
