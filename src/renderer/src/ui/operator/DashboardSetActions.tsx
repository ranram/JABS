import { useTranslation } from 'react-i18next';
import { SetActionsModal } from './SetActionsModal';
import type { useQuickScoreActions } from './useQuickScoreActions';
import { localizedReadinessReason } from './operatorUtils';
import { useMatchQueue } from './matchQueueContext';

type Props = {
  quickScore: ReturnType<typeof useQuickScoreActions>;
  reportingEnabled: boolean;
  onAirSetId?: string;
  loading: boolean;
  characterOptions: readonly string[];
  onSendToStream(setId: string): void;
};
export function DashboardSetActions({ quickScore: q, ...props }: Props) {
  const queue = useMatchQueue();
  const { t } = useTranslation('operator');
  const position =
    queue?.state?.context?.eventId === queue?.context?.eventId
      ? (queue?.state?.entries.findIndex((e) => e.setId === q.target?.id) ?? -1)
      : -1;
  const anotherEvent = Boolean(queue?.state?.context && queue.state.context.eventId !== queue.context?.eventId);
  return (
    <SetActionsModal
      {...props}
      target={q.target}
      quickScore={q.scoreState}
      receipt={q.receipt}
      quickReadiness={q.readiness}
      quickReadinessReason={localizedReadinessReason(q.readiness)}
      quickScoreLoading={q.loading}
      onClose={q.close}
      onSendToStream={(id) => {
        q.close();
        props.onSendToStream(id);
      }}
      onBeginQuickScore={() => void q.begin()}
      onChangeFormat={q.changeFormat}
      onChangeScore={q.changeScore}
      onChangeCharacters={q.changeCharacters}
      onResetScores={q.resetScores}
      onReport={(outcome) => void q.report(outcome)}
      queueError={queue?.error}
      queueAction={
        queue && {
          title: position >= 0 ? t('queue.queued', { position: position + 1 }) : t('queue.add'),
          description: t(position >= 0 ? 'setActions.queuedHelp' : 'setActions.queueHelp'),
          queued: position >= 0,
          reason: anotherEvent ? t('queue.otherEvent') : undefined,
          loading: queue.busy,
          disabled: !queue.state || !queue.context || !q.target || anotherEvent,
          onClick: () => {
            if (position >= 0) {
              q.close();
              queue.open();
            } else if (q.target) void queue.add(q.target.id);
          }
        }
      }
    />
  );
}
