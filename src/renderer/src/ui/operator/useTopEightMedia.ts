import type { TopEightDraftController } from './useTopEightDraft';
import { useGeneratorMedia, type GeneratorCharacterMedia } from './useGeneratorMedia';
import type { GeneratorSubject } from './generatorMediaKeys';
import type { GameCharacterAsset } from '@shared/models';
import { selectedCharacterAssetId, selectedCharacterPortraitId } from '@shared/characterAssets';
import { playerCharacters } from '@shared/characterTeams';
import { BoundedPromiseCache } from '../../boundedPromiseCache';
import { focusPlayerPhoto, loadCharacterArtworkFrame, type CharacterArtworkFrame } from '../../characterPortraits';
import { api } from '../../api';

const frameCaches = new WeakMap<
  readonly GameCharacterAsset[],
  BoundedPromiseCache<CharacterArtworkFrame | undefined>
>();
const photoFrames = new BoundedPromiseCache<CharacterArtworkFrame>(16, {
  maxWeight: 16 * 1024 * 1024,
  weigh: ({ url }) => url.length * 2
});

function loadPhotoFrame(url: string) {
  return photoFrames.getOrCreate(url, () => focusPlayerPhoto(url));
}

export function useTopEightMedia(draft: TopEightDraftController['draft'], assetCatalogRevision: number) {
  const vertical = draft.style === 'vertical';
  const resolved = useGeneratorMedia({
    draft,
    subjects: draft.entrants,
    assetCatalogSlug: draft.assetCatalogSlug,
    assetCatalogRevision,
    context: { tournamentName: draft.tournamentName, headline: draft.headline },
    artworkVariant: vertical ? 'vertical' : undefined,
    loadArtwork: vertical ? loadVerticalArtwork : loadTopEightArtwork,
    framePlayerPhoto: loadPhotoFrame
  });
  return {
    ...resolved,
    mediaWarning: resolved.warning
  };
}

function loadVerticalArtwork(slug: string, subjects: readonly GeneratorSubject[], assets: readonly GameCharacterAsset[]) {
  return loadTopEightArtwork(slug, subjects, assets, true);
}

async function loadTopEightArtwork(
  slug: string,
  subjects: readonly GeneratorSubject[],
  assets: readonly GameCharacterAsset[],
  vertical = false
): Promise<GeneratorCharacterMedia[]> {
  let frames = frameCaches.get(assets);
  if (!frames) {
    frames = new BoundedPromiseCache(40, {
      maxWeight: 32 * 1024 * 1024,
      weigh: (frame) => (frame?.url.length ?? 0) * 2
    });
    frameCaches.set(assets, frames);
  }
  const cache = frames;
  const byCharacter = new Map(assets.map((asset) => [asset.character, asset]));

  function frame(assetId: string | undefined, portraitId: string | undefined, compact: boolean) {
    return cache.getOrCreate(JSON.stringify([assetId, portraitId, compact]), () =>
      loadCharacterArtworkFrame(slug, assetId, portraitId, compact)
    );
  }

  return Promise.all(
    subjects.map(async (subject) => {
      const team = playerCharacters(subject);
      const paired = team.length === 2;
      const framed = vertical || paired || (subject.placement !== undefined && subject.placement > 1);
      const leadId = selectedCharacterAssetId(subject, assets);
      const [leadFrame, characterUrl, portraits] = await Promise.all([
        framed ? frame(leadId, selectedCharacterPortraitId(subject, assets), false) : undefined,
        !framed && leadId ? api.gameCharacterAssetUrl(slug, leadId) : undefined,
        Promise.all(
          team.slice(1).map(async (character) => {
            const asset = byCharacter.get(character);
            const artwork = await frame(asset?.assetId, asset?.portraitAssetId, !paired);
            return artwork && { character, ...artwork };
          })
        )
      ]);
      const url = leadFrame?.url ?? characterUrl ?? (vertical && leadId ? await api.gameCharacterAssetUrl(slug, leadId) : undefined);
      return {
        characterUrl: url,
        leadAssetId: url ? leadId : undefined,
        leadFrame,
        characterPortraits: portraits.filter((portrait) => portrait !== undefined)
      };
    })
  );
}
