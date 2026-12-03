// @vitest-environment happy-dom
import { act } from 'react';
import { expect, it, vi } from 'vitest';
import type { SelectedSetState } from '@shared/models';
import type { StartggGateway } from '@shared/startggGateway';
import { initializeI18n } from '../../i18n';
import { deferred, mountView } from '../../hooks/hookTestHarness';
import { useQuickScoreActions } from '../operator/useQuickScoreActions';
import { localizedReadinessReason } from '../operator/operatorUtils';

it('opens one confirmation for a queued first-to-three result and submits only when accepted', async () => {
  await initializeI18n();
  const current: SelectedSetState = {
    setId: '123',
    eventId: 'local',
    displayName: 'Weekly',
    state: '2',
    gameId: 'street-fighter-6',
    bestOf: 5,
    startggBestOf: 5,
    updatedAt: '2026-12-02T00:00:00Z',
    playerOne: { entrantId: 'a', name: 'Alpha', score: 0 },
    playerTwo: { entrantId: 'b', name: 'Beta', score: 1 }
  };
  const inspectStartggSet = vi.fn().mockResolvedValue({ selectedSet: current, source: 'live' });
  const quickReportStartggSet = vi.fn().mockResolvedValue({
    reportedSetId: '123',
    reportedSetState: '3',
    reportedCharacterSelectionCount: 0,
    reportedGameCount: 0
  });
  let selectedEventId = 'local';
  let actions!: ReturnType<typeof useQuickScoreActions>;
  function Fixture() {
    actions = useQuickScoreActions({
      startgg: { inspectStartggSet, quickReportStartggSet } as unknown as StartggGateway,
      selectedEventId,
      tournamentSlug: 'other',
      setLoadGameId: 'tekken-8',
      setMessage() {},
      setTokenVerified() {},
      refreshAfterReport: async () => true,
      readinessReason: localizedReadinessReason
    });
    return null;
  }
  const view = await mountView(Fixture);
  const entry = {
    setId: '123',
    playerOne: 'Alpha',
    playerTwo: 'Beta',
    entrantOneId: 'a',
    entrantTwoId: 'b',
    boardDetails: { round: 'Finals', flags: ['', ''] as [string, string], scores: [3, null] as [number, null] }
  };
  const context = { eventId: 'local', eventName: 'Weekly', tournamentSlug: 'weekly', gameId: 'street-fighter-6' };
  const confirm = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
  vi.stubGlobal('confirm', confirm);
  try {
    await act(async () => actions.reportQueued(entry, context));
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(quickReportStartggSet).not.toHaveBeenCalled();
    expect(actions.target).toBeUndefined();

    await act(async () => actions.reportQueued(entry, context));
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(inspectStartggSet).toHaveBeenLastCalledWith(
      '123',
      'street-fighter-6',
      expect.objectContaining({
        eventId: 'local',
        tournamentSlug: 'weekly'
      })
    );
    expect(quickReportStartggSet).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        setId: '123',
        confirmed: true,
        playerOneScore: 3,
        playerTwoScore: 1,
        expected: expect.objectContaining({ playerOneEntrantId: 'a', playerOneScore: 0, playerTwoScore: 1, bestOf: 5 })
      })
    );
    expect(actions.target).toBeUndefined();

    const pending = deferred<{ selectedSet: SelectedSetState; source: 'live' }>();
    inspectStartggSet.mockReturnValueOnce(pending.promise);
    let reporting!: Promise<void>;
    await act(async () => {
      reporting = actions.reportQueued(entry, context);
    });
    selectedEventId = 'another-event';
    await view.rerender();
    await act(async () => {
      pending.resolve({ selectedSet: current, source: 'live' });
      await reporting;
    });
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(quickReportStartggSet).toHaveBeenCalledTimes(1);

    await act(async () => actions.reportQueued(entry, context));
    expect(inspectStartggSet).toHaveBeenCalledTimes(3);
  } finally {
    vi.unstubAllGlobals();
  }
});
