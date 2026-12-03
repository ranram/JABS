import { useScoreboardFontFamily } from '../fonts/useScoreboardFont';
import { useTranslation } from 'react-i18next';
import type { BattleTeam, TeamBattle } from '@shared/teamBattle';
import { useEffect, useState } from 'react';
import { useAssetRevision } from '../../hooks/useCatalogRevision';
import { loadSponsors, useTeamBattle } from './useTeamBattle';
import '../operator/generatorFonts.css';
import { api } from '../../api';
import { useLogoAsset } from '../../hooks/useLogoAssetUrl';
import { displayFlagUrl, useDisplayFlagLabel } from '../overlayPlayerPresentation';
import { ScoreboardSponsorArtwork } from '../scoreboardSponsors/ScoreboardSponsorLogo';
import './teamBattle.css';

function sponsorKey(name: string) {
  return name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
}

function Side({ team, number, logo }: { team: BattleTeam; number: number; logo?: string }) {
  const { t } = useTranslation('operator');
  const { url } = useLogoAsset(logo ?? team.logo ?? undefined, api.sponsorLogoAssetUrl);
  const flagLabel = useDisplayFlagLabel();
  const country = team.country ?? undefined;
  const displayFlag = team.displayFlag ?? undefined;
  return (
    <div className="battle-side">
      <span
        className="battle-flag"
        role="img"
        aria-label={flagLabel(country, displayFlag)}
        style={{ backgroundImage: `url(${JSON.stringify(displayFlagUrl(country, displayFlag))})` }}
      />
      <div className="battle-identity">
        <ScoreboardSponsorArtwork url={url} side="left" />
        <strong className="battle-name">{team.name || t('teamBattle.team', { number })}</strong>
      </div>
      <b className="battle-points">{team.score}</b>
    </div>
  );
}
export function TeamBattleBoard({ board, onCatalogError }: { board: TeamBattle; onCatalogError?: (failed: boolean) => void }) {
  const fontFamily = useScoreboardFontFamily(board.font ?? 'bebas-neue');
  const revision = useAssetRevision();
  const [logos, setLogos] = useState(() => new Map<string, string>());
  useEffect(() => {
    let active = true;
    void loadSponsors().then(
      (items) => {
        if (!active) return;
        const index = new Map<string, string>();
        for (const id of items.sort()) {
          const key = sponsorKey(id.replace(/\.[^.]+$/, ''));
          if (!index.has(key)) index.set(key, id);
        }
        setLogos(index);
        onCatalogError?.(false);
      },
      () => {
        if (active) onCatalogError?.(true);
      }
    );
    return () => {
      active = false;
    };
  }, [revision, onCatalogError]);
  return (
    <div className="battle-strip" style={{ fontFamily }}>
      {board.teams.map((team, i) => (
        <Side
          key={i}
          team={team}
          logo={logos.get(sponsorKey(team.name))}
          number={i + 1}
        />
      ))}
    </div>
  );
}
export function TeamBattleOverlay() {
  const { state } = useTeamBattle();
  return <main className="battle-stage">{state && <TeamBattleBoard board={state} />}</main>;
}
