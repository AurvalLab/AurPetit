// SPDX-License-Identifier: AGPL-3.0-only
import { describe, expect, it } from 'vitest';

import { sceneStateFrom } from '@/utils/iso';

describe('isometric scene state priority', () => {
  const base = {
    isRunning: false,
    connection: 'Disconnected' as const,
    taskStates: [] as Array<'idle' | 'pending' | 'running' | 'succeeded' | 'failed'>,
  };

  it('defaults to idle', () => {
    expect(sceneStateFrom(base)).toBe('idle');
  });

  it('shows running whenever the instance is running', () => {
    expect(sceneStateFrom({ ...base, isRunning: true })).toBe('running');
  });

  it('shows running for a running task even without instance isRunning', () => {
    expect(sceneStateFrom({ ...base, taskStates: ['running'] })).toBe('running');
  });

  it('prioritises failed over success', () => {
    expect(sceneStateFrom({ ...base, taskStates: ['succeeded', 'failed'] })).toBe('failed');
  });

  it('shows success only when all non-idle tasks succeeded', () => {
    expect(sceneStateFrom({ ...base, taskStates: ['succeeded'] })).toBe('success');
    expect(sceneStateFrom({ ...base, taskStates: ['succeeded', 'idle'] })).toBe('success');
    expect(sceneStateFrom({ ...base, taskStates: ['succeeded', 'pending'] })).toBe('idle');
  });

  it('shows connecting while connecting', () => {
    expect(sceneStateFrom({ ...base, connection: 'Connecting' })).toBe('connecting');
  });

  it('does not treat a connection failure as a scene failure', () => {
    expect(sceneStateFrom({ ...base, connection: { Failed: 'device offline' } })).toBe('idle');
  });
});
