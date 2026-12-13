import { FourThreeBoard } from './fourThree/FourThreeBoard';
import { useAppearance, useAppearanceStyle } from './appearance/AppearanceProvider';
import { useScoreboardContrast } from './appearance/useScoreboardContrast';
import { DisplayText } from './DisplayText';
import { TeamBattleOverlay } from './teamBattle/TeamBattleBoard';
import { MultistreamOverlay } from './multistream/MultistreamOverlay';
import { BracketScreen } from './BracketScreen';
import { isBracketOverlayPath } from './overlayPresentation';
import { useScoreboardTextFit } from './useScoreboardTextFit';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { resolveGameProfile, type GameProfile } from '@shared/gameProfiles';
import type { PlayerState, SelectedSetState } from '@shared/models';
import { isGrandFinalsLosersSide } from '@shared/matchContext';
import { useOverlayState } from '../hooks/useOverlayState';
import { useCommentatorState } from '../hooks/useCommentatorState';
import {
  announcementSurfaceFromOverlayPath,
  isCommentatorOverlayPath,
  isTopEightMatchupsOverlayPath,
  isVersusOverlayPath,
  resolveOverlayPresentation
} from './overlayPresentation';
import { VersusOverlay } from './VersusOverlay';
import { PlayerStatsOverlay } from './playerStats/PlayerStatsOverlay';
import { isPlayerStatsOverlayPath } from './overlayPresentation';
import { TopEightMatchupsOverlay } from './TopEightMatchupsOverlay';
import { useDisplayFlagLabel, displayFlagUrl, sponsorLine } from './overlayPlayerPresentation';
import { SlantedFlagArtwork } from './scoreboardThemes/SlantedFlagArtwork';
import { ScoreboardDetails } from './scoreboardDetails/ScoreboardDetails';
import { ScoreboardPlayerName } from './ScoreboardPlayerName';
import { useLogoAssetUrl } from '../hooks/useLogoAssetUrl';
import { BroadcastLayer, MatchChip } from './ScoreOverlayContext';
import { CustomScoreboardCanvas } from './CustomScoreboardCanvas';
import { useCustomScoreboard } from '../hooks/useCustomScoreboard';
import './commentatorOverlay.css';
import './operator/generatorFonts.css';
import { useOverlayEntrance } from './useOverlayEntrance';
import { scoreboardEntrance } from './scoreboardEntrance';
import { useScoreboardSwap } from './useScoreboardSwap';
import { AnnouncementOverlay } from './AnnouncementOverlay';
import { CatalogImage } from './CatalogImage';
import { QueueTickerOverlay } from './queueTicker/QueueTicker';
import { ScoreboardSponsors } from './scoreboardSponsors/ScoreboardSponsors';
import { ScoreboardSponsorLogo } from './scoreboardSponsors/ScoreboardSponsorLogo';
import { ScoreboardPlayerPhotos } from './scoreboardPhotos/ScoreboardPlayerPhotos';
import { ScoreboardSource } from './scoreboardPhotos/ScoreboardSource';
import { bundledFonts } from './fonts/bundledFonts';
import { useScoreboardFontFamily } from './fonts/useScoreboardFont';
import './fonts/scoreboardFontOverride.css';

type ScoreboardFrameProps = {
  profile: GameProfile;
  selectedSet: SelectedSetState;
};

export function OverlayView() {
  if (window.location.pathname === '/overlay/team-battle') return <TeamBattleOverlay />;
  if (window.location.pathname === '/overlay/queue-ticker') return <QueueTickerOverlay />;
  if (isBracketOverlayPath(window.location.pathname)) return <BracketScreen />;
  if (isCommentatorOverlayPath(window.location.pathname)) return <CommentatorOverlay />;
  if (isVersusOverlayPath(window.location.pathname)) return <VersusOverlay />;
  if (isPlayerStatsOverlayPath(window.location.pathname)) return <PlayerStatsOverlay />;
  if (isTopEightMatchupsOverlayPath(window.location.pathname)) return <TopEightMatchupsOverlay />;
  if (window.location.pathname === '/overlay/multistream') {
    return <MultistreamOverlay>{(match) => <MatchScoreboard selectedSet={match} tile />}</MultistreamOverlay>;
  }
  return <MatchOverlayView />;
}

