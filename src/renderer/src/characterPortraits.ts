import type { CharacterEyePosition } from '@shared/characterAssets';
import type { GameCharacterAsset } from '@shared/models';
import { api } from './api';
import { prepareImage } from './imagePreparation';
import { readLogoContent } from './ui/scoreboardPhotos/scoreboardLogoBackdrop';
import { estimatePortraitFocus } from './ui/scoreboardPhotos/scoreboardPhotoSilhouette';

export type CharacterPortrait = {
  character: string;
  url: string;
};

export type CharacterArtworkFrame = {
  url: string;
  source?: { kind: 'render' | 'portrait'; id: string };
  hasCutout?: boolean;
  visibleBottom?: number;
  crop?: { width: number; height: number; x: number; y: number; visibleHeight: number };
  focus?: { aspect: number; x: number; y: number };
};

type PortraitFraming = {
  // Image size relative to the tile at 100% zoom and the focal point in the image.
  width: number;
  height: number;
  x: number;
  y: number;
  tileY?: number;
};

export type MatchupPortrait = { url: string; framing?: PortraitFraming };

const matchupTileAspect = 3 / 2;
const portraitEyeLine = 0.32;
const compactPortraitZoom = 1.07;
const eyeToCrownFraction = 0.26;
const composedAlphaCoverage = 0.88;
const matchupFallbackAnchor = 0.5;

async function decodeImage(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

async function decodePortrait(url: string, eyePosition?: CharacterEyePosition, estimateUpperFocus = false) {
  const image = await decodeImage(url);
  let focus: ReturnType<typeof estimatePortraitFocus>;
  let opaqueCoverage = 1;
  let eyeRegionTop: number | undefined;
  let upperFocus: CharacterEyePosition | undefined;
  const bounds = readLogoContent(image, (pixels, width, height) => {
    focus = estimatePortraitFocus(pixels, width, height);
    let opaque = 0;
    for (let offset = 3; offset < pixels.length; offset += 4) {
      if (pixels[offset]! > 32) opaque++;
    }
    opaqueCoverage = opaque / (width * height);
    if (eyePosition && opaqueCoverage < composedAlphaCoverage) {
      eyeRegionTop = visibleTopAboveEyes(pixels, width, height, eyePosition);
    }
    if (estimateUpperFocus && !eyePosition && opaqueCoverage < composedAlphaCoverage) {
      upperFocus = upperSilhouetteFocus(pixels, width, height);
    }
  });
  return { image, focus, bounds, opaqueCoverage, eyeRegionTop, upperFocus };
}

function upperSilhouetteFocus(pixels: Uint8ClampedArray, width: number, height: number): CharacterEyePosition | undefined {
  let top = height;
  let bottom = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * 4 + 3]! <= 32) continue;
      top = Math.min(top, y);
      bottom = y + 1;
      break;
    }
  }
  const visibleHeight = bottom - top;
  if (visibleHeight < 8) return undefined;

  // Count sustained coverage in the upper body. Thin weapons and detached effects contribute little.
  const columns = Array.from({ length: width }, () => 0);
  for (let y = top + Math.floor(visibleHeight * 0.09); y < top + visibleHeight * 0.25; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * 4 + 3]! > 32) columns[x]!++;
    }
  }
  const windowWidth = Math.max(1, Math.round(width * 0.19));
  let score = 0;
  let bestScore = 0;
  let center = width / 2;
  for (let x = 0; x < width; x++) {
    score += columns[x]! - (columns[x - windowWidth] ?? 0);
    if (x < windowWidth - 1) continue;
    const candidate = x + 1 - windowWidth / 2;
    const weighted = score * (1 - 0.25 * Math.abs(candidate / width - 0.5));
    if (weighted <= bestScore) continue;
    bestScore = weighted;
    center = candidate;
  }
  return bestScore ? { x: center / width, y: (top + visibleHeight * 0.17) / height } : undefined;
}

