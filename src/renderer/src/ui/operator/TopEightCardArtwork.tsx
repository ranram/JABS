import { useRef, type CSSProperties, type PointerEvent, type Ref } from 'react';
import { defaultMediaTransform, type MediaTransform } from '@shared/mediaPlacement';
import type { TopEightMediaMode, TopEightStyleId } from '@shared/topEight';
import type { CharacterArtworkFrame, CharacterPortrait } from '../../characterPortraits';
import { PlayerMediaLayers } from '../PlayerMediaLayers';
import { CatalogImage } from '../CatalogImage';
import { mediaTransformCss } from '../mediaTransformCss';
import { AdjustableMediaImage, type MediaImageControls } from './AdjustableMediaImage';
import { pickMediaImage } from '../combinedMedia/imageHitTest';
import {
  clampTopEightMediaTransform,
  sharesTopEightArtworkFraming,
  topEightFramingKey,
  topEightPortraitLayer,
  type TopEightFramingKeys,
  type TopEightMediaLayer,
  type TopEightMediaPlacement
} from './topEightMediaPlacement';

export type TopEightEntrantMedia = {
  characterUrl?: string;
  leadAssetId?: string;
  leadFrame?: CharacterArtworkFrame;
  playerPhotoUrl?: string;
  playerPhotoFrame?: CharacterArtworkFrame;
  sponsorLogoUrl?: string;
  characterPortraits?: Array<CharacterPortrait & CharacterArtworkFrame>;
};

function artworkLayout(media: TopEightEntrantMedia | undefined, characterCount: number, mode: TopEightMediaMode) {
  const lead = mode !== 'photo' ? media?.characterUrl : undefined;
  const photo = mode !== 'character' ? media?.playerPhotoUrl : undefined;
  const portraits = mode !== 'photo' ? (media?.characterPortraits ?? []) : [];
  const pair = characterCount === 2 && portraits.length === 1 ? portraits[0] : undefined;
  const layered = Boolean((lead && (pair || photo)) || (pair && photo));
  return { lead, photo, pair, layered, rail: pair ? [] : portraits };
}

export function topEightCardFramingKeys(
  media: TopEightEntrantMedia,
  characterCount: number,
  mode: TopEightMediaMode,
  placement: number,
  style: TopEightStyleId
): TopEightFramingKeys {
  const { lead, pair, photo, layered, rail } = artworkLayout(media, characterCount, mode);
  const keys: TopEightFramingKeys = {};
  const shared = sharesTopEightArtworkFraming(style, placement);
  const slot = shared ? `${style}:${mode}` : placement === 1 ? 'featured' : 'finalist';
  const suffix = !shared && mode === 'combined' ? ':combined' : '';
  if (lead) {
    const frame = media.leadFrame ?? {
      source: media.leadAssetId ? { kind: 'render' as const, id: media.leadAssetId } : undefined
    };
    const layout = layered ? (pair ? 'paired-lead' : 'photo-lead') : rail.length ? 'rail-lead' : 'lead';
    keys.character = topEightFramingKey(frame, `${layout}:${slot}${layout === 'photo-lead' ? '' : suffix}`);
  }
  if (pair) {
    const layout = lead ? 'paired-secondary' : photo ? 'photo-secondary' : 'solo-secondary';
    keys[topEightPortraitLayer(pair.character)] = topEightFramingKey(pair, `${layout}:${slot}${suffix}`);
  }
  for (const portrait of rail) {
    keys[topEightPortraitLayer(portrait.character)] = topEightFramingKey(portrait, `portrait-rail:${rail.length}${shared ? `:${slot}` : suffix}`);
  }
  return keys;
}

type Props = {
  name: string;
  characters: string[];
  media?: TopEightEntrantMedia;
  mode: TopEightMediaMode;
  featured: boolean;
  vertical?: boolean;
  baseScale: number;
  placement: TopEightMediaPlacement;
  selected?: TopEightMediaLayer;
  onSelect?(layer: TopEightMediaLayer): void;
  onChange?(layer: TopEightMediaLayer, transform: MediaTransform): void;
};

