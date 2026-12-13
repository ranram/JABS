import { gameProfiles, type GameId } from './gameProfiles';
import { z } from 'zod';
import type { GraphicBackground } from './models';
import { playerMediaModeIds } from './mediaPlacement';

export const topEightStyleIds = ['mosaic', 'neon', 'vertical'] as const;
export type TopEightStyleId = (typeof topEightStyleIds)[number];
export const topEightMediaModeIds = playerMediaModeIds;
export type TopEightMediaMode = (typeof topEightMediaModeIds)[number];
export const conventionalTopEightPlacements = [1, 2, 3, 4, 5, 5, 7, 7] as const;

export const topEightFramingSchema = z.record(
  z.string(),
  z.object({
    x: z.number().finite(),
    y: z.number().finite(),
    scale: z.number().min(0.18).max(4),
    flipped: z.boolean()
  })
);
export type TopEightFraming = z.infer<typeof topEightFramingSchema>;

export function topEightMediaBaseScale(style: TopEightStyleId, placement: number): number {
  if (placement === 1 || style === 'vertical') return 1;
  if (placement <= 3) return style === 'mosaic' ? 1.08 : 1.05;
  switch (style) {
    case 'neon':
      return 1.42;
    case 'mosaic':
      return 1.12;
  }
}

export type TopEightEntrant = {
  localPlayerId?: string;
  playerPhotoAssetId?: string;
  portraitAssetId?: string;
  playerId?: string;
  placement: number;
  name: string;
  character?: string;
  characters?: string[];
  characterAssetId?: string;
  sponsor?: string;
  xHandle?: string;
  country?: string;
  displayFlag?: string;
};

export type TopEightDraft = {
  gameId?: GameId;
  gameName: string;
  assetCatalogSlug: string;
  stylingGameId: GameId;
  style: TopEightStyleId;
  mediaMode: TopEightMediaMode;
  tournamentName: string;
  headline: string;
  headlineColor: string;
  eventUrl?: string;
  customEventUrl?: string;
  participantCount?: number;
  logoAssetId?: string;
  background?: GraphicBackground;
  entrants: TopEightEntrant[];
};

export type TopEightValidationCode = 'entrantCount' | 'placements' | 'playerTag' | 'customEventUrl';

export function customTopEightEventUrl(input?: string): string | undefined {
  const value = input?.trim();
  if (!value || /\s/.test(value)) return undefined;
  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    if (
      url.protocol === 'https:' &&
      ['start.gg', 'www.start.gg'].includes(url.hostname) &&
      !url.port &&
      !url.username &&
      !url.password &&
      url.pathname !== '/'
    )
      return url.href;
  } catch {
    return undefined;
  }
}

export function topEightDisplayEventUrl(draft: TopEightDraft): string | undefined {
  return customTopEightEventUrl(draft.customEventUrl) ?? draft.eventUrl?.trim();
}

export function createTopEightDraft(gameId: GameId = 'street-fighter-6'): TopEightDraft {
  return {
    gameId,
    gameName: gameProfiles[gameId].label,
    assetCatalogSlug: gameId,
    stylingGameId: gameId,
    style: 'neon',
    mediaMode: 'character',
    tournamentName: 'Tournament Finals',
    headline: 'Top 8',
    headlineColor: '#ffffff',
    entrants: Array.from({ length: 8 }, (_, index) => ({
      placement: conventionalTopEightPlacements[index],
      name: `Player ${index + 1}`
    }))
  };
}

export function hasSupportedTopEightPlacements(
  entrants: ReadonlyArray<Pick<TopEightEntrant, 'placement'>>
): boolean {
  if (!entrants.length || entrants.length > 8) return false;
  if (entrants.length === 8) {
    return entrants.every((entrant, index) => entrant.placement === conventionalTopEightPlacements[index]);
  }
  // Short brackets can have unique or tied places. Preserve the published ranks.
  return entrants.every(({ placement }, index) => placement === index + 1 || placement === entrants[index - 1]?.placement);
}

export function validateTopEightDraft(draft: TopEightDraft): TopEightValidationCode | undefined {
  if (draft.customEventUrl?.trim() && !customTopEightEventUrl(draft.customEventUrl)) return 'customEventUrl';
  if (!draft.entrants.length || draft.entrants.length > 8) {
    return 'entrantCount';
  }
  if (!hasSupportedTopEightPlacements(draft.entrants)) {
    return 'placements';
  }
  if (draft.entrants.some((entrant) => !entrant.name.trim())) {
    return 'playerTag';
  }
  return undefined;
}
