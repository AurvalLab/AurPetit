/**
 * 柔和双色胶囊图标系统与任务语义图标映射。
 * 用于替代任务卡、工具栏、设置导航、聚合站频道等高频区域的纯色方块。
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

const SIZE_CLASSES: Record<UiBadgeSize, { box: string; icon: string }> = {
  xs: { box: 'h-6 w-6 rounded-lg', icon: 'h-3.5 w-3.5' },
  sm: { box: 'h-7 w-7 rounded-lg', icon: 'h-4 w-4' },
  md: { box: 'h-8 w-8 rounded-xl', icon: 'h-4 w-4' },
  lg: { box: 'h-9 w-9 rounded-xl', icon: 'h-[18px] w-[18px]' },
};

export interface UiIconBadgeProps {
  icon: LucideIcon;
  tone?: UiBadgeTone;
  size?: UiBadgeSize;
  /** 在强调色高亮按钮（如设置选中项、聚合站激活频道）内部启用浅白透底样式。 */
  active?: boolean;
  className?: string;
}

/** 柔和双色圆角胶囊图标容器（装饰用途，语义由外层按钮或标题文本提供）。 */
export function UiIconBadge({
  icon: Icon,
  tone = 'accent',
  size = 'md',
  active = false,
  className,
}: UiIconBadgeProps) {
  const s = SIZE_CLASSES[size];
  return (
    <span
      className={clsx('ui-icon-badge', s.box, className)}
      data-tone={tone}
      data-active={active ? 'true' : undefined}
      aria-hidden="true"
    >
      <Icon className={s.icon} strokeWidth={2} aria-hidden="true" />
    </span>
  );
}

export interface TaskIconSpec {
  icon: LucideIcon;
  tone: UiBadgeTone;
  key: string;
}

/** 根据任务名称与分组解析语义图标和柔和色调，不依赖运行时 store 或 DOM。 */
export function resolveTaskIconSpec(taskName?: string, group?: string): TaskIconSpec {
  const name = (taskName ?? '').trim().toLowerCase();
  const grp = (group ?? '').trim().toLowerCase();

  if (grp === 'developer' || name.includes('test') || name.includes('inspect')) {
    return { icon: Terminal, tone: 'slate', key: 'developer' };
  }
  if (name.includes('coastal') || name.includes('海岸')) {
    return { icon: Waves, tone: 'sky', key: 'fishing_coastal' };
  }
  if (name.includes('bazaar_bridge') || name.includes('绕桥')) {
    return { icon: Anchor, tone: 'sky', key: 'fishing_bazaar' };
  }
  if (name.includes('fishing') || name.includes('钓鱼')) {
    return { icon: Fish, tone: 'sky', key: 'fishing' };
  }
  if (name.includes('cook') || name.includes('料理')) {
    return { icon: ChefHat, tone: 'amber', key: 'cooking' };
  }
  if (name.includes('mail') || name.includes('飞件')) {
    return { icon: Mail, tone: 'indigo', key: 'mail' };
  }
  if (name.includes('event') || name.includes('签到') || name.includes('活动')) {
    return { icon: Gift, tone: 'rose', key: 'events' };
  }
  if (name.includes('footprint') || name.includes('足迹')) {
    return { icon: Footprints, tone: 'emerald', key: 'footprints' };
  }
  if (name.includes('encyclopedia') || name.includes('万象') || name.includes('收藏')) {
    return { icon: BookOpen, tone: 'violet', key: 'encyclopedia' };
  }
  if (name.includes('bazaar') || name.includes('街市')) {
    return { icon: Store, tone: 'amber', key: 'bazaar' };
  }
  if (name.includes('crop') || name.includes('菜市')) {
    return { icon: Sprout, tone: 'emerald', key: 'crop_market' };
  }
  if (name.includes('navigate') || name.includes('导航')) {
    return { icon: Compass, tone: 'teal', key: 'navigate' };
  }
  if (name.includes('redeem') || name.includes('兑换')) {
    return { icon: Ticket, tone: 'rose', key: 'redeem' };
  }
  if (name.includes('close_game') || name.includes('关闭游戏')) {
    return { icon: Power, tone: 'rose', key: 'close_game' };
  }
  if (name.includes('start_game') || name.includes('启动游戏') || grp === 'game_control') {
    return { icon: Gamepad2, tone: 'amber', key: 'game_control' };
  }
  if (name.includes('daily_routine') || grp === 'daily') {
    return { icon: Sun, tone: 'amber', key: 'daily' };
  }
  if (grp === 'periodic') {
    return { icon: Repeat, tone: 'teal', key: 'periodic' };
  }
  if (grp === 'routine') {
    return { icon: CalendarCheck, tone: 'indigo', key: 'routine' };
  }
  return { icon: Sparkles, tone: 'accent', key: 'default' };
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
  return <UiIconBadge icon={spec.icon} tone={spec.tone} size={size} className={className} />;
}
