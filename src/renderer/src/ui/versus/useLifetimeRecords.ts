import { useCallback } from 'react';
import type { SelectedSetState } from '@shared/models';
import { historyGameForSet } from '@shared/matchHistory';
import type { VersusProfile } from './useVersusProfiles';
import { api } from '../../api';
import { useCatalogRevision } from '../../hooks/useCatalogRevision';
import { useRealtimeState } from '../../hooks/useRealtimeState';

const noMessage = () => undefined;
export function useLifetimeRecords(set: SelectedSetState, profiles: VersusProfile[], enabled: boolean) {
  const game = historyGameForSet(set);
  const one = set.playerOne.localPlayerId ?? profiles[0]?.localPlayerId ?? '';
  const two = set.playerTwo.localPlayerId ?? profiles[1]?.localPlayerId ?? '';
  const revision = useCatalogRevision();
  const key = JSON.stringify([game, one, two, enabled]);
  const result = JSON.stringify([
    set.setId,
    set.playerOne.score,
    set.playerTwo.score,
    set.bestOf,
    set.reportedOutcome,
    set.upstreamReset,
    set.state
  ]);
  const load = useCallback(
    async () => ({
      key,
      records: enabled && (one || two) ? await api.lifetimeRecords(game, one, two) : undefined
    }),
    [key, game, one, two, enabled, revision, result]
  );
  const { state, error } = useRealtimeState({
    load,
    parseMessage: noMessage,
    realtime: false,
    diagnosticOperation: 'match-history',
    loadError: 'Could not load player records.'
  });
  return !error && state?.key === key ? state.records : undefined;
}
