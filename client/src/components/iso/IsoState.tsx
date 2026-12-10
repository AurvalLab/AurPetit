/**
 * 状态形状、工作台徽章、空状态和弹窗头部。
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */
import type { ReactNode } from 'react';

import { IsoCube } from './IsoCube';
import type { IsoMaterial, IsoSceneState } from '@/utils/iso';
import { sceneStateLabel } from '@/utils/iso';

export type IsoTaskState = 'idle' | 'pending' | 'running' | 'succeeded' | 'failed';

export type IsoBadgeKind = 'flower' | 'crop' | 'cooking' | 'neighbor' | 'creature' | 'starsea';

const BADGE_MATERIAL: Record<IsoBadgeKind, IsoMaterial> = {
  flower: 'bad',
  crop: 'leaf',
  cooking: 'gold',
  neighbor: 'wood',
  creature: 'water',
  starsea: 'water',
};

/** 任务状态:形状 + 文字,颜色只做增强。 */
export function IsoStateMark({ state, label }: { state: IsoTaskState; label?: string }) {
  const text = label ?? {
    idle: '待命',
    pending: '等待',
    running: '运行中',
    succeeded: '已完成',
    failed: '失败',
  }[state];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
      <span className="iso-state-shape" data-state={state} aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}

/** 六个工作台入口的等距徽章。 */
export function IsoBadge({
  kind,
  size = 28,
  label,
  hideLabel = false,
}: {
  kind: IsoBadgeKind;
  size?: number;
  label: string;
  hideLabel?: boolean;
}) {
  if (hideLabel) {
    return (
      <span className="inline-flex items-center justify-center" title={label}>
        <IsoCube material={BADGE_MATERIAL[kind]} size={size} />
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2" title={label}>
      <IsoCube material={BADGE_MATERIAL[kind]} size={size} />
      <span className="truncate text-xs text-text-secondary">{label}</span>
    </span>
  );
}

/** 场景状态和任务状态之间的文字映射。 */
export function isoSceneStateText(state: IsoSceneState): string {
  return sceneStateLabel(state);
}

export interface IsoEmptyStateProps {
  title: string;
  detail?: string;
  /** 保留调用方原本的操作按钮,例如导入配置。 */
  action?: ReactNode;
  material?: IsoMaterial;
  className?: string;
}

/**
 * 统一空状态。插画是装饰,文字和操作由调用方提供。
 */
export function IsoEmptyState({
  title,
  detail,
  action,
  material = 'grass',
  className,
}: IsoEmptyStateProps) {
  return (
    <div className={`iso-empty${className ? ` ${className}` : ''}`}>
      <div className="iso-empty__art" aria-hidden="true">
        <IsoCube material={material} size={46} />
      </div>
      <p className="iso-empty__title">{title}</p>
      {detail && <p className="iso-empty__detail">{detail}</p>}
      {action}
    </div>
  );
}

export interface IsoDialogHeaderProps {
  title: string;
  subtitle?: string;
  titleId?: string;
  material?: IsoMaterial;
  actions?: ReactNode;
  className?: string;
}

/** 对话框标题栏:徽章 + 标题 + 调用方动作,不负责关闭逻辑。 */
export function IsoDialogHeader({
  title,
  subtitle,
  titleId,
  material = 'grass',
  actions,
  className,
}: IsoDialogHeaderProps) {
  return (
    <div className={`iso-dialog-header${className ? ` ${className}` : ''}`}>
      <IsoCube material={material} size={30} className="shrink-0" />
      <div className="min-w-[11rem] flex-1">
        <h2 id={titleId} className="iso-dialog-header__title">
          {title}
        </h2>
        {subtitle && <p className="mt-0.5 truncate text-xs text-text-secondary">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}
