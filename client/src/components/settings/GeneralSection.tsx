import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertCircle,
  AppWindowMac,
  BrushCleaning,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Fish,
  HeartHandshake,
  ListChecks,
  Maximize2,
  Play,
  Power,
  Rocket,
  Settings2,
  Sun,
  Unplug,
  Users,
} from 'lucide-react';
import clsx from 'clsx';

import { useAppStore } from '@/stores/appStore';
import { useShallow } from 'zustand/react/shallow';
import { isTelemetryBlockedByBuild } from '@/services/telemetryService';
import { defaultAddTaskPanelHeight, defaultWindowSize } from '@/types/config';
import { isTauri, isWindowsOS } from '@/utils/paths';
import { SwitchButton } from '@/components/FormControls';
import { DesktopOnlyWrapper } from '@/components/ui/DesktopOnlyWrapper';

export function GeneralSection() {
  const { t } = useTranslation();
  const {
    showOptionPreview,
    setShowOptionPreview,
    confirmBeforeDelete,
    setConfirmBeforeDelete,
    multiAccountStats,
    setMultiAccountStats,
    minimizeToTray,
    setMinimizeToTray,
    releaseWindowWhenIdle,
    setReleaseWindowWhenIdle,
    backendOS,
    hdrCaptureMode,
    hdrBrightness,
    setHdrCaptureMode,
    setHdrBrightness,
    fishingOverlay,
    fishingOverlayPreview,
    setFishingOverlay,
    setFishingOverlayPreview,
    bumpFishingOverlayPreviewReset,
    resetFishingOverlayPosition,
    setRightPanelWidth,
    setRightPanelCollapsed,
    setAddTaskPanelHeight,
    instances,
    autoStartInstanceId,
    setAutoStartInstanceId,
    autoRunOnLaunch,
    setAutoRunOnLaunch,
    autoStartRemovedInstanceName,
    autoClearLogsOnLaunch,
    setAutoClearLogsOnLaunch,
    helpImproveSoftware,
    helpImproveRouteTelemetry,
    helpImproveCoastalSamples,
    setHelpImproveSoftware,
    setHelpImproveRouteTelemetry,
    setHelpImproveCoastalSamples,
    projectInterface,
  } = useAppStore(
    useShallow((state) => ({
      showOptionPreview: state.showOptionPreview,
      setShowOptionPreview: state.setShowOptionPreview,
      confirmBeforeDelete: state.confirmBeforeDelete,
      setConfirmBeforeDelete: state.setConfirmBeforeDelete,
      multiAccountStats: state.multiAccountStats,
      setMultiAccountStats: state.setMultiAccountStats,
      minimizeToTray: state.minimizeToTray,
      setMinimizeToTray: state.setMinimizeToTray,
      releaseWindowWhenIdle: state.releaseWindowWhenIdle,
      setReleaseWindowWhenIdle: state.setReleaseWindowWhenIdle,
      backendOS: state.backendOS,
      hdrCaptureMode: state.hdrCaptureMode,
      hdrBrightness: state.hdrBrightness,
      setHdrCaptureMode: state.setHdrCaptureMode,
      setHdrBrightness: state.setHdrBrightness,
      fishingOverlay: state.fishingOverlay,
      fishingOverlayPreview: state.fishingOverlayPreview,
      setFishingOverlay: state.setFishingOverlay,
      setFishingOverlayPreview: state.setFishingOverlayPreview,
      bumpFishingOverlayPreviewReset: state.bumpFishingOverlayPreviewReset,
      resetFishingOverlayPosition: state.resetFishingOverlayPosition,
      setRightPanelWidth: state.setRightPanelWidth,
      setRightPanelCollapsed: state.setRightPanelCollapsed,
      setAddTaskPanelHeight: state.setAddTaskPanelHeight,
      instances: state.instances,
      autoStartInstanceId: state.autoStartInstanceId,
      setAutoStartInstanceId: state.setAutoStartInstanceId,
      autoRunOnLaunch: state.autoRunOnLaunch,
      setAutoRunOnLaunch: state.setAutoRunOnLaunch,
      autoStartRemovedInstanceName: state.autoStartRemovedInstanceName,
      autoClearLogsOnLaunch: state.autoClearLogsOnLaunch,
      setAutoClearLogsOnLaunch: state.setAutoClearLogsOnLaunch,
      helpImproveSoftware: state.helpImproveSoftware,
      helpImproveRouteTelemetry: state.helpImproveRouteTelemetry,
      helpImproveCoastalSamples: state.helpImproveCoastalSamples,
      setHelpImproveSoftware: state.setHelpImproveSoftware,
      setHelpImproveRouteTelemetry: state.setHelpImproveRouteTelemetry,
      setHelpImproveCoastalSamples: state.setHelpImproveCoastalSamples,
      projectInterface: state.projectInterface,
    })),
  );

  // 调试 / 开发版本禁用遥测开关（不可开启）
  const telemetryBlocked = isTelemetryBlockedByBuild(projectInterface);

  // 开机自启动状态（直接从 Tauri 插件查询，不走 store）
  const [autoStartEnabled, setAutoStartEnabled] = useState(false);
  const [autoStartLoading, setAutoStartLoading] = useState(false);

  // 离开设置页时自动结束临时桌面预览，避免遗忘导致悬浮窗常驻在桌面
  useEffect(() => {
    return () => {
      setFishingOverlayPreview(false);
    };
  }, [setFishingOverlayPreview]);
  const isWindowsRef = useRef(false);

  // 自定义下拉框状态
  const [instanceDropdownOpen, setInstanceDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isTauri()) return;
    import('@tauri-apps/api/core').then(({ invoke: tauriInvoke }) => {
      tauriInvoke<string>('get_os')
        .then((os) => {
          isWindowsRef.current = os === 'windows';
          if (isWindowsRef.current) {
            tauriInvoke<boolean>('autostart_is_enabled', { suffix: projectInterface?.name })
              .then(setAutoStartEnabled)
              .catch(() => {});
          } else {
            import('@tauri-apps/plugin-autostart').then(({ isEnabled }) => {
              isEnabled()
                .then(setAutoStartEnabled)
                .catch(() => {});
            });
          }
        })
        .catch(() => {});
    });
  }, []);

  // 点击外部关闭下拉框
  useEffect(() => {
    if (!instanceDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setInstanceDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [instanceDropdownOpen]);

  const handleAutoStartToggle = useCallback(async (enabled: boolean) => {
    if (!isTauri()) return;
    setAutoStartLoading(true);
    try {
      if (isWindowsRef.current) {
        const { invoke } = await import('@tauri-apps/api/core');
        await invoke(enabled ? 'autostart_enable' : 'autostart_disable', {
          suffix: projectInterface?.name,
        });
      } else {
        const { enable, disable } = await import('@tauri-apps/plugin-autostart');
        if (enabled) {
          await enable();
        } else {
          await disable();
        }
      }
      setAutoStartEnabled(enabled);
    } catch {
      // 恢复原状
    } finally {
      setAutoStartLoading(false);
    }
  }, []);

  const handleResetWindowLayout = useCallback(async () => {
    if (!isTauri()) return;

    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      const { LogicalSize } = await import('@tauri-apps/api/dpi');
      const currentWindow = getCurrentWindow();

      await currentWindow.setSize(
        new LogicalSize(defaultWindowSize.width, defaultWindowSize.height),
      );

      await currentWindow.center();
      useAppStore.getState().setWindowPosition(undefined);

      setRightPanelWidth(320);
      setRightPanelCollapsed(false);
      setAddTaskPanelHeight(defaultAddTaskPanelHeight);
    } catch {
      // ignore
    }
  }, [setRightPanelWidth, setRightPanelCollapsed, setAddTaskPanelHeight]);

  // 构建下拉选项列表
  const dropdownOptions = [
    { id: '', name: t('settings.autoStartInstanceNone') },
    ...instances.map((inst) => ({ id: inst.id, name: inst.name })),
  ];
  const selectedOption = dropdownOptions.find((opt) => opt.id === (autoStartInstanceId ?? ''));

  return (
    <section id="section-general" className="space-y-4 scroll-mt-4">
      <h2 className="text-sm font-semibold text-text-primary uppercase tracking-wider flex items-center gap-2">
        <Settings2 className="w-4 h-4" />
        {t('settings.general')}
      </h2>

      {/* 自动化启动设置组 */}
      <DesktopOnlyWrapper>
        <div className="iso-surface p-4 space-y-4">
          {/* ① 开机自启动 */}
          {isTauri() && (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Power className="w-5 h-5 text-accent" />
                <div>
                  <span className="font-medium text-text-primary">{t('settings.autoStart')}</span>
                  <p className="text-xs text-text-muted mt-0.5">{t('settings.autoStartHint')}</p>
                </div>
              </div>
              <SwitchButton
                value={autoStartEnabled}
                onChange={handleAutoStartToggle}
                disabled={autoStartLoading}
              />
            </div>
          )}

          {/* ② 启动后自动执行 */}
          <div className={isTauri() ? 'pt-4 border-t border-border' : ''}>
            <div className="flex items-center gap-3 mb-3">
              <Play className="w-5 h-5 text-accent" />
              <div>
                <span className="font-medium text-text-primary">
                  {t('settings.autoStartInstance')}
                </span>
                <p className="text-xs text-text-muted mt-0.5">
                  {t('settings.autoStartInstanceHint')}
                </p>
              </div>
            </div>

            {/* 自定义下拉框 */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setInstanceDropdownOpen((prev) => !prev)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setInstanceDropdownOpen(false);
                }}
                className="w-full px-3 py-2.5 text-sm rounded-lg border flex items-center justify-between gap-2 bg-bg-tertiary border-border text-text-primary hover:bg-bg-hover transition-colors focus:outline-none focus:ring-2 focus:ring-accent/50"
                aria-haspopup="listbox"
                aria-expanded={instanceDropdownOpen}
              >
                <span className="truncate">
                  {selectedOption?.name ?? t('settings.autoStartInstanceNone')}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-text-muted shrink-0 transition-transform ${instanceDropdownOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {instanceDropdownOpen && (
                <div
                  className="mxu-overlay-surface absolute right-0 z-20 mt-1 w-full min-w-[160px] max-h-60 overflow-y-auto rounded-lg border border-border bg-bg-primary shadow-lg"
                  role="listbox"
                >
                  {dropdownOptions.map((opt) => {
                    const isSelected = opt.id === (autoStartInstanceId ?? '');
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={`w-full px-3 py-2 text-sm text-left flex items-center gap-2 transition-colors ${
                          isSelected
                            ? 'bg-accent/10 text-accent font-medium'
                            : 'text-text-primary hover:bg-bg-hover'
                        }`}
                        onClick={() => {
                          setAutoStartInstanceId(opt.id || undefined);
                          setInstanceDropdownOpen(false);
                        }}
                      >
                        <Check
                          className={`w-4 h-4 shrink-0 ${isSelected ? 'opacity-100' : 'opacity-0'}`}
                        />
                        <span className="truncate">{opt.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 被删除的自动执行配置提示 */}
            {autoStartRemovedInstanceName && (
              <div className="flex items-center gap-2 mt-2 px-2.5 py-1.5 rounded-lg bg-error/10 text-error text-xs">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                <span>
                  {t('settings.autoStartInstanceRemoved', { name: autoStartRemovedInstanceName })}
                </span>
              </div>
            )}
          </div>

          {/* ③ 手动启动时也自动执行 */}
          <div className="flex items-center justify-between pt-4 border-t border-border">
            <div className="flex items-center gap-3">
              <Rocket className="w-5 h-5 text-accent" />
              <div>
                <span className="font-medium text-text-primary">
                  {t('settings.autoRunOnLaunch')}
                </span>
                <p className="text-xs text-text-muted mt-0.5">
                  {t('settings.autoRunOnLaunchHint')}
                </p>
              </div>
            </div>
            <SwitchButton
              value={autoRunOnLaunch}
              onChange={(v) => setAutoRunOnLaunch(v)}
              disabled={!autoStartInstanceId}
            />
          </div>
        </div>
      </DesktopOnlyWrapper>

      {/* ④ 最小化到托盘 */}
      <DesktopOnlyWrapper>
        <div className="iso-surface p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AppWindowMac className="w-5 h-5 text-accent" />
              <div>
                <span className="font-medium text-text-primary">
                  {t('settings.minimizeToTray')}
                </span>
                <p className="text-xs text-text-muted mt-0.5">{t('settings.minimizeToTrayHint')}</p>
              </div>
            </div>
            <SwitchButton value={minimizeToTray} onChange={(v) => setMinimizeToTray(v)} />
          </div>
        </div>
      </DesktopOnlyWrapper>

      {/* 空闲时断开游戏窗口（Windows 专属） */}
      {isWindowsOS(backendOS) && (
        <DesktopOnlyWrapper>
          <div className="iso-surface p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Unplug className="w-5 h-5 text-accent shrink-0" />
                <div className="min-w-0">
                  <span className="font-medium text-text-primary">
                    {t('settings.releaseWindowWhenIdle')}
                  </span>
                  <p className="text-xs text-text-muted mt-0.5 leading-5">
                    {t('settings.releaseWindowWhenIdleHint')}
                  </p>
                </div>
              </div>
              <SwitchButton
                value={releaseWindowWhenIdle}
                onChange={(v) => setReleaseWindowWhenIdle(v)}
                ariaLabel={t('settings.releaseWindowWhenIdle')}
              />
            </div>
          </div>
        </DesktopOnlyWrapper>
      )}

      {/* ⑥ 显示选项预览 */}
      <div className="iso-surface p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ListChecks className="w-5 h-5 text-accent" />
            <div>
              <span className="font-medium text-text-primary">
                {t('settings.showOptionPreview')}
              </span>
              <p className="text-xs text-text-muted mt-0.5">
                {t('settings.showOptionPreviewHint')}
              </p>
            </div>
          </div>
          <SwitchButton value={showOptionPreview} onChange={(v) => setShowOptionPreview(v)} />
        </div>
      </div>

      {/* 多账号统计隔离 */}
      <div className="iso-surface p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Users className="w-5 h-5 text-accent shrink-0" />
            <div className="min-w-0">
              <span className="font-medium text-text-primary">
                {t('settings.multiAccountStats')}
              </span>
              <p className="text-xs text-text-muted mt-0.5 leading-5">
                {t('settings.multiAccountStatsHint')}
              </p>
            </div>
          </div>
          <SwitchButton
            value={multiAccountStats}
            onChange={(v) => setMultiAccountStats(v)}
            ariaLabel={t('settings.multiAccountStats')}
          />
        </div>
      </div>

      {/* ⑥ 帧率选择器 */}

      {/* 自动清理运行日志 */}
      <div className="iso-surface p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrushCleaning className="w-5 h-5 text-accent" />
            <div>
              <span className="font-medium text-text-primary">
                {t('settings.autoClearLogsOnLaunch')}
              </span>
              <p className="text-xs text-text-muted mt-0.5">
                {t('settings.autoClearLogsOnLaunchHint')}
              </p>
            </div>
          </div>
          <SwitchButton
            value={autoClearLogsOnLaunch}
            onChange={(v) => setAutoClearLogsOnLaunch(v)}
          />
        </div>
      </div>

      {/* ⑦ 删除确认 */}
      <div className="iso-surface p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-accent" />
            <div>
              <span className="font-medium text-text-primary">
                {t('settings.confirmBeforeDelete')}
              </span>
              <p className="text-xs text-text-muted mt-0.5">
                {t('settings.confirmBeforeDeleteHint')}
              </p>
            </div>
          </div>
          <SwitchButton value={confirmBeforeDelete} onChange={(v) => setConfirmBeforeDelete(v)} />
        </div>
      </div>

      {/* ⑧ 帮助改进软件（三个独立子开关） */}
      <div className="iso-surface p-4 space-y-4">
        <div className="flex items-center gap-3">
          <HeartHandshake className="w-5 h-5 text-accent" />
          <div>
            <span className="font-medium text-text-primary">
              {t('settings.helpImproveSoftware')}
            </span>
            {telemetryBlocked && (
              <p className="text-xs text-text-muted mt-0.5">
                {t('settings.helpImproveSoftwareDisabledHint')}
              </p>
            )}
          </div>
        </div>

        {/* 1. 错误与运行诊断 */}
        <div className="flex items-center justify-between pt-3 border-t border-border">
          <div className="pr-4">
            <span className="text-sm font-medium text-text-primary">
              {t('settings.helpImproveDiagnostics')}
            </span>
            <p className="text-xs text-text-muted mt-0.5">
              {t('settings.helpImproveDiagnosticsHint')}
            </p>
          </div>
          <SwitchButton
            value={telemetryBlocked ? false : helpImproveSoftware}
            disabled={telemetryBlocked}
            onChange={(v) => setHelpImproveSoftware(v)}
          />
        </div>

        {/* 2. 路线与坐标调优 */}
        <div className="flex items-center justify-between pt-3 border-t border-border">
          <div className="pr-4">
            <span className="text-sm font-medium text-text-primary">
              {t('settings.helpImproveRouteTelemetry')}
            </span>
            <p className="text-xs text-text-muted mt-0.5">
              {t('settings.helpImproveRouteTelemetryHint')}
            </p>
          </div>
          <SwitchButton
            value={telemetryBlocked ? false : helpImproveRouteTelemetry}
            disabled={telemetryBlocked}
            onChange={(v) => setHelpImproveRouteTelemetry(v)}
          />
        </div>

        {/* 3. 海岸与天气视觉采样 */}
        <div className="flex items-center justify-between pt-3 border-t border-border">
          <div className="pr-4">
            <span className="text-sm font-medium text-text-primary">
              {t('settings.helpImproveCoastalSamples')}
            </span>
            <p className="text-xs text-text-muted mt-0.5">
              {t('settings.helpImproveCoastalSamplesHint')}
            </p>
          </div>
          <SwitchButton
            value={telemetryBlocked ? false : helpImproveCoastalSamples}
            disabled={telemetryBlocked}
            onChange={(v) => setHelpImproveCoastalSamples(v)}
          />
        </div>
      </div>

      {/* HDR 画面兼容（Windows WGC FP16 + GPU 色调映射，Issue #50） */}
      {isTauri() && (
        <div className="iso-surface p-4 space-y-3">
          <div className="flex items-start gap-3">
            <Sun className="w-5 h-5 text-accent mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1">
              <span className="font-medium text-text-primary">{t('settings.hdrCapture')}</span>
              <p className="text-xs text-text-muted mt-0.5 leading-5">
                {t('settings.hdrCaptureHint')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 ml-8">
            {(
              [
                { value: 'auto', label: t('settings.hdrModeAuto') },
                { value: 'force', label: t('settings.hdrModeForce') },
                { value: 'off', label: t('settings.hdrModeOff') },
              ] as const
            ).map((opt) => {
              const active = hdrCaptureMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setHdrCaptureMode(opt.value)}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors text-left ${
                    active
                      ? 'bg-accent/15 border-accent text-accent'
                      : 'bg-bg-primary border-border text-text-secondary hover:bg-bg-hover hover:text-text-primary'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className={`ml-8 pt-2 border-t border-border ${hdrCaptureMode === 'off' ? 'opacity-50' : ''}`}>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="hdr-brightness-slider" className="text-xs font-medium text-text-primary">
                {t('settings.hdrBrightness')}
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-text-secondary w-11 text-right">
                  {hdrBrightness}%
                </span>
                <button
                  type="button"
                  disabled={hdrCaptureMode === 'off' || hdrBrightness === 100}
                  onClick={() => setHdrBrightness(100)}
                  className="px-2 py-0.5 text-[11px] rounded bg-bg-tertiary hover:bg-bg-hover text-text-secondary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  {t('common.reset')}
                </button>
              </div>
            </div>
            <input
              id="hdr-brightness-slider"
              type="range"
              min={50}
              max={150}
              step={5}
              value={hdrBrightness}
              disabled={hdrCaptureMode === 'off'}
              onChange={(e) => setHdrBrightness(Number(e.target.value))}
              className="mt-2 w-full accent-accent cursor-pointer disabled:cursor-not-allowed"
            />
            <p className="text-[11px] text-text-muted mt-1 leading-4">
              {t('settings.hdrBrightnessHint')}
            </p>
          </div>

          <p className="text-[11px] text-text-muted ml-8 leading-4">
            {t('settings.hdrModeReconnectHint')}
          </p>
        </div>
      )}

      {/* 钓鱼数据悬浮窗（Windows 桌面端专属） */}
      {isWindowsOS(backendOS) && (
      <DesktopOnlyWrapper>
        <div className="iso-surface p-4 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <Fish className="w-5 h-5 text-accent mt-0.5 shrink-0" />
              <div className="min-w-0">
                <span className="font-medium text-text-primary">
                  {t('settings.fishingOverlay')}
                </span>
                <p className="text-xs text-text-muted mt-0.5 leading-5">
                  {t('settings.fishingOverlayHint')}
                </p>
              </div>
            </div>
            <SwitchButton
              value={fishingOverlay.enabled}
              onChange={(v) => setFishingOverlay({ enabled: v })}
            />
          </div>

          {fishingOverlay.enabled && (
            <div className="ml-8 space-y-4 pt-3 border-t border-border">
              {/* UI 样式：经典 / 灵动岛 */}
              <div>
                <span className="text-xs font-medium text-text-primary block mb-1">
                  {t('settings.fishingOverlayUiMode')}
                </span>
                <p className="text-[11px] text-text-muted mb-2 leading-4">
                  {t('settings.fishingOverlayUiModeHint')}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(
                    [
                      { value: 'classic', label: t('settings.fishingOverlayUiClassic') },
                      { value: 'dynamic-island', label: t('settings.fishingOverlayUiIsland') },
                    ] as const
                  ).map((opt) => {
                    const active = fishingOverlay.uiMode === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          const patch: Partial<typeof fishingOverlay> = { uiMode: opt.value };
                          if (opt.value === 'dynamic-island' && fishingOverlay.position === 'top-right') {
                            patch.position = 'top-center';
                            patch.customX = undefined;
                            patch.customY = undefined;
                          }
                          setFishingOverlay(patch);
                          if (fishingOverlayPreview) {
                            bumpFishingOverlayPreviewReset();
                          }
                        }}
                        className={clsx(
                          'px-3 py-2 text-xs font-medium rounded-lg border transition-colors text-left',
                          active
                            ? 'bg-accent/15 border-accent text-accent'
                            : 'bg-bg-primary border-border text-text-secondary hover:bg-bg-hover hover:text-text-primary',
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 灵动岛专属外观与交互设置 */}
              {fishingOverlay.uiMode === 'dynamic-island' && (
                <div className="rounded-xl border border-border bg-bg-primary/70 p-3.5 space-y-3.5">
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-text-primary block">
                      {t('settings.fishingIslandTheme')}
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          { value: 'dark', label: t('settings.fishingIslandThemeDark') },
                          { value: 'light', label: t('settings.fishingIslandThemeLight') },
                          { value: 'aurora', label: t('settings.fishingIslandThemeAurora') },
                          { value: 'system', label: t('settings.fishingIslandThemeSystem') },
                        ] as const
                      ).map((opt) => {
                        const active = fishingOverlay.islandTheme === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setFishingOverlay({ islandTheme: opt.value })}
                            className={clsx(
                              'px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors text-center',
                              active
                                ? 'bg-accent/15 border-accent text-accent font-semibold'
                                : 'bg-bg-primary border-border text-text-secondary hover:bg-bg-hover hover:text-text-primary',
                            )}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-border space-y-2">
                    <span className="text-xs font-semibold text-text-primary block">
                      {t('settings.fishingIslandCollapseMode')}
                    </span>
                    <div className="grid grid-cols-1 gap-1.5">
                      {(
                        [
                          { value: 'auto-dot', label: t('settings.fishingIslandCollapseAutoDot') },
                          { value: 'hover-only', label: t('settings.fishingIslandCollapseHoverOnly') },
                          { value: 'never', label: t('settings.fishingIslandCollapseNever') },
                        ] as const
                      ).map((opt) => {
                        const active = fishingOverlay.islandCollapseMode === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setFishingOverlay({ islandCollapseMode: opt.value })}
                            className={clsx(
                              'px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors text-left',
                              active
                                ? 'bg-accent/15 border-accent text-accent font-semibold'
                                : 'bg-bg-primary border-border text-text-secondary hover:bg-bg-hover hover:text-text-primary',
                            )}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    {fishingOverlay.islandCollapseMode === 'auto-dot' && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5">
                        <span className="text-[11px] text-text-secondary">
                          {t('settings.fishingIslandAutoCollapseSec')}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {([5, 10, 15, 30, 60] as const).map((sec) => {
                            const active = fishingOverlay.islandAutoCollapseSec === sec;
                            return (
                              <button
                                key={sec}
                                type="button"
                                onClick={() => setFishingOverlay({ islandAutoCollapseSec: sec })}
                                className={clsx(
                                  'px-2 py-1 text-[11px] font-medium rounded-md border tabular-nums transition-colors',
                                  active
                                    ? 'bg-accent/15 border-accent text-accent font-semibold'
                                    : 'bg-bg-primary border-border text-text-secondary hover:bg-bg-hover hover:text-text-primary',
                                )}
                              >
                                {sec}s
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-border space-y-2.5">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <span className="font-semibold text-text-primary">
                          {t('settings.fishingIslandAutoExpand')}
                        </span>
                        <p className="text-[11px] text-text-muted mt-0.5 leading-4">
                          {t('settings.fishingIslandAutoExpandHint')}
                        </p>
                      </div>
                      <SwitchButton
                        ariaLabel={t('settings.fishingIslandAutoExpand')}
                        value={fishingOverlay.islandAutoExpandOnFishing}
                        onChange={(v) => setFishingOverlay({ islandAutoExpandOnFishing: v })}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <span className="font-semibold text-text-primary">
                          {t('settings.fishingIslandRareToast')}
                        </span>
                        <p className="text-[11px] text-text-muted mt-0.5 leading-4">
                          {t('settings.fishingIslandRareToastHint')}
                        </p>
                      </div>
                      <SwitchButton
                        ariaLabel={t('settings.fishingIslandRareToast')}
                        value={fishingOverlay.islandRareCatchToast}
                        onChange={(v) => setFishingOverlay({ islandRareCatchToast: v })}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 防截屏开关 */}
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-border">
                <div className="min-w-0">
                  <span className="text-xs font-medium text-text-primary">
                    {t('settings.overlayAntiCapture')}
                  </span>
                  <p className="text-[11px] text-text-muted mt-0.5 leading-4">
                    {t('settings.overlayAntiCaptureHint')}
                  </p>
                </div>
                <SwitchButton
                  ariaLabel={t('settings.overlayAntiCapture')}
                  value={fishingOverlay.antiCapture}
                  onChange={(v) => setFishingOverlay({ antiCapture: v })}
                />
              </div>

              {/* 显示时机 + 临时桌面预览 */}
              <div className="pt-3 border-t border-border">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-medium text-text-primary">
                    {t('settings.fishingOverlayShowMode')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setFishingOverlayPreview(!fishingOverlayPreview)}
                    className={clsx(
                      'inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors shrink-0',
                      fishingOverlayPreview
                        ? 'border-accent bg-accent/15 text-accent'
                        : 'border-border bg-bg-primary text-text-secondary hover:bg-bg-hover hover:text-text-primary',
                    )}
                  >
                    {fishingOverlayPreview ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {fishingOverlayPreview
                        ? t('settings.fishingOverlayStopPreview')
                        : t('settings.fishingOverlayStartPreview')}
                    </span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(
                    [
                      { value: 'fishing', label: t('settings.fishingOverlayShowWhenFishing') },
                      { value: 'always', label: t('settings.fishingOverlayShowAlways') },
                    ] as const
                  ).map((opt) => {
                    const active = fishingOverlay.showMode === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setFishingOverlay({ showMode: opt.value })}
                        className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors text-left ${
                          active
                            ? 'bg-accent/15 border-accent text-accent'
                            : 'bg-bg-primary border-border text-text-secondary hover:bg-bg-hover hover:text-text-primary'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 悬浮窗位置预设 */}
              <div className="pt-3 border-t border-border">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-medium text-text-primary">
                    {t('settings.fishingOverlayPosition')}
                  </span>
                  {fishingOverlay.position === 'custom' && (
                    <button
                      type="button"
                      onClick={() => resetFishingOverlayPosition()}
                      className="px-2 py-0.5 text-[11px] rounded bg-bg-tertiary hover:bg-bg-hover text-text-secondary transition-colors"
                    >
                      {t('settings.fishingOverlayResetPos')}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { value: 'top-left', label: t('settings.fishingOverlayPosTopLeft') },
                      { value: 'top-center', label: t('settings.fishingOverlayPosTopCenter') },
                      { value: 'top-right', label: t('settings.fishingOverlayPosTopRight') },
                      { value: 'bottom-left', label: t('settings.fishingOverlayPosBottomLeft') },
                      { value: 'bottom-center', label: t('settings.fishingOverlayPosBottomCenter') },
                      { value: 'bottom-right', label: t('settings.fishingOverlayPosBottomRight') },
                    ] as const
                  ).map((opt) => {
                    const active = fishingOverlay.position === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setFishingOverlay({
                            position: opt.value,
                            customX: undefined,
                            customY: undefined,
                          });
                          if (fishingOverlayPreview) {
                            bumpFishingOverlayPreviewReset();
                          }
                        }}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors text-center ${
                          active
                            ? 'bg-accent/15 border-accent text-accent'
                            : 'bg-bg-primary border-border text-text-secondary hover:bg-bg-hover hover:text-text-primary'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {fishingOverlay.position === 'custom' && (
                  <p className="text-[11px] text-accent mt-1.5">
                    {t('settings.fishingOverlayPosCustom', {
                      x: fishingOverlay.customX ?? 0,
                      y: fishingOverlay.customY ?? 0,
                    })}
                  </p>
                )}
              </div>

              {/* 默认展开形态（仅原版） & 鼠标交互 */}
              <div
                className={clsx(
                  'grid grid-cols-1 gap-3 pt-3 border-t border-border',
                  fishingOverlay.uiMode === 'classic' && 'sm:grid-cols-2',
                )}
              >
                {fishingOverlay.uiMode === 'classic' && (
                <div>
                  <span className="text-xs font-medium text-text-primary block mb-2">
                    {t('settings.fishingOverlayDefaultState')}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { value: false, label: t('settings.fishingOverlayExpanded') },
                        { value: true, label: t('settings.fishingOverlayCollapsed') },
                      ] as const
                    ).map((opt) => {
                      const active = fishingOverlay.collapsed === opt.value;
                      return (
                        <button
                          key={String(opt.value)}
                          type="button"
                          onClick={() => setFishingOverlay({ collapsed: opt.value })}
                          className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors text-center ${
                            active
                              ? 'bg-accent/15 border-accent text-accent'
                              : 'bg-bg-primary border-border text-text-secondary hover:bg-bg-hover hover:text-text-primary'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                )}

                <div>
                  <span className="text-xs font-medium text-text-primary block mb-2">
                    {t('settings.fishingOverlayClickThrough')}
                  </span>
                  <div className="grid grid-cols-1 gap-1.5">
                    {(
                      [
                        { value: false, label: t('settings.fishingOverlaySmartHeader') },
                        { value: true, label: t('settings.fishingOverlayLockThrough') },
                      ] as const
                    ).map((opt) => {
                      const active = fishingOverlay.clickThroughLocked === opt.value;
                      return (
                        <button
                          key={String(opt.value)}
                          type="button"
                          onClick={() => setFishingOverlay({ clickThroughLocked: opt.value })}
                          className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border transition-colors text-left ${
                            active
                              ? 'bg-accent/15 border-accent text-accent'
                              : 'bg-bg-primary border-border text-text-secondary hover:bg-bg-hover hover:text-text-primary'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 背景不透明度 */}
              <div className="pt-3 border-t border-border">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="fishing-overlay-opacity-slider"
                    className="text-xs font-medium text-text-primary"
                  >
                    {fishingOverlay.uiMode === 'dynamic-island'
                      ? t('settings.fishingIslandOpacity')
                      : t('settings.fishingOverlayOpacity')}
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-text-secondary w-11 text-right">
                      {fishingOverlay.opacity}%
                    </span>
                    <button
                      type="button"
                      disabled={fishingOverlay.opacity === 84}
                      onClick={() => setFishingOverlay({ opacity: 84 })}
                      className="px-2 py-0.5 text-[11px] rounded bg-bg-tertiary hover:bg-bg-hover text-text-secondary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      {t('common.reset')}
                    </button>
                  </div>
                </div>
                <input
                  id="fishing-overlay-opacity-slider"
                  type="range"
                  min={45}
                  max={95}
                  step={1}
                  value={fishingOverlay.opacity}
                  onChange={(e) => setFishingOverlay({ opacity: Number(e.target.value) })}
                  className="mt-2 w-full accent-accent cursor-pointer"
                />
                <p className="text-[11px] text-text-muted mt-1 leading-4">
                  {t('settings.fishingOverlayOpacityHint')}
                </p>
              </div>
            </div>
          )}
        </div>
      </DesktopOnlyWrapper>
      )}

      {/* ⑨ 重置窗口布局 */}
      {isTauri() && (
        <div className="iso-surface p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Maximize2 className="w-5 h-5 text-accent" />
              <div>
                <span className="font-medium text-text-primary">
                  {t('settings.resetWindowLayout')}
                </span>
                <p className="text-xs text-text-muted mt-0.5">
                  {t('settings.resetWindowLayoutHint')}
                </p>
              </div>
            </div>
            <button
              onClick={handleResetWindowLayout}
              className="px-4 py-2 text-sm font-medium bg-bg-tertiary hover:bg-bg-hover rounded-lg transition-colors"
            >
              {t('common.reset')}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
