import { artworkFramingKeys, artworkPlacement, artworkFramingLayout } from '@shared/artworkFraming';
import { ClassicWinnerName } from './resultScreen/ClassicWinnerName';
import { FramedArtworkImage } from './resultScreen/FramedArtworkImage';
import { useAppearanceStyle, withBroadcastLanguage } from './appearance/AppearanceProvider';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { resolveGameProfile, type GameProfile } from '@shared/gameProfiles';
import type { SelectedSetState } from '@shared/models';
import type { ResultScreenState } from '@shared/resultScreen';
import { playerCharacters, playerPortraitCharacters } from '@shared/characterTeams';
import { characterFramingGroup, selectedCharacterAssetId, type CharacterFramingGroup } from '@shared/characterAssets';
import { api } from '../api';
import { loadCharacterPortraits, type CharacterPortrait } from '../characterPortraits';
import { useCatalogRevision } from '../hooks/useCatalogRevision';
import { useLogoAsset } from '../hooks/useLogoAssetUrl';
import { useResultScreenState } from '../hooks/useResultScreenState';
import { announcementPresentation } from './announcementPresentation';
import { CharacterPortraitStrip } from './CharacterPortraitStrip';
import { DisplayText } from './DisplayText';
import { CatalogImage } from './CatalogImage';
import { useOverlayEntrance } from './useOverlayEntrance';
import { resultScreenEntrance } from './resultScreenEntrance';
import { VictoryComposition } from './resultScreen/VictoryComposition';
import { victoryEntrance } from './resultScreen/victoryEntrance';
import { spotlightEntrance } from './resultScreen/spotlightEntrance';
import { HighlightComposition } from './resultScreen/HighlightComposition';
import { highlightEntrance } from './resultScreen/highlightEntrance';
import { useVersusMedia } from './useVersusMedia';
import { phaseAndRound } from '@shared/matchContext';
import playerPlaceholder from '../assets/player_placeholder.svg';
import { playerPresentationIdentity } from './mediaIdentity';

const resultEntrances = {
  classic: resultScreenEntrance,
  victory: victoryEntrance,
  spotlight: spotlightEntrance,
  highlight: highlightEntrance
};

type PlayerMediaUrls = { sponsorLogoUrl?: string; playerPhotoUrl?: string; photoAssetId?: string };
type OverlayMediaUrls = { playerOne: PlayerMediaUrls; playerTwo: PlayerMediaUrls; ready: boolean };

