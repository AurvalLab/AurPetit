/**
 * 柔和双色胶囊图标容器与语义任务图标解析（优先使用《星布谷地》光栅 PNG）。
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */
import clsx from 'clsx';
import type { LucideIcon } from 'lucide-react';
import {
  Anchor,
  BookOpen,
  CalendarCheck,
  ChefHat,
  Compass,
  Fish,
  Footprints,
  Gamepad2,
  Gift,
  Mail,
  Power,
  Repeat,
  Sparkles,
  Sprout,
  Store,
  Sun,
  Terminal,
  Ticket,
  Waves,
} from 'lucide-react';

import { TASK_ICON_SRC } from './iconAssets';

export type UiBadgeTone =
  | 'accent'
  | 'sky'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'violet'
  | 'indigo'
  | 'teal'
  | 'slate'
  | 'orange';

export type UiBadgeSize = 'xs' | 'sm' | 'md' | 'lg';

const SIZE_CLASSES: Record<UiBadgeSize, { box: string; icon: string; img: string }> = {
  xs: { box: 'h-6 w-6 rounded-lg', icon: 'h-3.5 w-3.5', img: 'h-5 w-5' },
  sm: { box: 'h-7 w-7 rounded-lg', icon: 'h-4 w-4', img: 'h-6 w-6' },
  md: { box: 'h-8 w-8 rounded-xl', icon: 'h-4 w-4', img: 'h-7 w-7' },
  lg: { box: 'h-9 w-9 rounded-xl', icon: 'h-[18px] w-[18px]', img: 'h-8 w-8' },
};

export interface UiIconBadgeProps {
  /** 优先使用的光栅透明 PNG 资源；传入时替代 Lucide 矢量图标渲染。 */
  src?: string;
  icon?: LucideIcon;
  tone?: UiBadgeTone;
  size?: UiBadgeSize;
  /** 在强调色高亮按钮（如设置选中项、聚合站激活频道）内部启用浅白透底样式。 */
  active?: boolean;
  className?: string;
}

/** 柔和双色圆角胶囊图标容器（装饰用途，语义由外层按钮或标题文本提供）。 */
export function UiIconBadge({
  src,
  icon: Icon,
  tone = 'accent',
  size = 'md',
  active = false,
  className,
}: UiIconBadgeProps) {
  const s = SIZE_CLASSES[size];
  const raster = Boolean(src);
  return (
    <span
      className={clsx('ui-icon-badge', raster && 'ui-icon-badge--raster', s.box, className)}
      data-tone={tone}
      data-active={active ? 'true' : undefined}
      aria-hidden="true"
    >
      {src ? (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className={clsx(s.img, 'select-none object-contain')}
        />
      ) : Icon ? (
        <Icon className={s.icon} strokeWidth={2} aria-hidden="true" />
      ) : null}
    </span>
  );
}

export interface TaskIconSpec {
  icon: LucideIcon;
  src: string;
  tone: UiBadgeTone;
  key: string;
}

/** 根据任务名称与分组解析语义图标、光栅资源和柔和色调，不依赖运行时 store 或 DOM。 */
export function resolveTaskIconSpec(taskName?: string, group?: string): TaskIconSpec {
  const name = (taskName ?? '').trim().toLowerCase();
  const grp = (group ?? '').trim().toLowerCase();

  if (grp === 'developer' || name.includes('test') || name.includes('inspect')) {
    return { icon: Terminal, src: TASK_ICON_SRC.developer, tone: 'slate', key: 'developer' };
  }
  if (name.includes('coastal') || name.includes('海岸')) {
    return { icon: Waves, src: TASK_ICON_SRC.fishing_coastal, tone: 'sky', key: 'fishing_coastal' };
  }
  if (name.includes('bazaar_bridge') || name.includes('绕桥')) {
    return { icon: Anchor, src: TASK_ICON_SRC.fishing_bazaar, tone: 'sky', key: 'fishing_bazaar' };
  }
  if (name.includes('fishing') || name.includes('钓鱼')) {
    return { icon: Fish, src: TASK_ICON_SRC.fishing, tone: 'sky', key: 'fishing' };
  }
  if (name.includes('cook') || name.includes('料理')) {
    return { icon: ChefHat, src: TASK_ICON_SRC.cooking, tone: 'amber', key: 'cooking' };
  }
  if (name.includes('mail') || name.includes('飞件')) {
    return { icon: Mail, src: TASK_ICON_SRC.mail, tone: 'indigo', key: 'mail' };
  }
  if (name.includes('event') || name.includes('签到') || name.includes('活动')) {
    return { icon: Gift, src: TASK_ICON_SRC.events, tone: 'rose', key: 'events' };
  }
  if (name.includes('footprint') || name.includes('足迹')) {
    return { icon: Footprints, src: TASK_ICON_SRC.footprints, tone: 'emerald', key: 'footprints' };
  }
  if (name.includes('encyclopedia') || name.includes('万象') || name.includes('收藏')) {
    return { icon: BookOpen, src: TASK_ICON_SRC.encyclopedia, tone: 'violet', key: 'encyclopedia' };
  }
  if (name.includes('bazaar') || name.includes('街市')) {
    return { icon: Store, src: TASK_ICON_SRC.bazaar, tone: 'amber', key: 'bazaar' };
  }
  if (name.includes('crop') || name.includes('菜市')) {
    return { icon: Sprout, src: TASK_ICON_SRC.crop_market, tone: 'emerald', key: 'crop_market' };
  }
  if (name.includes('navigate') || name.includes('导航')) {
    return { icon: Compass, src: TASK_ICON_SRC.navigate, tone: 'teal', key: 'navigate' };
  }
  if (name.includes('redeem') || name.includes('兑换')) {
    return { icon: Ticket, src: TASK_ICON_SRC.redeem, tone: 'rose', key: 'redeem' };
  }
  if (name.includes('close_game') || name.includes('关闭游戏')) {
    return { icon: Power, src: TASK_ICON_SRC.close_game, tone: 'rose', key: 'close_game' };
  }
  if (name.includes('start_game') || name.includes('启动游戏') || grp === 'game_control') {
    return { icon: Gamepad2, src: TASK_ICON_SRC.game_control, tone: 'amber', key: 'game_control' };
  }
  if (name.includes('daily_routine') || grp === 'daily') {
    return { icon: Sun, src: TASK_ICON_SRC.daily, tone: 'amber', key: 'daily' };
  }
  if (grp === 'periodic') {
    return { icon: Repeat, src: TASK_ICON_SRC.periodic, tone: 'teal', key: 'periodic' };
  }
  if (grp === 'routine') {
    return { icon: CalendarCheck, src: TASK_ICON_SRC.routine, tone: 'indigo', key: 'routine' };
  }
  return { icon: Sparkles, src: TASK_ICON_SRC.default, tone: 'accent', key: 'default' };
}

export function TaskIconBadge({
  taskName,
  group,
  size = 'md',
  className,
}: {
  taskName?: string;
  group?: string;
  size?: UiBadgeSize;
  className?: string;
}) {
  const spec = resolveTaskIconSpec(taskName, group);
  return <UiIconBadge src={spec.src} icon={spec.icon} tone={spec.tone} size={size} className={className} />;
}
