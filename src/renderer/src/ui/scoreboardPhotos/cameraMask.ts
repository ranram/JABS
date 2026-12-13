import type { ScoreboardPhotoLayout } from '@shared/scoreboardPhotos';

const masks = import.meta.glob<string>('../../../../../scoreboard-masks/*/mask*.png', {
  eager: true,
  query: '?inline',
  import: 'default'
});

export const maskSides = ['both', 'left', 'right'] as const;
export type MaskSide = (typeof maskSides)[number];

export function cameraMask(layout?: ScoreboardPhotoLayout, side: MaskSide = 'both') {
  const suffix = side === 'both' ? '' : `-${side}`;
  return layout && masks[`../../../../../scoreboard-masks/${layout.maskId}/mask${suffix}.png`];
}