function AnnouncementOverlayContent({
  profile,
  selectedSet,
  reconnecting
}: {
  profile: GameProfile;
  selectedSet: SelectedSetState;
  reconnecting: boolean;
}) {
  const { t } = useTranslation(['overlay', 'common']);
  const appearanceStyle = useAppearanceStyle();
  const presentation = announcementPresentation(selectedSet, { allowLeadingScore: true });
  const winner = presentation?.winner;
  const winnerCharacters = winner ? playerCharacters(winner) : [];
  const { state: savedSettings } = useResultScreenState();
  const settings = savedSettings ?? defaultResultScreenSettings;
  const composition = settings.composition;
  const highlight = composition === 'highlight';
  const highlightMedia = useVersusMedia(highlight && winner ? selectedSet : undefined, true);
  const highlightWinner = highlightMedia.media[winner === selectedSet.playerTwo ? 1 : 0];
  const playerMedia = usePlayerMediaUrls(
    selectedSet,
    Boolean(!highlight && savedSettings && winner && (settings.showPlayerPhoto || settings.showSponsorLogo))
  );
  const winnerMedia = highlight
    ? {
        playerPhotoUrl: highlightWinner.photoUrl,
        sponsorLogoUrl: highlightWinner.sponsorUrl,
        photoAssetId: highlightWinner.photoAssetId
      }
    : winner === selectedSet.playerOne
      ? playerMedia.playerOne
      : playerMedia.playerTwo;
  const stylingProfile = resolveGameProfile(
    savedSettings?.stylingGameId ?? selectedSet.stylingGameId ?? selectedSet.gameId ?? profile.id
  );
  const legacyCharacterMedia = useAnnouncementCharacterMedia(
    selectedSet.assetCatalogSlug ?? selectedSet.gameId,
    !highlight && savedSettings?.showCharacter ? winnerCharacters[0] : undefined,
    !highlight && savedSettings?.showCharacter ? winner?.characterAssetId : undefined,
    !highlight && savedSettings?.showCharacter && winner ? playerPortraitCharacters(winner) : []
  );
  const characterMedia = highlight
    ? {
        characterUrl: settings.showCharacter ? highlightWinner.characterUrl : undefined,
        artworkAssetId: highlightWinner.characterAssetId,
        framingGroup: highlightWinner.framingGroup,
        characterPortraits: [],
        hasCatalogMedia: highlightWinner.hasCatalogCharacterMedia,
        ready: highlightMedia.ready
      }
    : legacyCharacterMedia;
  const { characterUrl, characterPortraits } = characterMedia;
  const photoUrl = settings.showPlayerPhoto
    ? (winnerMedia.playerPhotoUrl ??
      ((highlight ? highlightMedia.ready : playerMedia.ready) ? playerPlaceholder : undefined))
    : undefined;
  const placement = winner
    ? artworkPlacement(
        settings.artworkFraming,
        artworkFramingKeys(
          selectedSet,
          winner,
          artworkFramingLayout(composition, Boolean(characterUrl), Boolean(photoUrl)),
          {
            characterAssetId: characterMedia.artworkAssetId,
            framingGroup: characterMedia.framingGroup,
            photoAssetId: winnerMedia.photoAssetId
          },
          winner === selectedSet.playerOne ? 0 : 1,
          settings.artworkFraming
        )
      )
    : undefined;
  const sponsorLogoUrl = settings.showSponsorLogo ? winnerMedia.sponsorLogoUrl : undefined;
  const { url: resultLogoUrl, ready: logoReady } = useLogoAsset(
    savedSettings?.showTournamentLogo ? (savedSettings.logoAssetId ?? selectedSet.broadcast?.logoAssetId) : undefined
  );
  const mediaReady = characterMedia.ready && (highlight ? highlightMedia.ready : playerMedia.ready) && logoReady;
  // A new result gets an entrance; score and style edits keep the current presentation.
  const resultKey = JSON.stringify([
    composition,
    selectedSet.setId,
    selectedSet.eventId,
    selectedSet.assetCatalogSlug ?? selectedSet.gameId,
    selectedSet.videogameId,
    presentation?.kind,
    playerPresentationIdentity(selectedSet.playerOne),
    playerPresentationIdentity(selectedSet.playerTwo),
    winner === selectedSet.playerOne ? 'one' : 'two'
  ]);
  const entranceRef = useOverlayEntrance(
    resultEntrances[composition],
    Boolean(savedSettings && winner),
    mediaReady,
    resultKey
  );
  if (!savedSettings) return <main className="overlay" />;
  const mediaClass = [photoUrl && 'has-photo', characterUrl && 'has-character', sponsorLogoUrl && 'has-sponsor']
    .filter(Boolean)
    .join(' ');

  if (highlight) {
    return (
      <main
        ref={entranceRef}
        style={appearanceStyle}
        className={`overlay victory highlight ${stylingProfile.overlay.themeClass}${settings.showBackground ? '' : ' is-transparent-background'}`}
        data-player={winner === selectedSet.playerTwo ? 2 : 1}
        data-announcement-surface="result"
        data-announcement-composition="highlight"
        data-announcement-kind={presentation?.kind ?? 'winner'}
      >
        {winner && (
          <HighlightComposition
            winner={winner}
            kind={presentation?.kind ?? 'winner'}
            characterUrl={characterUrl}
            characterFrame={highlightWinner.characterFrame}
            photoUrl={photoUrl}
            sponsorLogoUrl={sponsorLogoUrl}
            logoUrl={resultLogoUrl}
            placement={placement}
            showIdentity={settings.showIdentity}
            identityPosition={settings.identityPosition}
            showArtworkOutline={settings.showArtworkOutline}
            showWinnerTitle={settings.showWinnerTitle}
            showConfetti={settings.showConfetti}
            ready={mediaReady}
            presentationKey={resultKey}
          />
        )}
        {reconnecting && (
          <div className="overlay-connection-status" role="status">
            {t('common:status.reconnecting')}
          </div>
        )}
      </main>
    );
  }

  if (composition !== 'classic') {
    return (
      <main
        ref={entranceRef}
        style={appearanceStyle}
        className={`overlay victory${composition === 'spotlight' ? ' spotlight' : ''} ${stylingProfile.overlay.themeClass}${settings.showBackground ? '' : ' is-transparent-background'}`}
        data-player={winner === selectedSet.playerTwo ? 2 : 1}
        data-announcement-surface="result"
        data-announcement-composition={composition}
        data-announcement-kind={presentation?.kind ?? 'winner'}
      >
        {winner && (
          <VictoryComposition
            variant={composition}
            winner={winner}
            kind={presentation?.kind ?? 'winner'}
            round={phaseAndRound(selectedSet)}
            characterNames={
              settings.showCharacter && characterMedia.ready && !characterMedia.hasCatalogMedia ? winnerCharacters : []
            }
            characterUrl={characterUrl}
            photoUrl={photoUrl}
            sponsorLogoUrl={sponsorLogoUrl}
            logoUrl={resultLogoUrl}
            placement={placement}
            portraits={characterPortraits}
            showWinnerTitle={settings.showWinnerTitle}
          />
        )}
        {reconnecting && (
          <div className="overlay-connection-status" role="status">
            {t('common:status.reconnecting')}
          </div>
        )}
      </main>
    );
  }

  return (
    <main
      ref={entranceRef}
      style={appearanceStyle}
      className={`overlay overlay-announcement overlay-announcement-${presentation?.kind ?? 'winner'} ${stylingProfile.overlay.themeClass}${settings.showBackground ? '' : ' is-transparent-background'}`}
      data-game-id={profile.id}
      data-player={winner === selectedSet.playerTwo ? 2 : 1}
      data-announcement-surface="result"
      data-announcement-composition="classic"
      data-announcement-kind={presentation?.kind}
    >
      {winner && (
        <section className="announcement-composition" data-entrance="result-layout">
          <div className={`announcement-subject ${mediaClass}`} aria-hidden="true">
            {mediaReady && !characterUrl && !photoUrl && !sponsorLogoUrl && (
              <span className="announcement-subject-placeholder" data-entrance="result-placeholder">
                <DisplayText text={winner.name} initial />
              </span>
            )}
            {characterUrl && (
              <FramedArtworkImage
                className="announcement-character-art"
                src={characterUrl}
                entrance="result-character"
                transform={placement?.character}
              />
            )}
            {photoUrl && (
              <FramedArtworkImage
                transform={placement?.photo}
                className="announcement-player-photo"
                src={photoUrl}
                fallbackSrc={playerPlaceholder}
                entrance="result-photo"
              />
            )}
            <CharacterPortraitStrip
              portraits={characterPortraits}
              className="announcement-character-portraits"
              side="right"
              entrance="result-portraits"
            />
          </div>
          <div className="announcement-copy">
            <span
              className="announcement-kicker"
              data-entrance="result-kicker"
              data-result-title-hidden={!settings.showWinnerTitle || undefined}
            >
              {presentation?.kind === 'champion' ? t('championAnnouncement') : t('winnerAnnouncement')}
            </span>
            <ClassicWinnerName name={winner.name} />
            {settings.showCharacter &&
              characterMedia.ready &&
              !characterMedia.hasCatalogMedia &&
              winnerCharacters.length > 0 && (
                <span className="announcement-character" data-entrance="result-character-label">
                  <DisplayText text={winnerCharacters.join(' / ')} />
                </span>
              )}
            <small data-entrance="result-round">
              <DisplayText text={phaseAndRound(selectedSet)} />
            </small>
            {sponsorLogoUrl && (
              <CatalogImage className="announcement-sponsor-logo" src={sponsorLogoUrl} entrance="result-sponsor" />
            )}
          </div>
          {resultLogoUrl && (
            <CatalogImage className="announcement-tournament-logo" src={resultLogoUrl} entrance="result-logo" />
          )}
        </section>
      )}
      {reconnecting && (
        <div className="overlay-connection-status" role="status">
          {t('common:status.reconnecting')}
        </div>
      )}
    </main>
  );
}

