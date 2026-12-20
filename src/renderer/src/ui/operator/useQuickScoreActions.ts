import type { NoticeSink } from './operatorNotice';
import { useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { useTranslation } from 'react-i18next';
import { resolveGameProfile, type GameId } from '@shared/gameProfiles';
import type { QueueContext, QueueEntry } from '@shared/matchQueue';
import { characterTeamSelection } from '@shared/characterTeams';
import type { SelectedSetState, SetSummary, StartggResultMeta, ReportOutcome } from '@shared/models';
import { reportOutcomeText, reportConfirmationText } from './ResultOutcomeControls';
import { startggReportReadiness, type StartggReportReadiness } from '@shared/startggReporting';
import type { StartggGateway } from '@shared/startggGateway';
import { errorMessage, setQuickScoreValue } from './operatorUtils';
import { restoreModeratedSet, restoreModeratedSummary } from './moderationRefresh';

type UseQuickScoreActionsOptions = {
  startgg: StartggGateway;
  setLoadGameId: GameId;
  selectedEventId: string;
  tournamentSlug: string;
  assetCatalogSlug?: string;
  setMessage: NoticeSink;
  setTokenVerified: Dispatch<SetStateAction<boolean>>;
  refreshAfterReport(): Promise<boolean>;
  readinessReason(readiness: StartggReportReadiness): string;
};

const missingSetReadiness = {
  ready: false as const,
  reason: 'Load a start.gg set before reporting a result.',
  reasonCode: 'set-missing' as const
};

export function useQuickScoreActions({
  startgg,
  setLoadGameId,
  selectedEventId,
  tournamentSlug,
  assetCatalogSlug,
  setMessage,
  setTokenVerified,
  refreshAfterReport,
  readinessReason
}: UseQuickScoreActionsOptions) {
  const { t } = useTranslation('operator');
  const selectedEvent = useRef(selectedEventId);
  selectedEvent.current = selectedEventId;
  const [target, setTarget] = useState<SetSummary>();
  const [scoreState, setScoreState] = useState<SelectedSetState>();
  const [baseline, setBaseline] = useState<SelectedSetState>();
  const [loading, setLoading] = useState(false);
  const [receipt, setReceipt] = useState<string>();
  const readiness = scoreState ? startggReportReadiness(scoreState) : missingSetReadiness;

  function recordResult(result: StartggResultMeta): void {
    setTokenVerified(result.source === 'live');
  }

  function open(set: SetSummary): void {
    setTarget(set);
    setScoreState(undefined);
    setBaseline(undefined);
    setReceipt(undefined);
  }

  function close(): void {
    if (loading) return;
    setTarget(undefined);
    setScoreState(undefined);
    setBaseline(undefined);
    setReceipt(undefined);
  }

  async function begin(nextTarget = target, closeOnFailure = false): Promise<void> {
    if (!nextTarget || loading) return;
    setLoading(true);
    setReceipt(undefined);
    try {
      const response = await inspect(nextTarget.id);
      recordResult(response);
      setScoreState(response.selectedSet);
      setBaseline(response.selectedSet);
    } catch (error) {
      setTokenVerified(false);
      setMessage(errorMessage(error, t('messages.quickLoadFailed')), 'error');
      if (closeOnFailure) setTarget(undefined);
    } finally {
      setLoading(false);
    }
  }

  function inspect(setId: string, context?: QueueContext) {
    return startgg.inspectStartggSet(setId, context ? resolveGameProfile(context.gameId).id : setLoadGameId, {
      eventId: context?.eventId ?? (selectedEventId || undefined),
      tournamentSlug: context?.tournamentSlug ?? (tournamentSlug || undefined),
      assetCatalogSlug: context ? context.assetCatalogSlug : assetCatalogSlug
    });
  }

  async function reportQueued(entry: QueueEntry, context: QueueContext, outcome?: ReportOutcome) {
    if (loading || target || selectedEvent.current !== context.eventId) return;
    setLoading(true);
    try {
      const response = await inspect(entry.setId, context);
      if (selectedEvent.current !== context.eventId) return;
      recordResult(response);
      const fresh = response.selectedSet;
      await submitReport(applyQueuedScores(fresh, entry, context.eventId), fresh, outcome);
    } catch (error) {
      setTokenVerified(false);
      setMessage(errorMessage(error, t('messages.quickLoadFailed')), 'error');
    } finally {
      setLoading(false);
    }
  }

  async function refreshModerated(): Promise<void> {
    if (!target) return;
    const response = await inspect(target.id);
    recordResult(response);
    setTarget((current) => (current ? restoreModeratedSummary(current, response.selectedSet) : current));
    setScoreState((current) => (current ? restoreModeratedSet(current, response.selectedSet) : current));
    setBaseline((current) => (current ? restoreModeratedSet(current, response.selectedSet) : current));
  }

  async function changeFormat(bestOf: number) {
    if (loading || !scoreState?.eventId || scoreState.offlineFormatConfirmed === undefined) return;
    setLoading(true);
    try {
      await startgg.saveOfflineFormat(scoreState.eventId, bestOf);
      setScoreState({ ...scoreState, bestOf, offlineFormatConfirmed: true });
    } catch (error) {
      setMessage(errorMessage(error, t('messages.quickLoadFailed')), 'error');
    } finally {
      setLoading(false);
    }
  }

  function changeScore(side: 'one' | 'two', score: number): void {
    setScoreState((current) => (current ? setQuickScoreValue(current, side, score) : current));
  }

  function changeCharacters(side: 'one' | 'two', characters: string[]): void {
    setScoreState((current) => {
      if (!current) return current;
      const playerKey = side === 'one' ? 'playerOne' : 'playerTwo';
      return {
        ...current,
        [playerKey]: {
          ...current[playerKey],
          ...characterTeamSelection(characters, current[playerKey])
        }
      };
    });
  }

  function resetScores(): void {
    setScoreState((current) =>
      current
        ? {
            ...current,
            gameHistory: [],
            playerOne: { ...current.playerOne, score: 0 },
            playerTwo: { ...current.playerTwo, score: 0 }
          }
        : current
    );
  }

  async function report(outcome?: ReportOutcome): Promise<void> {
    if (loading) return;
    if (!scoreState || !baseline) {
      setMessage(t('messages.quickSetRequired'), 'warning');
      return;
    }
    setLoading(true);
    try {
      await submitReport(scoreState, baseline, outcome, (message, state) => {
        setReceipt(message);
        setScoreState((current) => (current ? { ...current, state } : current));
      });
    } finally {
      setLoading(false);
    }
  }

  async function submitReport(
    scoreState: SelectedSetState,
    baseline: SelectedSetState,
    outcome?: ReportOutcome,
    onAccepted?: (message: string, state: string | undefined) => void
  ) {
    const readiness = startggReportReadiness(scoreState, outcome);
    if (!readiness.ready) {
      setMessage(readinessReason(readiness), 'warning');
      return;
    }
    const result = readiness.result;
    if (!window.confirm(reportConfirmationText(scoreState, result, 'quick'))) return;

    try {
      const response = await startgg.quickReportStartggSet({
        setId: result.setId,
        outcome,
        gameId: scoreState.gameId,
        assetCatalogSlug: scoreState.assetCatalogSlug,
        expected: {
          state: baseline.state,
          bestOf: baseline.startggBestOf,
          playerOneEntrantId: baseline.playerOne.entrantId,
          playerTwoEntrantId: baseline.playerTwo.entrantId,
          playerOneScore: baseline.playerOne.score,
          playerTwoScore: baseline.playerTwo.score
        },
        playerOneScore: scoreState.playerOne.score,
        playerTwoScore: scoreState.playerTwo.score,
        gameHistory: scoreState.gameHistory,
        confirmed: true
      });
      setTokenVerified(true);
      const characterNotice =
        response.reportedCharacterSelectionCount > 0
          ? ` ${t('messages.characterSelectionsReported', {
              count: response.reportedCharacterSelectionCount
            })}`
          : '';
      const nextReceipt = outcome
        ? `${reportOutcomeText(scoreState, outcome)} ${t('outcomes.accepted')}`
        : `${t('messages.quickReceipt', {
            winner: result.winnerName,
            winnerScore: result.winnerScore,
            loserScore: result.loserScore,
            setId: response.reportedSetId,
            completion: response.reportedSetState === '3' ? t('messages.markedComplete') : ''
          })}${characterNotice}`;
      onAccepted?.(nextReceipt, response.reportedSetState);
      const refreshed = await refreshAfterReport();
      setMessage(
        refreshed ? nextReceipt : `${nextReceipt} ${t('messages.selectorRefreshFailed')}`,
        refreshed ? 'success' : 'warning'
      );
    } catch (error) {
      setTokenVerified(false);
      setMessage(errorMessage(error, t('messages.quickReportFailed')), 'error');
    }
  }

  return {
    target,
    scoreState,
    loading,
    receipt,
    readiness,
    open,
    reportQueued,
    close,
    begin,
    refreshModerated,
    changeFormat,
    changeScore,
    changeCharacters,
    resetScores,
    report
  };
}

export function applyQueuedScores(set: SelectedSetState, entry: QueueEntry, eventId: string): SelectedSetState {
  const ids = [entry.entrantOneId, entry.entrantTwoId];
  const one = ids.indexOf(set.playerOne.entrantId);
  const two = ids.indexOf(set.playerTwo.entrantId);
  if (set.eventId !== eventId || one < 0 || two < 0 || one === two) {
    throw new Error('The queued match is unavailable.');
  }
  if (set.state === '3') return set;
  const scores = entry.boardDetails?.scores;
  const oneScore = scores?.[one] ?? set.playerOne.score;
  const twoScore = scores?.[two] ?? set.playerTwo.score;
  if (oneScore === set.playerOne.score && twoScore === set.playerTwo.score) return set;
  return {
    ...set,
    // Only totals are available from the scoreboard. Keep no invented game order.
    gameHistory: undefined,
    playerOne: { ...set.playerOne, score: oneScore },
    playerTwo: { ...set.playerTwo, score: twoScore }
  };
}
