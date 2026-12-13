import { useId, useState, useContext, type ReactNode, type SVGProps } from 'react';
import type { SelectedSetState } from '@shared/models';
import { resolveGameProfile, type GameId } from '@shared/gameProfiles';
import {
  defaultHeadshotCrop,
  photoCropViewBox,
  scoreboardPhotoViewBox,
  photoPlacementTransform,
  effectiveScoreboardPhotoFraming,
  scoreboardPhotoPlacement,
  scoreboardPhotoLayout,
  scoreboardPhotoViewport,
  type PhotoFraming,
  type PhotoProtectedArea,
  type PhotoShape,
  type ScoreboardPhotoLayout
} from '@shared/scoreboardPhotos';
import { ScoreboardSponsorsContext } from '../scoreboardSponsors/ScoreboardSponsors';
import placeholderUrl from '../../assets/player_placeholder.svg';
import { useScoreboardPhotos } from '../../hooks/useScoreboardPhotos';
import {
  useScoreboardLogoContent,
  useScoreboardPhotoMedia,
  useScoreboardSponsorLogos,
  type LoadedScoreboardPhoto
} from './useScoreboardPhotoMedia';
import { useOverlayEntrance } from '../useOverlayEntrance';
import { scoreboardPhotoEntrance } from './scoreboardPhotoEntrance';
import { scoreboardLogoPlacement, type ScoreboardLogoContent } from './scoreboardLogoBackdrop';
import { ScoreboardPhotoSourceFitsContext } from './ScoreboardSource';
import { ScoreboardCharacterNames } from '../scoreboardDetails/ScoreboardCharacterNames';
import { cameraMask } from './cameraMask';
import './scoreboardPlayerPhotos.css';

export function ScoreboardPlayerPhotos({
  selectedSet,
  stylingGameId,
  logoUrl,
  animateEntrance = true,
  showPhotoMasks = true,
  showCharacterNames
}: {
  selectedSet?: SelectedSetState;
  stylingGameId?: GameId;
  logoUrl?: string;
  animateEntrance?: boolean;
  showPhotoMasks?: boolean;
  showCharacterNames?: boolean;
}) {
  const { state } = useScoreboardPhotos();
  const photosEnabled = showPhotoMasks && state?.enabled && !state.cameraWindows;
  const preparedGame =
    selectedSet && (selectedSet.assetCatalogSlug || selectedSet.gameName || selectedSet.setId || selectedSet.eventId);
  const layout = preparedGame && selectedSet ? scoreboardPhotoLayout(selectedSet) : undefined;
  const camera = showPhotoMasks && state?.cameraWindows && cameraMask(layout);
  const effectiveStylingGameId = stylingGameId ?? selectedSet?.stylingGameId ?? selectedSet?.gameId;
  const sourceFits = useContext(ScoreboardPhotoSourceFitsContext);
  const framing = effectiveScoreboardPhotoFraming(layout || undefined, state?.framing, sourceFits);
  const players = selectedSet
    ? [selectedSet.playerOne, selectedSet.playerTwo].map(({ localPlayerId, playerId, name, playerPhotoAssetId }) => ({
        localPlayerId,
        playerId,
        name,
        playerPhotoAssetId
      }))
    : [];
  const photos = useScoreboardPhotoMedia(players, Boolean(photosEnabled && layout));
  const sharedSponsors = useContext(ScoreboardSponsorsContext);
  const fallbackSponsorUrls = useScoreboardSponsorLogos(
    selectedSet,
    Boolean(!sharedSponsors?.available && photosEnabled && state.sponsorBackdrop && layout)
  );
  const sponsorUrls = sharedSponsors?.available ? sharedSponsors.urls : fallbackSponsorUrls;
  const backdropLogoUrl = photosEnabled && state.logoBackdrop && layout ? logoUrl : undefined;
  const logoUrls = photosEnabled && state.sponsorBackdrop ? sponsorUrls : [backdropLogoUrl, backdropLogoUrl];
  const leftLogoContent = useScoreboardLogoContent(logoUrls[0]);
  const sharedLogo = logoUrls[0] === logoUrls[1];
  const rightLogoContent = useScoreboardLogoContent(sharedLogo ? undefined : logoUrls[1]);
  const entranceRef = useOverlayEntrance<SVGSVGElement>(
    scoreboardPhotoEntrance,
    Boolean(animateEntrance && photosEnabled && layout),
    true,
    layout?.gameId
  );
  if (!layout) return null;
  return (
    <>
      {(showCharacterNames ?? (state?.showCharacterNames && effectiveStylingGameId === 'street-fighter-6')) &&
        layout.gameId === 'street-fighter-6' &&
        selectedSet && (
          <ScoreboardCharacterNames
            selectedSet={selectedSet}
            layout={layout}
            themeClass={resolveGameProfile(effectiveStylingGameId).overlay.themeClass}
          />
        )}
      {camera && (
        <svg
          className="scoreboard-player-photos scoreboard-camera-windows"
          viewBox="0 0 1920 1080"
          style={{ maskImage: `url("${camera}")`, maskSize: '100% 100%' }}
          aria-hidden="true"
          focusable="false"
        >
          {(['left', 'right'] as const).map((side) => (
            <Shape
              key={side}
              shape={layout.sides[side]}
              fill="none"
              strokeWidth={6}
              stroke={side === 'left' ? 'var(--game-accent, #f7b733)' : 'var(--broadcast-right, #ff554d)'}
            />
          ))}
        </svg>
      )}
      {photosEnabled && (
        <svg
          ref={entranceRef}
          className="scoreboard-player-photos"
          viewBox="0 0 1920 1080"
          style={framing === 'extendAbove' ? { overflow: 'visible' } : undefined}
          aria-hidden="true"
          focusable="false"
          data-scoreboard-photo-layout={layout.maskId}
        >
          {(['left', 'right'] as const).map((side, i) => (
            <g key={side} className="scoreboard-photo-container" data-entrance={`scoreboard-photo-${side}`}>
              <ScoreboardPhotoSide
                side={side}
                photo={photos[i]}
                framing={framing}
                layout={layout}
                stylingGameId={effectiveStylingGameId}
                logoUrl={logoUrls[i]}
                logoContent={side === 'left' || sharedLogo ? leftLogoContent : rightLogoContent}
              />
            </g>
          ))}
        </svg>
      )}
    </>
  );
}

