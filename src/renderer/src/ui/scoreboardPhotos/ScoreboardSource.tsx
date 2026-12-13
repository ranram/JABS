import { createContext, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import type { SelectedSetState } from '@shared/models';
import { scoreboardPhotoLayout } from '@shared/scoreboardPhotos';
import './scoreboardSource.css';

export const ScoreboardPhotoSourceFitsContext = createContext(true);

function subscribeResize(listener: () => void) {
  window.addEventListener('resize', listener);
  return () => window.removeEventListener('resize', listener);
}

export function ScoreboardSource({ children, selectedSet, fixedCanvas }: { children: ReactNode; selectedSet: SelectedSetState; fixedCanvas?: boolean }) {
  const photoExtension = scoreboardPhotoLayout(selectedSet)?.extendAbove;
  const requiredHeadroom = (photoExtension?.sourceHeight ?? 1080) - 1080;
  const headroom = useSyncExternalStore(subscribeResize, () => {
    if (fixedCanvas || !photoExtension) return 0;
    const sourceHeight = window.innerHeight * 1920 / Math.max(1, window.innerWidth);
    if (sourceHeight < photoExtension.sourceHeight) return 0;
    // A game whose photos fit inside 1080 can reuse a taller scoreboard source.
    // Keep its gameplay canvas aligned with the bottom of that source.
    if (requiredHeadroom === 0 && sourceHeight <= 1140) return sourceHeight - 1080;
    return requiredHeadroom;
  });
  return (
    <ScoreboardPhotoSourceFitsContext.Provider value={requiredHeadroom === 0 || headroom > 0}>
      <div
        className={`scoreboard-source${headroom ? ' has-photo-headroom' : ''}`}
        style={{ '--scoreboard-source-headroom': `${headroom / 19.2}vw` } as CSSProperties}
      >
        {children}
      </div>
    </ScoreboardPhotoSourceFitsContext.Provider>
  );
}
