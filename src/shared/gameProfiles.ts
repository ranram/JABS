import type characterTeamPolicies from './characterTeamPolicies.json';
import type { SelectedSetState } from './models';
import matchFormatPoliciesJson from './matchFormatPolicies.json';

export type GameId = keyof typeof characterTeamPolicies;

export type ScoreMode = 'games' | 'rounds' | 'custom';

export type OverlayTemplateId =
  | 'sf6-drive'
  | 'tekken-engager'
  | 'avatar-bending'
  | 'tokon-assemble'
  | 'strive-daredevil'
  | '2xko-duo'
  | 'blazblue-astral'
  | 'cotw-rev'
  | 'granblue-skybound'
  | 'kof-max'
  | 'melty-moon'
  | 'mk1-brutality'
  | 'umvc3-hyper'
  | 'smash-stock'
  | 'under-night-grd'
  | 'es-laf-crest'
  | 'knock-off-toybox';

export type OverlayHudSafeZone = {
  top: number;
  bottom: number;
  sidePadding: number;
  centerWidth: number;
  gap: number;
};

export type OverlayBroadcastSafeZone = {
  height: number;
  railWidth: number;
  centerWidth: number;
  logoHeight: number;
  logoAnchor?: 'bottom-center' | 'top-center' | 'upper-center';
  logoTop?: number;
};

export type GameProfile = {
  id: GameId;
  label: string;
  shortLabel: string;
  styleName: string;
  scoreMode: ScoreMode;
  maxScore: number;
  terminology: {
    set: string;
    game: string;
    playerOne: string;
    playerTwo: string;
  };
  overlay: {
    template: OverlayTemplateId;
    themeClass: string;
    accent: string;
    background: string;
    hudSafeZone: OverlayHudSafeZone;
    broadcastSafeZone: OverlayBroadcastSafeZone;
    showMatchChip?: boolean;
  };
  editableFields: Array<'character' | 'team' | 'country' | 'state' | 'pronouns' | 'seed' | 'xHandle'>;
};