export function TopEightCardArtwork({
  name,
  characters,
  media,
  mode,
  featured,
  vertical = false,
  baseScale,
  placement,
  selected,
  onSelect,
  onChange
}: Props) {
  const { lead, photo, pair, layered, rail } = artworkLayout(media, characters.length, mode);
  const imageControls = useRef(new Map<TopEightMediaLayer, MediaImageControls>());

  function startArtworkDrag(event: PointerEvent<HTMLDivElement>) {
    if (!onSelect || event.button !== 0) return;
    const { clientX, clientY } = event;
    const allImages = [
      ...event.currentTarget.querySelectorAll<HTMLImageElement>('img.keyboard-adjustable-media')
    ].reverse();
    const images = allImages.filter((image) => {
      const frame = image.parentElement!;
      if (frame.classList.contains('is-cutout')) return true;
      const { left, top, right, bottom } = frame.getBoundingClientRect();
      return clientX >= left && clientX < right && clientY >= top && clientY < bottom;
    });
    const current = allImages.find((image) => image.parentElement?.dataset.layer === selected);
    const image = pickMediaImage(images, clientX, clientY, event.altKey || event.ctrlKey, current) ?? current;
    const layer = image?.parentElement?.dataset.layer as TopEightMediaLayer | undefined;
    const controls = layer && imageControls.current.get(layer);
    if (!controls) return;
    event.stopPropagation();
    controls.startDrag(event);
  }

  function panel(
    layer: TopEightMediaLayer,
    label: string,
    artwork: CharacterArtworkFrame,
    kind: 'lead' | 'secondary' | 'photo' | 'portrait',
    feather?: 'left' | 'right' | 'both'
  ) {
    const transform = placement[layer] ?? defaultMediaTransform();
    const cutout = layered && kind !== 'portrait' && artwork.hasCutout;
    const { crop } = artwork;
    const zoom =
      !vertical && !featured && crop && (kind === 'lead' || kind === 'secondary')
        ? Math.max(1.2, Math.min(1.75, 1.92 / crop.visibleHeight))
        : 1;
    return (
      <div
        className={`top8-media-frame is-${kind}${cutout ? ' is-cutout' : ''}`}
        data-export-clip={cutout ? undefined : true}
        data-layer={layer}
        data-export-feather={artwork.hasCutout ? undefined : feather}
        key={layer}
      >
        <FramedImage
          artwork={artwork}
          baseScale={zoom}
          label={label}
          transform={transform}
          selected={selected === layer}
          onSelect={onSelect && (() => onSelect(layer))}
          onChange={onChange && ((next) => onChange(layer, next))}
          controlsRef={(controls) => {
            if (controls) imageControls.current.set(layer, controls);
            else imageControls.current.delete(layer);
          }}
          vertical={vertical}
          portrait={kind === 'portrait'}
        />
        {selected === layer && onSelect && (
          <span className="top8-frame-selection" aria-hidden="true" data-export-ignore />
        )}
      </div>
    );
  }

  return (
    <div className="top8-art-panels">
      {layered ? (
        <div
          className="top8-primary-art is-layered"
          data-pair={lead && pair ? true : undefined}
          data-photo={photo ? true : undefined}
          data-export-clip
          onPointerDownCapture={startArtworkDrag}
        >
          {/* The primary goes in front of the second character in the preview and the PNG. */}
          {pair &&
            panel(topEightPortraitLayer(pair.character), pair.character, pair, 'secondary', lead ? 'left' : 'right')}
          {lead &&
            panel(
              'character',
              characters[0] || name,
              media?.leadFrame ?? { url: lead },
              'lead',
              pair ? 'right' : undefined
            )}
          {photo &&
            panel('photo', name, media?.playerPhotoFrame ?? { url: photo }, 'photo', lead && pair ? 'both' : 'left')}
        </div>
      ) : (
        <div className="top8-primary-art" data-export-clip onPointerDownCapture={startArtworkDrag}>
          {lead && media?.leadFrame ? (
            panel('character', characters[0] || name, media.leadFrame, 'lead')
          ) : pair && !lead && !photo ? (
            panel(topEightPortraitLayer(pair.character), pair.character, pair, 'secondary')
          ) : (
            <PlayerMediaLayers
              mode={mode === 'combined' && (lead || photo) ? (lead ? 'character' : 'photo') : mode}
              name={name}
              characterUrl={lead}
              photoUrl={photo}
              showPhotoPlaceholder={mode !== 'combined'}
              characterClass="top8-character-art"
              photoClass="top8-player-photo"
              placement={placement}
              baseScale={baseScale}
              clampTransform={clampTopEightMediaTransform}
              zoomAroundCenter
              selectedLayer={selected === 'character' || selected === 'photo' ? selected : undefined}
              onSelect={onSelect}
              onChange={onChange}
            />
          )}
        </div>
      )}
      {rail.length > 0 && (
        <div className="top8-portrait-rail">
          {rail.map((portrait) =>
            panel(topEightPortraitLayer(portrait.character), portrait.character, portrait, 'portrait')
          )}
        </div>
      )}
    </div>
  );
}

