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
 * 其他组件用 <use href="#iso-..."> 引用,避免重复路径并共享亮/暗主题令牌。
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
        {/* 通用材质立方体：更细腻的棱边高光与底部投影 */}
        <symbol id="iso-cube" viewBox="0 0 96 80">
          <ellipse cx="48" cy="70" rx="33" ry="6.5" fill="currentColor" opacity=".12" />
          <path d="M48 6 86 25 48 44 10 25Z" fill="var(--iso-top, var(--iso-grass-top))" />
          <path d="M10 25 48 44v22L10 47Z" fill="var(--iso-left, var(--iso-grass-left))" />
          <path d="M48 44 86 25v22L48 66Z" fill="var(--iso-right, var(--iso-grass-right))" />
          <path
            d="M12 25.6 48 43.5 84 25.6"
            fill="none"
            stroke="var(--iso-highlight)"
            strokeOpacity=".58"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M48 44v21"
            fill="none"
            stroke="var(--iso-highlight)"
            strokeOpacity=".28"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </symbol>

        {/* 精绘三层圆润等轴测树 */}
        <symbol id="iso-tree" viewBox="0 0 100 116">
          <ellipse cx="50" cy="100" rx="30" ry="6.5" fill="currentColor" opacity=".12" />
          <path d="M50 66 84 83 50 100 16 83Z" fill="var(--iso-grass-top)" />
          <path d="M16 83v9l34 17V100Z" fill="var(--iso-grass-left)" />
          <path d="M50 100 84 83v9l-34 17Z" fill="var(--iso-grass-right)" />
          <ellipse cx="50" cy="83" rx="13" ry="5" fill="var(--iso-grass-right)" opacity=".45" />
          <path d="M45 50h5v33l-5-2.5Z" fill="var(--iso-wood-left)" />
          <path d="M50 50h5v30.5L50 83Z" fill="var(--iso-wood-right)" />
          <circle cx="37" cy="48" r="15" fill="var(--iso-leaf-left)" />
          <circle cx="63" cy="49" r="14" fill="var(--iso-leaf-right)" />
          <circle cx="50" cy="41" r="20" fill="var(--iso-leaf-left)" />
          <circle cx="48" cy="34" r="16" fill="var(--iso-leaf-top)" />
          <circle cx="58" cy="38" r="12" fill="var(--iso-leaf-top)" opacity=".92" />
          <ellipse cx="43" cy="26" rx="6.5" ry="3.5" transform="rotate(-18 43 26)" fill="var(--iso-highlight)" opacity=".32" />
          <circle cx="57" cy="31" r="2.2" fill="var(--iso-gold-top)" opacity=".85" />
          <circle cx="38" cy="42" r="2" fill="var(--iso-bad-top)" opacity=".8" />
        </symbol>

        {/* 精绘带木栈桥与游鱼剪影的清澈海岸池塘 */}
        <symbol id="iso-pond" viewBox="0 0 144 106">
          <ellipse cx="72" cy="90" rx="52" ry="9" fill="currentColor" opacity=".12" />
          <path d="M16 54 72 82l56-28-56-28Z" fill="var(--iso-grass-top)" />
          <path d="M16 54v14l56 28V82Z" fill="var(--iso-grass-left)" />
          <path d="M72 82l56-28v14L72 96Z" fill="var(--iso-grass-right)" />
          <path d="M27 54 72 76l45-22-45-22Z" fill="var(--iso-water-left)" />
          <path d="M35 55 72 73l37-18-37-18Z" fill="var(--iso-water-top)" />
          <path d="M46 56 72 69l26-13-26-13Z" fill="var(--iso-water-right)" opacity=".28" />
          <path
            d="M44 52l18-9M69 62l21-10.5M56 59l10-5"
            fill="none"
            stroke="var(--iso-highlight)"
            strokeOpacity=".68"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M66 56c3-2 7-2 10 0-3 2-7 2-10 0Zm9.5 0 3.5-2.2v4.4Z"
            fill="var(--iso-gold-top)"
            opacity=".85"
          />
          <path d="M25 46 39 53l9-4.5-14-7Z" fill="var(--iso-wood-top)" />
          <path d="M25 46v3.5L39 56.5V53Z" fill="var(--iso-wood-left)" />
          <path d="M39 53l9-4.5V52l-9 4.5Z" fill="var(--iso-wood-right)" />
          <ellipse cx="101" cy="54" rx="5" ry="2.8" fill="var(--iso-stone-top)" />
          <ellipse cx="95" cy="58" rx="3.2" ry="1.8" fill="var(--iso-stone-left)" />
        </symbol>

        {/* 精绘星布谷地等轴测小屋 */}
        <symbol id="iso-house" viewBox="0 0 156 148">
          <ellipse cx="78" cy="132" rx="54" ry="10" fill="currentColor" opacity=".13" />
          <path d="M18 100 78 130l60-30-60-30Z" fill="var(--iso-stone-top)" />
          <path d="M18 100v10l60 30v-10Z" fill="var(--iso-stone-left)" />
          <path d="M78 130l60-30v10l-60 30Z" fill="var(--iso-stone-right)" />
          <path d="M22 100.5 78 128.5 134 100.5" fill="none" stroke="var(--iso-highlight)" strokeOpacity=".45" strokeWidth="1.4" />
          <path d="M88 108 102 115l10-5-14-7Z" fill="var(--iso-stone-top)" />
          <path d="M88 108v4l14 7v-4Z" fill="var(--iso-stone-left)" />
          <path d="M38 84v-30l40 20v30Z" fill="var(--iso-wood-left)" />
          <path d="M78 104V74l40-20v30Z" fill="var(--iso-wood-right)" />
          <path d="M38 72l40 20M78 92l40-20" stroke="var(--iso-highlight)" strokeOpacity=".16" strokeWidth="1.2" />
          <path d="M47 68l13 6.5v11.5L47 79.5Z" fill="var(--iso-wood-right)" />
          <path d="M49 70.2l9 4.5v8.2l-9-4.5Z" fill="var(--iso-gold-top)" />
          <path d="M53.5 72.4v8.2M49 74.3l9 4.5" stroke="var(--iso-wood-right)" strokeWidth="1.2" />
          <path d="M89 98.5v-17c0-3 4-5.5 7.5-7.2 3.5-1.7 7.5-1.4 7.5 1.6v15.1Z" fill="var(--iso-ink)" opacity=".72" />
          <path d="M91.5 97.2v-14.5c0-2 2.8-4 5-5.1 2.2-1.1 5-.8 5 1.2v13.4Z" fill="var(--iso-wood-left)" />
          <circle cx="99.2" cy="87.5" r="1.3" fill="var(--iso-gold-top)" />
          <ellipse cx="111" cy="76" rx="4.2" ry="5.5" fill="var(--iso-gold-top)" stroke="var(--iso-wood-left)" strokeWidth="1.5" />
          <path d="M96 42 104 38l8 4-8 4Z" fill="var(--iso-stone-top)" />
          <path d="M96 42v14l8 4V46Z" fill="var(--iso-stone-left)" />
          <path d="M104 46l8-4v14l-8 4Z" fill="var(--iso-stone-right)" />
          <path d="M28 52 78 24l50 28-50 28Z" fill="var(--iso-gold-top)" />
          <path d="M28 52v7l50 28v-7Z" fill="var(--iso-gold-left)" />
          <path d="M78 80l50-28v7l-50 28Z" fill="var(--iso-gold-right)" />
          <path
            d="M32 52 78 78 124 52"
            fill="none"
            stroke="var(--iso-highlight)"
            strokeOpacity=".6"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M52 40 78 26 104 40"
            fill="none"
            stroke="var(--iso-highlight)"
            strokeOpacity=".45"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </symbol>

        {/* 精绘花丛地砖 */}
        <symbol id="iso-flowers" viewBox="0 0 96 82">
          <ellipse cx="48" cy="69" rx="32" ry="6.5" fill="currentColor" opacity=".12" />
          <path d="M48 40 80 56 48 72 16 56Z" fill="var(--iso-grass-top)" />
          <path d="M16 56v8l32 16V72Z" fill="var(--iso-grass-left)" />
          <path d="M48 72l32-16v8L48 80Z" fill="var(--iso-grass-right)" />
          <path d="M33 53V37M48 58V34M64 53V39" stroke="var(--iso-leaf-right)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M33 47c-5-1-8-4-7-6 4 0 7 2 7 6Zm15 1c5-1 8-4 7-6-4 0-7 2-7 6Z" fill="var(--iso-leaf-top)" />
          <circle cx="33" cy="35" r="5" fill="var(--iso-bad-top)" />
          <circle cx="33" cy="35" r="2" fill="var(--iso-gold-top)" />
          <circle cx="48" cy="32" r="6" fill="var(--iso-gold-top)" />
          <circle cx="48" cy="32" r="2.3" fill="var(--iso-highlight)" />
          <circle cx="64" cy="37" r="4.8" fill="var(--iso-bad-left)" />
          <circle cx="64" cy="37" r="1.9" fill="var(--iso-gold-top)" />
        </symbol>

        {/* ===== 10 套 2:1 具象等轴测微缩徽章（64x64） ===== */}

        {/* 1. 花朵杂交：陶土花盆 + 绿叶 + 五瓣珊瑚花与金蕊 */}
        <symbol id="iso-badge-flower" viewBox="0 0 64 64">
          <ellipse cx="32" cy="56" rx="19" ry="4.5" fill="currentColor" opacity=".13" />
          <path d="M16 40 32 48l16-8-16-8Z" fill="var(--iso-wood-top)" />
          <path d="M16 40l4 12 12 6V48Z" fill="var(--iso-wood-left)" />
          <path d="M32 48v10l12-6 4-12Z" fill="var(--iso-wood-right)" />
          <path d="M21 40 32 45.5 43 40 32 34.5Z" fill="var(--iso-wood-right)" opacity=".75" />
          <path d="M32 40V23" stroke="var(--iso-leaf-right)" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M32 36c-8-1-13-5-11-9 6 0 11 3 11 9Z" fill="var(--iso-leaf-top)" />
          <path d="M32 34c8-1 13-5 11-9-6 0-11 3-11 9Z" fill="var(--iso-leaf-left)" />
          <circle cx="32" cy="14" r="5.5" fill="var(--iso-bad-top)" />
          <circle cx="24.5" cy="19" r="5.3" fill="var(--iso-bad-left)" />
          <circle cx="39.5" cy="19" r="5.3" fill="var(--iso-bad-top)" />
          <circle cx="27" cy="26" r="5" fill="var(--iso-bad-right)" />
          <circle cx="37" cy="26" r="5" fill="var(--iso-bad-left)" />
          <circle cx="32" cy="20.5" r="4.6" fill="var(--iso-gold-top)" />
          <circle cx="30.6" cy="19.2" r="1.6" fill="var(--iso-highlight)" opacity=".75" />
        </symbol>

        {/* 2. 作物堆肥：棕色田垄土块 + 舒展翠绿双芽 + 水蓝露珠 */}
        <symbol id="iso-badge-crop" viewBox="0 0 64 64">
          <ellipse cx="32" cy="56" rx="22" ry="4.8" fill="currentColor" opacity=".13" />
          <path d="M32 28 54 39 32 50 10 39Z" fill="var(--iso-wood-top)" />
          <path d="M10 39v9l22 11V50Z" fill="var(--iso-wood-left)" />
          <path d="M32 50l22-11v9L32 59Z" fill="var(--iso-wood-right)" />
          <path d="M19 39l13 6.5M26 35.5l13 6.5" stroke="var(--iso-wood-right)" strokeOpacity=".45" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M32 39V22" stroke="var(--iso-leaf-right)" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M32 28C22 27 16 20 18 14c7 1 13 6 14 14Z" fill="var(--iso-grass-top)" />
          <path d="M32 24c10-2 16-8 14-14-7 1-13 6-14 14Z" fill="var(--iso-leaf-top)" />
          <path d="M21 17c4 2 7 5 9 8" fill="none" stroke="var(--iso-highlight)" strokeOpacity=".55" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M46 16c0 3.2-2.4 5.2-4.5 5.2S37 19.2 37 16c0-2.5 2.5-5.5 4.5-7.5 2 2 4.5 5 4.5 7.5Z" fill="var(--iso-water-top)" />
          <circle cx="40.5" cy="15.5" r="1.2" fill="var(--iso-highlight)" opacity=".8" />
        </symbol>

        {/* 3. 料理食谱：暖金圆润炖锅 + 双耳手柄 + 飘升热气 */}
        <symbol id="iso-badge-cooking" viewBox="0 0 64 64">
          <ellipse cx="32" cy="56" rx="20" ry="4.5" fill="currentColor" opacity=".13" />
          <path
            d="M25 18c-1.5-2.5 1.5-4.5 0-7M32 16c-1.5-2.5 1.5-4.5 0-7M39 18c-1.5-2.5 1.5-4.5 0-7"
            fill="none"
            stroke="var(--iso-stone-top)"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path d="M13 33c-3 0-4.5 2-4.5 4.2s1.5 4.2 4.5 4.2M51 33c3 0 4.5 2 4.5 4.2s-1.5 4.2-4.5 4.2" fill="none" stroke="var(--iso-gold-right)" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M14 31h36v13c0 6.5-8 11-18 11s-18-4.5-18-11V31Z" fill="var(--iso-gold-left)" />
          <path d="M32 31h18v13c0 6.5-8 11-18 11V31Z" fill="var(--iso-gold-right)" opacity=".45" />
          <ellipse cx="32" cy="31" rx="18" ry="7.2" fill="var(--iso-gold-top)" />
          <ellipse cx="32" cy="31" rx="14" ry="5" fill="var(--iso-bad-top)" opacity=".9" />
          <circle cx="27" cy="30.5" r="2.2" fill="var(--iso-grass-top)" />
          <circle cx="35.5" cy="32" r="2" fill="var(--iso-gold-top)" />
          <path d="M19 39c2 4 6 6.5 11 7.2" fill="none" stroke="var(--iso-highlight)" strokeOpacity=".5" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M22 24c4-4 16-4 20 0" fill="none" stroke="var(--iso-gold-top)" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="32" cy="20.5" r="2.6" fill="var(--iso-wood-left)" />
        </symbol>

        {/* 4. 友邻手册：迷你等轴测暖木小屋 + 珊瑚斜顶 + 暖光小窗 */}
        <symbol id="iso-badge-neighbor" viewBox="0 0 64 64">
          <ellipse cx="32" cy="57" rx="20" ry="4.5" fill="currentColor" opacity=".13" />
          <path d="M12 45 32 55l20-10-20-10Z" fill="var(--iso-stone-top)" />
          <path d="M12 45v4l20 10v-4Z" fill="var(--iso-stone-left)" />
          <path d="M32 55l20-10v4L32 59Z" fill="var(--iso-stone-right)" />
          <path d="M18 42V29l14 7v13Z" fill="var(--iso-wood-left)" />
          <path d="M32 49V36l14-7v13Z" fill="var(--iso-wood-right)" />
          <path d="M21 34l6 3v5.5l-6-3Z" fill="var(--iso-gold-top)" />
          <path d="M36 47v-7.5l6-3V44Z" fill="var(--iso-skin-top)" />
          <path d="M13 28 32 16l19 12-19 11Z" fill="var(--iso-bad-top)" />
          <path d="M13 28v3.5L32 42.5V39Z" fill="var(--iso-bad-left)" />
          <path d="M32 39l19-11v3.5L32 42.5Z" fill="var(--iso-bad-right)" />
          <path d="M16 28 32 37.5 48 28" fill="none" stroke="var(--iso-highlight)" strokeOpacity=".5" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M46 11.5c1.6-2 4.5-.8 4.5 1.3 0 2.4-4.5 5-4.5 5s-4.5-2.6-4.5-5c0-2.1 2.9-3.3 4.5-1.3Z" fill="var(--iso-gold-top)" />
        </symbol>

        {/* 5. 生物手册：清澈菱形水波底座 + 跃动游鱼 + 气泡 */}
        <symbol id="iso-badge-creature" viewBox="0 0 64 64">
          <ellipse cx="32" cy="56" rx="21" ry="4.6" fill="currentColor" opacity=".13" />
          <path d="M32 32 54 43 32 54 10 43Z" fill="var(--iso-water-top)" />
          <path d="M10 43v6l22 11V54Z" fill="var(--iso-water-left)" />
          <path d="M32 54l22-11v6L32 60Z" fill="var(--iso-water-right)" />
          <path d="M20 43l12 6 12-6" fill="none" stroke="var(--iso-highlight)" strokeOpacity=".55" strokeWidth="1.6" strokeLinecap="round" />
          <path
            d="M17 29c5-8 18-11 27-5 2 1.4 3.5 3.2 4 4.8-3 4.2-11 7.2-20 6.2-4.8-.5-8.5-2.6-11-6Z"
            fill="var(--iso-ok-top)"
          />
          <path
            d="M27 34.8c8.5 1 16.5-1.8 21-6-.7-1.6-2-3.2-3.5-4.4-5.5 4.5-12 7.2-17.5 10.4Z"
            fill="var(--iso-ok-left)"
            opacity=".65"
          />
          <path d="M18 29 9 23.5l2.5 6.5L9 36.5Z" fill="var(--iso-ok-right)" />
          <path d="M29 21c2.5-3.2 6.5-3.8 9-1.5-2.5 1.8-5.5 2.4-9 1.5Z" fill="var(--iso-gold-top)" />
          <circle cx="40.5" cy="27.2" r="1.8" fill="var(--iso-ink)" />
          <circle cx="40" cy="26.7" r=".6" fill="var(--iso-highlight)" />
          <circle cx="48" cy="17" r="2.6" fill="var(--iso-water-top)" stroke="var(--iso-highlight)" strokeWidth="1" />
          <circle cx="52.5" cy="12" r="1.6" fill="var(--iso-water-top)" opacity=".85" />
        </symbol>

        {/* 6. 星海探索：深蓝星盘底座 + 暖金四角星海罗盘 */}
        <symbol id="iso-badge-starsea" viewBox="0 0 64 64">
          <ellipse cx="32" cy="56" rx="20" ry="4.5" fill="currentColor" opacity=".14" />
          <ellipse cx="32" cy="45" rx="21" ry="10.5" fill="var(--iso-water-right)" />
          <ellipse cx="32" cy="41.5" rx="21" ry="10.5" fill="var(--iso-accent-left)" />
          <ellipse cx="32" cy="41.5" rx="16.5" ry="7.8" fill="var(--iso-accent-right)" opacity=".65" />
          <ellipse cx="32" cy="41.5" rx="12" ry="5.5" fill="none" stroke="var(--iso-highlight)" strokeOpacity=".55" strokeWidth="1.3" strokeDasharray="3 3" />
          <path
            d="M32 8 36.2 21.5 49 26 36.2 30.5 32 44 27.8 30.5 15 26 27.8 21.5Z"
            fill="var(--iso-gold-top)"
          />
          <path d="M32 8 36.2 21.5 49 26 32 26Z" fill="var(--iso-highlight)" opacity=".35" />
          <path d="M32 26 49 26 36.2 30.5 32 44Z" fill="var(--iso-gold-right)" opacity=".45" />
          <circle cx="32" cy="26" r="3.4" fill="var(--iso-highlight)" />
          <circle cx="15" cy="16" r="2" fill="var(--iso-gold-top)" />
          <circle cx="50" cy="15" r="1.6" fill="var(--iso-highlight)" opacity=".9" />
          <circle cx="52" cy="34" r="1.4" fill="var(--iso-gold-top)" opacity=".85" />
        </symbol>

        {/* 7. 垂钓统计：浪花菱形台 + 红白浮标 + 跃起金鱼 */}
        <symbol id="iso-badge-fishing" viewBox="0 0 64 64">
          <ellipse cx="32" cy="56" rx="21" ry="4.6" fill="currentColor" opacity=".13" />
          <path d="M32 31 54 42 32 53 10 42Z" fill="var(--iso-water-top)" />
          <path d="M10 42v6l22 11V53Z" fill="var(--iso-water-left)" />
          <path d="M32 53l22-11v6L32 59Z" fill="var(--iso-water-right)" />
          <ellipse cx="34" cy="42" rx="10" ry="4.5" fill="none" stroke="var(--iso-highlight)" strokeOpacity=".65" strokeWidth="1.5" />
          <path d="M16 14Q27 16 34 26" fill="none" stroke="var(--iso-stone-top)" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="34" y1="22" x2="34" y2="41" stroke="var(--iso-wood-left)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M27.5 34a6.5 6.5 0 0 1 13 0Z" fill="var(--iso-bad-top)" />
          <path d="M27.5 34a6.5 6.5 0 0 0 13 0Z" fill="var(--iso-highlight)" />
          <circle cx="32" cy="31.5" r="1.4" fill="var(--iso-highlight)" opacity=".75" />
          <path d="M44 21c3.5-2.5 7.5-1.5 9.5 1.5-2.5 2.5-6.5 3-9.5 1.5l-3 1.8.8-3.3-.8-3.3Z" fill="var(--iso-gold-top)" />
        </symbol>

        {/* 8. 常驻辅助：等轴测晶石核心 */}
        <symbol id="iso-badge-assist" viewBox="0 0 64 64">
          <ellipse cx="32" cy="56" rx="19" ry="4.4" fill="currentColor" opacity=".13" />
          <path d="M32 36 50 45 32 54 14 45Z" fill="var(--iso-top, var(--iso-gold-top))" opacity=".42" />
          <path d="M14 45v5l18 9v-5Z" fill="var(--iso-left, var(--iso-gold-left))" opacity=".5" />
          <path d="M32 54l18-9v5l-18 9Z" fill="var(--iso-right, var(--iso-gold-right))" opacity=".5" />
          <path d="M32 10 46 27 32 35 18 27Z" fill="var(--iso-top, var(--iso-gold-top))" />
          <path d="M18 27 32 35v13L18 35Z" fill="var(--iso-left, var(--iso-gold-left))" />
          <path d="M32 35 46 27v8L32 48Z" fill="var(--iso-right, var(--iso-gold-right))" />
          <path d="M32 10v25M18 27l14 8 14-8" fill="none" stroke="var(--iso-highlight)" strokeOpacity=".65" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M51 14l1.5 3.5L56 19l-3.5 1.5L51 24l-1.5-3.5L46 19l3.5-1.5Z" fill="var(--iso-accent-top)" />
          <circle cx="14" cy="18" r="2" fill="var(--iso-accent-left)" opacity=".8" />
        </symbol>

        {/* 9. 品牌迷你浮空小岛 */}
        <symbol id="iso-badge-island" viewBox="0 0 64 64">
          <ellipse cx="32" cy="57" rx="19" ry="4.2" fill="currentColor" opacity=".12" />
          <path d="M32 28 54 39 32 50 10 39Z" fill="var(--iso-grass-top)" />
          <path d="M10 39v5l22 11v-5Z" fill="var(--iso-grass-left)" />
          <path d="M32 50l22-11v5L32 55Z" fill="var(--iso-grass-right)" />
          <path d="M14 45l18 9v4l-14-7Z" fill="var(--iso-wood-left)" />
          <path d="M32 54l18-9-4 6-14 7Z" fill="var(--iso-wood-right)" />
          <rect x="19.5" y="29" width="3" height="9" rx="1" fill="var(--iso-wood-left)" />
          <circle cx="21" cy="26" r="6.2" fill="var(--iso-leaf-top)" />
          <path d="M29 36v-8l9 4.5v8Z" fill="var(--iso-wood-left)" />
          <path d="M38 40.5v-8l9-4.5v8Z" fill="var(--iso-wood-right)" />
          <path d="M27 28 38 21l11 7-11 6.5Z" fill="var(--iso-gold-top)" />
          <path d="M38 21v-8l8 3.2-8 3" fill="var(--iso-accent-left)" stroke="var(--iso-accent-right)" strokeWidth="1" strokeLinejoin="round" />
        </symbol>

        {/* 10. 等轴测记事木板 */}
        <symbol id="iso-badge-scroll" viewBox="0 0 64 64">
          <ellipse cx="32" cy="56" rx="19" ry="4.4" fill="currentColor" opacity=".12" />
          <path d="M32 14 52 24 32 34 12 24Z" fill="var(--iso-wood-top)" />
          <path d="M12 24v22l20 10V34Z" fill="var(--iso-wood-left)" />
          <path d="M32 34l20-10v22L32 56Z" fill="var(--iso-wood-right)" />
          <path d="M18 24 32 31l14-7-14-7Z" fill="var(--iso-highlight)" opacity=".85" />
          <path d="M23 23.5l9 4.5M27 21.5l9 4.5" stroke="var(--iso-wood-right)" strokeOpacity=".55" strokeWidth="1.5" strokeLinecap="round" />
        </symbol>
      </defs>
    </svg>
  );
}
