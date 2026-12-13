import { useBracketLabel, useAppearanceStyle, withBroadcastLanguage } from './appearance/AppearanceProvider';
import { DisplayText } from './DisplayText';
import { useLogoAssetUrl } from '../hooks/useLogoAssetUrl';
import { useCatalogRevision } from '../hooks/useCatalogRevision';
import { useEffect, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { matchupCharacterFraming, matchupCharacterKey, type TopEightMatchupsState } from '@shared/topEightMatchups';
import { selectedCharacterAssetId, selectedCharacterPortraitId, type CharacterCatalog } from '@shared/characterAssets';
import { loadMatchupPortrait, type MatchupPortrait } from '../characterPortraits';
import { resolveGameProfile } from '@shared/gameProfiles';
import { api } from '../api';
import { useTopEightMatchupsState } from '../hooks/useTopEightMatchupsState';
import { useBroadcastLogo } from '../hooks/useBroadcastLogo';
import './operator/generatorFonts.css';
import './topEightMatchupsOverlay.css';
import { useOverlayEntrance } from './useOverlayEntrance';
import { topEightMatchupsEntrance, topEightMatchupsPhotoEntrances } from './topEightMatchupsEntrance';
import { BroadcastHeader } from './BroadcastHeader';
import type { MediaTransform } from '@shared/mediaPlacement';
import { TopEightMatchupArtwork } from './TopEightMatchupArtwork';
import { useTopEightMatchupPhotos } from './useTopEightMatchupPhotos';

export function TopEightMatchupsOverlay() {
  const { t } = useTranslation(['overlay', 'common']);
  const { state, error } = useTopEightMatchupsState();
  if (!state)
    return (
      <main className="top8-matchups-overlay is-transparent-background">
        <div className="top8-matchups-status">{error ?? t('overlay:topEightMatchups.loading')}</div>
      </main>
    );
  return <TopEightMatchupsPresentation state={state} connectionError={Boolean(error)} />;
}

function TopEightMatchupsPresentationContent({
  state,
  connectionError = false,
  preview = false,
  onCharacterPlacementChange
}: {
  state: TopEightMatchupsState;
  connectionError?: boolean;
  preview?: boolean;
  onCharacterPlacementChange?(index: number, placement: MediaTransform): void;
}) {
  const { t } = useTranslation(['overlay', 'common']);
  const appearanceStyle = useAppearanceStyle();
  const winnersLabel = useBracketLabel('winners');
  const losersLabel = useBracketLabel('losers');
  const { portraits, ready, catalog } = useTopEightMatchupPortraits(state);
  const { photos, photosReady } = useTopEightMatchupPhotos(state);
  const [selectedArtwork, setSelectedArtwork] = useState<number>();
  const framing = matchupCharacterFraming(state);
  const placements = state.matchups.flatMap(({ players }) =>
    players.map((player) => framing[matchupCharacterKey(state.assetCatalogSlug, player, catalog) ?? ''])
  );
  const entrances = state.showPlayerPhotos ? topEightMatchupsPhotoEntrances[state.photoPosition] : topEightMatchupsEntrance;
  const entranceRef = useOverlayEntrance(entrances, !preview && state.matchups.length > 0, ready && photosReady);
  const logoAssetId = useBroadcastLogo(state.logoAssetId, state.showTournamentLogo);
  const logoUrl = useLogoAssetUrl(logoAssetId);
  const profile = resolveGameProfile(state.stylingGameId);
  const style = {
    '--matchups-accent': profile.overlay.accent,
    '--matchups-background': profile.overlay.background,
    ...appearanceStyle
  } as CSSProperties;
  return (
    <main
      ref={entranceRef}
      className={`top8-matchups-overlay ${profile.overlay.themeClass}${state.showBackground ? '' : ' is-transparent-background'}${preview ? ' top8-matchups-preview-canvas' : ''}`}
      style={style}
    >
      <BroadcastHeader
        className="top8-matchups-header"
        headline={t('overlay:topEightMatchups.title')}
        tournament={state.tournamentName && <DisplayText text={state.tournamentName} />}
        subtitle={state.eventName && <DisplayText text={state.eventName} />}
        logo={state.showTournamentLogo && logoUrl && <img className="top8-matchups-logo" src={logoUrl} alt="" />}
      />
      <MatchupColumn
        title={winnersLabel}
        matchups={state.matchups.slice(0, 2)}
        offset={0}
        portraits={portraits}
        portraitsReady={ready}
        photos={photos}
        placements={placements}
        photoPosition={state.photoPosition}
        selectedArtwork={selectedArtwork}
        onArtworkSelect={setSelectedArtwork}
        onCharacterPlacementChange={preview ? onCharacterPlacementChange : undefined}
        side="winners"
        flipPlayerTwo={state.flipPlayerTwoPortraits}
        portraitZoom={state.portraitZoom}
      />
      <MatchupColumn
        title={losersLabel}
        matchups={state.matchups.slice(2, 4)}
        offset={4}
        portraits={portraits}
        portraitsReady={ready}
        photos={photos}
        placements={placements}
        photoPosition={state.photoPosition}
        selectedArtwork={selectedArtwork}
        onArtworkSelect={setSelectedArtwork}
        onCharacterPlacementChange={preview ? onCharacterPlacementChange : undefined}
        side="losers"
        flipPlayerTwo={state.flipPlayerTwoPortraits}
        portraitZoom={state.portraitZoom}
      />
      {connectionError && <div className="overlay-connection-status">{t('common:status.reconnecting')}</div>}
    </main>
  );
}

function MatchupColumn({
  title,
  matchups,
  portraits,
  portraitsReady,
  placements,
  photos,
  photoPosition,
  selectedArtwork,
  onArtworkSelect,
  onCharacterPlacementChange,
  offset,
  side,
  flipPlayerTwo,
  portraitZoom
}: {
  title: string;
  matchups: TopEightMatchupsState['matchups'];
  portraits: Record<string, MatchupPortrait>;
  portraitsReady: boolean;
  placements: Array<MediaTransform | undefined>;
  photos: Array<string | undefined>;
  photoPosition: TopEightMatchupsState['photoPosition'];
  selectedArtwork?: number;
  onArtworkSelect(index: number): void;
  onCharacterPlacementChange?(index: number, placement: MediaTransform): void;
  offset: number;
  side: 'winners' | 'losers';
  flipPlayerTwo: boolean;
  portraitZoom: number;
}) {
  return (
    <section className={`top8-matchups-column is-${side}`}>
      <h2><DisplayText text={title} /></h2>
      {matchups.map((matchup, matchupIndex) => (
        <article className="top8-matchup" key={matchup.setId ?? `${side}-${matchupIndex}`}>
          {matchup.players.map((player, playerIndex) => {
            const index = offset + matchupIndex * 2 + playerIndex;
            const portrait = portraits[String(index)];
            const photo = photos[index];
            const sponsor = player.sponsor?.trim();
            const flipped = flipPlayerTwo && playerIndex === 1;
            return (
              <div className="top8-matchup-player" key={player.entrantId ?? `${player.name}-${playerIndex}`}>
                <div className="top8-matchup-portrait">
                  {portrait ? (
                    <TopEightMatchupArtwork
                      portrait={portrait}
                      zoom={portraitZoom}
                      flip={flipped}
                      index={index}
                      playerName={player.name}
                      placement={placements[index]}
                      selected={selectedArtwork === index}
                      onSelect={() => onArtworkSelect(index)}
                      onChange={onCharacterPlacementChange
                        ? (placement) => onCharacterPlacementChange(index, placement)
                        : undefined}
                    />
                  ) : portraitsReady && player.character ? (
                    <span className="top8-matchup-character-fallback"><DisplayText text={player.character} /></span>
                  ) : null}
                  {photo && (
                    <div className="top8-matchup-photo-window" data-position={photoPosition}>
                      <img
                        className="top8-matchup-photo"
                        data-entrance={`matchup-photo-${index}`}
                        src={photo}
                        alt=""
                      />
                    </div>
                  )}
                </div>
                <div className={`top8-matchup-identity${sponsor ? ' has-sponsor' : ''}`}>
                  {sponsor && <small><DisplayText text={sponsor} /></small>}
                  <strong><DisplayText text={player.name} /></strong>
                </div>
              </div>
            );
          })}
          <b className="top8-matchup-vs">VS</b>
        </article>
      ))}
    </section>
  );
}

function useTopEightMatchupPortraits(state: TopEightMatchupsState) {
  const revision = useCatalogRevision();
  const key = JSON.stringify({
    slug: state.assetCatalogSlug,
    alignEyes: state.alignCharacterEyes,
    players: state.matchups.flatMap(({ players }) =>
      players.map(({ character, characterAssetId }) => ({ character, characterAssetId }))
    )
  });
  const [resolved, setResolved] = useState<{ key: string; catalog?: CharacterCatalog; portraits: Record<string, MatchupPortrait> }>();
  useEffect(() => {
    let active = true;
    const { slug, players, alignEyes } = JSON.parse(key) as {
      slug: string;
      alignEyes: boolean;
      players: Array<{ character?: string; characterAssetId?: string }>;
    };
    void api.gameCharacterAssets(slug)
      .then(async (catalog) => {
        const { assets } = catalog;
        if (!active) return;
        const artwork = new Map<string, Promise<MatchupPortrait | undefined>>();
        const entries = await Promise.all(players.map(async (player, index) => {
          const assetId = selectedCharacterAssetId(player, assets);
          const portraitId = selectedCharacterPortraitId(player, assets);
          if (!assetId && !portraitId) return undefined;
          const mediaKey = JSON.stringify([assetId, portraitId]);
          let pending = artwork.get(mediaKey);
          if (!pending) {
            pending = loadMatchupPortrait(slug, assetId, portraitId, alignEyes).catch(() => undefined);
            artwork.set(mediaKey, pending);
          }
          const portrait = await pending;
          return portrait ? [String(index), portrait] as const : undefined;
        }));
        if (active) setResolved({ key, catalog, portraits: Object.fromEntries(entries.filter((entry) => entry !== undefined)) });
      })
      .catch(() => {
        if (active) setResolved((current) => current?.key === key ? current : { key, portraits: {} });
      });
    return () => {
      active = false;
    };
  }, [key, revision]);
  return {
    catalog: resolved?.key === key ? resolved.catalog : undefined,
    portraits: resolved?.key === key ? resolved.portraits : {},
    ready: resolved?.key === key
  };
}

export const TopEightMatchupsPresentation = withBroadcastLanguage(TopEightMatchupsPresentationContent);
