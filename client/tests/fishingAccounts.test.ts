import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FishingStatsAccount } from '@/components/FishingReportPanel';
import {
  buildFishingStatsApiPath,
  buildFishingStatsExportFilename,
  formatFishingAccountOption,
  resolveClearAccountTarget,
  resolvePreferredAccountKey,
  resolveRemovableUidTarget,
  sortFishingAccounts,
} from '@/utils/fishingAccounts';
import { setLocaleLanguage } from './stubs/localeI18n';

vi.mock('@/i18n', async () => (await import('./stubs/localeI18n')).localeI18nModule('zh-CN'));
vi.mock('react-i18next', async () => (await import('./stubs/localeI18n')).localeReactI18nextModule());

afterEach(() => setLocaleLanguage('zh-CN'));

describe('fishingAccounts helpers', () => {
  const accounts: FishingStatsAccount[] = [
    { key: 'default', uid: null, label: '默认记录', days_count: 5, updated_at: '2026-12-08T10:00:00+08:00' },
    { key: 'CN:100000001', uid: '100000001', label: 'UID 100000001', days_count: 2, updated_at: '2026-12-09T12:00:00+08:00' },
    { key: 'CN:200000002', uid: '200000002', label: 'UID 200000002', days_count: 1, updated_at: '2026-12-10T18:00:00+08:00' },
  ];

  it('sorts accounts by updated_at descending and places UID accounts before default on ties', () => {
    const sorted = sortFishingAccounts(accounts);
    expect(sorted.map((a) => a.key)).toEqual(['CN:200000002', 'CN:100000001', 'default']);

    const tied = sortFishingAccounts([
      { key: 'default', uid: null, label: '默认记录', days_count: 0, updated_at: null },
      { key: 'CN:300000003', uid: '300000003', label: 'UID 300000003', days_count: 0, updated_at: null },
    ]);
    expect(tied.map((a) => a.key)).toEqual(['CN:300000003', 'default']);
  });

  it('resolves preferred account key preserving explicit valid selection and defaulting to most recent', () => {
    expect(resolvePreferredAccountKey(accounts, null, 'CN:100000001')).toBe('CN:200000002');
    expect(resolvePreferredAccountKey(accounts, 'CN:100000001', 'CN:200000002')).toBe('CN:100000001');
    expect(resolvePreferredAccountKey(accounts, 'CN:999999999', 'default')).toBe('CN:200000002');
    expect(resolvePreferredAccountKey([], null, 'default')).toBe('default');
  });

  it('builds Web API paths with accountKey query parameter', () => {
    expect(buildFishingStatsApiPath('/fishing-stats', null)).toBe('/fishing-stats');
    expect(buildFishingStatsApiPath('/fishing-stats', 'CN:123456789')).toBe(
      '/fishing-stats?accountKey=CN%3A123456789',
    );
    expect(buildFishingStatsApiPath('/fishing-stats/clear', 'default')).toBe(
      '/fishing-stats/clear?accountKey=default',
    );
  });

  it('formats account option labels and scoped export filenames', () => {
    expect(formatFishingAccountOption(accounts[1])).toBe('UID 100000001（2 天）');
    expect(
      formatFishingAccountOption({ key: 'default', uid: null, label: '默认记录', days_count: 0 }),
    ).toBe('默认记录');
    expect(buildFishingStatsExportFilename('CN:123456789', '2026-12-10')).toBe(
      'aurpetit-fishing-stats-CN-123456789-2026-12-10.json',
    );
    expect(buildFishingStatsExportFilename('default', '2026-12-10')).toBe(
      'aurpetit-fishing-stats-2026-12-10.json',
    );
  });

  it('localizes account option labels and the backend default ledger label', () => {
    setLocaleLanguage('en-US');
    expect(formatFishingAccountOption(accounts[1])).toBe('UID 100000001 (2 d)');
    expect(formatFishingAccountOption(accounts[0])).toBe('Default record (5 d)');
    expect(resolveClearAccountTarget({ selected_key: 'default', accounts }, 'default')?.label).toBe(
      'Default record',
    );
    expect(
      formatFishingAccountOption({ key: 'default', uid: null, label: '默认记录', days_count: 0 }),
    ).toBe('Default record');
  });

  it('resolves clear target only when loaded ledger matches selected account', () => {
    const loadedA = { selected_key: 'CN:100000001', accounts };

    expect(resolveClearAccountTarget(loadedA, 'CN:200000002')).toBeNull();

    expect(resolveClearAccountTarget(loadedA, 'CN:100000001')).toEqual({
      key: 'CN:100000001',
      label: 'UID 100000001',
      isScoped: true,
    });

    expect(
      resolveClearAccountTarget(
        { selected_key: 'default', accounts: [accounts[0]] },
        'default',
      ),
    ).toEqual({
      key: 'default',
      label: '默认记录',
      isScoped: false,
    });

    expect(resolveClearAccountTarget(null, 'CN:100000001')).toBeNull();
  });

  it('defaults to default ledger when multiAccountEnabled is false while preserving explicit selection', () => {
    expect(resolvePreferredAccountKey(accounts, null, 'CN:200000002', false)).toBe('default');
    expect(resolvePreferredAccountKey(accounts, 'CN:100000001', 'default', false)).toBe('CN:100000001');
    expect(resolvePreferredAccountKey(accounts, 'CN:999999999', 'CN:200000002', false)).toBe('default');
  });

  it('resolves removable UID targets for CN accounts (including 0-day ledgers) and rejects default/mismatch', () => {
    const emptyBogusUid: FishingStatsAccount = {
      key: 'CN:102337',
      uid: '102337',
      label: 'UID 102337',
      days_count: 0,
      updated_at: null,
    };
    expect(
      resolveRemovableUidTarget(
        { selected_key: 'CN:102337', accounts: [emptyBogusUid] },
        null,
        'CN:102337',
      ),
    ).toEqual({
      key: 'CN:102337',
      uid: '102337',
      label: 'UID 102337',
    });

    expect(
      resolveRemovableUidTarget(
        { selected_key: 'default', accounts: [accounts[0]] },
        null,
        'default',
      ),
    ).toBeNull();

    expect(
      resolveRemovableUidTarget(
        { selected_key: 'CN:100000001', accounts },
        null,
        'CN:200000002',
      ),
    ).toBeNull();
  });
});