export const gameProfiles: Record<GameId, GameProfile> = {
  'street-fighter-6': {
    id: 'street-fighter-6',
    label: 'Street Fighter 6',
    styleName: '[SF6] Hit the Streets',
    shortLabel: 'SF6',
    scoreMode: 'games',
    maxScore: 3,
    terminology: {
      set: 'Set',
      game: 'Game',
      playerOne: 'P1',
      playerTwo: 'P2'
    },
    overlay: {
      template: 'sf6-drive',
      themeClass: 'theme-sf6',
      accent: '#f7b733',
      background: '#19110c',
      hudSafeZone: {
        top: 4,
        bottom: 60,
        sidePadding: 238,
        centerWidth: 310,
        gap: 60
      },
      broadcastSafeZone: { height: 28, railWidth: 500, centerWidth: 180, logoHeight: 64 }
    },
    editableFields: ['character', 'team', 'country', 'state', 'pronouns', 'seed', 'xHandle']
  },
  'tekken-8': {
    id: 'tekken-8',
    label: 'Tekken 8',
    styleName: '[T8] Heat Engager',
    shortLabel: 'T8',
    scoreMode: 'games',
    maxScore: 3,
    terminology: {
      set: 'Set',
      game: 'Game',
      playerOne: 'Left',
      playerTwo: 'Right'
    },
    overlay: {
      template: 'tekken-engager',
      themeClass: 'theme-t8',
      accent: '#30d5ff',
      background: '#080d17',
      hudSafeZone: {
        top: 4,
        bottom: 46,
        sidePadding: 240,
        centerWidth: 400,
        gap: 70
      },
      broadcastSafeZone: { height: 28, railWidth: 520, centerWidth: 180, logoHeight: 62 }
    },
    editableFields: ['character', 'team', 'country', 'state', 'pronouns', 'seed', 'xHandle']
  },
  'avatar-legends': {
    id: 'avatar-legends',
    label: 'Avatar Legends',
    styleName: '[AL] Bending Arts',
    shortLabel: 'AL',
    scoreMode: 'games',
    maxScore: 3,
    terminology: {
      set: 'Set',
      game: 'Game',
      playerOne: 'P1',
      playerTwo: 'P2'
    },
    overlay: {
      template: 'avatar-bending',
      themeClass: 'theme-avatar-legends',
      accent: '#62d47b',
      background: '#0d1711',
      hudSafeZone: {
        top: 4,
        bottom: 60,
        sidePadding: 204,
        centerWidth: 320,
        gap: 40
      },
      broadcastSafeZone: { height: 28, railWidth: 510, centerWidth: 170, logoHeight: 62 }
    },
    editableFields: ['character', 'team', 'country', 'state', 'pronouns', 'seed', 'xHandle']
  },
  'marvel-tokon': {
    id: 'marvel-tokon',
    label: 'Marvel Tōkon',
    styleName: '[MT] Assemble!',
    shortLabel: 'MT',
    scoreMode: 'games',
    maxScore: 3,
    terminology: {
      set: 'Set',
      game: 'Game',
      playerOne: 'P1',
      playerTwo: 'P2'
    },
    overlay: {
      template: 'tokon-assemble',
      themeClass: 'theme-tokon',
      accent: '#ff3b30',
      background: '#130c10',
      hudSafeZone: {
        top: 2,
        bottom: 38,
        sidePadding: 374,
        centerWidth: 300,
        gap: 30
      },
      broadcastSafeZone: { height: 28, railWidth: 500, centerWidth: 170, logoHeight: 64 }
    },
    editableFields: ['character', 'team', 'country', 'state', 'pronouns', 'seed', 'xHandle']
  },
  'guilty-gear-strive': {
    id: 'guilty-gear-strive',
    label: 'Guilty Gear Strive',
    styleName: '[GGST] Here Comes Daredevil',
    shortLabel: 'GGST',
    scoreMode: 'games',
    maxScore: 3,
    terminology: {
      set: 'Set',
      game: 'Game',
      playerOne: 'P1',
      playerTwo: 'P2'
    },
    overlay: {
      template: 'strive-daredevil',
      themeClass: 'theme-ggst',
      accent: '#e54838',
      background: '#171310',
      hudSafeZone: {
        top: 4,
        bottom: 52,
        sidePadding: 212,
        centerWidth: 400,
        gap: 50
      },
      broadcastSafeZone: { height: 28, railWidth: 500, centerWidth: 180, logoHeight: 64 }
    },
    editableFields: ['character', 'team', 'country', 'state', 'pronouns', 'seed', 'xHandle']
  },
  '2xko': {
    id: '2xko',
    label: '2XKO',
    styleName: '[2XKO] Double Down',
    shortLabel: '2XKO',
    scoreMode: 'games',
    maxScore: 3,
    terminology: { set: 'Set', game: 'Game', playerOne: 'Blue', playerTwo: 'Red' },
    overlay: {
      template: '2xko-duo',
      themeClass: 'theme-2xko',
      accent: '#21e6b2',
      background: '#17101f',
      hudSafeZone: { top: 2, bottom: 38, sidePadding: 382, centerWidth: 360, gap: 20 },
      broadcastSafeZone: { height: 28, railWidth: 460, centerWidth: 180, logoHeight: 64 }
    },
    editableFields: ['character', 'team', 'country', 'state', 'pronouns', 'seed', 'xHandle']
  },
  'blazblue-centralfiction': {
    id: 'blazblue-centralfiction',
    label: 'BlazBlue Centralfiction',
    styleName: '[BBCF] Wheel of Fate',
    shortLabel: 'BBCF',
    scoreMode: 'games',
    maxScore: 3,
    terminology: { set: 'Set', game: 'Game', playerOne: 'P1', playerTwo: 'P2' },
    overlay: {
      template: 'blazblue-astral',
      themeClass: 'theme-bbcf',
      accent: '#69dff5',
      background: '#101727',
      hudSafeZone: { top: 3, bottom: 43, sidePadding: 360, centerWidth: 360, gap: 10 },
      broadcastSafeZone: { height: 28, railWidth: 490, centerWidth: 170, logoHeight: 62 }
    },
    editableFields: ['character', 'team', 'country', 'state', 'pronouns', 'seed', 'xHandle']
  },
  'fatal-fury-city-of-the-wolves': {
    id: 'fatal-fury-city-of-the-wolves',
    label: 'Fatal Fury: City of the Wolves',
    styleName: '[CotW] REV Blow',
    shortLabel: 'COTW',
    scoreMode: 'games',
    maxScore: 3,
    terminology: { set: 'Set', game: 'Game', playerOne: 'P1', playerTwo: 'P2' },
    overlay: {
      template: 'cotw-rev',
      themeClass: 'theme-cotw',
      accent: '#ffe02e',
      background: '#151118',
      hudSafeZone: { top: 3, bottom: 39, sidePadding: 300, centerWidth: 360, gap: 50 },
      broadcastSafeZone: { height: 28, railWidth: 480, centerWidth: 170, logoHeight: 62 }
    },
    editableFields: ['character', 'team', 'country', 'state', 'pronouns', 'seed', 'xHandle']
  },
  'granblue-fantasy-versus-rising': {
    id: 'granblue-fantasy-versus-rising',
    label: 'Granblue Fantasy Versus: Rising',
    styleName: '[GBVSR] Skybound Art',
    shortLabel: 'GBVSR',
    scoreMode: 'games',
    maxScore: 3,
    terminology: { set: 'Set', game: 'Game', playerOne: 'P1', playerTwo: 'P2' },
    overlay: {
      template: 'granblue-skybound',
      themeClass: 'theme-gbvsr',
      accent: '#71d9ff',
      background: '#101b29',
      hudSafeZone: { top: 2, bottom: 36, sidePadding: 306, centerWidth: 400, gap: 30 },
      broadcastSafeZone: { height: 28, railWidth: 470, centerWidth: 180, logoHeight: 62 }
    },
    editableFields: ['character', 'team', 'country', 'state', 'pronouns', 'seed', 'xHandle']
  },
  'king-of-fighters-xv': {
    id: 'king-of-fighters-xv',
    label: 'The King of Fighters XV',
    styleName: '[KOFXV] MAX MODE',
    shortLabel: 'KOF XV',
    scoreMode: 'games',
    maxScore: 3,
    terminology: { set: 'Set', game: 'Game', playerOne: 'P1', playerTwo: 'P2' },
    overlay: {
      template: 'kof-max',
      themeClass: 'theme-kofxv',
      accent: '#23cce5',
      background: '#101419',
      hudSafeZone: { top: 3, bottom: 39, sidePadding: 260, centerWidth: 260, gap: 40 },
      broadcastSafeZone: { height: 28, railWidth: 460, centerWidth: 180, logoHeight: 62 }
    },
    editableFields: ['character', 'team', 'country', 'state', 'pronouns', 'seed', 'xHandle']
  },
  'melty-blood-type-lumina': {
    id: 'melty-blood-type-lumina',
    label: 'Melty Blood: Type Lumina',
    styleName: '[MBTL] Magic Circuit',
    shortLabel: 'MBTL',
    scoreMode: 'games',
    maxScore: 3,
    terminology: { set: 'Set', game: 'Game', playerOne: 'P1', playerTwo: 'P2' },
    overlay: {
      template: 'melty-moon',
      themeClass: 'theme-mbtl',
      accent: '#d9c2ff',
      background: '#17111d',
      hudSafeZone: { top: 26, bottom: 68, sidePadding: 272, centerWidth: 380, gap: 80 },
      broadcastSafeZone: { height: 28, railWidth: 460, centerWidth: 170, logoHeight: 60 }
    },
    editableFields: ['character', 'team', 'country', 'state', 'pronouns', 'seed', 'xHandle']
  },
  'mortal-kombat-1': {
    id: 'mortal-kombat-1',
    label: 'Mortal Kombat 1',
    styleName: '[MK1] Fatality',
    shortLabel: 'MK1',
    scoreMode: 'games',
    maxScore: 3,
    terminology: { set: 'Set', game: 'Game', playerOne: 'P1', playerTwo: 'P2' },
    overlay: {
      template: 'mk1-brutality',
      themeClass: 'theme-mk1',
      accent: '#d8ad62',
      background: '#17120d',
      hudSafeZone: { top: 0, bottom: 38, sidePadding: 350, centerWidth: 90, gap: 10 },
      broadcastSafeZone: { height: 28, railWidth: 450, centerWidth: 170, logoHeight: 60 },
      showMatchChip: false
    },
    editableFields: ['character', 'team', 'country', 'state', 'pronouns', 'seed', 'xHandle']
  },
  'ultimate-marvel-vs-capcom-3': {
    id: 'ultimate-marvel-vs-capcom-3',
    label: 'Ultimate Marvel vs. Capcom 3',
    styleName: '[UMvC3] Footdive!',
    shortLabel: 'UMVC3',
    scoreMode: 'games',
    maxScore: 3,
    terminology: { set: 'Set', game: 'Game', playerOne: 'P1', playerTwo: 'P2' },
    overlay: {
      template: 'umvc3-hyper',
      themeClass: 'theme-umvc3',
      accent: '#ffcf3d',
      background: '#101629',
      hudSafeZone: { top: 2, bottom: 44, sidePadding: 400, centerWidth: 300, gap: 10 },
      broadcastSafeZone: { height: 28, railWidth: 460, centerWidth: 170, logoHeight: 60 }
    },
    editableFields: ['character', 'team', 'country', 'state', 'pronouns', 'seed', 'xHandle']
  },
  'super-smash-bros-ultimate': {
    id: 'super-smash-bros-ultimate',
    label: 'Super Smash Bros. Ultimate',
    styleName: '[SSBU] Everyone is Here!',
    shortLabel: 'SSBU',
    scoreMode: 'games',
    maxScore: 3,
    terminology: { set: 'Set', game: 'Game', playerOne: 'P1', playerTwo: 'P2' },
    overlay: {
      template: 'smash-stock',
      themeClass: 'theme-smash-ultimate',
      accent: '#ff4f5f',
      background: '#101728',
      hudSafeZone: { top: 4, bottom: 52, sidePadding: 242, centerWidth: 300, gap: 30 },
      broadcastSafeZone: {
        height: 28,
        railWidth: 520,
        centerWidth: 240,
        logoHeight: 96,
        logoAnchor: 'upper-center',
        logoTop: 38
      }
    },
    editableFields: ['character', 'team', 'country', 'state', 'pronouns', 'seed', 'xHandle']
  },
  'under-night-in-birth-ii-sys-celes': {
    id: 'under-night-in-birth-ii-sys-celes',
    label: 'Under Night In-Birth II Sys:Celes',
    styleName: '[UNI2] GRD',
    shortLabel: 'UNI2',
    scoreMode: 'games',
    maxScore: 3,
    terminology: { set: 'Set', game: 'Game', playerOne: 'P1', playerTwo: 'P2' },
    overlay: {
      template: 'under-night-grd',
      themeClass: 'theme-under-night',
      accent: '#59d9ff',
      background: '#161329',
      hudSafeZone: { top: 3, bottom: 47, sidePadding: 300, centerWidth: 400, gap: 50 },
      broadcastSafeZone: {
        height: 28,
        railWidth: 500,
        centerWidth: 180,
        logoHeight: 64,
        logoAnchor: 'upper-center',
        logoTop: 156
      }
    },
    editableFields: ['character', 'team', 'country', 'state', 'pronouns', 'seed', 'xHandle']
  },
  'e-s-laf': {
    id: 'e-s-laf',
    label: "E's Laf++",
    styleName: '[ESL++] Fatal Shift',
    shortLabel: "E's Laf++",
    scoreMode: 'games',
    maxScore: 3,
    terminology: { set: 'Set', game: 'Game', playerOne: 'P1', playerTwo: 'P2' },
    overlay: {
      template: 'es-laf-crest',
      themeClass: 'theme-es-laf',
      accent: '#FF8F00',
      background: '#111423',
      hudSafeZone: { top: 15, bottom: 65, sidePadding: 205, centerWidth: 196, gap: 96 },
      broadcastSafeZone: { height: 26, railWidth: 450, centerWidth: 200, logoHeight: 58 }
    },
    editableFields: ['character', 'team', 'country', 'state', 'pronouns', 'seed', 'xHandle']
  },
  'knock-off-battle-for-imagination': {
    id: 'knock-off-battle-for-imagination',
    label: 'Knock Off: The Battle for Imagination',
    styleName: '[KOBI] Bootleg Legends',
    shortLabel: 'Knock Off',
    scoreMode: 'games',
    maxScore: 3,
    terminology: { set: 'Set', game: 'Game', playerOne: 'P1', playerTwo: 'P2' },
    overlay: {
      template: 'knock-off-toybox',
      themeClass: 'theme-knock-off',
      accent: '#83eaff',
      background: '#241034',
      hudSafeZone: { top: 5, bottom: 44, sidePadding: 230, centerWidth: 224, gap: 72 },
      broadcastSafeZone: { height: 28, railWidth: 420, centerWidth: 220, logoHeight: 62 }
    },
    editableFields: ['character', 'team', 'country', 'state', 'pronouns', 'seed', 'xHandle']
  }
};

