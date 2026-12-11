import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, X } from 'lucide-react';
import { isTauri } from '@/utils/paths';

const ISSUE_URL = 'https://github.com/MistEO/MXU/issues';

export function WebUIBetaBanner() {
  const { t } = useTranslation();
  const [dismissed, setDismissed] = useState(false);

  if (isTauri() || dismissed) return null;

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 text-xs bg-amber-500/15 text-amber-700 dark:text-amber-300 border-b border-amber-500/20 select-none shrink-0">
      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span className="flex-1 min-w-0">
        {t('webuiBeta.message')}{' '}
        <a
          href={ISSUE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 hover:text-amber-900 dark:hover:text-amber-100 font-medium"
        >
          {t('webuiBeta.reportIssue')}
        </a>
        {' · '}
        {t('webuiBeta.desktopHint')}
      </span>
      <button
        onClick={() => setDismissed(true)}
        className="shrink-0 p-0.5 rounded-lg hover:bg-amber-500/20 transition-colors"
        aria-label={t('common.close')}
      >
        <X className="w-3 h-3" aria-hidden="true" />
      </button>
    </div>
  );
}
