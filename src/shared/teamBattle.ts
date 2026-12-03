import { scoreboardFontSchema } from './fonts';
import { z } from 'zod';

const team = z.object({
  name: z.string().max(64),
  score: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  displayFlag: z.string().nullish(),
  country: z.string().nullable(),
  logo: z.string().nullable()
});
export const teamBattleSchema = z.object({
  font: scoreboardFontSchema.nullish(),
  teams: z.tuple([team, team]),
  revision: z.number().int().nonnegative()
});
export type TeamBattle = z.infer<typeof teamBattleSchema>;
export type BattleTeam = z.infer<typeof team>;
