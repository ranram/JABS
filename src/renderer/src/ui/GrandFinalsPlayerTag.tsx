import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import './grandFinalsPlayerTag.css';

export function GrandFinalsPlayerTag({
  children,
  fromLosers,
  side
}: {
  children: ReactNode;
  fromLosers: boolean;
  side: 'left' | 'right';
}) {
  const { t } = useTranslation('overlay');
  if (!fromLosers) return children;
  const badge = (
    <span className="grand-finals-losers-badge" role="img" aria-label={t('versus.fromLosers')}>
      L
    </span>
  );
  return (
    <span className="grand-finals-player-tag" data-side={side}>
      {side === 'right' && badge}
      {children}
      {side === 'left' && badge}
    </span>
  );
}
