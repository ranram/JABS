import { defaultMediaTransform, mediaMirrorX, type MediaTransform } from '@shared/mediaPlacement';
import { positionPortrait, type MatchupPortrait } from '../characterPortraits';
import { mediaTransformCss } from './mediaTransformCss';
import { AdjustableMediaImage } from './operator/AdjustableMediaImage';
import './operator/adjustableMedia.css';

const defaultPlacement = defaultMediaTransform();

export function TopEightMatchupArtwork({
  portrait,
  zoom,
  flip,
  index,
  playerName,
  placement = defaultPlacement,
  selected,
  onSelect,
  onChange
}: {
  portrait: MatchupPortrait;
  zoom: number;
  flip: boolean;
  index: number;
  playerName: string;
  placement?: MediaTransform;
  selected: boolean;
  onSelect(): void;
  onChange?(placement: MediaTransform): void;
}) {
  const mirrored = mediaMirrorX(flip, placement);
  const box = portrait.framing && positionPortrait(portrait.framing, zoom / 100, mirrored);
  const style = box ? {
    width: `${box.width * 100}%`,
    height: `${box.height * 100}%`,
    left: `${box.left * 100}%`,
    top: `${box.top * 100}%`
  } : undefined;
  const className = `top8-matchup-character${box ? ' is-framed' : ''}${mirrored ? ' is-flipped' : ''}`;
  return (
    <div className="top8-matchup-artwork" data-entrance={`portrait-${index}`}>
      {onChange ? (
        <AdjustableMediaImage
          src={portrait.url}
          className={className}
          label={playerName}
          transform={placement}
          selected={selected}
          mirrorX={flip}
          coordinateSpace="frame"
          style={style}
          onSelect={onSelect}
          onChange={onChange}
        />
      ) : (
        <img
          className={className}
          style={{ ...style, transform: mediaTransformCss(placement, mirrored, 1, 'frame') }}
          src={portrait.url}
          alt=""
        />
      )}
    </div>
  );
}
