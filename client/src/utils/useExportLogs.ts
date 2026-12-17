import { useState, useCallback } from 'react';
import { isTauri } from '@/utils/paths';
import { flushFileLogs, loggers } from '@/utils/logger';
import {
  collectRuntimeDiagnosticContext,
  toExportClientContext,
} from '@/utils/diagnosticContext';
import { getInterfaceLangKey } from '@/i18n';
import { resolveI18nText } from '@/services/contentResolver';
import { useAppStore } from '@/stores/appStore';

export type ExportStatus = 'idle' | 'exporting' | 'success' | 'error';

export interface ExportLogsState {
  show: boolean;
  status: ExportStatus;
  zipPath?: string;
  error?: string;
}

export function useExportLogs() {
  const projectInterface = useAppStore((state) => state.projectInterface);
  const interfaceTranslations = useAppStore((state) => state.interfaceTranslations);
  const language = useAppStore((state) => state.language);
  const [exportModal, setExportModal] = useState<ExportLogsState>({
    show: false,
    status: 'idle',
  });

  const handleExportLogs = useCallback(async () => {
    if (!isTauri()) {
      loggers.ui.warn('仅 Tauri 环境支持导出日志');
      return;
    }

    setExportModal({ show: true, status: 'exporting' });
    try {
      // 先刷盘，保证导出包包含本次会话最新的前端日志。
      await flushFileLogs(1500);
      const clientContext = toExportClientContext(await collectRuntimeDiagnosticContext());
      const translations = interfaceTranslations[getInterfaceLangKey(language)];
      const displayProjectName =
        resolveI18nText(projectInterface?.label, translations) || projectInterface?.name;
      const { invoke } = await import('@tauri-apps/api/core');
      const zipPath = await invoke<string>('export_logs', {
        projectName: displayProjectName,
        autostartSuffix: projectInterface?.name,
        projectVersion: projectInterface?.version,
        clientContext,
      });
      loggers.ui.info('日志已导出:', zipPath);

      setExportModal({ show: true, status: 'success', zipPath });

      // 打开所在目录并选中文件
      const { revealItemInDir } = await import('@tauri-apps/plugin-opener');
      await revealItemInDir(zipPath);
    } catch (err) {
      loggers.ui.error('导出日志失败:', err);
      setExportModal({
        show: true,
        status: 'error',
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }, [projectInterface?.label, projectInterface?.name, projectInterface?.version, interfaceTranslations, language]);

  const closeExportModal = useCallback(() => {
    setExportModal({ show: false, status: 'idle' });
  }, []);

  const openExportedFile = useCallback(async () => {
    if (!exportModal.zipPath) return;
    try {
      const { revealItemInDir } = await import('@tauri-apps/plugin-opener');
      await revealItemInDir(exportModal.zipPath);
    } catch (err) {
      loggers.ui.error('打开导出文件失败:', err);
    }
  }, [exportModal.zipPath]);

  return {
    exportModal,
    handleExportLogs,
    closeExportModal,
    openExportedFile,
  };
}
