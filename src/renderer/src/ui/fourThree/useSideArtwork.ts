import { useEffect, useState } from 'react';
import { selectedCharacterAssetId, selectedCharacterPortraitId } from '@shared/characterAssets';
import type { PlayerState } from '@shared/models';
import { api } from '../../api';
import { loadCharacterArtworkFrame, type CharacterArtworkFrame } from '../../characterPortraits';
import { useCatalogRevision } from '../../hooks/useCatalogRevision';

type Artwork = Array<CharacterArtworkFrame | undefined>;

export function useSideArtwork(slug: string | undefined, players: PlayerState[]): Artwork {
  const revision = useCatalogRevision();
  const key = JSON.stringify(
    players.map(({ character, characters, characterAssetId }) => ({
      character,
      characters,
      characterAssetId
    }))
  );
  const [loaded, setLoaded] = useState<{ key: string; slug: string; art: Artwork }>();
  useEffect(() => {
    if (!slug) return;
    let active = true;
    const subjects: Pick<PlayerState, 'character' | 'characters' | 'characterAssetId'>[] = JSON.parse(key);
    void api
      .gameCharacterAssets(slug)
      .then(async ({ assets }) => {
        if (!active) return;
        const art = await Promise.all(
          subjects.map((subject) =>
            loadCharacterArtworkFrame(
              slug,
              selectedCharacterAssetId(subject, assets),
              selectedCharacterPortraitId(subject, assets),
              false
            ).catch(() => undefined)
          )
        );
        if (active) setLoaded({ key, slug, art });
      })
      .catch(() => {
        if (active) setLoaded(undefined);
      });
    return () => {
      active = false;
    };
  }, [slug, key, revision]);
  return loaded?.key === key && loaded.slug === slug ? loaded.art : [];
}
