/**
 * 状态形状、具象等轴测工作台徽章、主题空状态和弹窗头部。
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */
import type { ReactNode } from 'react';

import { IsoEmblem, type IsoEmblemKind } from './IsoCube';
import { IsoSvg } from './IsoSvg';
import type { IsoMaterial, IsoSceneState } from '@/utils/iso';
import { sceneStateLabel } from '@/utils/iso';

export type IsoTaskState = 'idle' | 'pending' | 'running' | 'succeeded' | 'failed';

export type IsoBadgeKind = 'flower' | 'crop' | 'cooking' | 'neighbor' | 'creature' | 'starsea';

const MATERIAL_DEFAULT_EMBLEM: Record<IsoMaterial, IsoEmblemKind> = {
  grass: 'island',
  leaf: 'crop',
  water: 'starsea',
  wood: 'neighbor',
  stone: 'island',
  gold: 'cooking',
  skin: 'neighbor',
  ok: 'crop',
  bad: 'flower',
};

const EMPTY_SYMBOL_BY_MATERIAL: Record<IsoMaterial, { href: string; viewBox: string }> = {
  grass: { href: '#iso-tree', viewBox: '0 0 100 116' },
  leaf: { href: '#iso-badge-crop', viewBox: '0 0 64 64' },
  water: { href: '#iso-pond', viewBox: '0 0 144 106' },
  wood: { href: '#iso-badge-scroll', viewBox: '0 0 64 64' },
  stone: { href: '#iso-badge-island', viewBox: '0 0 64 64' },
  gold: { href: '#iso-badge-assist', viewBox: '0 0 64 64' },
  skin: { href: '#iso-badge-neighbor', viewBox: '0 0 64 64' },
  ok: { href: '#iso-flowers', viewBox: '0 0 96 82' },
  bad: { href: '#iso-flowers', viewBox: '0 0 96 82' },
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

/** 六个工作台入口的具象等轴测微缩徽章。 */
export function IsoBadge({
  kind,
  size = 30,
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
        <IsoEmblem kind={kind} size={size} />
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2" title={label}>
      <IsoEmblem kind={kind} size={size} className="shrink-0" />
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
  emblem?: IsoEmblemKind;
  className?: string;
}

/**
 * 统一空状态。插画根据语义自动选择对应的等轴测微缩景物。
 */
export function IsoEmptyState({
  title,
  detail,
  action,
  material = 'grass',
  emblem,
  className,
}: IsoEmptyStateProps) {
  const art = EMPTY_SYMBOL_BY_MATERIAL[material];
  return (
    <div className={`iso-empty${className ? ` ${className}` : ''}`}>
      <div className="iso-empty__art flex items-center justify-center" aria-hidden="true">
        {emblem ? (
          <IsoEmblem kind={emblem} size={52} />
        ) : (
          <IsoSvg
            viewBox={art.viewBox}
            className="h-full w-full"
            style={{ color: 'var(--iso-ink)' }}
          >
            <use href={art.href} />
          </IsoSvg>
        )}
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
  /** 显式指定等轴测具象徽章；缺省时按 material 自动映射。 */
  emblem?: IsoEmblemKind;
  actions?: ReactNode;
  className?: string;
}

/** 对话框标题栏:具象微缩徽章 + 标题 + 调用方动作,不负责关闭逻辑。 */
export function IsoDialogHeader({
  title,
  subtitle,
  titleId,
  material = 'grass',
  emblem,
  actions,
  className,
}: IsoDialogHeaderProps) {
  const resolvedEmblem = emblem ?? MATERIAL_DEFAULT_EMBLEM[material];
  return (
    <div className={`iso-dialog-header${className ? ` ${className}` : ''}`}>
      <IsoEmblem kind={resolvedEmblem} size={34} className="shrink-0" />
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
