import { useEffect, useState } from 'react';
import {
  Alert,
  Tabs,
  Pagination,
  Button,
  Group,
  Modal,
  NumberInput,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput
} from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { defaultGameId, gameProfiles } from '@shared/gameProfiles';
import type { SelectedSetState } from '@shared/models';

import { GameSelect } from '../operator/GameSelect';
import { DownloadSimpleIcon, IconLabel, ListChecksIcon, OperatorIcon, TrashSimpleIcon, TrophyIcon } from '../icons';
import { DestructiveButton } from '../DestructiveButton';
import '../panelHeader.css';
import {
  historyGame,
  historyGameForSet,
  matchRecord,
  winRate,
  type MatchRow,
  type MatchList
} from '@shared/matchHistory';
import { useCatalogRevision } from '../../hooks/useCatalogRevision';
import { api } from '../../api';
import { MatchRecordTable, type RecordEntry } from './MatchRecordTable';
import { GameRecords } from './GameRecords';
import { MatchNote } from './MatchNote';
import { MatchImport } from './MatchImport';

import { PlayerPicker, type Choice } from './MatchPlayerPicker';
const localDate = (time: number) => {
  const d = new Date(time * 1000);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export function MatchHistory({
  active,
  initial,
  onClose
}: {
  active?: SelectedSetState;
  initial?: Choice;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation('operator');
  const [game, setGame] = useState<string>(active ? historyGameForSet(active) : defaultGameId);
  const [one, setOne] = useState<Choice | undefined>(initial);
  const [opponent, setTwo] = useState<Choice>();
  const two = one ? opponent : undefined;
  const [rows, setRows] = useState<MatchList>([]);
  const [page, setPage] = useState(1);
  const pageSize = 6;
  const [edit, setEdit] = useState<MatchRow>();
  const [original, setOriginal] = useState<RecordEntry>();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const [gameName, setGameName] = useState(active?.gameName || gameProfiles[active?.gameId ?? defaultGameId].label);
  const [importing, setImporting] = useState(false);

  const [loading, setLoading] = useState(false);
  const [revision, reload] = useState(0);
  const library = useCatalogRevision();
  const [seed] = useState(active);
  useEffect(() => {
    if (initial || !seed) return;
    let current = true;
    const players = [seed.playerOne, seed.playerTwo];
    const choice = (i: number, id?: string) => (id ? { label: players[i].name, value: id } : undefined);
    setOne(choice(0, players[0].localPlayerId));
    setTwo(choice(1, players[1].localPlayerId));
    void api
      .resolvePlayers(
        players.map(({ localPlayerId, playerId }) => ({ localPlayerId, playerId })),
        seed.gameId
      )
      .then(([a, b]) => {
        if (current) {
          setOne((prev) => prev ?? choice(0, a?.localPlayerId));
          setTwo((prev) => prev ?? choice(1, b?.localPlayerId));
        }
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [seed, initial]);
  useEffect(() => {
    let current = true;
    setPage(1);
    setRows([]);
    setError('');
    setLoading(!!one);
    if (one)
      void api
        .matches(game, one.value, two?.value)
        .then((data) => {
          if (current) setRows(data);
        })
        .catch(() => {
          if (current) setError(t('matches.failed'));
        })
        .finally(() => {
          if (current) setLoading(false);
        });
    return () => {
      current = false;
    };
  }, [game, one, two, revision, library, active?.updatedAt, t]);
  const { wins, losses, gameWins, gameLosses, scored } = matchRecord(rows, one?.value ?? '');
  const setRate = winRate(wins, losses);
  const gameRate = winRate(gameWins, gameLosses);
  const linked = original && original.source !== 'manual';
  const valid = one && two && one.value !== two.value;
  const first = one ?? (original && { value: original.result.winner, label: original.winnerName ?? '' });
  const second =
    two ??
    (original && {
      value: original.result.winner === first?.value ? original.result.loser : original.result.winner,
      label: original.opponent
    });

  function begin(entry?: RecordEntry, remove = false) {
    if (!entry && (!one || !two)) return;
    setOriginal(entry);
    setConfirm(remove);
    setError('');
    if (remove) return;
    setEdit(
      entry?.result ?? {
        id: '',
        event: '',
        round: '',
        winner: one!.value,
        loser: two!.value,
        high: null,
        low: null,
        played: Math.floor(Date.now() / 1000),
        online: null
      }
    );
  }
  async function save(remove = false) {
    const result = remove ? original?.result : edit;
    if (!result) return;
    setBusy(true);
    setError('');
    try {
      await api.saveMatch(game, result, remove, original?.result);
      setEdit(undefined);
      setConfirm(false);
      reload((n) => n + 1);
    } catch {
      setError(t('matches.failed'));
    } finally {
      setBusy(false);
    }
  }
  function cancelDelete() {
    if (busy) return;
    setConfirm(false);
    setError('');
  }
  const pending = confirm && original?.result;
  return (
    <Modal
      opened
      size="min(920px, 96vw)"
      title={
        <Text component="span" fw={800} size="lg">
          <IconLabel icon={ListChecksIcon}>{t('matches.title')}</IconLabel>
        </Text>
      }
      classNames={{ header: 'operator-section-header', title: 'operator-section-header-title' }}
      styles={{ body: { paddingTop: 'var(--mantine-spacing-md)' } }}
      closeOnClickOutside={false}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      {pending && first && second && (
        <Modal
          opened
          centered
          size="md"
          title={<Text fw={700}>{t('matches.delete')}</Text>}
          onClose={cancelDelete}
          closeOnClickOutside={false}
        >
          <Stack gap="md">
            <Paper withBorder p="sm" radius="md">
              <Text fw={700} style={{ overflowWrap: 'anywhere' }}>
                {pending.winner === first.value ? first.label : second.label}
                {pending.high === null ? ' vs. ' : `  ${pending.high}–${pending.low}  `}
                {pending.winner === first.value ? second.label : first.label}
              </Text>
              <Text size="sm" c="dimmed" mt={4} style={{ overflowWrap: 'anywhere' }}>
                {[pending.event, pending.round, new Date(pending.played * 1000).toLocaleDateString(i18n.language)]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </Paper>
            <Text size="sm">{t('matches.deleteHint')}</Text>
            {error && <Alert color="red">{error}</Alert>}
            <Group justify="end" gap="xs">
              <Button variant="default" data-autofocus disabled={busy} onClick={cancelDelete}>
                {t('matches.cancel')}
              </Button>
              <DestructiveButton
                leftSection={<OperatorIcon icon={TrashSimpleIcon} />}
                loading={busy}
                onClick={() => void save(true)}
              >
                {t('players.confirmDelete')}
              </DestructiveButton>
            </Group>
          </Stack>
        </Modal>
      )}
      <Tabs value={importing ? 'import' : 'records'} onChange={(v) => setImporting(v === 'import')}>
        <Tabs.List mb="md">
          <Tabs.Tab value="records" leftSection={<OperatorIcon icon={TrophyIcon} />} disabled={busy}>
            {t('matches.records')}
          </Tabs.Tab>
          <Tabs.Tab value="import" leftSection={<OperatorIcon icon={DownloadSimpleIcon} />} disabled={!!edit || busy}>
            {t('matches.import')}
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="import">
          <MatchImport slug={active?.tournamentSlug} onSaving={setBusy} onDone={() => reload((n) => n + 1)} />
        </Tabs.Panel>
        <Tabs.Panel value="records">
          <Stack gap="sm">
            <SimpleGrid cols={{ base: 1, sm: 3 }}>
              <GameSelect
                tournamentLoaded={false}
                preparation={{ loading: false }}
                label={t('players.game')}
                gameName={gameName}
                disabled={!!edit}
                onChange={(choice) => {
                  setGame(choice.videogameId ? historyGame(choice) : choice.id);
                  setGameName(choice.name);
                }}
              />
              <PlayerPicker
                label={t('matches.player')}
                player={one}
                disabled={!!edit}
                choose={(next) => {
                  setOne(next);
                  setTwo(undefined);
                }}
              />
              <PlayerPicker label={t('matches.opponent')} player={two} disabled={!!edit || !one} choose={setTwo} />
            </SimpleGrid>
            {!one && (
              <div hidden={!!edit}>
                <GameRecords
                  edit={begin}
                  key={game}
                  game={game}
                  pageSize={pageSize}
                  revision={revision}
                  library={library}
                  compare={(rival, winner) => {
                    setOne(winner);
                    setTwo(rival);
                  }}
                />
              </div>
            )}
            {error && !confirm && <Alert color="red">{error}</Alert>}
            {edit && first && second ? (
              <Paper withBorder p="md">
                <Stack>
                  {linked && (
                    <Text size="sm" c="dimmed">
                      {t(original.source === 'startgg' ? 'matches.importCorrection' : 'matches.localCorrection')}
                    </Text>
                  )}
                  <SimpleGrid cols={2}>
                    <Select
                      label={t('matches.winner')}
                      data={[first, second]}
                      allowDeselect={false}
                      value={edit.winner}
                      onChange={(v) => {
                        if (v) setEdit({ ...edit, winner: v, loser: v === first.value ? second.value : first.value });
                      }}
                    />
                    <TextInput
                      disabled={linked}
                      type="date"
                      label={t('matches.date')}
                      value={edit.played ? localDate(edit.played) : ''}
                      onChange={(e) =>
                        setEdit({ ...edit, played: Date.parse(e.currentTarget.value + 'T12:00:00') / 1000 || 0 })
                      }
                    />
                    {(['high', 'low'] as const).map((field) => (
                      <NumberInput
                        key={field}
                        label={t(field === 'high' ? 'matches.high' : 'matches.low')}
                        min={0}
                        allowDecimal={false}
                        value={edit[field] ?? ''}
                        onChange={(v) => setEdit({ ...edit, [field]: typeof v === 'number' ? v : null })}
                      />
                    ))}
                    <TextInput
                      disabled={linked}
                      label={t('matches.event')}
                      maxLength={100}
                      value={edit.event}
                      onChange={(e) => setEdit({ ...edit, event: e.currentTarget.value })}
                    />
                    <Select
                      disabled={original?.source === 'startgg'}
                      label={t('matches.mode')}
                      allowDeselect={false}
                      data={['unknown', 'online', 'offline'].map((value, i) => ({
                        value,
                        label: [t('matches.unknown'), t('matches.online'), t('matches.offline')][i]
                      }))}
                      value={edit.online === null ? 'unknown' : edit.online ? 'online' : 'offline'}
                      onChange={(v) => setEdit({ ...edit, online: v === 'unknown' ? null : v === 'online' })}
                    />
                  </SimpleGrid>
                  <Group className="modal-action-footer" justify="end">
                      <Button
                      variant="default"
                      disabled={busy}
                      onClick={() => {
                        setEdit(undefined);
                        setError('');
                      }}
                    >
                      {t('matches.cancel')}
                    </Button>
                    <Button
                      loading={busy}
                      disabled={
                        !edit.played ||
                        ((edit.high !== null || edit.low !== null) &&
                          (edit.high === null || edit.low === null || edit.high <= edit.low))
                      }
                      onClick={() => void save()}
                    >
                      {t('matches.save')}
                    </Button>
                  </Group>
                </Stack>
              </Paper>
            ) : (
              one && (
                <>
                  <Group justify="space-between">
                    {!loading && (
                      <Stack gap={2}>
                        <Group gap="xl">
                          <Text fw={700}>
                            {t('matches.setRecord', { wins, losses })}
                            {setRate && ` (${setRate})`}
                          </Text>
                          <Text fw={700}>
                            {t('matches.gameRecord', { score: scored ? `${gameWins}–${gameLosses}` : '—' })}
                            {gameRate && ` (${gameRate})`}
                          </Text>
                        </Group>
                        {scored < rows.length && (
                          <Text size="xs" c="dimmed">
                            {t('matches.coverage', { scored, total: rows.length })}
                          </Text>
                        )}
                      </Stack>
                    )}
                    {two && valid && (
                      <Button size="compact-sm" onClick={() => begin()}>
                        {t('matches.add')}
                      </Button>
                    )}
                  </Group>
                  {loading ? (
                    <Text>{t('matches.loading')}</Text>
                  ) : (
                    !rows.length && !error && <Text>{t('matches.empty')}</Text>
                  )}
                  {rows.length > 0 && (
                    <MatchRecordTable
                      rows={rows.slice((page - 1) * pageSize, page * pageSize)}
                      player={one.value}
                      paired={Boolean(two)}
                      compare={setTwo}
                      edit={begin}
                    />
                  )}
                  {rows.length > pageSize && (
                    <Pagination
                      mx="auto"
                      size="sm"
                      value={page}
                      total={Math.ceil(rows.length / pageSize)}
                      onChange={setPage}
                    />
                  )}
                  {two && valid && (
                    <MatchNote
                      key={[game, one.value, two.value].join()}
                      game={game}
                      player={one.value}
                      opponent={two.value}
                    />
                  )}
                </>
              )
            )}
          </Stack>
        </Tabs.Panel>
      </Tabs>
    </Modal>
  );
}
