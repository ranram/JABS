import { artworkFramingSchema } from './artworkFraming';
import { utf16AtMost } from './schemaText';
import { z } from 'zod';
import { canonicalGameId, type GameId } from './gameProfiles';

const stylingGameIdSchema = z.custom<GameId>((value) => typeof value === 'string' && canonicalGameId(value) === value);

const identityPositionSchema = z.object({
  x: z.number().int().min(-960).max(960),
  y: z.number().int().min(-40).max(890)
});

export type ResultIdentityPosition = z.infer<typeof identityPositionSchema>;
export const defaultResultIdentityPosition: ResultIdentityPosition = { x: 0, y: 0 };

export function clampResultIdentityPosition({ x, y }: ResultIdentityPosition): ResultIdentityPosition {
  return {
    x: Math.max(-960, Math.min(960, Math.round(x))),
    y: Math.max(-40, Math.min(890, Math.round(y)))
  };
}

export const resultScreenStateSchema = z.object({
  artworkFraming: artworkFramingSchema.default({}),
  composition: z.enum(['classic', 'victory', 'spotlight', 'highlight']).default('classic'),
  stylingGameId: stylingGameIdSchema.optional(),
  logoAssetId: z.string().trim().min(1).refine(utf16AtMost(255)).optional(),
  showBackground: z.boolean().default(true),
  identityPosition: identityPositionSchema.default(defaultResultIdentityPosition),
  showArtworkOutline: z.boolean().default(true),
  showIdentity: z.boolean().default(true),
  showWinnerTitle: z.boolean().default(true),
  showConfetti: z.boolean().default(false),
  showTournamentLogo: z.boolean(),
  showPlayerPhoto: z.boolean(),
  showSponsorLogo: z.boolean(),
  showCharacter: z.boolean(),
  updatedAt: z.string().datetime({ offset: true })
});

export type ResultScreenState = z.infer<typeof resultScreenStateSchema>;

export function parseResultScreenRealtime(value: unknown): ResultScreenState | undefined {
  const message = z
    .object({
      event: z.literal('result-screen-state'),
      payload: resultScreenStateSchema
    })
    .safeParse(value);
  return message.success ? message.data.payload : undefined;
}