const defaultResultScreenSettings: ResultScreenState = {
  composition: 'classic',
  artworkFraming: {},
  stylingGameId: 'street-fighter-6',
  showBackground: true,
  showIdentity: true,
  identityPosition: { x: 0, y: 0 },
  showArtworkOutline: true,
  showWinnerTitle: true,
  showConfetti: false,
  showTournamentLogo: true,
  showPlayerPhoto: true,
  showSponsorLogo: true,
  showCharacter: true,
  updatedAt: '1970-01-01T00:00:00.000Z'
};
function useAnnouncementCharacterMedia(
  gameId: string,
  leadCharacter: string | undefined,
  characterAssetId: string | undefined,
  portraitCharacters: string[]
): {
  characterUrl?: string;
  artworkAssetId?: string;
  framingGroup?: CharacterFramingGroup;
  characterPortraits: CharacterPortrait[];
  hasCatalogMedia: boolean;
  ready: boolean;
} {
  const [media, setMedia] = useState<{
    characterUrl?: string;
    artworkAssetId?: string;
    framingGroup?: CharacterFramingGroup;
    characterPortraits: CharacterPortrait[];
    hasCatalogMedia: boolean;
    key: string;
  }>();
  const revision = useCatalogRevision();
  const portraitKey = portraitCharacters.join('\u0000');
  const key = JSON.stringify([gameId, leadCharacter, characterAssetId, portraitKey]);
  useEffect(() => {
    let active = true;
    if (!leadCharacter && !portraitKey) {
      return () => {
        active = false;
      };
    }
    void api
      .gameCharacterAssets(gameId)
      .then(async ({ assets, framingGroups }) => {
        const selectedAssetId = selectedCharacterAssetId(
          {
            character: leadCharacter,
            characterAssetId
          },
          assets
        );
        const hasCatalogMedia = assets.some((asset) => Boolean(asset.assetId));
        const selectedPortraits = portraitKey ? portraitKey.split('\u0000') : [];
        const [characterUrl, characterPortraits] = await Promise.all([
          selectedAssetId ? api.gameCharacterAssetUrl(gameId, selectedAssetId) : undefined,
          loadCharacterPortraits(gameId, selectedPortraits, assets)
        ]);
        if (active)
          setMedia({
            key,
            artworkAssetId: selectedAssetId,
            framingGroup: characterFramingGroup(selectedAssetId, framingGroups),
            characterUrl,
            characterPortraits,
            hasCatalogMedia
          });
      })
      .catch(() => {
        if (active)
          setMedia((current) =>
            current?.key === key ? current : { key, characterPortraits: [], hasCatalogMedia: false }
          );
      });
    return () => {
      active = false;
    };
  }, [key, revision]);
  return {
    ...(media?.key === key ? media : { characterPortraits: [], hasCatalogMedia: false }),
    ready: (!leadCharacter && !portraitKey) || media?.key === key
  };
}

