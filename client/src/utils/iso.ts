/**
 * AurPetit 等距插画投影与状态映射。
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * 纯函数,不依赖 DOM、store 或网络,方便在 Node 环境测试。
 */

export type IsoMaterial =
  | 'grass'
  | 'leaf'
  | 'water'
  | 'wood'
  | 'stone'
  | 'gold'
  | 'skin'
  | 'ok'
  | 'bad';

export type IsoSceneState = 'idle' | 'connecting' | 'running' | 'success' | 'failed';

export type IsoTaskRunStatus = 'idle' | 'pending' | 'running' | 'succeeded' | 'failed';

export type IsoConnectionStatus =
  | 'Disconnected'
  | 'Connecting'
  | 'Connected'
  | { Failed: string };

export interface IsoPoint {
  x: number;
  y: number;
}

/** 2:1 等距网格的逻辑单位。 */
export const ISO_TILE_WIDTH = 64;
export const ISO_TILE_HEIGHT = 32;
/** 一个世界单位在屏幕上的垂直投影长度,对应 64 × 32 网格。 */
export const ISO_Z_UNIT = 39.19;
export const ISO_GROUND_SLOPE = ISO_TILE_HEIGHT / ISO_TILE_WIDTH;

const GROUP_MATERIAL: Record<string, IsoMaterial> = {
  routine: 'stone',
  game_control: 'gold',
  periodic: 'leaf',
  daily: 'grass',
  developer: 'stone',
};

function finiteOrZero(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

/**
 * 把世界网格坐标投影到屏幕坐标。
 * u 轴向右下,v 轴向左下,z 轴向上。
 */
export function projectToScreen(u: number, v: number, z = 0): IsoPoint {
  const x = finiteOrZero(u);
  const y = finiteOrZero(v);
  const height = finiteOrZero(z);
  return {
    x: (x - y) * (ISO_TILE_WIDTH / 2),
    y: (x + y) * (ISO_TILE_HEIGHT / 2) - height * ISO_Z_UNIT,
  };
}

/**
 * 画家算法排序键:值越小越先绘制。
 * z 不参与地面遮挡顺序,只用于同一格内抬高物体。
 */
export function depthKey(u: number, v: number): number {
  return finiteOrZero(u) + finiteOrZero(v);
}

/** 任务分组到插画材质的映射,不做网络或配置读取。 */
export function materialForGroup(groupName: string | null | undefined): IsoMaterial {
  if (!groupName) return 'stone';
  return GROUP_MATERIAL[groupName] ?? 'stone';
}

export function isIsoMaterial(value: string): value is IsoMaterial {
  return [
    'grass',
    'leaf',
    'water',
    'wood',
    'stone',
    'gold',
    'skin',
    'ok',
    'bad',
  ].includes(value);
}

export interface SceneStateInput {
  isRunning: boolean;
  connection: IsoConnectionStatus;
  taskStates: readonly IsoTaskRunStatus[];
}

/**
 * 从现有运行状态派生插画状态。
 * 优先级刻意固定,避免多个信号同时出现时场景来回跳。
 */
export function sceneStateFrom({
  isRunning,
  connection,
  taskStates,
}: SceneStateInput): IsoSceneState {
  if (isRunning || taskStates.some((status) => status === 'running')) return 'running';
  if (taskStates.some((status) => status === 'failed')) return 'failed';

  const nonIdle = taskStates.filter((status) => status !== 'idle');
  if (nonIdle.length > 0 && nonIdle.every((status) => status === 'succeeded')) return 'success';

  if (connection === 'Connecting') return 'connecting';
  return 'idle';
}

/** 只在开发环境、并且 URL 带 `?iso-preview` 时启用开发预览。 */
export function isIsoPreviewRequested(): boolean {
  if (!import.meta.env.DEV) return false;
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).has('iso-preview');
}

/** 用于给插画状态配文字,防止只用颜色表达。 */
export function sceneStateLabel(state: IsoSceneState): string {
  switch (state) {
    case 'connecting':
      return '连接中';
    case 'running':
      return '运行中';
    case 'success':
      return '已完成';
    case 'failed':
      return '失败';
    default:
      return '待命';
  }
}
