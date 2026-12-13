import { useAppearanceStyle, withBroadcastLanguage } from './appearance/AppearanceProvider';
import { DisplayText } from './DisplayText';
import { useTranslation } from 'react-i18next';
import type { CSSProperties } from 'react';
import {
  customScoreboardRegion,
  customScoreboardRegionBounds,
  defaultCustomScoreboardFont,
  type CustomScoreboard,
  type CustomScoreboardRegion,
  type CustomScoreboardRegionId
} from '@shared/customScoreboards';
import { normalizeXHandle } from '@shared/playerLibrary';
import type { PlayerState, SelectedSetState } from '@shared/models';
import { useDisplayFlagLabel, displayFlagUrl, sponsorLine } from './overlayPlayerPresentation';
import { SlantedFlagArtwork } from './scoreboardThemes/SlantedFlagArtwork';
import { useMatchFormatLabel } from './useMatchFormatLabel';
import { displayPhaseName, isGrandFinalsLosersSide } from '@shared/matchContext';
import { customScoreboardEntrance } from './customScoreboardEntrance';
import { useOverlayEntrance } from './useOverlayEntrance';
import { useScoreboardSwap } from './useScoreboardSwap';
import './customScoreboard.css';
import { ScoreboardSponsors, usePlayerSponsorLogo } from './scoreboardSponsors/ScoreboardSponsors';
import { ScoreboardSponsorLogo } from './scoreboardSponsors/ScoreboardSponsorLogo';
import { scoreboardPhotoLayout } from '@shared/scoreboardPhotos';
import { cameraMask } from './scoreboardPhotos/cameraMask';
import { ScoreboardPlayerPhotos } from './scoreboardPhotos/ScoreboardPlayerPhotos';
import { scoreboardSeed } from './scoreboardDetails/scoreboardSeed';
import { ScoreboardDetailPill, type ScoreboardDetailKind } from './scoreboardDetails/ScoreboardDetails';
import { resolveGameProfile } from '@shared/gameProfiles';
import { CustomScoreboardName } from './customScoreboard/CustomScoreboardName';
import { bundledFonts } from './fonts/bundledFonts';
import { useScoreboardFontFamily } from './fonts/useScoreboardFont';
import './operator/generatorFonts.css';
import { useCustomScoreboardEditing } from './customScoreboard/useCustomScoreboardEditing';

type CustomScoreboardCanvasProps = {
  scoreboard: CustomScoreboard;
  frameUrl: string;
  selectedSet?: SelectedSetState;
  logoUrl?: string;
  showScores?: boolean;
  editingRegion?: CustomScoreboardRegionId;
  editorLabel?: string;
  onSelectRegion?(region: CustomScoreboardRegionId): void;
  onMoveRegion?(region: CustomScoreboardRegionId, x: number, y: number): void;
  showPhotoMasks?: boolean;
  animateEntrance?: boolean;
};