function visibleTopAboveEyes(pixels: Uint8ClampedArray, width: number, height: number, eyes: CharacterEyePosition) {
  const eyeX = Math.floor(eyes.x * width);
  const eyeY = Math.floor(eyes.y * height);
  const radius = Math.max(2, Math.round(Math.min(width, height) * 0.025));
  const tops: number[] = [];
  // A narrow band above the eyes is less likely to include weapons or effects at the sides.
  for (let x = Math.max(0, eyeX - radius); x <= Math.min(width - 1, eyeX + radius); x++) {
    let top = eyeY;
    let gap = 0;
    for (let y = eyeY; y >= 0; y--) {
      if (pixels[(y * width + x) * 4 + 3]! > 32) {
        top = y;
        gap = 0;
      } else if (++gap > 2) {
        break;
      }
    }
    if (top < eyeY - 2) tops.push(top);
  }
  if (tops.length < radius) return undefined;
  return tops.sort((left, right) => left - right)[Math.floor(tops.length / 2)]! / height;
}

function eyeFraming(
  { image, focus, bounds }: Awaited<ReturnType<typeof decodePortrait>>,
  eyePosition: CharacterEyePosition,
  aspect: number
): PortraitFraming {
  const { naturalWidth: width, naturalHeight: height } = image;
  const cropHeight = focus
    ? Math.max(focus.width * width, focus.height * height) * 1.15
    : Math.min(bounds.height * height, bounds.width * width);
  return { width: width / (cropHeight * aspect), height: height / cropHeight, ...eyePosition };
}

export function positionPortrait(framing: PortraitFraming, zoom: number, flipped = false) {
  const width = framing.width * zoom;
  const height = framing.height * zoom;
  const focalX = flipped ? 1 - framing.x : framing.x;
  return { width, height, left: 0.5 - focalX * width, top: (framing.tileY ?? portraitEyeLine) - framing.y * height };
}

function squareCrop(focus: NonNullable<ReturnType<typeof estimatePortraitFocus>>, width: number, height: number) {
  const size = Math.min(width, height, Math.max(focus.width * width, focus.height * height) * 1.15);
  const x = Math.max(0, Math.min(width - size, (focus.x + focus.width / 2) * width - size / 2));
  const y = Math.max(0, Math.min(height - size, focus.y * height - size * 0.075));
  return { x, y, size };
}

function compactPortraitCrop(
  { image, focus, bounds, opaqueCoverage, eyeRegionTop }: Awaited<ReturnType<typeof decodePortrait>>,
  eyePosition?: CharacterEyePosition
) {
  const { naturalWidth: width, naturalHeight: height } = image;
  const alreadyComposed = opaqueCoverage >= composedAlphaCoverage;
  if (alreadyComposed && !eyePosition) return undefined;

  const visibleSize = Math.min(bounds.width * width, bounds.height * height);
  // Wide effects and shoulders should not set the scale of the whole portrait.
  const headSize = focus ? Math.max(focus.height * height, focus.width * width * 0.76) : undefined;
  if (eyePosition) {
    const focusIncludesEyes = focus && eyePosition.x >= focus.x && eyePosition.x <= focus.x + focus.width
      && eyePosition.y >= focus.y && eyePosition.y <= focus.y + focus.height * 0.75;
    const fallbackSize = visibleSize * (alreadyComposed ? 0.86 : 0.66);
    const maximum = Math.min(width, height, (focusIncludesEyes ? headSize : undefined) ?? fallbackSize);
    const minimum = Math.min(maximum, visibleSize * 0.35);
    // Estimate scale from the head silhouette independently of where the eyes sit in the tile.
    const sizeFromEyes = eyeRegionTop === undefined
      ? maximum
      : (eyePosition.y - eyeRegionTop) * height / eyeToCrownFraction;
    const estimatedSize = Math.min(maximum, Math.max(minimum, sizeFromEyes));
    const size = Math.max(1, estimatedSize / compactPortraitZoom);
    const source = positionPortrait({ width: width / size, height: height / size, ...eyePosition }, 1);
    return { x: -source.left * size, y: -source.top * size, size };
  }

  const upper = focus ?? bounds;
  const size = Math.max(1, Math.min(width, height, headSize ?? visibleSize * 0.72) / compactPortraitZoom);
  const center = (upper.x + upper.width / 2) * width;
  return {
    x: Math.max(0, Math.min(width - size, center - size / 2)),
    y: Math.max(0, Math.min(height - size, upper.y * height - size * 0.06)),
    size
  };
}