function Shape({ shape, ...attributes }: { shape: PhotoShape } & SVGProps<SVGPathElement>) {
  return <path d={shape.path} transform={shape.transform} {...attributes} />;
}
function ProtectedArea({ area }: { area: PhotoProtectedArea }) {
  const [x, y, width, height] = area.bounds;
  return area.shape === 'ellipse' ? (
    <ellipse cx={x + width / 2} cy={y + height / 2} rx={width / 2} ry={height / 2} fill="black" />
  ) : (
    <rect x={x} y={y} width={width} height={height} fill="black" />
  );
}
export function ScoreboardPhotoSide({
  side,
  photo,
  layout,
  stylingGameId,
  logoUrl,
  logoContent,
  renderImage,
  framing = 'contained'
}: {
  side: 'left' | 'right';
  framing?: PhotoFraming;
  photo?: LoadedScoreboardPhoto;
  layout: ScoreboardPhotoLayout;
  stylingGameId?: GameId;
  logoUrl?: string;
  logoContent?: ScoreboardLogoContent;
  renderImage?(box: ReturnType<typeof photoCropViewBox>): ReactNode;
}) {
  const id = useId().replace(/:/g, '');
  const [failedPhoto, setFailedPhoto] = useState<LoadedScoreboardPhoto>();
  const placeholder = !photo || photo === failedPhoto;
  const image = placeholder ? { url: placeholderUrl, width: 512, height: 512, crop: defaultHeadshotCrop() } : photo;
  const shape = layout.sides[side];
  const [x, y, width, height] = shape.bounds;
  const viewport = scoreboardPhotoViewport(layout, side, framing);
  const logoPlacement = scoreboardLogoPlacement(shape.bounds, side, logoContent);
  const palette = resolveGameProfile(stylingGameId ?? layout.gameId).overlay;
  const accent =
    side === 'left'
      ? `var(--appearance-primary, ${palette.accent})`
      : `var(--appearance-secondary, var(--broadcast-right, ${palette.accent}))`;
  const crop = placeholder
    ? { x: 0, y: 0, width: image.width, height: image.height }
    : scoreboardPhotoViewBox(photo!, viewport.width / viewport.height);
  const shadowScale = crop.width / width;
  const extendAbove = viewport.y < y;
  const extendCircle = extendAbove && layout.gameId === 'guilty-gear-strive';
  const maskTop = Math.min(0, viewport.y);
  return (
    <g
      data-scoreboard-photo-side={side}
      data-placeholder={placeholder || undefined}
      data-photo-framing={extendAbove ? 'extendAbove' : 'contained'}
    >
      <defs>
        <linearGradient
          id={`${id}-background`}
          gradientUnits="userSpaceOnUse"
          x1={side === 'left' ? x : x + width}
          y1={y}
          x2={side === 'left' ? x + width : x}
          y2={y + height}
        >
          <stop offset="0" stopColor={`color-mix(in srgb, color-mix(in srgb, ${accent} 58%, #353941) 70%, black)`} />
          <stop offset="1" stopColor={`color-mix(in srgb, color-mix(in srgb, ${accent} 68%, #252931) 70%, black)`} />
        </linearGradient>
        {logoUrl && (
          <clipPath id={`${id}-logo`} clipPathUnits="userSpaceOnUse">
            <Shape shape={shape} />
          </clipPath>
        )}
        <mask
          id={`${id}-photo`}
          maskUnits="userSpaceOnUse"
          x="0"
          y={maskTop}
          width="1920"
          height={1080 - maskTop}
          style={{ maskType: 'luminance' }}
        >
          <Shape shape={shape} fill="white" />
          {extendAbove && (
            <rect
              data-photo-extension
              x={x}
              y={viewport.y}
              width={width}
              height={extendCircle ? viewport.height : y - viewport.y}
              rx={extendCircle ? width / 2 : undefined}
              ry={extendCircle ? height / 2 : undefined}
              fill="white"
            />
          )}
          {layout.protectedAreas.map((area, i) => (
            <ProtectedArea key={i} area={area} />
          ))}
        </mask>
      </defs>
      <g mask={`url(#${id}-photo)`}>
        <Shape shape={shape} fill={`url(#${id}-background)`} data-scoreboard-photo-background />
        {logoUrl && (
          <g clipPath={`url(#${id}-logo)`}>
            <image data-scoreboard-photo-logo href={logoUrl} {...logoPlacement} preserveAspectRatio="xMidYMid meet" />
          </g>
        )}
        <svg
          x={x}
          y={viewport.y}
          width={width}
          height={viewport.height}
          viewBox={`${crop.x} ${crop.y} ${crop.width} ${crop.height}`}
          overflow={extendAbove ? 'visible' : 'hidden'}
          preserveAspectRatio={placeholder ? 'xMidYMin meet' : 'xMidYMid slice'}
        >
          <g
            data-entrance={`scoreboard-photo-${side}-subject`}
            style={{
              filter: `drop-shadow(0 ${5 * shadowScale}px ${7 * shadowScale}px rgb(0 0 0 / 90%)) drop-shadow(0 ${shadowScale}px ${2 * shadowScale}px rgb(0 0 0 / 75%))`
            }}
          >
            {renderImage && !placeholder ? (
              renderImage(crop)
            ) : (
              <g
                transform={
                  placeholder
                    ? undefined
                    : photoPlacementTransform(crop, scoreboardPhotoPlacement(photo!, layout.gameId, side, framing))
                }
              >
                <image
                  href={image.url}
                  x="0"
                  y="0"
                  width={image.width}
                  height={image.height}
                  style={placeholder ? { filter: 'brightness(0) invert(0.55)' } : undefined}
                  onError={() => {
                    if (photo && !placeholder) setFailedPhoto(photo);
                  }}
                />
              </g>
            )}
          </g>
        </svg>
      </g>
    </g>
  );
}
