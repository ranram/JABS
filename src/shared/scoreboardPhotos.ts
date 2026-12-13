import { utf16AtMost } from './schemaText';
import { z } from 'zod';
import { canonicalGameId, gameIdForStartggVideogame, gameProfiles } from './gameProfiles';
import type { SelectedSetState } from './models';
import layouts from './scoreboardPhotoLayouts.json';
import { defaultMediaTransform, mediaTransformSchema, type MediaTransform } from './mediaPlacement';

const gamePlacementsSchema = z.record(
  // Saved framing remains readable when a game's photo layout is retired.
  z.string().refine((id) => Object.hasOwn(gameProfiles, id)),
  z.object({ left: mediaTransformSchema.optional(), right: mediaTransformSchema.optional() }).strict()
);

export const headshotCropSchema = z
  .object({
    x: z.number().finite().min(0).max(1),
    y: z.number().finite().min(0).max(1),
    zoom: z.number().finite().min(1).max(5)
  })
  .strict();
export const photoFramingSchema = z.enum(['contained', 'extendAbove']);
export type PhotoFraming = z.infer<typeof photoFramingSchema>;

export const scoreboardPhotoSchema = z
  .object({
    source: z.enum(['headshot', 'photo']),
    assetId: z
      .string()
      .min(1)
      .refine(utf16AtMost(255))
      .refine((s) => !s.includes('/') && !s.includes('\\') && !s.includes('\0') && s !== '..'),
    fingerprint: z.string().regex(/^[a-f0-9]{16}$/),
    crop: headshotCropSchema,
    autoFrame: z.boolean().optional(),
    placements: gamePlacementsSchema.optional(),
    extendedPlacements: gamePlacementsSchema.optional()
  })
  .strict();
export type ScoreboardPhoto = z.infer<typeof scoreboardPhotoSchema>;
export type HeadshotCrop = z.infer<typeof headshotCropSchema>;
export const defaultHeadshotCrop = (): HeadshotCrop => ({ x: 0.5, y: 0.35, zoom: 1 });
export type PhotoBounds = { x: number; y: number; width: number; height: number };
type FramedPhoto = ScoreboardPhoto & {
  width: number;
  height: number;
  contentBounds?: PhotoBounds;
  focusBounds?: PhotoBounds;
};

/** Share automatic framing between the editor and OBS.
 * The viewport can extend outside the image so square portraits fit wide panels.
 */
export function scoreboardPhotoViewBox(
  photo: Pick<FramedPhoto, 'crop' | 'autoFrame' | 'width' | 'height' | 'contentBounds' | 'focusBounds'>,
  aspect: number
) {
  if (!photo.autoFrame) return photoCropViewBox(photo.width, photo.height, aspect, photo.crop);
  const bounds = photo.focusBounds ?? photo.contentBounds ?? { x: 0, y: 0, width: 1, height: 1 };
  const visibleWidth = bounds.width * photo.width;
  const visibleHeight = bounds.height * photo.height;
  const fill = photo.focusBounds ? 0.96 : 0.92;
  const width = Math.max(visibleWidth, visibleHeight * aspect) / fill;
  const height = width / aspect;
  return {
    x: (bounds.x + bounds.width / 2) * photo.width - width / 2,
    // Align silhouette crops with the top of the hair.
    y: bounds.y * photo.height - (photo.focusBounds ? 0 : height * 0.04),
    width,
    height
  };
}
export const scoreboardPhotoSettingsSchema = z
  .object({
    enabled: z.boolean(),
    cameraWindows: z.boolean().default(false),
    framing: photoFramingSchema.default('contained'),
    logoBackdrop: z.boolean().default(false),
    sponsorBackdrop: z.boolean().default(false),
    showCharacterNames: z.boolean().default(false),
    updatedAt: z.string()
  })
  .strict()
  .refine((settings) => !(settings.logoBackdrop && settings.sponsorBackdrop), 'Choose only one logo backdrop.');
export type ScoreboardPhotoSettings = z.infer<typeof scoreboardPhotoSettingsSchema>;
export const resolvedScoreboardPhotosSchema = z.object({ photos: z.array(scoreboardPhotoSchema.nullable()).max(2) });
export type ScoreboardPhotoIdentity = {
  localPlayerId?: string;
  playerId?: string;
  name: string;
  playerPhotoAssetId?: string;
};

