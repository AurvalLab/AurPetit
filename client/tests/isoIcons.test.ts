import { describe, expect, it } from 'vitest';

import { resolveTaskIconSpec, type IsoEmblemKind, type UiBadgeTone } from '@/components/iso';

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
  it('maps AurPetit core task names to distinct semantic keys and tones', () => {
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

  it('keeps all 10 IsoEmblem kinds declared cleanly', () => {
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
  });
});
