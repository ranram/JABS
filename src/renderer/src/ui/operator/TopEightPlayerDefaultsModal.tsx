import { Button, Checkbox, Group, Modal, Stack, Text, TextInput } from '@mantine/core';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TopEightEntrant } from '@shared/topEight';
import { maxCharactersForGame, playerCharacters } from '@shared/characterTeams';
import { normalizeXHandle, playerLabel } from '@shared/playerLibrary';
import { api } from '../../api';
import { FloppyDiskIcon, IconLabel, OperatorIcon } from '../icons';
import { newLibraryPlayer } from '../players/newLibraryPlayer';
import { applyPlayerPreferenceEdits, type PlayerPreferenceEdits } from '../players/playerPreferenceEdits';
import { useOperatorNotifications } from './useOperatorNotifications';
import '../panelHeader.css';

type Props = {
  entrant: TopEightEntrant;
  gameKey: string;
  gameName: string;
  onSaved(patch: Partial<TopEightEntrant>): void;
  onClose(): void;
};

export function TopEightPlayerDefaultsModal({ entrant, gameKey, gameName, onSaved, onClose }: Props) {
  const { t } = useTranslation('operator');
  const notify = useOperatorNotifications();
  const characters = playerCharacters(entrant).slice(0, maxCharactersForGame(gameKey));
  const [newRecord] = useState(() => newLibraryPlayer(entrant.playerId ? entrant.name.trim() : ''));
  const [saveGame, setSaveGame] = useState(Boolean(characters.length));
  const [saveName, setSaveName] = useState(false);
  const [saveFlag, setSaveFlag] = useState(false);
  const [saveHandle, setSaveHandle] = useState(false);
  const [savePhoto, setSavePhoto] = useState(false);
  const [name, setName] = useState(entrant.name);
  const [photo, setPhoto] = useState(entrant.playerPhotoAssetId ?? '');
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const linked = Boolean(entrant.localPlayerId || entrant.playerId);
  const canSave = (saveGame || saveName || saveFlag || saveHandle || savePhoto) && (!saveName || Boolean(name.trim()));

  async function save() {
    if (working.current || !canSave) return;
    working.current = true;
    setBusy(true);
    try {
      const identity = { localPlayerId: entrant.localPlayerId, playerId: entrant.playerId };
      const [resolved] = linked ? await api.resolvePlayers([identity], gameKey) : [];
      const localId = entrant.localPlayerId ?? resolved?.localPlayerId;
      const player = localId
        ? await api.libraryPlayer(localId)
        : { ...newRecord, playerId: entrant.playerId ?? null };
      if (entrant.playerId && player.playerId !== entrant.playerId) {
        throw new Error(t('players.defaultsIdentityChanged'));
      }
      const edits: PlayerPreferenceEdits = { overrides: {}, games: {} };
      if (saveName || (!localId && !entrant.playerId)) {
        edits.overrides.name = (saveName ? name : entrant.name).trim();
      }
      if (saveFlag) {
        edits.overrides.country = entrant.country ?? '';
        edits.overrides.displayFlag = entrant.displayFlag ?? '';
        if ((player.overrides.country ?? player.imported.country ?? '') !== (entrant.country ?? '')) {
          edits.overrides.state = '';
        }
      }
      if (saveHandle) edits.overrides.xHandle = normalizeXHandle(entrant.xHandle);
      if (savePhoto) edits.overrides.playerPhotoAssetId = photo.trim();
      if (saveGame) {
        edits.games[gameKey] = {
          characters,
          characterAssetId: entrant.characterAssetId ?? null,
          portraitAssetId: entrant.portraitAssetId ?? null
        };
      }
      const { player: saved, warnings } = await api.saveLibraryPlayer(applyPlayerPreferenceEdits(player, edits));
      onSaved({
        localPlayerId: saved.localId,
        playerId: saved.playerId ?? undefined,
        ...(saveName ? { name: playerLabel(saved) } : {}),
        ...(savePhoto ? { playerPhotoAssetId: saved.overrides.playerPhotoAssetId || undefined } : {})
      });
      notify(
        t(warnings.length ? 'players.defaultsModerated' : 'players.defaultsSaved', { name: playerLabel(saved) }),
        warnings.length ? 'warning' : 'success'
      );
      onClose();
    } catch (error) {
      const message = error instanceof Error ? error.message : t('players.defaultsSaveFailed', { name: entrant.name });
      notify(message === 'players.blockedTag' ? t('players.blockedTag') : message, 'error');
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  return (
    <Modal
      opened
      onClose={() => !working.current && onClose()}
      title={
        <Text component="span" fw={800} size="lg">
          <IconLabel icon={FloppyDiskIcon}>{t('players.saveDefaults')}</IconLabel>
        </Text>
      }
      classNames={{ header: 'operator-section-header', title: 'operator-section-header-title' }}
      styles={{ body: { paddingTop: 'var(--mantine-spacing-md)' } }}
      centered
      size="md"
      closeOnClickOutside={false}
      closeOnEscape={!busy}
      withCloseButton={!busy}
    >
      <Stack gap="sm">
        <Text fw={600}>{entrant.name}</Text>
        <Text size="sm" c="dimmed">
          {t(linked ? 'players.saveDefaultsHelp' : 'players.saveNewDefaultsHelp')}
        </Text>
        <Checkbox
          label={t('players.saveGameDefaults', { game: gameName || gameKey })}
          description={characters.join(', ')}
          checked={saveGame}
          disabled={busy || !characters.length}
          onChange={(event) => setSaveGame(event.currentTarget.checked)}
        />
        <Checkbox
          label={t('players.saveNameDefault')}
          checked={saveName}
          disabled={busy}
          onChange={(event) => setSaveName(event.currentTarget.checked)}
        />
        {saveName && (
          <TextInput
            label={t('players.fields.name')}
            value={name}
            maxLength={200}
            disabled={busy}
            onChange={(event) => setName(event.currentTarget.value)}
          />
        )}
        <Checkbox
          label={t('players.saveFlagDefault')}
          checked={saveFlag}
          disabled={busy}
          onChange={(event) => setSaveFlag(event.currentTarget.checked)}
        />
        <Checkbox
          label={t('players.saveHandleDefault')}
          checked={saveHandle}
          disabled={busy}
          onChange={(event) => setSaveHandle(event.currentTarget.checked)}
        />
        <Checkbox
          label={t('players.savePhotoDefault')}
          checked={savePhoto}
          disabled={busy}
          onChange={(event) => setSavePhoto(event.currentTarget.checked)}
        />
        {savePhoto && (
          <TextInput
            label={t('players.fields.playerPhotoAssetId')}
            value={photo}
            maxLength={200}
            disabled={busy}
            onChange={(event) => setPhoto(event.currentTarget.value)}
          />
        )}
        <Group className="modal-action-footer" justify="flex-end">
          <Button
            loading={busy}
            disabled={!canSave}
            leftSection={<OperatorIcon icon={FloppyDiskIcon} />}
            onClick={() => void save()}
          >
            {t('players.saveDefaults')}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
