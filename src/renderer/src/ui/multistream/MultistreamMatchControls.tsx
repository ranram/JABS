import { Button, Group, Stack, Tooltip } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { scoreLimitForPlayer } from '@shared/gameProfiles';
import type { QueueContext, QueueEntry } from '@shared/matchQueue';
import type { PlayerSide, ReportOutcome, SelectedSetState } from '@shared/models';
import { startggReportReadiness } from '@shared/startggReporting';
import { QuickScore } from '../operator/ScoreControls';
import { ResultOutcomeButtons, useReportOutcome } from '../operator/ResultOutcomeControls';
import { localizedReadinessReason } from '../operator/operatorUtils';
import { queueEntrantKnown } from './multistreamMatches';

export type MultistreamScoring = {
  reportingEnabled: boolean;
  busy: boolean;
  onLiveScore(side: PlayerSide, score: number, updatedAt: string): void;
  onLiveReport(outcome?: ReportOutcome): void;
  onLiveReset(updatedAt: string): void;
  onQueuedReport(entry: QueueEntry, context: QueueContext, outcome?: ReportOutcome): void;
};

export function MultistreamMatchControls({
  match,
  live,
  entry,
  scoring,
  busy,
  onQueuedScore,
  onQueuedReset,
  onQueuedReport
}: {
  match: SelectedSetState;
  live?: SelectedSetState;
  entry: QueueEntry;
  scoring: MultistreamScoring;
  busy: boolean;
  onQueuedScore(side: PlayerSide, score: number): void;
  onQueuedReset(): void;
  onQueuedReport(outcome?: ReportOutcome): void;
}) {
  const { t } = useTranslation(['operator', 'common']);
  const reportSet = live ?? (match.offlineFormatConfirmed !== undefined
    ? match : { ...match, startggBestOf: match.startggBestOf ?? match.bestOf });
  const { outcome, choose, clear } = useReportOutcome(reportSet);
  const ready = queueEntrantKnown(entry, 0) && queueEntrantKnown(entry, 1);
  const disabled = busy || scoring.busy || !ready || live?.state === '3';
  const readiness = startggReportReadiness(reportSet, outcome);
  const reportReason = !scoring.reportingEnabled
    ? t('startgg.reportToken')
    : !readiness.ready
      ? localizedReadinessReason(readiness)
      : undefined;

  return (
    <Stack gap="xs">
      <Stack gap={4}>
        {(['one', 'two'] as const).map((side) => {
          const player = side === 'one' ? match.playerOne : match.playerTwo;
          return (
            <QuickScore
              key={side}
              layout="row"
              side={side}
              label={player.name}
              score={player.score}
              maxScore={scoreLimitForPlayer(live ?? match, side)}
              disabled={disabled}
              onChange={(score) => {
                clear();
                if (live) scoring.onLiveScore(side, score, live.updatedAt);
                else onQueuedScore(side, score);
              }}
              resultControls={
                scoring.reportingEnabled && (
                  <ResultOutcomeButtons
                    set={reportSet}
                    side={side}
                    outcome={outcome}
                    disabled={disabled}
                    onChange={choose}
                  />
                )
              }
            />
          );
        })}
      </Stack>
      <Group justify="flex-end" gap="xs">
        <Button
          size="compact-sm"
          variant="default"
          disabled={
            disabled || (match.playerOne.score === 0 && match.playerTwo.score === 0 && !outcome && !live?.upstreamReset)
          }
          onClick={() => {
            clear();
            if (live) scoring.onLiveReset(live.updatedAt);
            else onQueuedReset();
          }}
        >
          {t('common:actions.resetScores')}
        </Button>
        <Tooltip label={reportReason} disabled={!reportReason} multiline w={240}>
          <span tabIndex={reportReason ? 0 : undefined}>
            <Button
              size="compact-sm"
              disabled={disabled || Boolean(reportReason)}
              onClick={() => (live ? scoring.onLiveReport(outcome) : onQueuedReport(outcome))}
            >
              {t('live.report')}
            </Button>
          </span>
        </Tooltip>
      </Group>
    </Stack>
  );
}
