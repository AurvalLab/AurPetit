/**
 * 《星布谷地》风格光栅图标资源映射（10 套等轴测徽章 + 小岛场景 + 任务/导航图标）。
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 */
import type { IsoMaterial } from '@/utils/iso';

import emblemAssist from '@/assets/icons/emblem-assist.png';
import emblemCooking from '@/assets/icons/emblem-cooking.png';
import emblemCreature from '@/assets/icons/emblem-creature.png';
import emblemCrop from '@/assets/icons/emblem-crop.png';
import emblemFishing from '@/assets/icons/emblem-fishing.png';
import emblemFlower from '@/assets/icons/emblem-flower.png';
import emblemIsland from '@/assets/icons/emblem-island.png';
import emblemNeighbor from '@/assets/icons/emblem-neighbor.png';
import emblemScroll from '@/assets/icons/emblem-scroll.png';
import emblemStarsea from '@/assets/icons/emblem-starsea.png';

import sceneCube from '@/assets/icons/scene-cube.png';
import sceneFlowers from '@/assets/icons/scene-flowers.png';
import sceneIsland from '@/assets/icons/scene-island.png';
import scenePond from '@/assets/icons/scene-pond.png';
import sceneTree from '@/assets/icons/scene-tree.png';

import taskBazaar from '@/assets/icons/task-bazaar.png';
import taskCloseGame from '@/assets/icons/task-close-game.png';
import taskDaily from '@/assets/icons/task-daily.png';
import taskDeveloper from '@/assets/icons/task-developer.png';
import taskEncyclopedia from '@/assets/icons/task-encyclopedia.png';
import taskEvents from '@/assets/icons/task-events.png';
import taskFishingBazaar from '@/assets/icons/task-fishing-bazaar.png';
import taskFishingCoastal from '@/assets/icons/task-fishing-coastal.png';
import taskFootprints from '@/assets/icons/task-footprints.png';
import taskMail from '@/assets/icons/task-mail.png';
import taskPeriodic from '@/assets/icons/task-periodic.png';
import taskRedeem from '@/assets/icons/task-redeem.png';
import taskRoutine from '@/assets/icons/task-routine.png';
import taskStartGame from '@/assets/icons/task-start-game.png';

import navAi from '@/assets/icons/nav-ai.png';
import navBell from '@/assets/icons/nav-bell.png';
import navDebug from '@/assets/icons/nav-debug.png';
import navKeyboard from '@/assets/icons/nav-keyboard.png';
import navPalette from '@/assets/icons/nav-palette.png';
import navParcel from '@/assets/icons/nav-parcel.png';
import navSettings from '@/assets/icons/nav-settings.png';
import navUpdate from '@/assets/icons/nav-update.png';
import navVegetable from '@/assets/icons/nav-vegetable.png';
import navWanted from '@/assets/icons/nav-wanted.png';
import navWeb from '@/assets/icons/nav-web.png';

export type EmblemAssetKey =
  | 'flower'
  | 'crop'
  | 'cooking'
  | 'neighbor'
  | 'creature'
  | 'starsea'
  | 'fishing'
  | 'assist'
  | 'island'
  | 'scroll';

export const EMBLEM_ICON_SRC: Record<EmblemAssetKey, string> = {
  flower: emblemFlower,
  crop: emblemCrop,
  cooking: emblemCooking,
  neighbor: emblemNeighbor,
  creature: emblemCreature,
  starsea: emblemStarsea,
  fishing: emblemFishing,
  assist: emblemAssist,
  island: emblemIsland,
  scroll: emblemScroll,
};

export const SCENE_ISLAND_SRC: string = sceneIsland;
export const ISO_CUBE_SRC: string = sceneCube;

export const EMPTY_ART_SRC: Record<IsoMaterial, string> = {
  grass: sceneTree,
  leaf: emblemCrop,
  water: scenePond,
  wood: emblemScroll,
  stone: emblemIsland,
  gold: emblemAssist,
  skin: emblemNeighbor,
  ok: sceneFlowers,
  bad: sceneFlowers,
};

export const TASK_ICON_SRC: Record<string, string> = {
  fishing_coastal: taskFishingCoastal,
  fishing_bazaar: taskFishingBazaar,
  fishing: emblemFishing,
  cooking: emblemCooking,
  mail: taskMail,
  events: taskEvents,
  footprints: taskFootprints,
  encyclopedia: taskEncyclopedia,
  bazaar: taskBazaar,
  crop_market: navVegetable,
  navigate: emblemStarsea,
  redeem: taskRedeem,
  close_game: taskCloseGame,
  game_control: taskStartGame,
  daily: taskDaily,
  periodic: taskPeriodic,
  routine: taskRoutine,
  developer: taskDeveloper,
  default: emblemAssist,
};

export const CHANNEL_ICON_SRC: Record<
  'shop' | 'consignment' | 'wanted' | 'vegetable_price' | 'featured_flower',
  string
> = {
  shop: taskBazaar,
  consignment: navParcel,
  wanted: navWanted,
  vegetable_price: navVegetable,
  featured_flower: emblemFlower,
};

export const SETTINGS_TOC_ICON_SRC: Record<string, string> = {
  appearance: navPalette,
  'task-settings': taskRoutine,
  general: navSettings,
  notification: navBell,
  hotkeys: navKeyboard,
  'ai-assistant': navAi,
  webserver: navWeb,
  update: navUpdate,
  debug: navDebug,
  about: emblemIsland,
};

export const NAV_ICON_SRC = {
  vegetable: navVegetable,
  parcel: navParcel,
  wanted: navWanted,
  palette: navPalette,
  settings: navSettings,
  bell: navBell,
  keyboard: navKeyboard,
  ai: navAi,
  web: navWeb,
  update: navUpdate,
  debug: navDebug,
} as const;
