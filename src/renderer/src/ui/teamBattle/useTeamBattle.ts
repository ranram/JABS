import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { teamBattleSchema, type TeamBattle } from '@shared/teamBattle';
import { request } from '../../api';
import { parseRealtimeJson } from '../../hooks/realtime';
import { useRealtimeState } from '../../hooks/useRealtimeState';

const path = '/api/broadcast/team-battle';
const load = () => request(path, undefined, { decoder: teamBattleSchema });
const message = z.object({ event: z.literal('team-battle'), payload: teamBattleSchema });
const parseMessage = (raw: unknown) => parseRealtimeJson(raw, (value) => message.safeParse(value).data?.payload);

export const saveBoard = (board: TeamBattle) =>
  request(path, { method: 'PUT', body: JSON.stringify(board) }, { decoder: teamBattleSchema });
export const loadSponsors = () => request('/api/assets/sponsor-logos', undefined, { decoder: z.array(z.string()) });
export function useTeamBattle() {
  const { t } = useTranslation('operator');
  return useRealtimeState({ load, parseMessage, loadError: t('teamBattle.loadError') });
}