export type PhotoShape = { path: string; bounds: number[]; transform?: string };
export type PhotoProtectedArea = { bounds: number[]; shape?: string };
export type ScoreboardPhotoLayout = {
  gameId?: string;
  maskId: string;
  extendAbove: { extension: number; sourceHeight: number } | null;
  sides: { left: PhotoShape; right: PhotoShape };
  protectedAreas: PhotoProtectedArea[];
};
const photoLayouts: Record<string, ScoreboardPhotoLayout> = layouts;

export function scoreboardPhotoLayout(
  set: Pick<SelectedSetState, 'gameId' | 'assetCatalogSlug' | 'gameName' | 'videogameId' | 'cabinets'>
) {
  if (set.cabinets) return undefined;
  const fromName = (name?: string) =>
    name ? gameIdForStartggVideogame({ id: set.videogameId ?? '', name }) : undefined;
  const id = set.assetCatalogSlug
    ? (canonicalGameId(set.assetCatalogSlug) ??
      fromName(set.assetCatalogSlug.replaceAll('-', ' ')) ??
      fromName(set.gameName))
    : set.gameName
      ? fromName(set.gameName)
      : canonicalGameId(set.gameId);
  const layout = id ? photoLayouts[id] : undefined;
  return layout ? { ...layout, gameId: id } : undefined;
}

export function scoreboardPhotoPlacement(
  photo: ScoreboardPhoto & Partial<Pick<FramedPhoto, 'width' | 'height' | 'contentBounds' | 'focusBounds'>>,
  gameId: string | undefined,
  side: 'left' | 'right',
  framing: PhotoFraming = 'contained',
  adjustment?: MediaTransform
): MediaTransform {
  const placements = framing === 'extendAbove' ? photo.extendedPlacements : photo.placements;
  const placement = adjustment ?? ((gameId && placements?.[gameId]?.[side]) || defaultMediaTransform());
  const layout = gameId ? photoLayouts[gameId] : undefined;
  const portraitTop = (photo.autoFrame ? photo.focusBounds?.y : undefined) ?? photo.contentBounds?.y ?? 0;
  if (
    !layout ||
    !layout.extendAbove ||
    framing !== 'extendAbove' ||
    !photo.width ||
    !photo.height
  )
    return placement;
  const viewport = scoreboardPhotoViewport(layout, side, framing);
  const crop = scoreboardPhotoViewBox(
    { ...photo, width: photo.width, height: photo.height },
    viewport.width / viewport.height
  );
  const headTop = (portraitTop * photo.height - crop.y) / crop.height;
  const placedTop = 0.5 + placement.y + placement.scale * (headTop - 0.5);
  const earliestTop = Math.max(0, 1080 - layout.extendAbove.sourceHeight - viewport.y) / viewport.height;
  // Leave at least eight pixels of the portrait above the original panel edge.
  const latestTop = (layout.extendAbove.extension - 8) / viewport.height;
  const visibleTop = Math.min(latestTop, photo.autoFrame ? Math.max(earliestTop, placedTop) : placedTop);
  return placedTop === visibleTop ? placement : { ...placement, y: placement.y + (visibleTop - placedTop) };
}

export function effectiveScoreboardPhotoFraming(
  layout: ScoreboardPhotoLayout | undefined,
  preferred: PhotoFraming = 'contained',
  sourceFits = true
): PhotoFraming {
  return layout?.extendAbove && sourceFits ? preferred : 'contained';
}

export function scoreboardPhotoViewport(
  layout: ScoreboardPhotoLayout,
  side: 'left' | 'right',
  framing: PhotoFraming = 'contained'
) {
  const [x, y, width, height] = layout.sides[side].bounds;
  const extension = framing === 'extendAbove' ? (layout.extendAbove?.extension ?? 0) : 0;
  return { x, y: y - extension, width, height: height + extension };
}

export function photoPlacementTransform(box: ReturnType<typeof photoCropViewBox>, placement: MediaTransform) {
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  return `translate(${cx + (placement.x * box.width) / 2} ${cy + placement.y * box.height}) scale(${placement.scale * (placement.flipped ? -1 : 1)} ${placement.scale}) translate(${-cx} ${-cy})`;
}

export function photoCropViewBox(width: number, height: number, aspect: number, crop: HeadshotCrop) {
  const w = Math.min(width, height * aspect) / crop.zoom;
  const h = w / aspect;
  return {
    x: Math.max(0, (width - w) / 2) + (crop.x - 0.5) * width,
    y: Math.max(0, Math.min(height - h, height * 0.35 - h / 2)) + (crop.y - 0.35) * height,
    width: w,
    height: h
  };
}
