import { useAppearanceStyle } from '../appearance/AppearanceProvider';
import { accentTextColor } from '../appearance/textContrast';
import { TopEightName } from './TopEightName';
import { type CSSProperties, type ReactNode, type Ref } from 'react';
import type { GameProfile } from '@shared/gameProfiles';
import { topEightDisplayEventUrl, topEightMediaBaseScale, type TopEightDraft, type TopEightEntrant } from '@shared/topEight';
import type { MediaTransform } from '@shared/mediaPlacement';
import { playerCharacters } from '@shared/characterTeams';
import { defaultPlayerMediaPlacement } from '@shared/mediaPlacement';
import { mediaInteractionKey } from '../mediaIdentity';
import { displayFlagUrl, isPrideDisplayFlag } from '../overlayPlayerPresentation';
import { DisplayText } from '../DisplayText';
import { TopEightCardArtwork, type TopEightEntrantMedia } from './TopEightCardArtwork';
import type { TopEightMediaLayer, TopEightMediaPlacement } from './topEightMediaPlacement';
import '../fonts/bundledFonts.css';
import './topEightVertical.css';

export function topEightTrustedText(draft: TopEightDraft, participants: string): string[] {
  // This list must mirror the text actually rendered with data-export-text.
  // Character selection controls artwork and portraits, not visible card text.
  return [
    draft.headline,
    ...draft.entrants.flatMap((entrant) => [
      placementText(entrant.placement),
      entrant.sponsor ?? '',
      entrant.name,
      entrant.xHandle ? `@${entrant.xHandle}` : ''
    ]),
    topEightDisplayEventUrl(draft) ?? '',
    participants
  ];
}

type TopEightCanvasProps = {
  editable?: boolean;
  showBorders?: boolean;
  draft: TopEightDraft;
  participants: string;
  stylingProfile: GameProfile;
  media: TopEightEntrantMedia[];
  logoUrl?: string;
  canvasRef?: Ref<HTMLElement>;
  placements: TopEightMediaPlacement[];
  selectedLayer?: { entrant: number; layer: TopEightMediaLayer };
  onSelectLayer(index: number, layer: TopEightMediaLayer): void;
  onPlacementChange(index: number, layer: TopEightMediaLayer, transform: MediaTransform): void;
};

type TopEightCanvasStyle = CSSProperties & {
  '--top8-accent': string;
  '--top8-background': string;
  '--top8-headline-color': string;
  '--top8-on-accent': string;
  '--top8-on-background': string;
  '--adjustable-media-outline': string;
};

export function TopEightCanvas({
  editable = true,
  showBorders = false,
  draft,
  participants,
  stylingProfile,
  media,
  logoUrl,
  canvasRef,
  placements,
  selectedLayer,
  onSelectLayer,
  onPlacementChange
}: TopEightCanvasProps) {
  const appearanceStyle = useAppearanceStyle();
  const eventUrl = topEightDisplayEventUrl(draft);
  const style: TopEightCanvasStyle = {
    '--top8-accent': stylingProfile.overlay.accent,
    '--top8-background': stylingProfile.overlay.background,
    '--top8-on-accent': accentTextColor(stylingProfile.overlay.accent),
    '--top8-on-background': accentTextColor(stylingProfile.overlay.background),
    '--adjustable-media-outline': `color-mix(in srgb, ${stylingProfile.overlay.accent} 82%, white)`,
    ...appearanceStyle,
    '--top8-headline-color': draft.headlineColor
  };
  const cards = draft.entrants.map((entrant, index) => (
    <TopEightCard
      key={mediaInteractionKey(entrant, [index, draft.assetCatalogSlug, draft.eventUrl])}
      editable={editable}
      entrant={entrant}
      media={media[index]}
      mediaMode={draft.mediaMode}
      style={draft.style}
      placement={placements[index] ?? defaultPlayerMediaPlacement()}
      selected={selectedLayer?.entrant === index ? selectedLayer.layer : undefined}
      onSelect={(layer) => onSelectLayer(index, layer)}
      onPlacementChange={(layer, transform) => onPlacementChange(index, layer, transform)}
    />
  ));

  const shortField = cards.length < 8;
  const rowBreak = cards.length <= 4 ? cards.length : 1 + Math.floor((cards.length - 1) / 2);

  return (
    <section
      ref={canvasRef}
      className={`top8-canvas top8-${draft.style}`}
      style={style}
      data-top-eight-style={draft.style}
      data-top-eight-media-mode={draft.mediaMode}
      data-top-eight-borders={showBorders ? true : undefined}
      aria-label={[draft.headline, draft.tournamentName, draft.gameName].filter((value) => value.trim()).join(' · ')}
    >
      <header className="top8-canvas-header">
        <div className="top8-banner">
          {draft.background && (
            <LoadedImage src={draft.background.dataUrl} className="top8-custom-background" layer="background" />
          )}
          {draft.headline.trim() && (
            <span className="top8-banner-headline" data-export-text>
              <DisplayText text={draft.headline} />
            </span>
          )}
          {logoUrl && <LoadedImage src={logoUrl} className="top8-event-logo" layer="foreground" />}
        </div>
      </header>
      {draft.style === 'vertical' && <div className="top8-placement-grid top8-vertical-grid">{cards}</div>}
      {shortField && draft.style !== 'vertical' && (
        <div className="top8-placement-grid top8-short-grid">
          {cards[0]}
          {cards.length > 1 && (
            <div className="top8-short-finalists">
              <div>{cards.slice(1, rowBreak)}</div>
              {rowBreak < cards.length && <div>{cards.slice(rowBreak)}</div>}
            </div>
          )}
        </div>
      )}
      {!shortField && draft.style === 'mosaic' && (
        <div className="top8-placement-grid top8-mosaic-grid">
          {cards.map((card, index) => (
            <div key={index} className={`top8-mosaic-position position-${index + 1}`}>
              {card}
            </div>
          ))}
        </div>
      )}
      {!shortField && draft.style === 'neon' && (
        <div className="top8-placement-grid top8-neon-grid">
          <div className="top8-neon-feature">{cards[0]}</div>
          <div className="top8-neon-finalists">{cards.slice(1)}</div>
        </div>
      )}
      {(eventUrl || participants) && (
        <footer className="top8-canvas-footer">
          {eventUrl && (
            <span className="top8-footer-url" data-export-text title={eventUrl}>
              {eventUrl}
            </span>
          )}
          {eventUrl && participants && <span className="top8-footer-separator" aria-hidden="true" />}
          {participants && (
            <span className="top8-footer-count" data-export-text>
              {participants}
            </span>
          )}
        </footer>
      )}
    </section>
  );
}

