import { DisplayText } from './DisplayText';
import { GrandFinalsPlayerTag } from './GrandFinalsPlayerTag';

export function ScoreboardPlayerName({
  name,
  sponsor,
  fromLosers = false,
  side,
  prefixClassName,
  nameClassName
}: {
  name: string;
  sponsor?: string;
  fromLosers?: boolean;
  side: 'left' | 'right';
  prefixClassName?: string;
  nameClassName?: string;
}) {
  return (
    <>
      {sponsor && side === 'left' && (
        <span className={prefixClassName}>
          <DisplayText text={sponsor} />
          <span className="scoreboard-name-separator"> | </span>
        </span>
      )}
      <GrandFinalsPlayerTag fromLosers={fromLosers} side={side}>
        <span className={nameClassName}>
          <DisplayText text={name} />
        </span>
      </GrandFinalsPlayerTag>
      {sponsor && side === 'right' && (
        <span className={prefixClassName}>
          <span className="scoreboard-name-separator"> | </span>
          <DisplayText text={sponsor} />
        </span>
      )}
    </>
  );
}
