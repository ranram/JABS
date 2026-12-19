import { z } from 'zod';
import { canonicalGameId, type GameId } from './gameProfiles';
import { generatedCharacterRosters } from './generatedCharacterRosters';
import { generatedCharacterAliases } from './generatedCharacterAliases';

export const rosterSnapshotSchema = z.object({
  schema: z.literal(1),
  version: z.number().int().nonnegative(),
  rosters: z.record(z.string(), z.array(z.string().min(1).max(100)).min(1).max(512)),
  aliases: z.record(z.string(), z.record(z.string(), z.string()))
});

let active: z.infer<typeof rosterSnapshotSchema> | undefined;

export function applyRosterSnapshot(next: z.infer<typeof rosterSnapshotSchema>): boolean {
  if (next.version <= (active?.version ?? 0)) return false;
  for (const [game, bundled] of Object.entries(generatedCharacterRosters)) {
    const names = next.rosters[game];
    if (!names || !next.aliases[game] || !bundled.every((name) => names.includes(name))) return false;
    if (Object.values(next.aliases[game]).some((name) => !names.includes(name))) return false;
  }
  active = next;
  return true;
}

export function charactersForGame(gameId: GameId): readonly string[] {
  return active?.rosters[gameId] ?? generatedCharacterRosters[gameId];
}

export function isCharacterForGame(gameId: GameId, character: string): boolean {
  return charactersForGame(gameId).includes(character as never);
}

export function charactersForAssetCatalog(assetCatalogSlug: string): readonly string[] {
  const gameId = canonicalGameId(assetCatalogSlug);
  return gameId ? charactersForGame(gameId) : [];
}

function normalizeCharacterName(value: string): string {
  return value
    .replaceAll('&', ' and ')
    .normalize('NFKD')
    .replace(/\p{Mark}+/gu, '')
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]/gu, '');
}

/**
 * Match a raw character name from start.gg (or another external source) against
 * the reviewed JABS roster for a supported game. Returns the canonical roster
 * name with original casing when a normalized match is found; otherwise returns
 * undefined so unmatched strings cannot be injected into the roster.
 */
export function matchCharacterName(gameId: GameId, rawName: string | undefined): string | undefined {
  if (!rawName) return undefined;
  const needle = normalizeCharacterName(rawName);
  if (!needle) return undefined;
  const roster = charactersForGame(gameId);
  const aliases = active?.aliases ?? generatedCharacterAliases;
  return roster.find((candidate) => normalizeCharacterName(candidate) === needle)
    ?? (Object.hasOwn(aliases[gameId] ?? {}, needle)
      ? aliases[gameId][needle] : undefined);
}
