import { useTranslation } from 'react-i18next';
import type { AppearancePreferences } from '@shared/appearancePreferences';
import { isGrandFinalsLosersSide } from '@shared/matchContext';
import type { SelectedSetState } from '@shared/models';
import { normalizeXHandle } from '@shared/playerLibrary';
import { DisplayText } from '../DisplayText';
import { GrandFinalsPlayerTag } from '../GrandFinalsPlayerTag';
import { displayFlagUrl, sponsorLine } from '../overlayPlayerPresentation';
import { ScoreboardDetailPill, type ScoreboardDetailKind } from '../scoreboardDetails/ScoreboardDetails';
import { scoreboardSeed } from '../scoreboardDetails/scoreboardSeed';
import { useScoreboardPhotoMedia, useScoreboardSponsorLogos } from '../scoreboardPhotos/useScoreboardPhotoMedia';
import { useAppearance } from '../appearance/AppearanceProvider';
import { useIdentityTextFit } from '../useIdentityTextFit';
import { useMatchFormatLabel } from '../useMatchFormatLabel';
import { useSideArtwork } from './useSideArtwork';
import './fourThree.css';

type Props = {
  match: SelectedSetState;
  media: NonNullable<AppearancePreferences['fourThree']>;
  tint: boolean;
  borders: boolean;
  logo?: string;
  font?: string;
};

function FittedLine({ text, className, font }: { text: string; className: string; font?: string }) {
  const {
    state: { scoreboardTextScale }
  } = useAppearance();
  // The imported family can arrive after the first measurement with the fallback font.
  const ref = useIdentityTextFit(JSON.stringify([text, font, scoreboardTextScale]), '.rail-copy');
  return (
    <section className={className} ref={ref}>
      <span className="rail-copy">
        <DisplayText text={text} />
      </span>
    </section>
  );
}

export function FourThreeBoard({ match, media, tint, borders, logo, font }: Props) {
  const { t } = useTranslation('common');
  const format = useMatchFormatLabel(match);
  const options = match.broadcast;
  const players = [match.playerOne, match.playerTwo];
  const sponsors = useScoreboardSponsorLogos(match, options?.sponsorsVisible !== false);
  const characters = useSideArtwork(
    media === 'character' ? match.assetCatalogSlug || match.gameId : undefined,
    players
  );
  const photos = useScoreboardPhotoMedia(
    players.map(({ localPlayerId, playerId, name, playerPhotoAssetId }) => ({
      localPlayerId,
      playerId,
      name,
      playerPhotoAssetId
    })),
    media === 'photo'
  );
  return (
    <div className="four-three" data-tint={tint} data-borders={borders} style={{ fontFamily: font }}>
      {players.map((player, index) => {
        const side = index ? 'right' : 'left';
        const photo = photos[index];
        const bounds = photo?.focusBounds;
        const art = characters[index];
        const image = photo?.url ?? art?.url;
        const focus = bounds ? bounds.x + bounds.width / 2 : (art?.crop?.x ?? 0.5);
        // Leave a small bleed below the frame for uneven edges and faint shadows.
        const artHeight = art ? 103 / (art.visibleBottom ?? 1) : 100;
        const sponsor = options?.sponsorsVisible === false ? '' : sponsorLine(player);
        const flag = options?.flagsVisible === false ? undefined : displayFlagUrl(player.country, player.displayFlag);
        const handle = normalizeXHandle(player.xHandle);
        const seed = scoreboardSeed(match, index);
        const details: [ScoreboardDetailKind, string | undefined][] = [
          ['xHandle', options?.xHandlesVisible !== false && handle ? '@' + handle : undefined],
          ['seed', seed === undefined ? undefined : t('match.seed', { seed })],
          ['pronouns', options?.pronounsVisible === false ? undefined : player.pronouns]
        ];
        return (
          <aside className="rail-side" key={side} data-side={side}>
            {image && (
              <div className="rail-media rail-paint">
                <img
                  src={image}
                  alt=""
                  style={{
                    height: artHeight + '%',
                    objectPosition: focus * 100 + (art ? '% 0%' : '% 20%')
                  }}
                />
              </div>
            )}
            <div className="rail-mask rail-paint" />
            <header className="rail-heading">
              {!index && logo && <img src={logo} alt="" />}
              <FittedLine
                className="rail-title"
                font={font}
                text={
                  index ? (options?.roundVisible === false ? '' : (match.round ?? '')) : (match.tournamentName ?? '')
                }
              />
              {index === 1 && <FittedLine className="rail-format" text={format} />}
            </header>
            <div className="rail-window">
              {options?.scoresVisible !== false && <strong className="rail-score">{player.score}</strong>}
              {flag && <img src={flag} className="rail-flag" alt="" />}
              {sponsors[index] && <img className="rail-sponsor" src={sponsors[index]} alt="" />}
              <GrandFinalsPlayerTag side={side} fromLosers={isGrandFinalsLosersSide(player, match)}>
                {null}
              </GrandFinalsPlayerTag>
            </div>
            <footer className="rail-footer">
              <div className="rail-identity">
                {sponsor && <FittedLine text={sponsor} className="rail-prefix" />}
                <FittedLine text={player.name} className="rail-name" font={font} />
              </div>
              <div className="rail-details">
                {details.map(
                  ([kind, value]) =>
                    value && (
                      <ScoreboardDetailPill key={kind} kind={kind} value={value} themeClass="rail-pill" side={side} />
                    )
                )}
              </div>
            </footer>
          </aside>
        );
      })}
    </div>
  );
}
