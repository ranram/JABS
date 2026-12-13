import { useEffect, useState, type RefObject } from 'react';
import type { MediaTransform } from '@shared/mediaPlacement';
import type { TopEightFraming } from '@shared/topEight';
import { api } from '../../api';

let pendingWrite = Promise.resolve();
const emptyFraming: TopEightFraming = {};

export type TopEightFramingSnapshot = { game: string; revision: number; framing: TopEightFraming };

export function useTopEightFraming(
  game: string,
  revision = 0,
  draftSnapshot?: RefObject<TopEightFramingSnapshot | undefined>
) {
  const [snapshot, setSnapshot] = useState(() => draftSnapshot?.current);
  const [failed, setFailed] = useState<'framingLoadFailed' | 'framingSaveFailed'>();

  useEffect(() => {
    let active = true;
    setFailed(undefined);
    const cached = draftSnapshot?.current;
    if (cached?.game === game && cached.revision === revision) {
      setSnapshot(cached);
      return;
    }
    // Take a fresh snapshot per draft so repeat entrants can be adjusted independently.
    void pendingWrite
      .then(() => api.topEightFraming(game))
      .then(
        (framing) => {
          if (!active) return;
          const next = { game, revision, framing };
          if (draftSnapshot) draftSnapshot.current = next;
          setSnapshot(next);
        },
        () => {
          if (!active) return;
          setFailed('framingLoadFailed');
          setSnapshot({ game, revision, framing: emptyFraming });
        }
      );
    return () => {
      active = false;
    };
  }, [draftSnapshot, game, revision]);

  function save(key: string, transform: MediaTransform | null) {
    if (!draftSnapshot) {
      setSnapshot((current) => {
        if (!current || current.game !== game) return current;
        const framing = { ...current.framing };
        if (transform) framing[key] = transform;
        else delete framing[key];
        return { ...current, framing };
      });
    }
    pendingWrite = pendingWrite
      .then(() => api.saveTopEightFraming(game, key, transform))
      .then(
        () => setFailed((current) => (current === 'framingSaveFailed' ? undefined : current)),
        () => setFailed('framingSaveFailed')
      );
  }

  return {
    framing: snapshot?.game === game ? snapshot.framing : emptyFraming,
    ready: snapshot?.game === game && snapshot.revision === revision,
    failed,
    save
  };
}
