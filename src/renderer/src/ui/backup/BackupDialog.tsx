import { Alert, Button, Checkbox, Code, Group, Modal, Stack, Text } from '@mantine/core';
import { invoke } from '@tauri-apps/api/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { localizedNativeError } from '../../i18n/nativeErrors';
import { ArrowCounterClockwiseIcon, FloppyDiskIcon, IconLabel, InfoIcon, OperatorIcon } from '../icons';
import { useOperatorNotifications } from '../operator/useOperatorNotifications';
import { backupPreferences } from './backupPreferences';

type Parts = { settings: boolean; database: boolean; assets: boolean };
type Preview = {
  fileName: string;
  sameEdition: boolean;
  manifest: { edition: string; appVersion: string; createdAt: string; parts: Parts };
};
const keys = ['settings', 'database', 'assets'] as const;
const all: Parts = { settings: true, database: true, assets: true };

export function BackupDialog({ mode, onClose }: { mode: 'backup' | 'restore'; onClose(): void }) {
  const { t, i18n } = useTranslation(['operator', 'common']);
  const notify = useOperatorNotifications();
  const [parts, setParts] = useState(all);
  const [preview, setPreview] = useState<Preview>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [recoveryFolder, setRecoveryFolder] = useState<string>();
  const available = mode === 'backup' ? all : preview?.manifest.parts;
  const allowed = (key: keyof Parts) => Boolean(available?.[key] && (key !== 'settings' || !preview || preview.sameEdition));
  const chosen: Parts = {
    settings: allowed('settings') && parts.settings,
    database: allowed('database') && parts.database,
    assets: allowed('assets') && parts.assets
  };
  const canSubmit = keys.some((key) => chosen[key]);
  const pick = mode === 'restore' && !preview;

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(undefined);
    try {
      await action();
    } catch (cause) {
      setError(localizedNativeError(cause, t('backup.retry')));
    } finally {
      setBusy(false);
    }
  }

  function selectZip() {
    void run(async () => {
      setPreview(undefined);
      const file = await invoke<Preview | null>('backup_pick_restore');
      if (file) {
        setPreview(file);
        setParts(file.manifest.parts);
      }
    });
  }

  function submit() {
    if (pick) {
      selectZip();
      return;
    }
    void run(async () => {
      if (mode === 'backup') {
        if (await invoke<boolean>('backup_save', { parts: chosen, preferences: backupPreferences() })) {
          notify(t('backup.saved'), 'success');
          onClose();
        }
      } else {
        setRecoveryFolder(await invoke<string>('backup_stage_restore', { parts: chosen, preferences: backupPreferences() }));
      }
    });
  }

  function restartAndRestore() {
    void run(async () => {
      await invoke('backup_update_pending_preferences', { preferences: backupPreferences() });
      await invoke('restart_app');
    });
  }

  return (
    <Modal
      opened
      onClose={() => { if (!busy) onClose(); }}
      title={
        <Text component="span" fw={800} size="lg">
          <IconLabel icon={mode === 'backup' ? FloppyDiskIcon : ArrowCounterClockwiseIcon}>
            {t(mode === 'backup' ? 'backup.create' : 'backup.restore')}
          </IconLabel>
        </Text>
      }
      classNames={{ header: 'operator-section-header', title: 'operator-section-header-title' }}
      styles={{ body: { paddingTop: 'var(--mantine-spacing-md)' } }}
      centered
      size="md"
      closeOnClickOutside={!busy}
      closeOnEscape={!busy}
      withCloseButton={!busy}
    >
      <Stack gap="md">
        {recoveryFolder ? (
          <Alert title={t('backup.ready')} color="blue" icon={<OperatorIcon icon={ArrowCounterClockwiseIcon} />}>
            <Stack gap="xs">
              <Text size="sm">{t('backup.safetyCopy')}</Text>
              <Code block style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                {recoveryFolder}
              </Code>
            </Stack>
          </Alert>
        ) : (
          <>
            <Text size="sm">{t(mode === 'backup' ? 'backup.createHint' : 'backup.restoreHint')}</Text>
            {preview && (
              <Stack gap={2}>
                <Text fw={600} size="sm">{preview.fileName}</Text>
                <Text size="xs" c="dimmed">
                  {[preview.manifest.edition, preview.manifest.appVersion, new Date(preview.manifest.createdAt).toLocaleString(i18n.language)].join(' · ')}
                </Text>
              </Stack>
            )}
            {preview && !preview.sameEdition && (
              <Alert color="yellow" icon={<OperatorIcon icon={InfoIcon} />}>
                {t('backup.editionMismatch')}
              </Alert>
            )}
            {available && (
              <Stack gap="sm">
                {keys.map((key) => (
                  <Checkbox
                    key={key}
                    label={t(`backup.parts.${key}.label`)}
                    description={t(key === 'database' && preview && !preview.sameEdition
                      ? 'backup.parts.database.shared'
                      : `backup.parts.${key}.hint`)}
                    disabled={busy || !allowed(key)}
                    checked={chosen[key]}
                    onChange={(event) => setParts({ ...parts, [key]: event.currentTarget.checked })}
                  />
                ))}
              </Stack>
            )}
            {preview && (
              <Alert color={preview.sameEdition ? 'yellow' : 'blue'} icon={<OperatorIcon icon={InfoIcon} />}>
                {t(preview.sameEdition ? 'backup.replaceHint' : 'backup.mergeHint')}
              </Alert>
            )}
          </>
        )}
        {error && (
          <Alert color="red" title={t('backup.error')} icon={<OperatorIcon icon={InfoIcon} />} role="alert">
            {error}
          </Alert>
        )}
        <Group className="modal-action-footer" justify="space-between">
          {preview && !recoveryFolder && (
            <Button variant="subtle" disabled={busy} onClick={selectZip}>{t('backup.chooseAnother')}</Button>
          )}
          <Group gap="xs" ml="auto">
            <Button variant="default" disabled={busy} onClick={onClose}>{t(recoveryFolder ? 'backup.later' : 'common:actions.cancel')}</Button>
            <Button
              loading={busy}
              disabled={!recoveryFolder && !pick && !canSubmit}
              onClick={recoveryFolder ? restartAndRestore : submit}
            >
              {t(recoveryFolder ? 'backup.restart' : pick ? 'backup.choose' : mode === 'backup' ? 'backup.save' : 'backup.prepare')}
            </Button>
          </Group>
        </Group>
      </Stack>
    </Modal>
  );
}
