import { useEffect, useState } from 'react';
import type { TopEightMatchupsState } from '@shared/topEightMatchups';
import { api } from '../api';
import { useMediaLookups } from '../hooks/useMediaLookups';

type Player = TopEightMatchupsState['matchups'][number]['players'][number];

export function useTopEightMatchupPhotos(state: TopEightMatchupsState) {
  const { lookupIdentities } = useMediaLookups();
  const key = state.showPlayerPhotos
    ? JSON.stringify([
        state.assetCatalogSlug,
        state.matchups.flatMap(({ players }) =>
          players.map(({ name, sponsor, localPlayerId, playerId }) => ({ name, sponsor, localPlayerId, playerId }))
        )
      ])
    : undefined;
  const [resolved, setResolved] = useState<{ key: string; urls: Array<string | undefined> }>();

  useEffect(() => {
    if (!key) return;
    let active = true;
    const [slug, players] = JSON.parse(key) as [string, Player[]];
    const resolvePhotos = async () => {
      const [profiles, { matches }] = await Promise.all([
        players.some(({ localPlayerId, playerId }) => localPlayerId || playerId)
          ? api.resolvePlayers(players.map(({ localPlayerId, playerId }) => ({ localPlayerId, playerId })), slug)
              .catch(() => [])
          : [],
        lookupIdentities(players.map(({ name, sponsor }) => ({ name, sponsor }))).catch(() => ({ matches: [] }))
      ]);
      if (!active) return;
      const urls = await Promise.all(players.map((_, index) => {
        const assetId = profiles[index]?.playerPhotoAssetId || matches[index]?.playerPhotoAssetId;
        return assetId ? api.playerPhotoAssetUrl(assetId).catch(() => undefined) : undefined;
      }));
      if (active) setResolved({ key, urls });
    };
    void resolvePhotos();
    return () => { active = false; };
  }, [key, lookupIdentities]);

  const current = resolved?.key === key ? resolved : undefined;
  return { photos: current?.urls ?? [], photosReady: !key || Boolean(current) };
}
