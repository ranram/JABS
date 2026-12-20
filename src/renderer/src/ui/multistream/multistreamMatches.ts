import { defaultBestOfForGame, resolveGameProfile } from '@shared/gameProfiles';
import type { MatchQueue, QueueEntry } from '@shared/matchQueue';
import type { SelectedSetState } from '@shared/models';

export function queueEntrantIds(entry: QueueEntry): [string, string] {
  return [entry.entrantOneId, entry.entrantTwoId];
}

export function queueEntrantKnown(entry: QueueEntry, index: 0 | 1): boolean {
  const name = index === 0 ? entry.playerOne : entry.playerTwo;
  return !queueEntrantIds(entry)[index].startsWith('set-') && name.trim().toLowerCase() !== 'tbd';
}

export function multistreamSlots(queue: MatchQueue, count: number) {
  return (queue.stationEntries ?? []).slice(0, count).map((index) => queue.entries[index]);
}

export function multistreamMatches(
  queue: MatchQueue | undefined,
  count: number,
  live?: SelectedSetState
): SelectedSetState[] {
  const context = queue?.context;
  if (!queue || !context) return [];
  const gameId = resolveGameProfile(context.gameId).id;
  const choice = queue.multistreamStyle;
  const style = {
    stylingGameId: choice && !choice.startsWith('custom:') ? resolveGameProfile(choice).id : gameId,
    customScoreboardId: choice?.startsWith('custom:') ? choice.slice(7) : undefined,
    customScoreboardRevision: undefined
  };
  return multistreamSlots(queue, count).map((entry) => {
    const active = live?.eventId === context.eventId && live.setId === entry.setId ? live : undefined;
    const player = (side: 0 | 1) => {
      const entrantId = side === 0 ? entry.entrantOneId : entry.entrantTwoId;
      const name = side === 0 ? entry.playerOne : entry.playerTwo;
      const saved = entry.scoreboardPlayers?.find((candidate) => candidate.entrantId === entrantId);
      return {
        ...saved,
        country: saved?.country ?? entry.countries?.[side] ?? undefined,
        entrantId,
        name,
        score: entry.scoreboardScores?.[side] ?? saved?.score ?? 0
      };
    };
    const match = active ?? {
      setId: entry.setId,
      eventId: context.eventId,
      tournamentSlug: context.tournamentSlug,
      displayName: context.eventName,
      gameId,
      assetCatalogSlug: context.assetCatalogSlug,
      ...style,
      broadcast: live?.broadcast,
      phase: entry.phase,
      round: entry.round,
      bestOf: (entry.offlineFormatConfirmed ? entry.bestOf : entry.startggBestOf) ??
        entry.bestOf ?? defaultBestOfForGame(gameId, entry),
      offlineFormatConfirmed: entry.offlineFormatConfirmed,
      startggBestOf: entry.startggBestOf,
      playerOne: player(0),
      playerTwo: player(1),
      updatedAt: live?.updatedAt ?? '1970-01-01T00:00:00Z'
    };
    const details = entry.boardDetails;
    const override = (side: 0 | 1) => {
      const original = side === 0 ? match.playerOne : match.playerTwo;
      const index = queueEntrantIds(entry).indexOf(original.entrantId);
      if (index !== 0 && index !== 1) return original;
      const known = queueEntrantKnown(entry, index);
      const flag = known ? details?.flags[index] : undefined;
      const country = original.country ?? entry.countries?.[index] ?? undefined;
      return {
        ...original,
        name: (known && entry.temporaryNames?.[index]) || original.name,
        country: known ? flag || country : undefined,
        displayFlag: known && !flag ? original.displayFlag : undefined,
        score: (!active ? details?.scores[index] : undefined) ?? original.score
      };
    };
    return { ...match, ...style, round: details?.round ?? match.round, playerOne: override(0), playerTwo: override(1) };
  });
}