function FramedImage({
  artwork,
  baseScale,
  label,
  transform,
  selected,
  onSelect,
  onChange,
  controlsRef,
  vertical,
  portrait
}: {
  artwork: CharacterArtworkFrame;
  baseScale: number;
  label: string;
  transform: MediaTransform;
  selected: boolean;
  onSelect?(): void;
  onChange?(next: MediaTransform): void;
  controlsRef: Ref<MediaImageControls>;
  portrait: boolean;
  vertical: boolean;
}) {
  const { url } = artwork;
  const style = artworkStyle(artwork, portrait, vertical);
  if (onSelect && onChange) {
    return (
      <AdjustableMediaImage
        src={url}
        className="top8-frame-img"
        label={label}
        transform={transform}
        baseScale={baseScale}
        clampTransform={clampTopEightMediaTransform}
        zoomAroundCenter
        selected={selected}
        onSelect={onSelect}
        onChange={onChange}
        controlsRef={controlsRef}
        coordinateSpace="frame"
        style={style}
      />
    );
  }
  return (
    <CatalogImage
      src={url}
      className="top8-frame-img"
      exportMirrorX={transform.flipped}
      style={{ ...style, transform: mediaTransformCss(transform, transform.flipped, baseScale, 'frame') }}
    />
  );
}

function artworkStyle({ crop, focus }: CharacterArtworkFrame, portrait: boolean, vertical: boolean): CSSProperties | undefined {
  if (crop) {
    // Size to the panel height so wide placement cards keep room above and below the eyes.
    const side = portrait ? 'min(max(100cqw, 100cqh), 1.4 * min(100cqw, 100cqh))' : vertical ? 'min(100cqh, 2.2 * 100cqw)' : 'min(100cqh, 1.25 * 100cqw)';
    return {
      width: `calc(${side} * ${crop.width})`,
      height: `calc(${side} * ${crop.height})`,
      left: `calc(50% - ${side} * ${crop.width * crop.x})`,
      top: `calc(${vertical && !portrait ? 'var(--top8-vertical-eye-line, 34%)' : '50%'} - ${side} * ${crop.height * crop.y})`,
      objectFit: 'fill',
      transformOrigin: `${crop.x * 100}% ${crop.y * 100}%`
    };
  }
  if (focus) {
    // Recenter a cutout on its upper silhouette while keeping the photo fitted to the panel.
    const width = `max(100cqw, 100cqh * ${focus.aspect})`;
    const height = `max(100cqh, 100cqw / ${focus.aspect})`;
    return {
      width: `calc(${width})`,
      height: `calc(${height})`,
      left: `clamp(100cqw - ${width}, 50cqw - ${width} * ${focus.x}, 0px)`,
      top: `clamp(100cqh - ${height}, 28cqh - ${height} * ${focus.y}, 0px)`,
      objectFit: 'fill',
      transformOrigin: `${focus.x * 100}% ${focus.y * 100}%`
    };
  }
  return undefined;
}
