import type { MediaLayerKind, MediaTransform, PlayerMediaPlacement } from '@shared/mediaPlacement';
import type { CharacterArtworkFrame } from '../../characterPortraits';

type PortraitLayer = `portrait-${string}`;
export type TopEightMediaLayer = MediaLayerKind | PortraitLayer;
export type TopEightMediaPlacement = PlayerMediaPlacement & Partial<Record<PortraitLayer, MediaTransform>>;
export type TopEightFramingKeys = Partial<Record<TopEightMediaLayer, string>>;

export function topEightFramingKey(
  frame: Pick<CharacterArtworkFrame, 'crop' | 'source'>,
  layout: string
): string | undefined {
  const { source } = frame;
  return source && JSON.stringify([source.kind, source.id, layout, frame.crop ? 'cropped' : 'uncropped']);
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
