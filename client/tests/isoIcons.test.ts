import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  CHANNEL_ICON_SRC,
  EMBLEM_ICON_SRC,
  EMPTY_ART_SRC,
  ISO_CUBE_SRC,
  IsoSprites,
  SCENE_ISLAND_SRC,
  SETTINGS_TOC_ICON_SRC,
  resolveTaskIconSpec,
  type IsoEmblemKind,
  type UiBadgeTone,
} from '@/components/iso';
import type { IsoMaterial } from '@/utils/iso';

const VALID_TONES = new Set<UiBadgeTone>([
  'accent',
  'sky',
  'emerald',
  'amber',
  'rose',
  'violet',
  'indigo',
  'teal',
  'slate',
  'orange',
]);

describe('resolveTaskIconSpec', () => {
  it('maps AurPetit core task names to distinct semantic keys, tones, and raster assets', () => {
    const cases: Array<[string, string | undefined, string, UiBadgeTone]> = [
      ['fishing_coastal', 'periodic', 'fishing_coastal', 'sky'],
      ['fishing_bazaar_bridge', 'periodic', 'fishing_bazaar', 'sky'],
      ['fishing_spot', 'periodic', 'fishing', 'sky'],
      ['auto_cook', 'periodic', 'cooking', 'amber'],
      ['claim_mail', 'routine', 'mail', 'indigo'],
      ['claim_events', 'routine', 'events', 'rose'],
      ['claim_footprints', 'routine', 'footprints', 'emerald'],
      ['claim_encyclopedia', 'routine', 'encyclopedia', 'violet'],
      ['claim_bazaar_daily', 'routine', 'bazaar', 'amber'],
      ['crop_market_check', 'daily', 'crop_market', 'emerald'],
      ['auto_navigate', 'routine', 'navigate', 'teal'],
      ['redeem_codes', 'routine', 'redeem', 'rose'],
      ['close_game', 'game_control', 'close_game', 'rose'],
      ['start_game', 'game_control', 'game_control', 'amber'],
      ['coastal_patrol_test', 'developer', 'developer', 'slate'],
      ['daily_routine', 'daily', 'daily', 'amber'],
    ];

    for (const [taskName, group, expectedKey, expectedTone] of cases) {
      const spec = resolveTaskIconSpec(taskName, group);
      expect(spec.key).toBe(expectedKey);
      expect(spec.tone).toBe(expectedTone);
      expect(VALID_TONES.has(spec.tone)).toBe(true);
      expect(spec.icon).toBeTruthy();
      expect(spec.src).toBeTruthy();
      expect(spec.src).toMatch(/\.png$/);
    }
  });

  it('falls back cleanly by group and unknown task names', () => {
    expect(resolveTaskIconSpec('custom_periodic', 'periodic').key).toBe('periodic');
    expect(resolveTaskIconSpec('custom_routine', 'routine').key).toBe('routine');
    expect(resolveTaskIconSpec('totally_unknown_task', undefined)).toMatchObject({
      key: 'default',
      tone: 'accent',
    });
  });

  it('provides raster PNG assets for all 10 IsoEmblems, 9 IsoMaterials, scene, channels, and settings TOC', () => {
    const kinds: IsoEmblemKind[] = [
      'flower',
      'crop',
      'cooking',
      'neighbor',
      'creature',
      'starsea',
      'fishing',
      'assist',
      'island',
      'scroll',
    ];
    expect(new Set(kinds).size).toBe(10);
    for (const kind of kinds) {
      expect(EMBLEM_ICON_SRC[kind]).toBeTruthy();
    }

    const materials: IsoMaterial[] = ['grass', 'leaf', 'water', 'wood', 'stone', 'gold', 'skin', 'ok', 'bad'];
    for (const mat of materials) {
      expect(EMPTY_ART_SRC[mat]).toBeTruthy();
    }

    expect(SCENE_ISLAND_SRC).toBeTruthy();
    expect(ISO_CUBE_SRC).toBeTruthy();
    expect(Object.keys(CHANNEL_ICON_SRC)).toHaveLength(5);
    expect(Object.keys(SETTINGS_TOC_ICON_SRC)).toHaveLength(10);
  });

  it('removes all hand-drawn <symbol> SVG sprites from IsoSvg', () => {
    expect(IsoSprites()).toBeNull();
    const isoSvgSource = readFileSync(resolve(process.cwd(), 'src/components/iso/IsoSvg.tsx'), 'utf-8');
    expect(isoSvgSource).not.toContain('<symbol');
  });
});
