// SPDX-License-Identifier: AGPL-3.0-only
import { describe, expect, it } from 'vitest';

import {
  ISO_GROUND_SLOPE,
  ISO_TILE_HEIGHT,
  ISO_TILE_WIDTH,
  ISO_Z_UNIT,
  depthKey,
  isIsoMaterial,
  materialForGroup,
  projectToScreen,
} from '@/utils/iso';

describe('isometric projection', () => {
  it('uses the 2:1 grid constants', () => {
    expect(ISO_TILE_WIDTH / ISO_TILE_HEIGHT).toBe(2);
    expect(ISO_GROUND_SLOPE).toBe(0.5);
    expect(ISO_Z_UNIT).toBeCloseTo(39.19, 2);
  });

  it('projects the origin and the four corners', () => {
    expect(projectToScreen(0, 0)).toEqual({ x: 0, y: 0 });
    expect(projectToScreen(1, 0)).toEqual({ x: 32, y: 16 });
    expect(projectToScreen(0, 1)).toEqual({ x: -32, y: 16 });
    expect(projectToScreen(1, 1)).toEqual({ x: 0, y: 32 });
  });

  it('subtracts positive z from screen y', () => {
    expect(projectToScreen(1, 1, 1).y).toBeCloseTo(32 - ISO_Z_UNIT, 5);
    expect(projectToScreen(1, 1, 2).y).toBeLessThan(projectToScreen(1, 1, 1).y);
  });

  it('handles negative coordinates without special cases', () => {
    expect(projectToScreen(-1, 1)).toEqual({ x: -64, y: 0 });
    expect(projectToScreen(-1, -1)).toEqual({ x: 0, y: -32 });
  });

  it('falls back to zero for non-finite values', () => {
    expect(projectToScreen(Number.NaN, 1)).toEqual({ x: -32, y: 16 });
    expect(projectToScreen(Number.POSITIVE_INFINITY, 1)).toEqual({ x: -32, y: 16 });
    expect(projectToScreen(1, 1, Number.NaN)).toEqual({ x: 0, y: 32 });
  });

  it('keeps the same depth key for the same ground diagonal', () => {
    expect(depthKey(1, 2)).toBe(depthKey(2, 1));
    expect(depthKey(2, 2)).toBeGreaterThan(depthKey(1, 1));
  });
});

describe('isometric material mapping', () => {
  it('maps known task groups', () => {
    expect(materialForGroup('routine')).toBe('stone');
    expect(materialForGroup('game_control')).toBe('gold');
    expect(materialForGroup('periodic')).toBe('leaf');
    expect(materialForGroup('daily')).toBe('grass');
    expect(materialForGroup('developer')).toBe('stone');
  });

  it('falls back to stone for unknown groups', () => {
    expect(materialForGroup('unknown')).toBe('stone');
    expect(materialForGroup('')).toBe('stone');
    expect(materialForGroup(undefined)).toBe('stone');
    expect(materialForGroup(null)).toBe('stone');
  });

  it('validates runtime material names', () => {
    expect(isIsoMaterial('grass')).toBe(true);
    expect(isIsoMaterial('gold')).toBe(true);
    expect(isIsoMaterial('not-a-material')).toBe(false);
  });
});
