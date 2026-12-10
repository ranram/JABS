import { useAppearance } from './appearance/AppearanceProvider';
import { useLayoutEffect, useRef } from 'react';
import { useScoreboardFontFamily } from './fonts/useScoreboardFont';

type ScoreboardText = {
  name: string;
  sponsor: string;
  fromLosers?: boolean;
  themeId: string;
};

export function useScoreboardTextFit({ name, sponsor, fromLosers, themeId }: ScoreboardText) {
  const {
    appearance,
    state: { scoreboardFont, scoreboardTextScale }
  } = useAppearance();
  const fontFamily = useScoreboardFontFamily(scoreboardFont);
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const copy = ref.current;
    const identity = copy?.querySelector<HTMLElement>('.overlay-player-identity');
    const text = copy?.querySelector<HTMLElement>('.overlay-player-name');
    if (!copy || !identity || !text) return;
    let active = true;

    function fitText() {
      if (!active || !copy || !identity || !text) return;
      // Reset first so a shorter name or a taller theme can use its original size.
      text.style.removeProperty('font-size');
      delete text.dataset.stacked;
      const availableHeight = copy.clientHeight - 1;
      const availableWidth = identity.clientWidth - 1;
      if (availableHeight <= 0 || availableWidth <= 0) return;

      // Give long identities a smaller sponsor line before reducing the player name.
      if (sponsor && text.scrollWidth > availableWidth / 0.85) text.dataset.stacked = 'true';

      // Measure full font heights, including fallback scripts, within the fixed HUD area.
      for (let pass = 0; pass < 2; pass += 1) {
        const requiredHeight = identity.offsetHeight;
        const requiredWidth = text.scrollWidth;
        const scale = Math.min(1, availableHeight / requiredHeight, availableWidth / requiredWidth);
        if (scale >= 1) break;
        const size = Number.parseFloat(getComputedStyle(text).fontSize);
        text.style.fontSize = `${size * scale}px`;
      }
    }

    fitText();
    const observer = new ResizeObserver(fitText);
    observer.observe(copy);
    void document.fonts?.ready.then(fitText);
    document.fonts?.addEventListener('loadingdone', fitText);
    return () => {
      active = false;
      observer.disconnect();
      document.fonts?.removeEventListener('loadingdone', fitText);
      text.style.removeProperty('font-size');
      delete text.dataset.stacked;
    };
  }, [name, sponsor, fromLosers, themeId, appearance.textSize, scoreboardTextScale, fontFamily]);

  return ref;
}
