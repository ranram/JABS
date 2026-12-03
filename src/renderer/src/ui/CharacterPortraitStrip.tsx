import { useTranslation } from 'react-i18next';
import type { CharacterPortrait } from '../characterPortraits';

export function CharacterPortraitStrip({
  portraits,
  className,
  side,
  entrance
}: {
  portraits: readonly CharacterPortrait[];
  className: string;
  side?: 'left' | 'right';
  entrance?: string;
}) {
  const { t } = useTranslation('overlay');
  if (portraits.length === 0) return null;
  return (
    <div className={`${className}${side ? ` is-${side}` : ''}`} role="group" aria-label={t('characterPortraits')} data-entrance={entrance}>
      {portraits.map(({ character, url }) => (
        <img
          key={character}
          src={url}
          alt=""
          title={character}
          aria-hidden="true"
          data-export-image-layer="foreground"
          onError={(event) => { event.currentTarget.style.display = 'none'; }}
        />
      ))}
    </div>
  );
}