function TopEightCard({
  editable,
  entrant,
  media,
  mediaMode,
  style,
  placement,
  selected,
  onSelect,
  onPlacementChange
}: {
  editable: boolean;
  entrant: TopEightEntrant;
  media?: TopEightEntrantMedia;
  mediaMode: TopEightDraft['mediaMode'];
  style: TopEightDraft['style'];
  placement: TopEightMediaPlacement;
  selected?: TopEightMediaLayer;
  onSelect(layer: TopEightMediaLayer): void;
  onPlacementChange(layer: TopEightMediaLayer, transform: MediaTransform): void;
}) {
  const flagUrl =
    entrant.country || entrant.displayFlag ? displayFlagUrl(entrant.country, entrant.displayFlag) : undefined;
  const prideFlag = isPrideDisplayFlag(entrant.displayFlag);
  return (
    <article className={`top8-card placement-${entrant.placement}`} data-export-clip>
      <div className="top8-card-art" data-export-clip>
        {/* Subject images also draw in DOM order during PNG export. */}
        {media?.sponsorLogoUrl && (
          <LoadedImage src={media.sponsorLogoUrl} className="top8-sponsor-logo" layer="subject" />
        )}
        <TopEightCardArtwork
          key={`${style}:${mediaMode}`}
          mode={mediaMode}
          name={entrant.name}
          characters={playerCharacters(entrant)}
          media={media}
          featured={entrant.placement === 1}
          vertical={style === 'vertical'}
          placement={placement}
          baseScale={mediaMode === 'character' ? topEightMediaBaseScale(style, entrant.placement) : 1}
          selected={selected}
          onSelect={editable ? onSelect : undefined}
          onChange={editable ? onPlacementChange : undefined}
        />
      </div>
      <div className="top8-card-identity">
        <div className="top8-card-copy" data-export-shape="top8-identity">
          <span className="top8-placement" data-export-shape="top8-placement">
            <span data-export-text="wrapped">{placementLabel(entrant.placement)}</span>
          </span>
          <div className={`top8-card-player${flagUrl ? ' has-flag' : ''}`}>
            {flagUrl && (
              <LoadedImage
                src={flagUrl}
                className={`top8-country-flag${prideFlag ? ' is-pride' : ''}`}
                layer="foreground"
              />
            )}
            <span
              className={`top8-sponsor-text${entrant.sponsor ? '' : ' is-empty'}`}
              data-export-text={entrant.sponsor ? true : undefined}
              aria-hidden={entrant.sponsor ? undefined : true}
            >
              {entrant.sponsor || '\u00a0'}
            </span>
            <span className="top8-name-row">
              <TopEightName name={entrant.name} />
            </span>
            <span
              className={`top8-x-handle${entrant.xHandle ? '' : ' is-empty'}`}
              data-export-text={entrant.xHandle ? true : undefined}
              aria-hidden={entrant.xHandle ? undefined : true}
            >
              {entrant.xHandle ? `@${entrant.xHandle}` : '\u00a0'}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

function LoadedImage({
  src,
  className,
  layer = 'subject'
}: {
  src: string;
  className: string;
  layer?: 'background' | 'subject' | 'foreground';
}) {
  return (
    <img
      className={`${className} is-loaded`}
      src={src}
      alt=""
      aria-hidden="true"
      data-export-image-layer={layer}
      onLoad={(event) => {
        event.currentTarget.style.removeProperty('display');
      }}
      onError={(event) => {
        event.currentTarget.style.display = 'none';
      }}
    />
  );
}

function placementLabel(placement: number): ReactNode {
  const suffix = placementSuffix(placement);
  return (
    <>
      {placement}
      <sup>{suffix}</sup>
    </>
  );
}

function placementText(placement: number): string {
  return `${placement}${placementSuffix(placement)}`;
}

function placementSuffix(placement: number): string {
  return placement === 1 ? 'st' : placement === 2 ? 'nd' : placement === 3 ? 'rd' : 'th';
}
