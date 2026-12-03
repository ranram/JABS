import type { LibraryPlayer } from '@shared/playerLibrary';

export function newLibraryPlayer(name = ''): LibraryPlayer {
  return {
    localId: crypto.randomUUID().replaceAll('-', ''),
    playerId: null,
    imported: { name, prefix: null, pronouns: null, xHandle: null, country: null, state: null, profileSlug: null },
    overrides: {},
    aliases: [],
    games: [],
    updatedAt: '',
    seenAt: ''
  };
}
