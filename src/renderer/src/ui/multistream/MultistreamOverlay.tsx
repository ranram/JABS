import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { parseQueueRealtime, type MatchQueue } from '@shared/matchQueue';
import type { SelectedSetState } from '@shared/models';
import { matchQueueApi } from '../../matchQueueApi';
import { parseRealtimeJson } from '../../hooks/realtime';
import { useOverlayState } from '../../hooks/useOverlayState';
import { useRealtimeState } from '../../hooks/useRealtimeState';
import { multistreamMatches } from './multistreamMatches';
import './multistream.css';

const parseMessage = (value: unknown) => parseRealtimeJson(value, parseQueueRealtime);

export function MultistreamOverlay({ children }: { children(match: SelectedSetState): ReactNode }) {
  const { t } = useTranslation('operator');
  const { state: queue } = useRealtimeState({
    load: matchQueueApi.current,
    diagnosticOperation: 'queue-read',
    parseMessage,
    loadError: t('queue.loadFailed')
  });
  if (!queue?.multistreamCount) return null;
  return <ActiveStations queue={queue}>{children}</ActiveStations>;
}

function ActiveStations({ queue, children }: { queue: MatchQueue; children(match: SelectedSetState): ReactNode }) {
  const { state: live } = useOverlayState();
  return (
    <div className="multistream-grid">
      {multistreamMatches(queue, queue.multistreamCount ?? 0, live?.selectedSet).map((match, i) =>
        queue?.entries.find((e) => e.setId === match.setId)?.resultStatus === 'reported' ? null : (
          <div
            className="multistream-tile"
            key={match.setId}
            style={{ gridColumn: (i % 2) + 1, gridRow: Math.floor(i / 2) + 1 }}
          >
            <div className="multistream-scoreboard">{children(match)}</div>
          </div>
        )
      )}
    </div>
  );
}
