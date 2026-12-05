import { invoke } from '@tauri-apps/api/core';
import { isTauriRuntime } from '../../desktopRuntime';
import { languageStorageKey, normalizeLocale, resolveInitialLocale } from '../../i18n';

type Preferences = { locale: 'en' | 'es-419'; quickStartDismissed: boolean };
export const quickStartDismissalKey = 'jabs.quick-start.dismissed';

export function backupPreferences(): Preferences {
  let quickStartDismissed = false;
  try {
    quickStartDismissed = localStorage.getItem(quickStartDismissalKey) === 'true';
  } catch {
    // Restricted WebViews can still export their language preference.
  }
  return { locale: resolveInitialLocale(), quickStartDismissed };
}

export function updatePendingBackupPreferences(): void {
  if (!isTauriRuntime()) return;
  void invoke('backup_update_pending_preferences', { preferences: backupPreferences() }).catch(() => {});
}

export async function restoreBackupPreferences(): Promise<void> {
  if (!isTauriRuntime() || window.location.pathname.startsWith('/overlay')) return;
  try {
    const preferences = await invoke<Preferences | null>('backup_restored_preferences');
    const locale = normalizeLocale(preferences?.locale);
    if (locale) localStorage.setItem(languageStorageKey, locale);
    if (preferences?.quickStartDismissed === true) localStorage.setItem(quickStartDismissalKey, 'true');
    else if (preferences) localStorage.removeItem(quickStartDismissalKey);
  } catch {
    // JABS can start with its existing preferences when storage is unavailable.
  }
}
