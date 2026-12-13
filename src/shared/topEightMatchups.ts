import { utf16AtMost } from './schemaText';
import { z } from 'zod';
import { canonicalGameId, type GameId } from './gameProfiles';
import { matchCharacterName } from './characterRosters';
import { mediaTransformSchema, type MediaTransform } from './mediaPlacement';
import { characterFramingGroup, selectedCharacterAssetId, type CharacterCatalog } from './characterAssets';
import type { SetSummary } from './models';

export const matchupPhotoPositions = ['left', 'center', 'right'] as const;

const playerSchema = z.object({
  playerId: z.string().optional(),
  localPlayerId: z.string().optional(),
  entrantId: z.string().optional(),
  name: z.string().trim().min(1).refine(utf16AtMost(100)),
  sponsor: z.string().trim().refine(utf16AtMost(100)).optional(),
  character: z.string().trim().min(1).refine(utf16AtMost(100)).optional(),
  characterAssetId: z.string().trim().min(1).refine(utf16AtMost(255)).optional(),
  characterPlacement: mediaTransformSchema.optional()
});

const matchupSchema = z.object({
  setId: z.string().optional(),
  bracket: z.enum(['winners', 'losers']),
  players: z.tuple([playerSchema, playerSchema])
});

export const topEightPortraitZoom = { min: 60, max: 125, initial: 80, step: 5 };

export const topEightMatchupsStateSchema = z.object({
  stylingGameId: z.custom<GameId>((value) => typeof value === 'string' && canonicalGameId(value) === value),
  showPlayerPhotos: z.boolean().default(false),
  photoPosition: z.enum(matchupPhotoPositions).default('center'),
  showBackground: z.boolean().default(true),
  showTournamentLogo: z.boolean().default(true),
  flipPlayerTwoPortraits: z.boolean().default(false),
  alignCharacterEyes: z.boolean().default(true),
  characterFraming: z.record(z.string().min(1).max(1024), mediaTransformSchema)
    .refine((entries) => Object.keys(entries).length <= 2048).default({}),
  portraitZoom: z.number().int().min(topEightPortraitZoom.min).max(topEightPortraitZoom.max).default(topEightPortraitZoom.initial),
  assetCatalogSlug: z.string().trim().min(1).refine(utf16AtMost(100)),
  tournamentName: z.string().trim().min(1).refine(utf16AtMost(120)),
  eventName: z.string().trim().refine(utf16AtMost(120)).optional(),
  logoAssetId: z.string().trim().min(1).refine(utf16AtMost(255)).optional(),
  matchups: z.array(matchupSchema).length(4).refine(
    (matchups) => matchups.every((matchup, index) => matchup.bracket === (index < 2 ? 'winners' : 'losers')),
    'Top 8 requires two winners matchups followed by two losers matchups.'
  ),
  updatedAt: z.string().datetime({ offset: true })
});

export type TopEightMatchupsState = z.infer<typeof topEightMatchupsStateSchema>;

type MatchupPlayer = TopEightMatchupsState['matchups'][number]['players'][number];

export function matchupCharacterKey(catalog: string, player: MatchupPlayer, artwork?: CharacterCatalog): string | undefined {
  if (!player.character) return undefined;
  if (artwork?.framingGroups?.length) {
    const asset = selectedCharacterAssetId(player, artwork.assets);
    const group = characterFramingGroup(asset, artwork.framingGroups);
    if (group) return JSON.stringify([catalog, 'group', group.number]);
  }
  const game = canonicalGameId(catalog);
  const character = (game ? matchCharacterName(game, player.character) : undefined) ?? player.character;
  return JSON.stringify([catalog, character.normalize('NFKC').trim().toLowerCase()]);
}

export function matchupCharacterFraming(state: TopEightMatchupsState) {
  const framing = { ...state.characterFraming };
  for (const { players } of state.matchups) {
    for (const player of players) {
      const key = matchupCharacterKey(state.assetCatalogSlug, player);
      if (key && player.characterPlacement) framing[key] ??= player.characterPlacement;
    }
  }
  return framing;
}

export function updateMatchupCharacterFraming(
  state: TopEightMatchupsState,
  key: string,
  placement: MediaTransform | undefined
): TopEightMatchupsState {
  const characterFraming = matchupCharacterFraming(state);
  if (placement) characterFraming[key] = placement;
  else delete characterFraming[key];
  // Move saved per-player framing into the shared map on the first edit.
  const matchups = state.matchups.map(({ players, ...matchup }) => ({
    ...matchup,
    players: players.map(({ characterPlacement: _legacy, ...player }) => player) as typeof players
  }));
  return { ...state, characterFraming, matchups };
}

export function isTopEightPhaseName(name: string): boolean {
  return /(^|\s)top\s*8($|\s)/iu.test(name.normalize('NFKC').replace(/[_-]+/gu, ' ').trim());
}

export function parseTopEightMatchupsRealtime(value: unknown): TopEightMatchupsState | undefined {
  const message = z.object({
    event: z.literal('top-eight-matchups-state'),
    payload: topEightMatchupsStateSchema
  }).safeParse(value);
  return message.success ? message.data.payload : undefined;
}

