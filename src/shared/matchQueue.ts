import { z } from 'zod';
import { bestOfLengthSchema } from './startgg';
import { playerStateSchema } from './overlayState';

export const queueContextSchema = z.object({
  eventId: z.string().min(1),
  eventName: z.string().min(1),
  tournamentSlug: z.string().min(1),
  gameId: z.string(),
  assetCatalogSlug: z.string().optional()
});
export const queueEntrySchema = z.object({
  setId: z.string().min(1),
  playerOne: z.string(),
  playerTwo: z.string(),
  entrantOneId: z.string(),
  entrantTwoId: z.string(),
  boardDetails: z
    .object({
      round: z.string(),
      flags: z.tuple([z.string(), z.string()]),
      scores: z.tuple([z.number().nullable(), z.number().nullable()])
    })
    .optional(),
  temporaryNames: z.tuple([z.string(), z.string()]).optional(),
  countries: z.tuple([z.string().nullable(), z.string().nullable()]).optional(),
  completedAt: z.string().optional(),
  scoreboardPlayers: z.tuple([playerStateSchema, playerStateSchema]).optional(),
  scoreboardScores: z.tuple([z.number().int().nonnegative(), z.number().int().nonnegative()]).optional(),
  bestOf: z.number().int().positive().optional(),
  startggBestOf: bestOfLengthSchema.optional(),
  offlineFormatConfirmed: z.boolean().optional(),
  round: z.string().optional(),
  phase: z.string().optional(),
  resultStatus: z.enum(['completed', 'reported']).optional()
});
export const queueModeSchema = z.enum(['manual', 'report', 'winner-delay']);
export const matchQueueSchema = z.object({
  multistreamStyle: z.string().optional(),
  stationEntries: z.array(z.number().int().nonnegative()).max(4).optional(),
  multistreamCount: z.union([z.literal(0), z.literal(2), z.literal(3), z.literal(4)]).optional(),
  context: queueContextSchema.optional(),
  entries: z.array(queueEntrySchema).max(100),
  cursor: z.number().int().nonnegative().nullable(),
  mode: queueModeSchema,
  delayMinutes: z.number().int().min(1).max(30),
  running: z.boolean(),
  remainingMs: z.number().nonnegative().nullable(),
  revision: z.number().int().nonnegative(),
  status: z.enum([
    'empty',
    'paused',
    'waiting-winner',
    'waiting-report',
    'countdown',
    'waiting-edits',
    'waiting-players',
    'loading',
    'finished'
  ]),
  refreshFailed: z.boolean().optional(),
  pauseReason: z.enum(['inactivity', 'event-changed', 'disconnected', 'match-changed']).optional(),
  error: z.string().optional()
});
export type QueueContext = z.infer<typeof queueContextSchema>;
export type QueueEntry = z.infer<typeof queueEntrySchema>;
export type QueueMode = z.infer<typeof queueModeSchema>;
export type MatchQueue = z.infer<typeof matchQueueSchema>;
export type QueueAction =
  | {
      action: 'board-details';
      setId: string;
      entrantIds: [string, string];
      boardDetails: NonNullable<QueueEntry['boardDetails']>;
      temporaryNames?: [string, string];
    }
  | { action: 'pause' | 'resume' | 'start' | 'previous' | 'next' | 'clear' }
  | { action: 'remove' | 'jump'; setId: string }
  | { action: 'reorder'; order: string[] }
  | { action: 'multistream'; multistreamCount?: number; multistreamStyle?: string }
  | { action: 'settings'; mode: QueueMode; delayMinutes: number };
export function parseQueueRealtime(value: unknown): MatchQueue | undefined {
  const result = z.object({ event: z.literal('match-queue'), payload: matchQueueSchema }).safeParse(value);
  return result.success ? result.data.payload : undefined;
}
