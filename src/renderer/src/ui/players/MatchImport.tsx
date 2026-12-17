import { useContext, useEffect, useRef, useState } from 'react';
import { Alert, Button, Group, Progress, MultiSelect, Textarea, Select, Stack, Text, TextInput } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { historyGame } from '@shared/matchHistory';
import { loadGameCatalog } from '../operator/GameSelect';
import { MatchImportPreview } from './MatchImportPreview';
import { LoadedTournamentContext } from './LoadedTournamentContext';
import type { MatchPage } from '@shared/matchHistory';
import { combine, eligibleForImport, paced, readEvent, tournamentSlugs, type EventChoice } from './matchImportQueue';
import { api } from '../../api';
import type { Choice } from './MatchPlayerPicker';

export function MatchImport({
  slug,
  onSaving,
  onDone
}: {
  slug?: string;
  onSaving: (saving: boolean) => void;
  onDone: () => void;
}) {
  const { t } = useTranslation('operator');
  const [input, setInput] = useState(slug ?? '');

  const [gameIds, setGameIds] = useState<string[]>([]);
  const [options, setOptions] = useState<{ value: string; label: string }[]>([]);
  async function openGames() {
    if (options.length) return;
    try {
      const { games } = await loadGameCatalog();
      setOptions(
        games.map(({ id, name }) => ({ value: id, label: name })).sort((a, b) => a.label.localeCompare(b.label))
      );
    } catch {
      setError(t('matches.failed'));
    }
  }
  const loaded = useContext(LoadedTournamentContext);
  const [events, setEvents] = useState<EventChoice[]>([]);
  const [ids, setIds] = useState<string[]>([]);
  const [saved, setSaved] = useState<number>();
  const [preview, setPreview] = useState<ReturnType<typeof combine>>();
  const batch = preview?.batch;
  const [error, setError] = useState('');
  const [skipped, setSkipped] = useState<string[]>([]);
  const [progress, setProgress] = useState('');
  const [percent, setPercent] = useState(0);
  const [busy, setBusy] = useState(false);
  const [mapping, setMapping] = useState<Record<string, Choice | undefined>>({});
  const pages = useRef(new Map<string, MatchPage>());
  const current = useRef<AbortController | null>(null);
  useEffect(() => () => current.current?.abort(), []);
  async function run(action: (signal: AbortSignal) => Promise<void>) {
    const controller = new AbortController();
    current.current = controller;
    setBusy(true);
    setError('');
    setPercent(0);
    try {
      await action(controller.signal);
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : t('matches.failed'));
    } finally {
      current.current = null;
      setBusy(false);
      setProgress('');
    }
  }
  function reset() {
    setError('');
    setSaved(undefined);
    setPreview(undefined);
    setIds([]);
    setMapping({});
    pages.current.clear();
  }
  const wait = () => setProgress(t('matches.wait'));
  async function pick(choices: EventChoice[], values: string[], signal: AbortSignal) {
    setSaved(undefined);
    setPreview(undefined);
    setIds(values);
    const selected = choices.filter((e) => values.includes(e.id));
    if (!selected.length) return;
    for (const [i, event] of selected.entries()) {
      if (pages.current.has(event.id)) continue;
      const data = await readEvent(event.id, signal, wait, (page, pages) => {
        setProgress([event.slug, event.name, t('matches.page', { page, pages })].join(' · '));
        setPercent((100 * (i + (page - 1) / pages)) / selected.length);
      });
      signal.throwIfAborted();
      pages.current.set(event.id, data);
    }
    setPreview(combine(selected, pages.current));
  }
  async function find(signal: AbortSignal, useLoaded = false) {
    reset();
    setEvents([]);
    setSkipped([]);
    const text = useLoaded ? loaded!.loadedTournamentSlug : input;
    if (useLoaded) setInput(text);
    const slugs = tournamentSlugs(text);
    setProgress(t('matches.find'));
    const catalog = await loadGameCatalog();
    const games = new Set(catalog.games.map((g) => g.id).filter((id) => !gameIds.length || gameIds.includes(id)));
    const choices = new Map<string, EventChoice>();
    const selected = new Set<string>();
    const unavailable: string[] = [];
    for (const [i, slug] of slugs.entries()) {
      signal.throwIfAborted();
      setProgress(i + 1 + ' / ' + slugs.length + ' · ' + slug);
      setPercent((100 * i) / slugs.length);
      try {
        const tournament = useLoaded ? loaded! : await paced(signal, wait, () => api.events(slug));
        const eligible = tournament.events.flatMap((e) =>
          e.videogame && games.has(e.videogame.id) && eligibleForImport(e)
            ? [{ ...e, slug, videogame: e.videogame }]
            : []
        );
        for (const event of eligible) choices.set(event.id, event);
        if (!eligible.length) unavailable.push(slug + ' · ' + t('matches.noEvents'));
        if (gameIds.length || eligible.length === 1) eligible.forEach((event) => selected.add(event.id));
        else if (useLoaded && eligible.some((e) => e.id === loaded?.selectedEventId))
          selected.add(loaded!.selectedEventId);
      } catch (e) {
        signal.throwIfAborted();
        unavailable.push(slug + ' · ' + (e instanceof Error ? e.message : t('matches.failed')));
      }
    }
    const found = [...choices.values()];
    setEvents(found);
    setSkipped(unavailable);
    await pick(found, [...selected], signal);
  }
  const missing = Object.entries(batch?.players ?? {}).filter(([, p]) => !p.local && !p.remote);
  const added = new Set(
    Object.values(batch?.players ?? {})
      .filter((p) => !p.local && p.remote)
      .map((p) => p.remote)
  ).size;
  async function commit() {
    if (!batch) return;
    onSaving(true);
    try {
      const batches = events
        .filter((e) => ids.includes(e.id))
        .map((event) => {
          const data = pages.current.get(event.id)!;
          const players = { ...data.players };
          for (const [id, p] of Object.entries(players)) {
            if (!p.remote && !p.local) players[id] = { ...p, local: mapping[event.id + '-' + id]?.value ?? null };
          }
          return { ...data, players, game: historyGame(event.videogame) };
        });
      const { count } = await api.importMatches(batches);
      reset();
      setSaved(count);
      onDone();
    } finally {
      onSaving(false);
    }
  }
  return (
    <Stack>
      <MultiSelect
        searchable
        clearable
        limit={50}
        label={t('matches.importGames')}
        description={t('matches.importHint')}
        data={options}
        value={gameIds}
        disabled={busy}
        onDropdownOpen={() => void openGames()}
        onChange={(values) => {
          setGameIds(values);
          setEvents([]);
          setSkipped([]);
          reset();
        }}
      />
      <Textarea
        label={t('matches.tournament')}
        rows={3}
        disabled={busy}
        value={input}
        onChange={(e) => {
          setInput(e.currentTarget.value);
          setEvents([]);
          setSkipped([]);
          reset();
        }}
      />
      <Group justify="space-between">
        <Button
          variant="default"
          disabled={busy || !loaded?.loadedTournamentSlug}
          onClick={() => void run((signal) => find(signal, true))}
        >
          {t('matches.loaded')}
        </Button>
        <Button disabled={busy || !input.trim()} onClick={() => void run(find)}>
          {t('matches.find')}
        </Button>
      </Group>
      {!!skipped.length && (
        <Alert color="yellow" mah={110} style={{ overflow: 'auto' }}>
          {skipped.map((item) => (
            <div key={item}>{item}</div>
          ))}
        </Alert>
      )}
      {events.length === 1 && (
        <Group grow>
          <Select
            label={t('matches.chooseEvent')}
            disabled={busy}
            data={events.map((e) => ({ value: e.id, label: e.name }))}
            value={ids[0] ?? null}
            onChange={(id) => void run((signal) => pick(events, id ? [id] : [], signal))}
          />
          <TextInput label={t('players.game')} readOnly value={ids.length ? events[0].videogame.name : ''} />
        </Group>
      )}
      {events.length > 1 && (
        <MultiSelect
          searchable
          clearable
          label={t('matches.events')}
          disabled={busy}
          data={events.map((e) => ({ value: e.id, label: [e.slug, e.name, e.videogame.name].join(' · ') }))}
          value={ids}
          onChange={(values) => void run((signal) => pick(events, values, signal))}
        />
      )}
      {error && <Alert color="red">{error}</Alert>}
      {saved !== undefined && <Alert color="green">{t('matches.imported', { count: saved })}</Alert>}
      {progress && (
        <Stack className="modal-action-footer" gap="xs">
          <Group justify="space-between">
            <Text flex={1} style={{ overflowWrap: 'anywhere' }}>
              {progress}
            </Text>
            <Button
              variant="default"
              onClick={() => {
                current.current?.abort();
                reset();
              }}
            >
              {t('matches.cancel')}
            </Button>
          </Group>
          <Progress value={percent} />
        </Stack>
      )}
      {batch && (
        <MatchImportPreview
          batch={batch}
          labels={ids.length > 1 ? preview?.labels : undefined}
          added={added}
          missing={missing}
          mapping={mapping}
          busy={busy}
          choose={(id, choice) => setMapping((prev) => ({ ...prev, [id]: choice }))}
        />
      )}
      {batch && (
        <Group className="modal-action-footer" justify="end">
          <Button variant="default" disabled={busy} onClick={reset}>
            {t('matches.cancel')}
          </Button>
          <Button
            loading={busy}
            disabled={(!batch.results.length && !batch.excluded.length) || missing.some(([id]) => !mapping[id])}
            onClick={() => void run(commit)}
          >
            {t('matches.confirm')}
          </Button>
        </Group>
      )}
    </Stack>
  );
}
