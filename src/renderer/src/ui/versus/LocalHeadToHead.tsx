import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { VersusProfile } from './useVersusProfiles';
import { historyGameForSet, matchRecord, type MatchList } from '@shared/matchHistory';
import type { SelectedSetState } from '@shared/models';
import { api } from '../../api';
import { useCatalogRevision } from '../../hooks/useCatalogRevision';
import { DisplayText } from '../DisplayText';

export function LocalHeadToHead({ set, profiles }: { set: SelectedSetState; profiles: VersusProfile[] }) {
  const gameId = historyGameForSet(set);
  const player = set.playerOne.localPlayerId ?? profiles[0]?.localPlayerId ?? '';
  const opponent = set.playerTwo.localPlayerId ?? profiles[1]?.localPlayerId;
  const revision = useCatalogRevision();
  const key = JSON.stringify([gameId, player, opponent, set.setId]);
  const [data, setData] = useState<{ key: string; rows: MatchList; failed?: boolean }>();
  const { t, i18n } = useTranslation('overlay');
  useEffect(() => {
    let current = true;
    async function load() {
      const rows = player && opponent && player !== opponent ? await api.matches(gameId, player, opponent) : [];
      if (current) setData({ key, rows });
    }
    void load().catch(() => {
      if (current) setData({ key, rows: [], failed: true });
    });
    return () => {
      current = false;
    };
  }, [
    key,
    gameId,
    player,
    opponent,
    revision,
    set.playerOne.score,
    set.playerTwo.score,
    set.reportedOutcome,
    set.upstreamReset
  ]);
  if (data?.key !== key) return null;
  const { rows } = data;
  const { wins, losses, gameWins, gameLosses, scored } = matchRecord(rows, player);
  const date = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' });
  return (
    <div className="versus-h2h" data-entrance="h2h">
      <h2>
        {wins}　{t('versus.headToHead')}　{losses}
        {scored > 0 && (
          <div className="versus-h2h-games">
            {gameWins}　{t(scored < rows.length ? 'versus.scoredGames' : 'versus.games')}　{gameLosses}
          </div>
        )}
      </h2>
      {!rows.length ? (
        <p>{t(data.failed ? 'versus.localUnavailable' : 'versus.noHeadToHead')}</p>
      ) : (
        <div className="versus-local-window">
          <div
            key={JSON.stringify([key, rows.length, rows[0].result.id])}
            className={rows.length > 4 ? 'versus-local-scroll' : undefined}
            style={{ animationDuration: `${Math.max(0, rows.length - 4) * 4}s` }}
          >
            {rows.map(({ result: r }) => {
              const won = r.winner === player;
              return (
                <div key={r.id} className="versus-h2h-row">
                  <b className={`versus-h2h-outcome ${won ? 'is-win' : 'is-loss'}`}>
                    {t(won ? 'versus.win' : 'versus.loss')}
                  </b>
                  <strong>{won ? r.high : r.low}</strong>
                  <div className="versus-h2h-event">
                    <span>
                      <DisplayText text={r.event || t('versus.localSet')} />
                    </span>
                    <small>
                      <DisplayText
                        text={[
                          date.format(r.played * 1000),
                          r.online === null ? '' : t(r.online ? 'versus.online' : 'versus.offline'),
                          r.round
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      />
                    </small>
                  </div>
                  <strong>{won ? r.low : r.high}</strong>
                  <b className={`versus-h2h-outcome ${won ? 'is-loss' : 'is-win'}`}>
                    {t(won ? 'versus.loss' : 'versus.win')}
                  </b>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