/** Finds the four sets where eight entrants enter the final double-elimination subtree. */
export function detectTopEightOpeningSets(
  sets: readonly SetSummary[],
  { allowUnresolved = false }: { allowUnresolved?: boolean } = {}
): SetSummary[] | undefined {
  const byId = new Map(sets.map((set) => [set.id, set]));
  const candidates = sets.filter((set) =>
    (set.prerequisites?.length ?? 0) === 2
  );

  const detected: SetSummary[][] = [];
  for (const grandFinal of candidates) {
    const finalPrerequisites = prerequisiteSets(grandFinal, byId);
    if (finalPrerequisites.length !== 2) continue;
    const winnersFinal = finalPrerequisites.find((candidate) => finalPrerequisites.some((other) =>
      other.id !== candidate.id
      && other.prerequisites?.some(({ setId, placement }) => setId === candidate.id && placement === 2)
    ));
    const losersFinal = finalPrerequisites.find((candidate) => candidate.id !== winnersFinal?.id);
    if (!winnersFinal || !losersFinal) continue;
    const winnersSemifinals = prerequisiteSets(winnersFinal, byId)
      .filter((set) => prerequisitePlacement(winnersFinal, set.id) === 1);
    const losersSemifinal = prerequisiteSets(losersFinal, byId).find((set) => set.id !== winnersFinal.id);
    if (winnersSemifinals.length !== 2 || !losersSemifinal) continue;
    const losersQuarterfinals = prerequisiteSets(losersSemifinal, byId)
      .filter((set) => prerequisitePlacement(losersSemifinal, set.id) === 1);
    if (losersQuarterfinals.length !== 2) continue;
    const winnersIds = new Set(winnersSemifinals.map(({ id }) => id));
    const losersOpening = losersQuarterfinals.map((quarterfinal) => prerequisiteSets(quarterfinal, byId).find((set) =>
      !winnersIds.has(set.id) && prerequisitePlacement(quarterfinal, set.id) === 1
    ));
    if (losersOpening.some((set) => !set)) continue;
    const opening = [...winnersSemifinals, ...losersOpening] as SetSummary[];
    const entrantIds = opening.flatMap((set) => [set.entrantOne?.id, set.entrantTwo?.id].filter(Boolean));
    if (
      new Set(opening.map(({ id }) => id)).size === 4 &&
      new Set(entrantIds).size === entrantIds.length &&
      (allowUnresolved || entrantIds.length === 8)
    ) detected.push(opening);
  }
  if (detected.length === 0) return undefined;
  const latestPhaseOrder = Math.max(...detected.map((opening) => opening[0]?.phaseOrder ?? -1));
  const latest = detected.filter((opening) => (opening[0]?.phaseOrder ?? -1) === latestPhaseOrder);
  const distinct = [...new Map(latest.map((opening) => [opening.map(({ id }) => id).sort().join(','), opening])).values()];
  return distinct.length === 1 ? distinct[0] : undefined;
}

/** Uses bracket coordinates after an explicitly named Top 8 phase establishes the scope. */
export function detectExplicitTopEightOpeningSets(sets: readonly SetSummary[]): SetSummary[] | undefined {
  const complete = sets.filter((set) => set.entrantOne && set.entrantTwo);
  const winnersGroups = roundGroups(complete, (round) => round > 0)
    .filter((group) => group.length === 2)
    .sort((a, b) => a[0]!.roundNumber! - b[0]!.roundNumber!);
  const losersGroups = roundGroups(complete, (round) => round < 0)
    .filter((group) => group.length === 2);

  // Some start.gg bracket configurations number losers rounds in opposite
  // directions. Within an explicitly named Top 8 phase, the correct opening
  // pair is the combination that introduces eight distinct entrants.
  for (const winners of winnersGroups) {
    for (const losers of losersGroups) {
      const opening = [...winners, ...losers];
      const entrants = new Set(opening.flatMap((set) => [set.entrantOne!.id, set.entrantTwo!.id]));
      if (entrants.size === 8) return opening;
    }
  }
  return detectTopEightOpeningSets(sets);
}

function roundGroups(sets: readonly SetSummary[], accepts: (round: number) => boolean): SetSummary[][] {
  const groups = new Map<number, SetSummary[]>();
  for (const set of sets) {
    if (set.roundNumber === undefined || !accepts(set.roundNumber)) continue;
    const group = groups.get(set.roundNumber) ?? [];
    group.push(set);
    groups.set(set.roundNumber, group);
  }
  return [...groups.values()];
}

function prerequisiteSets(set: SetSummary, byId: ReadonlyMap<string, SetSummary>): SetSummary[] {
  return (set.prerequisites ?? []).flatMap(({ setId }) => {
    const prerequisite = byId.get(setId);
    return prerequisite ? [prerequisite] : [];
  });
}

function prerequisitePlacement(set: SetSummary, prerequisiteId: string): number | undefined {
  return set.prerequisites?.find(({ setId }) => setId === prerequisiteId)?.placement;
}
