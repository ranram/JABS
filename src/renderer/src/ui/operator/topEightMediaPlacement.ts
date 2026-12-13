import type { MediaLayerKind, MediaTransform, PlayerMediaPlacement } from '@shared/mediaPlacement';
import { characterFramingGroup, type CharacterFramingGroup } from '@shared/characterAssets';
import type { TopEightFraming, TopEightStyleId } from '@shared/topEight';
import type { CharacterArtworkFrame } from '../../characterPortraits';

type PortraitLayer = `portrait-${string}`;
export type TopEightMediaLayer = MediaLayerKind | PortraitLayer;
export type TopEightMediaPlacement = PlayerMediaPlacement & Partial<Record<PortraitLayer, MediaTransform>>;
export type TopEightFramingKeys = Partial<Record<TopEightMediaLayer, string>>;

export function sharesTopEightArtworkFraming(style: TopEightStyleId, placement: number | undefined): boolean {
  return style === 'vertical' || placement === 5 || placement === 7;
}

export function topEightFramingKey(
  frame: Pick<CharacterArtworkFrame, 'crop' | 'source'>,
  layout: string
): string | undefined {
  const { source } = frame;
  return source && JSON.stringify([source.kind, source.id, layout, frame.crop ? 'cropped' : 'uncropped']);
}

export function resolveTopEightFramingGroup(
  key: string,
  groups: readonly CharacterFramingGroup[],
  saved: TopEightFraming,
  draftEdit?: MediaTransform,
  placementSlot?: string
) {
  const [kind, assetId, layout, crop] = JSON.parse(key) as [string, string, string, string];
  const group = kind === 'render' ? characterFramingGroup(assetId, groups) : undefined;
  if (!group || (assetId !== group.anchor && !group.useSharedForAdjusted && (draftEdit || saved[key]))) {
    return { key };
  }
  const groupKey = JSON.stringify([
    'group', group.framingKey ?? `@group/${group.number}`, layout, crop,
    ...(placementSlot ? [placementSlot] : [])
  ]);
  const anchorKey = JSON.stringify([kind, group.anchor, layout, crop]);
  return { key: groupKey, initial: saved[groupKey] ?? saved[anchorKey] ?? (assetId === group.anchor ? draftEdit : undefined) };
}

export function isTopEightGroupFramingKey(key: string): boolean {
  return key.startsWith('["group",');
}

export function clampTopEightMediaTransform(transform: MediaTransform): MediaTransform {
  return {
    x: Number.isFinite(transform.x) ? transform.x : 0,
    y: Number.isFinite(transform.y) ? transform.y : 0,
    scale: Number.isFinite(transform.scale) ? Math.min(4, Math.max(0.18, transform.scale)) : 1,
    flipped: transform.flipped
  };
}

export function topEightPortraitLayer(character: string): PortraitLayer {
  return `portrait-${encodeURIComponent(character)}`;
}
