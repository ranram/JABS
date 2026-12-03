import type { ReactNode } from 'react';
import './operator/generatorFonts.css';
import './broadcastHeader.css';

type BroadcastHeaderProps = {
  className: string;
  headline?: ReactNode;
  tournament?: ReactNode;
  subtitle?: ReactNode;
  logo?: ReactNode;
  exportText?: boolean;
  entrance?: string;
};

export function BroadcastHeader({
  className,
  headline,
  tournament,
  subtitle,
  logo,
  exportText,
  entrance
}: BroadcastHeaderProps) {
  return (
    <header className={`broadcast-header ${className}`} data-entrance={entrance}>
      {headline && (
        <span className="broadcast-header-headline" data-export-text={exportText}>
          {headline}
        </span>
      )}
      {(tournament || subtitle) && (
        <div className="broadcast-header-context">
          {tournament && <strong data-export-text={exportText}>{tournament}</strong>}
          {subtitle && <small data-export-text={exportText}>{subtitle}</small>}
        </div>
      )}
      {logo && <div className="broadcast-header-logo">{logo}</div>}
    </header>
  );
}
