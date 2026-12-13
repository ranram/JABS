import type { CharacterFramingGroup } from '@shared/characterAssets';
import {
  clampMediaTransform,
  defaultMediaTransform,
  type MediaLayerKind,
  type MediaTransform
} from '@shared/mediaPlacement';
import type { ThumbnailDraft } from '@shared/thumbnail';
import type { TopEightFraming } from '@shared/topEight';
import type { GeneratorSubjectMedia } from './useGeneratorMedia';
import { isTopEightGroupFramingKey, resolveTopEightFramingGroup } from './topEightMediaPlacement';
import { useTopEightFraming } from './useTopEightFraming';

function thumbnailSideFraming(
  draft: ThumbnailDraft,
  side: 0 | 1,
  media: Pick<GeneratorSubjectMedia, 'leadAssetId' | 'playerPhotoAssetId'>,
  groups: CharacterFramingGroup[],
  saved: TopEightFraming
) {
  // The catalog scopes storage. The layout keeps thumbnail edits separate from Top 8.
  const layout = `thumbnail:${draft.style}:${draft.mediaMode}:${side}`;
  const character =
    media.leadAssetId && draft.mediaMode !== 'photo'
      ? resolveTopEightFramingGroup(JSON.stringify(['render', media.leadAssetId, layout, 'uncropped']), groups, saved)
      : undefined;
  const photo =
    media.playerPhotoAssetId && draft.mediaMode !== 'character'
      ? JSON.stringify(['photo', media.playerPhotoAssetId, layout, 'uncropped'])
      : undefined;
  return {
    keys: { character: character?.key, photo },
    placement: {
      character: clampMediaTransform(
        (character && (saved[character.key] ?? character.initial)) ?? defaultMediaTransform()
      ),
      photo: clampMediaTransform((photo ? saved[photo] : undefined) ?? defaultMediaTransform())
    }
  };
}

export function useThumbnailFraming(
  draft: ThumbnailDraft,
  media: GeneratorSubjectMedia[],
  groups: CharacterFramingGroup[] = []
) {
  const game = draft.assetCatalogSlug;
  const framing = useTopEightFraming(game);
  const saved = framing.framing;
  const left = thumbnailSideFraming(draft, 0, media[0], groups, saved);
  const right = thumbnailSideFraming(draft, 1, media[1], groups, saved);

  function change(side: 0 | 1, layer: MediaLayerKind, value?: MediaTransform) {
    const key = (side === 0 ? left : right).keys[layer];
    if (!key || !framing.ready) return;
    const transform = value
      ? clampMediaTransform(value)
      : isTopEightGroupFramingKey(key)
        ? defaultMediaTransform()
        : null;
    framing.save(key, transform);
  }

  return {
    ready: framing.ready,
    failed: framing.failed,
    interactionKey: JSON.stringify([game, left.keys, right.keys]),
    placements: [left.placement, right.placement] as [typeof left.placement, typeof right.placement],
    change
  };
}
