import { ScoreboardPlayerName } from '../ScoreboardPlayerName';
import { useIdentityTextFit } from '../useIdentityTextFit';
import { useAppearance } from '../appearance/AppearanceProvider';

export function CustomScoreboardName({
  name,
  sponsor,
  fromLosers = false,
  side,
  fontSize,
  fontFamily
}: {
  name: string;
  sponsor?: string;
  fromLosers?: boolean;
  side: 'left' | 'right';
  fontSize: number;
  fontFamily: string;
}) {
  const { state: { scoreboardTextScale } } = useAppearance();
  const ref = useIdentityTextFit(
    JSON.stringify([name, sponsor, fromLosers, side, fontSize, fontFamily, scoreboardTextScale]),
    '.custom-scoreboard-identity'
  );
  return (
    <span ref={ref} className="custom-scoreboard-name-fit">
      <span className="custom-scoreboard-identity">
        <ScoreboardPlayerName
          name={name}
          fromLosers={fromLosers}
          sponsor={sponsor}
          side={side}
          prefixClassName="custom-scoreboard-prefix"
          nameClassName="custom-scoreboard-name-text"
        />
      </span>
    </span>
  );
}
