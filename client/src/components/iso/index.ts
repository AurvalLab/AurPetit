/**
 * AurPetit 等距插画与柔和双色胶囊图标组件统一出口。
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */
export { IsoSvg, IsoSprites } from './IsoSvg';
export type { IsoSvgProps } from './IsoSvg';

export { IsoCube, IsoEmblem, IsoScene, materialVars } from './IsoCube';
export type { IsoCubeProps, IsoEmblemKind, IsoEmblemProps, IsoSceneProps } from './IsoCube';

export {
  IsoBadge,
  IsoDialogHeader,
  IsoEmptyState,
  IsoStateMark,
  isoSceneStateText,
} from './IsoState';
export type {
  IsoBadgeKind,
  IsoDialogHeaderProps,
  IsoEmptyStateProps,
  IsoTaskState,
} from './IsoState';

export { UiIconBadge, TaskIconBadge, resolveTaskIconSpec } from './UiIconBadge';
export type { UiBadgeSize, UiBadgeTone, UiIconBadgeProps, TaskIconSpec } from './UiIconBadge';

export {
  EMBLEM_ICON_SRC,
  SCENE_ISLAND_SRC,
  EMPTY_ART_SRC,
  ISO_CUBE_SRC,
  TASK_ICON_SRC,
  CHANNEL_ICON_SRC,
  SETTINGS_TOC_ICON_SRC,
  NAV_ICON_SRC,
} from './iconAssets';