function MatchOverlayView() {
  const { state, error } = useOverlayState();
  return <MatchScoreboard selectedSet={state?.selectedSet} error={error} />;
}

function MatchScoreboard({ selectedSet, error, tile = false }: {
  selectedSet?: SelectedSetState; error?: string; tile?: boolean;
}) {
  const appearanceStyle = useAppearanceStyle('scoreboard');
  const {
    state: { scoreboardFont, fourThree, fourThreeTint, fourThreeBorders },
    appearance
  } = useAppearance();
  const selectedFontFamily = useScoreboardFontFamily(scoreboardFont);
  const { t } = useTranslation(['overlay', 'common']);
  const announcementSurface = announcementSurfaceFromOverlayPath(window.location.pathname);
  const cabinets = !tile && !selectedSet?.customScoreboardId && selectedSet?.cabinets;
  const standardBoard = Boolean(selectedSet && !announcementSurface && !selectedSet.customScoreboardId && !cabinets);
  const entranceRef = useOverlayEntrance(scoreboardEntrance, standardBoard);
  useScoreboardSwap(entranceRef, selectedSet, standardBoard);
  const presentation = resolveOverlayPresentation(
    announcementSurface || tile ? '/overlay/active/main' : window.location.pathname,
    selectedSet?.stylingGameId ?? selectedSet?.gameId
  );
  if (!presentation) {
    return (
      <main className="overlay overlay-route-error" role="alert">
        <div>
          <strong>{t('invalidTitle')}</strong>
          <span>{t('invalidBody')}</span>
        </div>
      </main>
    );
  }
  const profile = resolveGameProfile(presentation.gameId);
  const defaultFont = profile.id === 'marvel-tokon' ? 'inter' : undefined;
  const effectiveScoreboardFont = selectedFontFamily ? scoreboardFont : defaultFont;
  const fontFamily = selectedFontFamily ?? (defaultFont && bundledFonts[defaultFont].family);
  const logoUrl = useLogoAssetUrl(selectedSet?.broadcast?.logoAssetId);
  const customScoreboard = useCustomScoreboard(selectedSet?.customScoreboardId, selectedSet?.customScoreboardRevision);
  useScoreboardContrast(
    entranceRef,
    appearance.colorOverride && !cabinets &&
      Boolean(selectedSet && !announcementSurface && !(customScoreboard.scoreboard && customScoreboard.frameUrl)),
    JSON.stringify([
      profile.id,
      appearance.primaryColor,
      appearance.secondaryColor,
      Boolean(selectedSet && sponsorLine(selectedSet.playerOne)),
      Boolean(selectedSet && sponsorLine(selectedSet.playerTwo)),
      selectedSet?.broadcast?.infoBarEnabled,
      selectedSet?.broadcast?.scoresVisible,
      selectedSet?.broadcast?.sponsorsVisible,
      selectedSet?.broadcast?.sponsorThemeColors,
      selectedSet?.broadcast?.roundVisible
    ])
  );

  if (!selectedSet) {
    return (
      <main className={`overlay overlay-loading ${profile.overlay.themeClass}`}>
        <span>{t('waiting')}</span>
      </main>
    );
  }

  if (announcementSurface) {
    return <AnnouncementOverlay profile={profile} selectedSet={selectedSet} reconnecting={Boolean(error)} />;
  }

  if (cabinets) {
    return (
      <main className={`overlay ${profile.overlay.themeClass}`} style={appearanceStyle}>
        <FourThreeBoard
          match={selectedSet}
          media={fourThree ?? 'open'}
          tint={fourThreeTint ?? true}
          borders={fourThreeBorders ?? true}
          logo={selectedSet.broadcast?.logoEnabled ? logoUrl : undefined}
          font={fontFamily}
        />
      </main>
    );
  }

  if (customScoreboard.scoreboard && customScoreboard.frameUrl) {
    return (
      <ScoreboardSource selectedSet={selectedSet} fixedCanvas={tile}>
        <main className="overlay" data-custom-scoreboard-id={customScoreboard.scoreboard.id}>
          <CustomScoreboardCanvas
            showPhotoMasks={!tile}
            animateEntrance
            scoreboard={customScoreboard.scoreboard}
            frameUrl={customScoreboard.frameUrl}
            selectedSet={selectedSet}
            logoUrl={logoUrl}
            showScores={selectedSet.broadcast?.customScoresVisible}
          />
          {error && (
            <div className="overlay-connection-status" role="status">
              {t('common:status.reconnecting')}
            </div>
          )}
        </main>
      </ScoreboardSource>
    );
  }

  return (
    <ScoreboardSource selectedSet={selectedSet} fixedCanvas={tile}>
      <main
        ref={entranceRef}
        className={`overlay ${profile.overlay.themeClass}`}
        data-sponsor-theme-colors={selectedSet.broadcast?.sponsorThemeColors === false ? 'off' : undefined}
        style={
          {
            ...appearanceStyle,
            ...(fontFamily ? { '--scoreboard-font-family': fontFamily } : {})
          } as CSSProperties
        }
        data-scoreboard-font={effectiveScoreboardFont}
        data-game-id={profile.id}
        data-overlay-template={profile.overlay.template}
      >
        <ScoreboardSponsors selectedSet={selectedSet} enabled={selectedSet.broadcast?.sponsorsVisible !== false}>
          <ScoreboardPlayerPhotos
            showPhotoMasks={!tile}
            selectedSet={selectedSet}
            stylingGameId={profile.id}
            logoUrl={logoUrl}
          />
          <ScoreboardFrame profile={profile} selectedSet={selectedSet} />
          <ScoreboardDetails selectedSet={selectedSet} profile={profile} />
          <BroadcastLayer profile={profile} selectedSet={selectedSet} logoUrl={logoUrl} />
        </ScoreboardSponsors>
        {error && (
          <div className="overlay-connection-status" role="status">
            {t('common:status.reconnecting')}
          </div>
        )}
      </main>
    </ScoreboardSource>
  );
}

