import type { PlayerState } from '@shared/models';
import { defaultPlayerMediaPlacement, type PlayerMediaPlacement } from '@shared/mediaPlacement';
import { useRef, useState, type ComponentProps, type PointerEvent } from 'react';
import {
  clampResultIdentityPosition,
  defaultResultIdentityPosition,
  type ResultIdentityPosition
} from '@shared/resultScreen';
import { useTranslation } from 'react-i18next';
import { CatalogImage } from '../CatalogImage';
import { DisplayText } from '../DisplayText';
import { useIdentityTextFit } from '../useIdentityTextFit';
import { ResultArtwork } from './ResultArtwork';
import { highlightLayout, highlightLayoutStyle } from './highlightLayout';
import { HighlightConfetti } from './HighlightConfetti';
import type { HighlightArtworkFrame } from './highlightArtwork';
import './highlight.css';

export function HighlightComposition({
  winner,
  kind,
  characterUrl,
  characterFrame,
  photoUrl,
  sponsorLogoUrl,
  logoUrl,
  placement,
  showIdentity,
  identityPosition = defaultResultIdentityPosition,
  onIdentityPositionChange,
  showArtworkOutline = true,
  showWinnerTitle,
  showConfetti,
  ready,
  presentationKey,
  editing
}: {
  winner: PlayerState;
  kind: 'winner' | 'champion';
  characterUrl?: string;
  characterFrame?: HighlightArtworkFrame;
  photoUrl?: string;
  sponsorLogoUrl?: string;
  logoUrl?: string;
  placement?: PlayerMediaPlacement;
  showIdentity: boolean;
  identityPosition?: ResultIdentityPosition;
  onIdentityPositionChange?(position: ResultIdentityPosition): void;
  showArtworkOutline?: boolean;
  showWinnerTitle: boolean;
  showConfetti: boolean;
  ready: boolean;
  presentationKey: string;
  editing?: ComponentProps<typeof ResultArtwork>['editing'];
}) {
  const { t } = useTranslation('overlay');
  const sponsor = winner.prefix?.trim() || winner.sponsor?.trim();
  const basePlacement = placement ?? defaultPlayerMediaPlacement();
  const characterPlacement = basePlacement.character;
  const customCharacter = characterPlacement.x !== 0 || characterPlacement.y !== 0 || characterPlacement.scale !== 1;
  const layout = highlightLayout(Boolean(photoUrl), Boolean(characterUrl), showIdentity);
  const autoLayout =
    !customCharacter && characterFrame
      ? highlightLayout(Boolean(photoUrl), Boolean(characterUrl), showIdentity, characterFrame)
      : layout;
  // Keep saved edits in the existing stage coordinates, including the first drag from automatic framing.
  const artworkPlacement =
    autoLayout === layout
      ? basePlacement
      : {
          ...basePlacement,
          character: { ...characterPlacement, y: (autoLayout.character.y - layout.character.y) / 1080 }
        };
  return (
    <section
      className="highlight-composition"
      data-artwork-outline={showArtworkOutline ? undefined : 'off'}
      aria-label={t(kind === 'champion' ? 'championAnnouncement' : 'winnerAnnouncement')}
    >
      <div className="highlight-stage" data-entrance="highlight-stage" style={highlightLayoutStyle(layout)}>
        {sponsorLogoUrl && (
          <CatalogImage className="highlight-sponsor-backdrop" src={sponsorLogoUrl} entrance="highlight-sponsor" />
        )}
        {logoUrl && <CatalogImage className="highlight-event-logo" src={logoUrl} entrance="highlight-logo" />}
        <div className="highlight-subjects">
          <ResultArtwork
            characterUrl={characterUrl}
            photoUrl={photoUrl}
            placement={artworkPlacement}
            editing={editing}
          />
        </div>
        <div className="highlight-impact" data-entrance="highlight-impact" aria-hidden="true" />
        <header className="highlight-copy">
          <div
            className="highlight-title"
            data-entrance="highlight-title"
            data-result-title-hidden={!showWinnerTitle || undefined}
          >
            {t(kind === 'champion' ? 'championAnnouncement' : 'winnerAnnouncement')}
          </div>
          {showIdentity && (
            <HighlightName
              name={winner.name}
              sponsor={sponsor}
              position={identityPosition}
              onPositionChange={onIdentityPositionChange}
            />
          )}
        </header>
        {showConfetti && <HighlightConfetti ready={ready} presentationKey={presentationKey} />}
      </div>
    </section>
  );
}

function HighlightName({
  name,
  sponsor,
  position,
  onPositionChange
}: {
  name: string;
  sponsor?: string;
  position: ResultIdentityPosition;
  onPositionChange?(position: ResultIdentityPosition): void;
}) {
  const identity = [sponsor, name].filter(Boolean).join(' | ');
  const nameRef = useIdentityTextFit(identity, '.highlight-name-text');
  const [draftPosition, setDraftPosition] = useState<ResultIdentityPosition>();
  const drag = useRef<{
    pointerId: number;
    x: number;
    y: number;
    scale: number;
    origin: ResultIdentityPosition;
  } | undefined>(undefined);
  const visible = draftPosition ?? position;

  function draggedPosition(event: PointerEvent<HTMLElement>) {
    const start = drag.current;
    if (!start || start.pointerId !== event.pointerId) return;
    return clampResultIdentityPosition({
      x: start.origin.x + (event.clientX - start.x) / start.scale,
      y: start.origin.y + (event.clientY - start.y) / start.scale
    });
  }

  return (
    <strong
      ref={nameRef}
      className="highlight-name"
      data-entrance="highlight-name"
      style={{ left: 300 + visible.x, top: 40 + visible.y }}
    >
      <span
        className="highlight-name-text"
        data-editable-identity={onPositionChange ? true : undefined}
        tabIndex={onPositionChange ? 0 : undefined}
        onPointerDown={(event) => {
          if (!onPositionChange || event.button !== 0 || drag.current) return;
          const target = event.currentTarget;
          const frame = nameRef.current;
          if (!frame) return;
          const scale = frame.getBoundingClientRect().width / frame.offsetWidth;
          if (!(scale > 0)) return;
          drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, scale, origin: position };
          target.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const next = draggedPosition(event);
          if (next) setDraftPosition(next);
        }}
        onPointerUp={(event) => {
          const next = draggedPosition(event);
          if (!next) return;
          drag.current = undefined;
          setDraftPosition(undefined);
          if (next.x !== position.x || next.y !== position.y) onPositionChange?.(next);
        }}
        onLostPointerCapture={(event) => {
          if (drag.current?.pointerId !== event.pointerId) return;
          drag.current = undefined;
          setDraftPosition(undefined);
        }}
        onKeyDown={(event) => {
          if (!onPositionChange) return;
          const step = event.shiftKey ? 10 : 1;
          const x = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
          const y = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
          if (!x && !y) return;
          event.preventDefault();
          onPositionChange(clampResultIdentityPosition({ x: position.x + x, y: position.y + y }));
        }}
      >
        {sponsor && (
          <>
            <span className="highlight-sponsor-name">
              <DisplayText text={sponsor} />
            </span>
            {' | '}
          </>
        )}
        <DisplayText text={name} />
      </span>
    </strong>
  );
}