function usePlayerMediaUrls(selectedSet: SelectedSetState | undefined, enabled: boolean): OverlayMediaUrls {
  const revision = useCatalogRevision();
  const key =
    enabled && selectedSet
      ? JSON.stringify([
          selectedSet.setId,
          selectedSet.eventId,
          selectedSet.playerOne.name,
          selectedSet.playerOne.playerPhotoAssetId,
          selectedSet.playerOne.prefix,
          selectedSet.playerOne.sponsor,
          selectedSet.playerTwo.name,
          selectedSet.playerTwo.playerPhotoAssetId,
          selectedSet.playerTwo.prefix,
          selectedSet.playerTwo.sponsor
        ])
      : undefined;
  const [media, setMedia] = useState<{ key: string; playerOne: PlayerMediaUrls; playerTwo: PlayerMediaUrls }>();
  useEffect(() => {
    let active = true;
    if (!selectedSet || !key) {
      return () => {
        active = false;
      };
    }

    void api
      .playerMedia()
      .then(async (matches) => {
        const resolvePlayerMedia = async (match: typeof matches.playerOne): Promise<PlayerMediaUrls> => {
          const [sponsorLogoUrl, playerPhotoUrl] = await Promise.all([
            match.sponsorLogoAssetId
              ? api.sponsorLogoAssetUrl(match.sponsorLogoAssetId).catch(() => undefined)
              : undefined,
            match.playerPhotoAssetId
              ? api.playerPhotoAssetUrl(match.playerPhotoAssetId).catch(() => undefined)
              : undefined
          ]);
          return { sponsorLogoUrl, playerPhotoUrl, photoAssetId: match.playerPhotoAssetId };
        };
        const [playerOne, playerTwo] = await Promise.all([
          resolvePlayerMedia(matches.playerOne),
          resolvePlayerMedia(matches.playerTwo)
        ]);
        if (active) setMedia({ key, playerOne, playerTwo });
      })
      .catch(() => {
        if (active) setMedia((current) => (current?.key === key ? current : { key, playerOne: {}, playerTwo: {} }));
      });
    return () => {
      active = false;
    };
  }, [key, revision]);
  return {
    ...(key && media?.key === key ? media : { playerOne: {}, playerTwo: {} }),
    ready: !key || media?.key === key
  };
}

export const AnnouncementOverlay = withBroadcastLanguage(AnnouncementOverlayContent);
