import type { LibraryPlayer, PlayerGamePreferences } from '@shared/playerLibrary';

export type PlayerPreferenceEdits = {
  overrides: Record<string, string>;
  games: Record<string, Partial<PlayerGamePreferences>>;
};

export function applyPlayerPreferenceEdits(player: LibraryPlayer, edits: PlayerPreferenceEdits): LibraryPlayer {
  const games = [...player.games];
  for (const [gameKey, patch] of Object.entries(edits.games)) {
    const index = games.findIndex((game) => game.gameKey === gameKey);
    const current = games[index] ?? { gameKey, characters: [], characterAssetId: null, portraitAssetId: null };
    const next = { ...current, ...patch, gameKey };
    if (index < 0) games.push(next);
    else games[index] = next;
  }
  return { ...player, overrides: { ...player.overrides, ...edits.overrides }, games };
}
