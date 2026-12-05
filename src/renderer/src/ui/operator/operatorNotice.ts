import { localizedNativeError } from '../../i18n/nativeErrors';

export type NoticeTone = 'error' | 'warning' | 'success' | 'info';
export type NoticeSink = (message: string, tone: NoticeTone) => void;

export const noticeLabels = {
  error: 'actionFailed',
  warning: 'checkThis',
  success: 'done',
  info: 'notice'
} as const;

export function showRecoveryNotices(notices: string[], notify: NoticeSink) {
  const warnings: string[] = [];
  for (const notice of notices) {
    const message = localizedNativeError(notice);
    if (notice === 'backup.restored') notify(message, 'success');
    else if (notice === 'backup.restoreFailed' || notice === 'backup.restoreNotStarted') notify(message, 'error');
    else warnings.push(message);
  }
  if (warnings.length) notify(warnings.join(' '), 'warning');
}