export const defaultGameId: GameId = 'street-fighter-6';

const legacyGameIds: Record<string, GameId> = {
  'avatar-fighters': 'avatar-legends'
};

export function canonicalGameId(gameId: string | undefined): GameId | undefined {
  if (!gameId) {
    return undefined;
  }

  if (Object.hasOwn(gameProfiles, gameId)) {
    return gameId as GameId;
  }

  return legacyGameIds[gameId];
}

const startggVideogameNames: Record<string, GameId> = {
  'street fighter 6': 'street-fighter-6',
  'tekken 8': 'tekken-8',
  'avatar legends': 'avatar-legends',
  'avatar legends the fighting game': 'avatar-legends',
  'marvel tokon': 'marvel-tokon',
  'marvel tokon fighting souls': 'marvel-tokon',
  'guilty gear strive': 'guilty-gear-strive',
  '2xko': '2xko',
  'blazblue centralfiction': 'blazblue-centralfiction',
  'blazblue central fiction': 'blazblue-centralfiction',
  'fatal fury city of the wolves': 'fatal-fury-city-of-the-wolves',
  'granblue fantasy versus rising': 'granblue-fantasy-versus-rising',
  'the king of fighters xv': 'king-of-fighters-xv',
  'king of fighters xv': 'king-of-fighters-xv',
  'kof xv': 'king-of-fighters-xv',
  'melty blood type lumina': 'melty-blood-type-lumina',
  'mortal kombat 1': 'mortal-kombat-1',
  'ultimate marvel vs capcom 3': 'ultimate-marvel-vs-capcom-3',
  'ultimate marvel versus capcom 3': 'ultimate-marvel-vs-capcom-3',
  'super smash bros ultimate': 'super-smash-bros-ultimate',
  'under night in birth ii sys celes': 'under-night-in-birth-ii-sys-celes',
  'under night in birth sys celes': 'under-night-in-birth-ii-sys-celes',
  'e s laf plus plus': 'e-s-laf',
  'knock off battle for imagination': 'knock-off-battle-for-imagination',
  'knock off the battle for imagination': 'knock-off-battle-for-imagination'
};

