import data from '@/data/handbook/creatures.json';
import { normalizeFishLookupName } from './fishRarity';
import { matchesHandbookQuery, matchesProgress, type HandbookNames } from './handbook';

export type CreatureKind = 'fish' | 'shore' | 'insect';
export type CreatureArea = 'hexia' | 'tafa' | 'starsea';

export interface Creature {
  id: string;
  kind: CreatureKind;
  names: HandbookNames;
  description: HandbookNames;
  highlights: string[];
  sources: string[];
  habitat: string;
  where: string;
  time: string;
  weather: string;
  seasons: string[];
  rank: number;
  price: number | null;
  size: number[] | null;
  set: string | null;
  regions: string[];
}

export const creatures: readonly Creature[] = data.creatures as readonly Creature[];
export const creatureById = new Map(creatures.map((item) => [item.id, item]));
export const creatureSets = new Map(data.sets.map((set) => [set.id, set]));
export const creatureKinds: readonly CreatureKind[] = ['fish', 'shore', 'insect'];
export const creatureAreas: readonly CreatureArea[] = ['hexia', 'tafa', 'starsea'];

export function creatureInArea(creature: Creature, area: CreatureArea) {
  if (area === 'starsea') return creature.where.startsWith('starsea') || creature.regions.length > 0;
  return creature.where === 'home' || creature.where === area;
}

/**
 * 钓鱼统计里的鱼名 -> 生物手册鱼类条目 id。
 *
 * 统计账本记录的是 OCR 识别出的鱼名（可能有繁简/形近字变体），先按品质目录的
 * `normalizeFishLookupName` 归一，再对齐手册里 `kind === 'fish'` 条目的中文名。
 */
const fishCreatureIdByCanonicalName = new Map<string, string>();
for (const creature of creatures) {
  if (creature.kind !== 'fish') continue;
  const canonical = normalizeFishLookupName(creature.names['zh-CN']);
  if (canonical) fishCreatureIdByCanonicalName.set(canonical, creature.id);
}

/** 查找统计鱼名对应的生物手册条目 id；未收录时返回 undefined。 */
export function findFishCreatureId(name: string): string | undefined {
  const trimmed = name?.trim();
  if (!trimmed) return undefined;
  return fishCreatureIdByCanonicalName.get(normalizeFishLookupName(trimmed))
    ?? fishCreatureIdByCanonicalName.get(trimmed);
}

export interface CreatureFilters {
  area: CreatureArea;
  kind: 'all' | CreatureKind;
  query: string;
  progress: 'all' | 'missing' | 'owned';
  season: string;
  time: string;
  weather: string;
  rank: string;
}

export function filterCreatures(filters: CreatureFilters, owned: ReadonlySet<string>) {
  return creatures.filter((creature) => {
    const setName = creature.set ? creatureSets.get(creature.set)?.names : undefined;
    return creatureInArea(creature, filters.area) &&
      (filters.kind === 'all' || creature.kind === filters.kind) &&
      matchesProgress(filters.progress, owned.has(creature.id)) &&
      (filters.season === 'any' || !creature.seasons.length || creature.seasons.includes(filters.season)) &&
      (filters.time === 'any' || creature.time === 'all' || creature.time === filters.time) &&
      (filters.weather === 'any' || creature.weather === 'all' || creature.weather === filters.weather) &&
      (filters.rank === 'any' || String(creature.rank) === filters.rank) &&
      matchesHandbookQuery(filters.query, ...Object.values(creature.names), ...Object.values(setName ?? {}));
  });
}
