import { sortByLabel } from '../operator/operatorUtils';
import {
  Alert,
  Button,
  Group,
  Paper,
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  Text,
  UnstyledButton
} from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import type { QueueEntry } from '@shared/matchQueue';
import { multistreamMatches, multistreamSlots, queueEntrantIds, queueEntrantKnown } from './multistreamMatches';
import type { CountryOption, SelectedSetState } from '@shared/models';
import { MultistreamDetailsModal } from './MultistreamDetailsModal';
import { MultistreamMatchControls, type MultistreamScoring } from './MultistreamMatchControls';
import { gameProfiles } from '@shared/gameProfiles';
import { api } from '../../api';
import { useAssetRevision } from '../../hooks/useCatalogRevision';
import { queueBelongsToAnotherEvent, useMatchQueue } from '../operator/matchQueueContext';
import { OverlaySetup } from '../operator/OverlaySetup';

export function MultistreamPanel({
  localBaseUrl,
  countries,
  activeSet,
  scoring
}: {
  localBaseUrl?: string;
  countries: CountryOption[];
  activeSet?: SelectedSetState;
  scoring: MultistreamScoring;
}) {
  const { t, i18n } = useTranslation(['operator', 'common']);
  const queue = useMatchQueue();
  const revision = useAssetRevision();
  const [stylesFailed, setStylesFailed] = useState(false);
  const [custom, setCustom] = useState<{ value: string; label: string }[]>([]);
  const count = queue?.state?.multistreamCount ?? 0;
  const enabled = count > 0;
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    void api
      .customScoreboards()
      .then(({ scoreboards }) => {
        if (!active) return;
        setStylesFailed(false);
        setCustom(scoreboards.map(({ id, name }) => ({ value: 'custom:' + id, label: name })));
      })
      .catch(() => {
        if (active) setStylesFailed(true);
      });
    return () => {
      active = false;
    };
  }, [revision, enabled]);
  const [editing, setEditing] = useState<{ entry: QueueEntry; eventId: string }>();
  const context = queue?.state?.context;
  const selectedEventId = queue?.context?.eventId;
  const otherEvent = queueBelongsToAnotherEvent(context, queue?.context);
  const writeDisabled = otherEvent || !queue?.state || queue.busy || queue.state.status === 'loading';
  useEffect(() => setEditing(undefined), [context?.eventId, selectedEventId]);
  const slots = queue?.state ? multistreamSlots(queue.state, count) : [];
  const matches = multistreamMatches(queue?.state, count, activeSet);
  const editingEntry = slots.find(
    (entry) =>
      editing?.eventId === context?.eventId &&
      entry.setId === editing?.entry.setId &&
      entry.resultStatus !== 'reported' &&
      entry.entrantOneId === editing.entry.entrantOneId &&
      entry.entrantTwoId === editing.entry.entrantTwoId
  );
  function saveDetails(
    entry: QueueEntry,
    details: NonNullable<QueueEntry['boardDetails']>,
    temporaryNames?: [string, string]
  ) {
    if (otherEvent) return Promise.resolve(false);
    return (
      queue?.act({
        action: 'board-details',
        setId: entry.setId,
        entrantIds: queueEntrantIds(entry),
        boardDetails: details,
        temporaryNames
      }) ?? Promise.resolve(false)
    );
  }
  function saveScores(entry: QueueEntry, scores: [number | null, number | null]) {
    void saveDetails(entry, {
      round: entry.boardDetails?.round ?? entry.round ?? '',
      flags: entry.boardDetails?.flags ?? ['', ''],
      scores
    });
  }

  return (
    <Paper data-tutorial="multistream-panel" className="panel" p="md" withBorder>
      <Stack>
        {otherEvent && (
          <Alert color="yellow" role="status">
            {t('queue.otherEvent')}
          </Alert>
        )}
        <Group justify="space-between">
          <Group>
            <Text fw={600} id="multistream-count" data-tutorial="multistream-count">
              {t('multistream.count')}
            </Text>
            <SegmentedControl
              aria-labelledby="multistream-count"
              data={[{ value: '0', label: t('multistream.off') }, '2', '3', '4']}
              value={String(count)}
              disabled={writeDisabled}
              onChange={(value) => void queue?.act({ action: 'multistream', multistreamCount: Number(value) })}
            />
          </Group>
          <Button variant="default" disabled={!queue} onClick={() => queue?.open()}>
            {t('multistream.queue')}
          </Button>
        </Group>
        {enabled && <Select
          label={t('multistream.style')}
          searchable
          allowDeselect={false}
          disabled={writeDisabled}
          value={queue?.state?.multistreamStyle ?? 'auto'}
          data={[
            { value: 'auto', label: t('multistream.automatic') },
            ...sortByLabel(Object.values(gameProfiles), (profile) => profile.styleName, i18n.language).map(
              ({ id, styleName }) => ({ value: id, label: styleName })
            ),
            ...custom
          ]}
          onChange={(value) => value && void queue?.act({ action: 'multistream', multistreamStyle: value })}
        />}
        {enabled && stylesFailed && <Text size="sm" c="red" role="alert">{t('customScoreboard.loadFailed')}</Text>}
        {queue?.error && (
          <Text size="sm" c="red" role="alert">
            {queue.error}
          </Text>
        )}
        {enabled && <Text size="sm">{t('multistream.order')}</Text>}
        <SimpleGrid cols={2} spacing="xs" verticalSpacing="xs">
          {Array.from({ length: count }, (_, i) => {
            const entry = slots[i]?.resultStatus === 'reported' ? undefined : slots[i];
            const match = matches[i];
            const live =
              activeSet?.setId === entry?.setId && activeSet?.eventId === context?.eventId ? activeSet : undefined;
            return (
              <Paper key={i} withBorder p="sm">
                <Stack gap="xs">
                  <UnstyledButton
                    disabled={!entry || !context || otherEvent}
                    onClick={() => {
                      if (entry && context && !otherEvent) setEditing({ entry, eventId: context.eventId });
                    }}
                  >
                    <Text size="sm" fw={600}>
                      {i + 1} ·{' '}
                      {entry && match ? `${match.playerOne.name} vs ${match.playerTwo.name}` : t('multistream.empty')}
                    </Text>
                    {entry && match && (
                      <Text size="xs" c="dimmed">
                        {[match.round, t('common:match.bestOf', { count: match.bestOf })].filter(Boolean).join(' · ')}
                      </Text>
                    )}
                  </UnstyledButton>
                  {entry && match && context && (
                    <MultistreamMatchControls
                      key={entry.setId}
                      match={match}
                      live={live}
                      entry={entry}
                      scoring={scoring}
                      busy={writeDisabled}
                      onQueuedReport={(outcome) => scoring.onQueuedReport(entry, context, outcome)}
                      onQueuedReset={() => saveScores(entry, [0, 0])}
                      onQueuedScore={(side, score) => {
                        const scores: [number | null, number | null] = [
                          ...(entry.boardDetails?.scores ?? [null, null])
                        ];
                        scores[side === 'one' ? 0 : 1] = score;
                        saveScores(entry, scores);
                      }}
                    />
                  )}
                </Stack>
              </Paper>
            );
          })}
        </SimpleGrid>
        {!otherEvent && editing && editingEntry && (
          <MultistreamDetailsModal
            key={editingEntry.setId}
            entry={editing.entry}
            countries={countries}
            busy={writeDisabled}
            error={queue?.error}
            onClose={() => setEditing(undefined)}
            onSave={(round, flags, names) =>
              saveDetails(
                editingEntry,
                {
                  round,
                  flags,
                  scores:
                    queueEntrantKnown(editingEntry, 0) && queueEntrantKnown(editingEntry, 1)
                      ? (editingEntry.boardDetails?.scores ?? [null, null])
                      : [null, null]
                },
                names
              )
            }
          />
        )}
        <OverlaySetup localBaseUrl={localBaseUrl} source="multistream" hint={t('multistream.obs')} />
      </Stack>
    </Paper>
  );
}