function portraitArtwork(gameId: string, assetId: string, alignEyes: boolean) {
  return alignEyes
    ? api.gameCharacterEyeArtwork(gameId, assetId)
    : api.gameCharacterAssetUrl(gameId, assetId).then((url) => ({ url, eyePosition: undefined }));
}

async function loadCharacterPortrait(gameId: string, assetId: string, alignEyes: boolean): Promise<string> {
  const { url, eyePosition } = await portraitArtwork(gameId, assetId, alignEyes);
  try {
    const analysis = await decodePortrait(url, eyePosition);
    const { image, focus } = analysis;
    if (!image.naturalWidth || !image.naturalHeight) return url;
    const crop = alignEyes
      ? compactPortraitCrop(analysis, eyePosition)
      : focus && squareCrop(focus, image.naturalWidth, image.naturalHeight);
    if (!crop) return url;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = alignEyes ? 256 : Math.min(480, Math.max(1, Math.round(crop.size)));
    const context = canvas.getContext('2d');
    if (!context) return url;
    const scale = canvas.width / crop.size;
    context.drawImage(image, -crop.x * scale, -crop.y * scale, image.naturalWidth * scale, image.naturalHeight * scale);
    return canvas.toDataURL('image/png');
  } catch {
    return url;
  }
}

export async function loadMatchupPortrait(
  gameId: string,
  assetId: string | undefined,
  portraitAssetId: string | undefined,
  alignEyes: boolean
): Promise<MatchupPortrait | undefined> {
  const prepared = await loadPreparedPortrait(gameId, portraitAssetId);
  if (prepared) {
    const { naturalWidth: width, naturalHeight: height } = prepared.image;
    const frameWidth = Math.max(width, height * matchupTileAspect);
    return {
      url: prepared.url,
      framing: {
        width: width / frameWidth,
        height: height * matchupTileAspect / frameWidth,
        x: 0.5,
        y: 0.5,
        tileY: 0.5
      }
    };
  }
  if (!assetId) return undefined;
  const { url, eyePosition } = await portraitArtwork(gameId, assetId, alignEyes);
  try {
    const analysis = await decodePortrait(url);
    const { image, focus } = analysis;
    const { naturalWidth: width, naturalHeight: height } = image;
    if (!width || !height) return { url };
    if (eyePosition) return { url, framing: eyeFraming(analysis, eyePosition, matchupTileAspect) };

    // Use the center of the upper crop to give faces below the top of the artwork more room.
    const crop = focus ? squareCrop(focus, width, height) : undefined;
    const cropWidth = crop?.size ?? Math.min(width, height * matchupTileAspect);
    const cropHeight = cropWidth / matchupTileAspect;
    return {
      url,
      framing: {
        width: width / cropWidth,
        height: height / cropHeight,
        x: crop ? (crop.x + cropWidth / 2) / width : 0.5,
        y: ((crop?.y ?? 0) + cropHeight * matchupFallbackAnchor) / height
      }
    };
  } catch {
    return { url };
  }
}

async function loadPreparedPortrait(gameId: string, assetId?: string) {
  if (!assetId) return undefined;
  try {
    const url = await api.gameCharacterPortraitUrl(gameId, assetId);
    const image = await decodeImage(url);
    return image.naturalWidth && image.naturalHeight ? { url, image } : undefined;
  } catch {
    return undefined;
  }
}