function CommentatorOverlay() {
  const { t } = useTranslation('operator');
  const { appearance } = useAppearance();
  const appearanceStyle = useAppearanceStyle();
  const { state, error } = useCommentatorState();
  const { state: liveState } = useOverlayState();
  const liveSet = liveState?.selectedSet;
  const logoAssetId = state?.logoAssetId ?? liveSet?.broadcast?.logoAssetId;
  const logoUrl = useLogoAssetUrl(logoAssetId);
  if (!state || state.presentation === 'hidden') return <main className="overlay commentator-overlay" />;
  const stylingProfile = resolveGameProfile(state.stylingGameId ?? liveSet?.stylingGameId ?? liveSet?.gameId);
  return (
    <main
      className={`overlay commentator-overlay ${stylingProfile.overlay.themeClass}`}
      style={appearanceStyle}
      data-overlay-animations={appearance.entranceAnimations}
    >
      <section
        key={state.updatedAt}
        className={`commentator-lower-third is-${state.presentation}`}
        aria-label={t('live.overlayNames.commentators')}
      >
        <CommentatorIdentity side="left" {...state.commentators[0]} />
        <div className="commentator-event-mark">
          {logoUrl && <CatalogImage className="commentator-event-logo" src={logoUrl} />}
          <span>
            <DisplayText text={state.tournamentName} />
          </span>
        </div>
        <CommentatorIdentity side="right" {...state.commentators[1]} />
      </section>
      {error && (
        <div className="overlay-connection-status" role="status">
          {error}
        </div>
      )}
    </main>
  );
}

