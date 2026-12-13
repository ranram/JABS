import { Button, Group, Modal, Stack, Tabs, Text, TextInput } from '@mantine/core';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { normalizeXHandle, playerLabel } from '@shared/playerLibrary';
import { api } from '../../api';
import { IconLabel, PlusIcon } from '../icons';
import { useOperatorNotifications } from '../operator/useOperatorNotifications';
import { PlayerProfileLookup } from './PlayerProfileLookup';
import { newLibraryPlayer } from './newLibraryPlayer';
import '../panelHeader.css';

export function QuickAddPlayer({ onClose }: { onClose(): void }) {
  const { t } = useTranslation('operator');
  const notify = useOperatorNotifications();
  const [localDraft] = useState(() => newLibraryPlayer());
  const [name, setName] = useState('');
  const [sponsor, setSponsor] = useState('');
  const [handle, setHandle] = useState('');
  const [busy, setBusy] = useState(false);
  const working = useRef(false);

  async function submit(work: () => Promise<void>) {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    try {
      await work();
      onClose();
    } catch (error) {
      const message = error instanceof Error ? error.message : t('players.actionFailed');
      notify(message === 'players.blockedTag' ? t('players.blockedTag') : message, 'error');
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  async function lookup(reference: string) {
    const result = await api.lookupLibraryPlayer(reference);
    const key = result.source === 'local' ? 'players.alreadyInDatabase' : 'players.lookupImported';
    notify(t(key, { name: playerLabel(result.player) }), result.source === 'local' ? 'info' : 'success');
  }

  async function saveLocal() {
    const overrides: Record<string, string> = { name: name.trim() };
    if (sponsor.trim()) overrides.prefix = sponsor.trim();
    const xHandle = normalizeXHandle(handle);
    if (xHandle) overrides.xHandle = xHandle;
    const { player: saved, warnings } = await api.saveLibraryPlayer({ ...localDraft, overrides });
    notify(
      t(warnings.length ? 'players.defaultsModerated' : 'players.playerAdded', { name: playerLabel(saved) }),
      warnings.length ? 'warning' : 'success'
    );
  }

  return (
    <Modal
      opened
      onClose={() => !working.current && onClose()}
      centered
      size="md"
      title={
        <Text component="span" fw={800} size="lg">
          <IconLabel icon={PlusIcon}>{t('players.quickAdd')}</IconLabel>
        </Text>
      }
      classNames={{ header: 'operator-section-header', title: 'operator-section-header-title' }}
      styles={{ body: { paddingTop: 'var(--mantine-spacing-md)' } }}
      closeOnClickOutside={false}
      closeOnEscape={!busy}
      withCloseButton={!busy}
    >
      <Tabs defaultValue="startgg">
        <Tabs.List>
          <Tabs.Tab value="startgg" disabled={busy}>
            {t('players.lookupLabel')}
          </Tabs.Tab>
          <Tabs.Tab value="local" disabled={busy}>
            {t('players.localPlayer')}
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="startgg" pt="md">
          <PlayerProfileLookup
            loading={busy}
            disabled={busy}
            onLookup={(reference) => void submit(() => lookup(reference))}
          />
        </Tabs.Panel>
        <Tabs.Panel value="local" pt="md">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (name.trim()) void submit(saveLocal);
            }}
          >
            <Stack gap="sm">
              <TextInput
                required
                label={t('players.fields.name')}
                maxLength={200}
                value={name}
                disabled={busy}
                onChange={(event) => setName(event.currentTarget.value)}
              />
              <TextInput
                label={t('players.fields.prefix')}
                maxLength={200}
                value={sponsor}
                disabled={busy}
                onChange={(event) => setSponsor(event.currentTarget.value)}
              />
              <TextInput
                label={t('players.fields.xHandle')}
                maxLength={200}
                value={handle}
                disabled={busy}
                onChange={(event) => setHandle(event.currentTarget.value)}
              />
              <Group className="modal-action-footer" justify="flex-end">
                <Button type="submit" loading={busy} disabled={!name.trim()}>
                  {t('players.save')}
                </Button>
              </Group>
            </Stack>
          </form>
        </Tabs.Panel>
      </Tabs>
    </Modal>
  );
}