/** Keep the source raster available for interactive framing and the full-size export. */
export async function loadCharacterArtworkFrame(
  gameId: string,
  assetId: string | undefined,
  portraitId: string | undefined,
  compact: boolean
): Promise<CharacterArtworkFrame | undefined> {
  if (compact) {
    const prepared = await loadPreparedPortrait(gameId, portraitId);
    if (prepared && portraitId) return { url: prepared.url, source: { kind: 'portrait', id: portraitId } };
  }
  if (assetId) {
    try {
      const { url, eyePosition } = await api.gameCharacterEyeArtwork(gameId, assetId);
      return await prepareImage(async () => {
        const analysis = await decodePortrait(url, eyePosition, true);
        const source = { kind: 'render' as const, id: assetId };
        const { naturalWidth, naturalHeight } = analysis.image;
        const hasCutout = analysis.opaqueCoverage < composedAlphaCoverage;
        const crop = compactPortraitCrop(analysis, eyePosition);
        const visibleBottom = analysis.bounds.y + analysis.bounds.height;
        if (!crop) return { url, hasCutout, source, visibleBottom };
        const { focus, bounds, upperFocus } = analysis;
        const head = focus && focus.height < bounds.height * 0.39 && focus.width < bounds.width * 0.72
          ? { x: focus.x + focus.width / 2, y: focus.y + focus.height * 0.38 }
          : upperFocus;
        const anchor = eyePosition ?? head ?? { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height * 0.17 };
        // A crop may extend past the source. Keep the measured eyes fixed rather than shifting them to fit the image bounds.
        const size = Math.min(naturalWidth, naturalHeight, crop.size * (compact ? 1.12 : 1.85));
        return {
          url,
          source,
          hasCutout,
          visibleBottom,
          crop: {
            width: naturalWidth / size,
            height: naturalHeight / size,
            x: anchor.x,
            y: anchor.y,
            visibleHeight: (bounds.height * naturalHeight) / size
          }
        };
      });
    } catch {
      if (compact) return undefined;
    }
  }
  const prepared = compact ? undefined : await loadPreparedPortrait(gameId, portraitId);
  if (!prepared || !portraitId) return undefined;
  const bounds = readLogoContent(prepared.image);
  return {
    url: prepared.url,
    source: { kind: 'portrait', id: portraitId },
    visibleBottom: bounds.y + bounds.height
  };
}

export async function focusPlayerPhoto(url: string): Promise<CharacterArtworkFrame> {
  return prepareImage(async () => {
    try {
      const { image, focus, opaqueCoverage } = await decodePortrait(url);
      if (opaqueCoverage < composedAlphaCoverage) {
        return {
          url,
          hasCutout: true,
          focus: focus && {
            aspect: image.naturalWidth / image.naturalHeight,
            x: focus.x + focus.width / 2,
            y: focus.y + focus.height * 0.4
          }
        };
      }
    } catch {
      // The regular image fallback handles unreadable photos.
    }
    return { url };
  });
}

export async function loadCharacterPortraits(
  gameId: string,
  characters: readonly string[],
  assets: readonly GameCharacterAsset[],
  { alignEyes = false }: { alignEyes?: boolean } = {}
): Promise<CharacterPortrait[]> {
  const byCharacter = new Map(assets.map((asset) => [asset.character, asset]));
  const portraits = await Promise.all([...new Set(characters)].map(async (character) => {
    const asset = byCharacter.get(character);
    const prepared = await loadPreparedPortrait(gameId, asset?.portraitAssetId);
    const url = prepared?.url ?? (asset?.assetId
      ? await loadCharacterPortrait(gameId, asset.assetId, alignEyes).catch(() => undefined)
      : undefined);
    return url ? { character, url } : undefined;
  }));
  return portraits.filter((portrait) => portrait !== undefined);
}