function CustomScoreboardCanvasContent({
  scoreboard,
  frameUrl,
  selectedSet,
  logoUrl,
  showScores = scoreboard.visibility.scores !== false,
  editingRegion,
  editorLabel,
  onSelectRegion,
  onMoveRegion,
  showPhotoMasks = true,
  animateEntrance = false
}: CustomScoreboardCanvasProps) {
  const { t } = useTranslation(['operator', 'common']);
  const displayFlagLabel = useDisplayFlagLabel();
  const appearanceStyle = useAppearanceStyle('scoreboard');
  const sponsorLogos = [usePlayerSponsorLogo('left'), usePlayerSponsorLogo('right')];
  const entranceRef = useOverlayEntrance(
    customScoreboardEntrance,
    animateEntrance && !onMoveRegion,
    true,
    scoreboard.id
  );
  useScoreboardSwap(entranceRef, selectedSet, animateEntrance && !onMoveRegion);
  const matchLabel = useMatchFormatLabel(selectedSet);
  const fontFamily = useScoreboardFontFamily(scoreboard.typography.font ?? defaultCustomScoreboardFont)
    ?? bundledFonts[defaultCustomScoreboardFont].family;
  const detailProfile = resolveGameProfile(selectedSet?.stylingGameId ?? selectedSet?.gameId);
  const { dragging, ...editing } = useCustomScoreboardEditing({
    scoreboard,
    editingRegion,
    onSelectRegion,
    onMoveRegion
  });
  const mask = selectedSet && showPhotoMasks ? cameraMask(scoreboardPhotoLayout(selectedSet)) : undefined;
  const style = {
    '--camera-mask': mask ? `url("${mask}")` : undefined,
    '--custom-font-family': fontFamily,
    '--custom-text': scoreboard.typography.textColor,
    '--custom-sponsor': scoreboard.typography.sponsorColor,
    '--custom-score-one': scoreboard.typography.scoreOneColor,
    '--custom-score-two': scoreboard.typography.scoreTwoColor,
    '--custom-name-size': `${scoreboard.typography.nameSize / 19.2}cqw`,
    '--custom-meta-size': `${scoreboard.typography.metaSize / 19.2}cqw`,
    '--custom-score-size': `${scoreboard.typography.scoreSize / 19.2}cqw`,
    '--custom-context-size': `${scoreboard.typography.contextSize / 19.2}cqw`
  } as CSSProperties;

  function regionProps(region: CustomScoreboardRegionId, extraClass = '') {
    return {
      'data-custom-scoreboard-region': region,
      className: `custom-scoreboard-region${editingRegion === region ? ' is-editing' : ''}${extraClass}`,
      style: regionStyle(customScoreboardRegion(scoreboard, region))
    };
  }

  const broadcast = selectedSet?.broadcast;
  const matchContext = [displayPhaseName(selectedSet?.phase), matchLabel, selectedSet?.station]
    .filter(Boolean)
    .join(' · ');
  const editingBounds = editingRegion ? customScoreboardRegionBounds(editingRegion) : undefined;

  function playerElements(player: PlayerState | undefined, side: 'one' | 'two') {
    const playerKey = side === 'one' ? 'playerOne' : 'playerTwo';
    const playerIndex = side === 'one' ? 0 : 1;
    const playerSide = side === 'one' ? 'left' : 'right';
    const sponsorLogo = sponsorLogos[playerIndex];
    const ids = {
      flag: `${playerKey}Flag`,
      sponsorLogo: `${playerKey}SponsorLogo`,
      xHandle: `${playerKey}XHandle`,
      name: `${playerKey}Name`,
      pronouns: `${playerKey}Pronouns`,
      seed: `${playerKey}Seed`,
      score: `${playerKey}Score`
    } as const;
    const sponsorRegion = customScoreboardRegion(scoreboard, ids.sponsorLogo);
    const flagRegion = customScoreboardRegion(scoreboard, ids.flag)
    const flagUrl =
      player && scoreboard.visibility.flags ? displayFlagUrl(player.country, player.displayFlag) : undefined;
    const flagLabel = player ? displayFlagLabel(player.country, player.displayFlag) : t('editor.displayFlag');
    const sponsor = player ? sponsorLine(player) : t('players.fields.prefix');
    const seed = scoreboardSeed(selectedSet, playerIndex, scoreboard.visibility.seeds);
    const rawHandle = normalizeXHandle(player?.xHandle);
    const xHandle = rawHandle ? `@${rawHandle}` : '';
    const values: Array<{
      id: CustomScoreboardRegionId;
      value: string;
      className: string;
      kind?: ScoreboardDetailKind;
    }> = [
      {
        id: ids.xHandle,
        value: scoreboard.visibility.xHandles ? xHandle : '',
        className: ' is-meta is-x-handle',
        kind: 'xHandle'
      },
      {
        id: ids.name,
        value: player?.name || t(side === 'one' ? 'editor.playerOne' : 'editor.playerTwo'),
        className: ' is-name'
      },
      {
        id: ids.pronouns,
        value: scoreboard.visibility.pronouns ? player?.pronouns || t('editor.pronouns') : '',
        className: ' is-meta',
        kind: 'pronouns'
      },
      {
        id: ids.seed,
        value: seed !== undefined ? t('common:match.seed', { seed }) : '',
        className: ' is-meta',
        kind: 'seed'
      },
      { id: ids.score, value: showScores ? String(player?.score ?? 0) : '', className: ' is-score' }
    ];
    return (
      <>
        {scoreboard.visibility.sponsors && (sponsorLogo || editingRegion === ids.sponsorLogo) && (
          <span {...regionProps(ids.sponsorLogo, ' custom-scoreboard-element is-sponsor-logo')}>
            {sponsorLogo ? (
              <span className="custom-scoreboard-frame-mask" style={frameMaskStyle(frameUrl, sponsorRegion)}>
                <ScoreboardSponsorLogo side={playerSide} align={sponsorRegion.align} />
              </span>
            ) : (
              t('broadcast.logo')
            )}
          </span>
        )}
        {(flagUrl || editingRegion === ids.flag) && scoreboard.visibility.flags && (
          <span
            {...regionProps(ids.flag, ' custom-scoreboard-element is-flag')}
            role="img"
            aria-label={flagLabel}
          >
            {flagUrl && scoreboard.visibility.slantFlags && flagRegion.flagSlant ? (
              <span
                className="custom-scoreboard-frame-mask custom-scoreboard-slanted-flag"
                style={slantedFlagStyle(frameUrl, flagRegion, side)}
              >
                <SlantedFlagArtwork url={flagUrl} label={flagLabel} right={side === 'two'} />
              </span>
            ) : flagUrl ? (
              <img
                className="custom-scoreboard-frame-mask"
                style={flagRegion.clipFlagToFrame ? frameMaskStyle(frameUrl, flagRegion) : undefined}
                src={flagUrl}
                draggable={false}
                alt=""
                aria-hidden="true"
              />
            ) : t('editor.displayFlag')}
          </span>
        )}
        {values.map(({ id, value, className, kind }) => {
          if (!value && editingRegion !== id) return null;
          return (
            <span
              key={id}
              {...regionProps(id, ` custom-scoreboard-element${className}${kind ? ' is-detail' : ''}`)}
              data-scoreboard-swap-text={kind ? undefined : playerSide}
            >
              {id === ids.name ? (
                <CustomScoreboardName
                  name={value}
                  fromLosers={Boolean(player && isGrandFinalsLosersSide(player, selectedSet))}
                  sponsor={scoreboard.visibility.sponsors ? sponsor : undefined}
                  side={playerSide}
                  fontSize={scoreboard.typography.nameSize}
                  fontFamily={fontFamily}
                />
              ) : kind ? (
                <ScoreboardDetailPill
                  kind={kind}
                  value={value}
                  side={playerSide}
                  themeClass={detailProfile.overlay.themeClass}
                />
              ) : (
                <DisplayText text={value} />
              )}
            </span>
          );
        })}
      </>
    );
  }

  return (
    <section
      ref={entranceRef}
      className={`custom-scoreboard-canvas ${detailProfile.overlay.themeClass} outline-${scoreboard.typography.outline}${onMoveRegion ? ' is-editable' : ''}${dragging ? ' is-dragging' : ''}`}
      style={{ ...appearanceStyle, ...style }}
      data-custom-scoreboard-id={scoreboard.id}
      tabIndex={onMoveRegion ? 0 : undefined}
      aria-label={onMoveRegion ? editorLabel : undefined}
      {...editing}
    >
      <div className="custom-scoreboard-frame-layer" data-entrance="custom-frame">
        <img className="custom-scoreboard-frame" src={frameUrl} draggable={false} alt="" aria-hidden="true" />
      </div>
      <ScoreboardPlayerPhotos
        showPhotoMasks={showPhotoMasks}
        selectedSet={selectedSet}
        logoUrl={logoUrl}
        animateEntrance={animateEntrance && !onMoveRegion}
        showCharacterNames={scoreboard.visibility.characterNames}
      />
      <div className="custom-scoreboard-content" data-entrance="custom-scoreboard">
        {editingRegion?.startsWith('playerOne') && <div className="custom-scoreboard-editing-boundary is-one" />}
        {editingRegion?.startsWith('playerTwo') && <div className="custom-scoreboard-editing-boundary is-two" />}
        {editingBounds?.y === 780 && <div className="custom-scoreboard-editing-boundary is-bottom" />}
        {playerElements(selectedSet?.playerOne, 'one')}
        {playerElements(selectedSet?.playerTwo, 'two')}
        {scoreboard.visibility.round && (
          <div {...regionProps('matchLabel', ' custom-scoreboard-context')}>
            <DisplayText text={selectedSet?.round || 'ROUND'} />
          </div>
        )}
        {scoreboard.visibility.tournamentLogo && broadcast?.logoEnabled && logoUrl && (
          <div {...regionProps('logo', ' custom-scoreboard-logo')}>
            <img src={logoUrl} draggable={false} alt="" aria-hidden="true" />
          </div>
        )}
        {(scoreboard.visibility.bottomRails ||
          editingRegion === 'infoLeft' ||
          editingRegion === 'infoCenter' ||
          editingRegion === 'infoRight') && (
          <>
            {((scoreboard.visibility.bottomRails && scoreboard.visibility.infoLeft !== false) ||
              editingRegion === 'infoLeft') && (
              <div {...regionProps('infoLeft', ' custom-scoreboard-context')}>
                <DisplayText text={broadcast?.infoBarEnabled ? (broadcast.infoLeft ?? '') : ''} />
              </div>
            )}
            {((scoreboard.visibility.bottomRails && scoreboard.visibility.infoCenter !== false) ||
              editingRegion === 'infoCenter') && (
              <div {...regionProps('infoCenter', ' custom-scoreboard-context')}>
                <DisplayText text={matchContext} />
              </div>
            )}
            {((scoreboard.visibility.bottomRails && scoreboard.visibility.infoRight !== false) ||
              editingRegion === 'infoRight') && (
              <div {...regionProps('infoRight', ' custom-scoreboard-context')}>
                <DisplayText text={broadcast?.infoBarEnabled ? (broadcast.infoRight ?? '') : ''} />
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

function slantedFlagStyle(
  frameUrl: string,
  { width, height, flagSlant, clipFlagToFrame, ...position }: CustomScoreboardRegion,
  side: 'one' | 'two'
): CSSProperties {
  const cut = `${Math.min(95, (60 * height / width) * (flagSlant ?? 0) / 100)}%`;
  return {
    ...(clipFlagToFrame ? frameMaskStyle(frameUrl, { ...position, width, height }) : undefined),
    '--flag-cut': cut,
    '--flag-bleed': `${height * 0.24 / 19.2}cqw`,
    '--flag-edge-width': `${Math.max(0, width - height * 1.28) / 38.4}cqw`,
    clipPath: side === 'one'
      ? `polygon(0 0, calc(100% - ${cut}) 0, 100% 100%, ${cut} 100%)`
      : `polygon(${cut} 0, 100% 0, calc(100% - ${cut}) 100%, 0 100%)`
  } as CSSProperties
}

function frameMaskStyle(frameUrl: string, { x, y, width, height }: CustomScoreboardRegion): CSSProperties {
  // CSS positions a mask by the difference between the region and mask sizes.
  const position = (offset: number, remaining: number) => (remaining ? (offset / remaining) * 100 : 0);
  return {
    maskImage: `url(${JSON.stringify(frameUrl)})`,
    maskSize: `${(1920 / width) * 100}% ${(1080 / height) * 100}%`,
    maskPosition: `${position(x, 1920 - width)}% ${position(y, 1080 - height)}%`
  };
}

function regionStyle(region: CustomScoreboardRegion): CSSProperties {
  return {
    left: `${region.x / 19.2}%`,
    top: `${region.y / 10.8}%`,
    width: `${region.width / 19.2}%`,
    height: `${region.height / 10.8}%`,
    justifyContent: region.align === 'left' ? 'flex-start' : region.align === 'right' ? 'flex-end' : 'center',
    textAlign: region.align
  };
}

export const CustomScoreboardCanvas = withBroadcastLanguage(function CustomScoreboardWithSponsors(
  props: CustomScoreboardCanvasProps
) {
  return (
    <ScoreboardSponsors selectedSet={props.selectedSet}>
      <CustomScoreboardCanvasContent {...props} />
    </ScoreboardSponsors>
  );
});