function CommentatorIdentity({ side, name, handle }: { side: 'left' | 'right'; name: string; handle: string }) {
  return (
    <div className={`commentator-identity commentator-identity-${side}`}>
      <strong>
        <DisplayText text={name} />
      </strong>
      {handle && (
        <span>
          <DisplayText text={handle} />
        </span>
      )}
    </div>
  );
}

function ScoreboardFrame({ profile, selectedSet }: ScoreboardFrameProps) {
  const showScores = selectedSet.broadcast?.scoresVisible !== false;
  return (
    <section className={`overlay-frame${showScores ? '' : ' is-score-hidden'}`} style={topHudStyle(profile)}>
      <PlayerPlate player={selectedSet.playerOne} selectedSet={selectedSet} side="left" profile={profile} showScores={showScores} />
      {profile.overlay.showMatchChip !== false && selectedSet.broadcast?.roundVisible !== false && (
        <MatchChip profile={profile} selectedSet={selectedSet} />
      )}
      <PlayerPlate player={selectedSet.playerTwo} selectedSet={selectedSet} side="right" profile={profile} showScores={showScores} />
    </section>
  );
}

type PlayerPlateProps = {
  player: PlayerState;
  selectedSet: SelectedSetState;
  side: 'left' | 'right';
  profile: GameProfile;
  showScores: boolean;
};

function PlayerPlate({ player, selectedSet, side, profile, showScores }: PlayerPlateProps) {
  const displayFlagLabel = useDisplayFlagLabel();
  const { t } = useTranslation(['overlay', 'common']);
  const fromLosers = isGrandFinalsLosersSide(player, selectedSet);
  const sponsor = selectedSet.broadcast?.sponsorsVisible === false ? '' : sponsorLine(player);
  const flagUrl = selectedSet.broadcast?.flagsVisible === false ? undefined : displayFlagUrl(player.country, player.displayFlag);
  const flagLabel = displayFlagLabel(player.country, player.displayFlag);
  const copyRef = useScoreboardTextFit({
    name: player.name,
    sponsor,
    fromLosers,
    themeId: profile.id
  });

  return (
    <article
      data-entrance={`player-${side}`}
      className={`overlay-player overlay-player-${side}${flagUrl ? ' has-country-flag' : ''}`}
    >
      {flagUrl && (
        <span
          className="overlay-player-flag"
          role="img"
          aria-label={flagLabel}
        >
          <SlantedFlagArtwork url={flagUrl} label={flagLabel} right={side === 'right'} />
        </span>
      )}
      <div className="overlay-player-copy" ref={copyRef}>
        {sponsor && <ScoreboardSponsorLogo side={side} />}
        <span className="overlay-player-identity" data-scoreboard-swap-text={side}>
          <strong className="overlay-player-name">
            <ScoreboardPlayerName
              name={player.name}
              fromLosers={fromLosers}
              sponsor={sponsor}
              side={side}
              prefixClassName="overlay-player-prefix"
              nameClassName="overlay-player-name-text"
            />
          </strong>
        </span>
      </div>
      {showScores && (
        <span
          className="overlay-player-score"
          aria-label={t('overlay:playerScore', { player: player.name, score: player.score })}
        >
          <span className="overlay-player-score-text" data-scoreboard-swap-text={side}>
            {player.score}
          </span>
        </span>
      )}
    </article>
  );
}

type TopHudStyle = CSSProperties & {
  '--hud-center-width': string;
  '--hud-gap': string;
  '--hud-side-padding': string;
  '--hud-top': string;
  '--hud-plate-height': string;
};

function topHudStyle(profile: GameProfile): TopHudStyle {
  const safeZone = profile.overlay.hudSafeZone;

  return {
    '--hud-center-width': `${safeZone.centerWidth}px`,
    '--hud-gap': `${safeZone.gap}px`,
    '--hud-side-padding': `${safeZone.sidePadding}px`,
    '--hud-top': `${safeZone.top}px`,
    '--hud-plate-height': `${safeZone.bottom - safeZone.top}px`
  };
}
