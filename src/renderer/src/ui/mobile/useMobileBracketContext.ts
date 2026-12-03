import { invoke, isTauri } from '@tauri-apps/api/core';
import { useEffect } from 'react';
import type { QueueContext } from '@shared/matchQueue';

export function useMobileBracketContext(context: QueueContext | undefined, loadedTournamentSlug: string) {
  const { eventId, eventName, gameId, assetCatalogSlug } = context ?? {};
  useEffect(() => {
    if (!isTauri()) return;
    const bracket = eventId && loadedTournamentSlug
      ? { eventId, eventName, gameId, assetCatalogSlug, tournamentSlug: loadedTournamentSlug }
      : null;
    void invoke('mobile_link_set_bracket', { bracket }).catch(() => undefined);
  }, [eventId, eventName, gameId, assetCatalogSlug, loadedTournamentSlug]);
}
