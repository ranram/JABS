import { canonicalGameId, gameIdForStartggVideogame } from './gameProfiles';
import type { SelectedSetState } from './models';
import type { StartggVideogame } from './startggVideogames';

import { z } from 'zod';
const row = z.object({
  id: z.string(),
  winner: z.string(),
  loser: z.string(),
  played: z.number().int().positive(),
  high: z.number().int().nullable(),
  low: z.number().int().nullable(),
  event: z.string(),
  round: z.string(),
  online: z.boolean().nullable()
});
export const matchListSchema = z.array(
  z.object({ result: row, source: z.enum(['manual', 'startgg', 'jabs']), opponent: z.string() })
);
export const gameHistorySchema = z.object({
  page: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  rows: z.array(matchListSchema.element.extend({ winnerName: z.string() }))
});
export type GameHistoryPage = z.infer<typeof gameHistorySchema>;
export const matchPageSchema = z.object({
  pages: z.number().int().nonnegative(),
  skipped: z.number().int().nonnegative(),
  players: z.record(
    z.string(),
    z.object({ name: z.string(), remote: z.string().nullable(), local: z.string().nullable() })
  ),
  results: z.array(row),
  excluded: z.array(z.string())
});
export const matchNoteSchema = z.object({ note: z.string() });
export const matchSaveSchema = z.object({ saved: z.literal(true) });
export const matchImportSchema = z.object({ count: z.number().int().nonnegative() });
export type MatchPage = z.infer<typeof matchPageSchema>;
export type MatchRow = z.infer<typeof row>;
export type MatchList = z.infer<typeof matchListSchema>;

const count = z.number().int().nonnegative();
const recordSchema = z.object({ wins: count, losses: count, gameWins: count, gameLosses: count, scored: count });
export const lifetimeRecordsSchema = z.tuple([recordSchema, recordSchema]);
export type MatchRecord = z.infer<typeof recordSchema>;

export function winRate(wins: number, losses: number): string | undefined {
  const total = wins + losses;
  return total ? `${Math.round((wins * 1000) / total) / 10}%` : undefined;
}

export function matchRecord(rows: MatchList, player: string): MatchRecord {
  const total = { wins: 0, losses: 0, gameWins: 0, gameLosses: 0, scored: 0 };
  for (const { result } of rows) {
    const won = result.winner === player;
    total[won ? 'wins' : 'losses']++;
    if (result.high === null || result.low === null) continue;
    total.scored++;
    total.gameWins += won ? result.high : result.low;
    total.gameLosses += won ? result.low : result.high;
  }
  return total;
}

export function historyGame(game: StartggVideogame) {
  return gameIdForStartggVideogame(game) ?? `startgg-game-${game.id}`;
}
export function historyGameForSet(set: SelectedSetState) {
  const slug = set.assetCatalogSlug;
  return slug && set.videogameId && !canonicalGameId(slug) ? `startgg-game-${set.videogameId}` : (slug ?? set.gameId);
}