function normalizeStartggVideogameName(name: string): string {
  return name
    .replace(/[©®™℠]/g, ' ')
    .replace(/\+\s*\+/gu, ' plus plus ')
    .normalize('NFKD')
    .replace(/\p{Mark}+/gu, '')
    .toLowerCase()
    .replace(/[\p{Punctuation}\p{Symbol}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function gameIdForStartggVideogame(
  videogame: { id: string; name: string } | undefined
): GameId | undefined {
  if (!videogame) {
    return undefined;
  }

  return startggVideogameNames[normalizeStartggVideogameName(videogame.name)];
}

export function resolveGameProfile(gameId: string | undefined): GameProfile {
  const canonicalId = canonicalGameId(gameId);
  if (canonicalId) {
    return gameProfiles[canonicalId];
  }

  return gameProfiles[defaultGameId];
}

/** Other games keep their own name and assets while using an existing overlay profile. */
export function resolveStartggGameProfileId(
  videogame: { id: string; name: string } | undefined,
  selectedProfileId: GameId | '' = ''
): GameId {
  return gameIdForStartggVideogame(videogame) ?? (selectedProfileId || defaultGameId);
}

type MatchFormatContext = {
  phase?: string;
  phaseGroup?: string;
  round?: string;
};

type MatchFormatRule = {
  bestOf: number;
  patterns: string[];
};

type MatchFormatOverride = {
  defaultBestOf?: number;
  topEightBestOf?: number;
  roundRules?: MatchFormatRule[];
};

type MatchFormatPolicies = {
  allowedBestOf: number[];
  defaultBestOf: number;
  topEightBestOf: number;
  topEightPatterns: string[];
  gameOverrides: Partial<Record<GameId, MatchFormatOverride>>;
};

const matchFormatPolicies = matchFormatPoliciesJson as MatchFormatPolicies;

function normalizeMatchFormatLabel(value: string | undefined): string {
  return (value ?? '')
    .normalize('NFKD')
    .replace(/\p{Mark}+/gu, '')
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function bestOfOptionsForGame(gameId: string | undefined): number[] {
  const profile = resolveGameProfile(gameId);
  return matchFormatPolicies.allowedBestOf.filter(
    (bestOf) => Math.ceil(bestOf / 2) <= profile.maxScore
  );
}

export function defaultBestOfForGame(
  gameId: string | undefined,
  context: MatchFormatContext = {}
): number {
  const profile = resolveGameProfile(gameId);
  const gameOverride = matchFormatPolicies.gameOverrides[profile.id];
  const round = normalizeMatchFormatLabel(context.round);
  const matchingRoundRule = gameOverride?.roundRules?.find((rule) =>
    rule.patterns.some((pattern) => round.includes(normalizeMatchFormatLabel(pattern)))
  );
  if (matchingRoundRule) {
    return matchingRoundRule.bestOf;
  }

  const fullContext = normalizeMatchFormatLabel(
    [context.phase, context.phaseGroup, context.round].filter(Boolean).join(' ')
  );
  const isTopEight = matchFormatPolicies.topEightPatterns.some((pattern) =>
    fullContext.includes(normalizeMatchFormatLabel(pattern))
  );
  if (isTopEight) {
    return gameOverride?.topEightBestOf ?? matchFormatPolicies.topEightBestOf;
  }

  return gameOverride?.defaultBestOf ?? matchFormatPolicies.defaultBestOf;
}

export function scoreLimitForMatch({
  bestOf,
  matchFormat
}: Pick<SelectedSetState, 'bestOf' | 'matchFormat'>): number {
  if (matchFormat === 'topanga') return 10;
  return Math.ceil(bestOf / 2);
}

export function scoreLimitForPlayer(selectedSet: SelectedSetState, side: 'one' | 'two'): number {
  if (selectedSet.matchFormat !== 'topanga') return scoreLimitForMatch(selectedSet);
  const otherScore = side === 'one' ? selectedSet.playerTwo.score : selectedSet.playerOne.score;
  // Deuce raises the seven-win target, but the next win at 9–9 ends the match.
  return Math.min(10, Math.max(7, otherScore + 2));
}

export function winnerSideForMatch(selectedSet: SelectedSetState): 'one' | 'two' | undefined {
  if (selectedSet.upstreamReset) return undefined;
  if (selectedSet.upstreamDoubleDq) return winnerSideForLocalScore(selectedSet);
  if (selectedSet.reportedOutcome) {
    const winnerId = selectedSet.reportedOutcome.winnerId;
    return winnerId === selectedSet.playerOne.entrantId ? 'one'
      : winnerId === selectedSet.playerTwo.entrantId ? 'two' : undefined;
  }
  return winnerSideForLocalScore(selectedSet);
}

export function winnerSideForLocalScore(selectedSet: SelectedSetState): 'one' | 'two' | undefined {
  if (selectedSet.upstreamReset) return undefined;
  const one = selectedSet.playerOne.score;
  const two = selectedSet.playerTwo.score;
  if (one === two) return undefined;
  const winnerScore = Math.max(one, two);
  const loserScore = Math.min(one, two);
  const complete = selectedSet.matchFormat === 'topanga'
    ? winnerScore >= 7 && (winnerScore - loserScore >= 2 || winnerScore === 10)
    : winnerScore >= Math.floor(selectedSet.bestOf / 2) + 1;
  return complete ? (one > two ? 'one' : 'two') : undefined;
}
