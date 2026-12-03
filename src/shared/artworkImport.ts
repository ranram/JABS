import { z } from 'zod';
import { isSafeGameAssetCatalogSlug } from './gameAssetCatalog';

export const artworkImportKindSchema = z.enum(['render', 'portrait']);
const artworkImportStatusSchema = z.enum(['ready', 'present', 'conflict']);
const count = z.number().int().nonnegative();

export const artworkImportSkipReasonSchema = z.enum([
  'invalidFile',
  'unknownName',
  'unknownOutfit',
  'duplicateSlot',
  'unsupportedPack'
]);

export const artworkImportErrorSchema = z.enum([
  'invalidFolder',
  'invalidConfig',
  'unsupportedGame',
  'noPacks',
  'limits',
  'busy',
  'stalePreview',
  'nothingSelected',
  'sourceChanged',
  'storage',
  'onlineUnavailable',
  'noOnlinePack',
  'invalidDownload',
  'cancelled'
]);

export const artworkImportPreviewSchema = z.object({
  id: count,
  gameId: z.string().refine(isSafeGameAssetCatalogSlug),
  knownGame: z.boolean(),
  credits: z
    .array(
      z.object({
        kind: artworkImportKindSchema.nullable(),
        name: z.string(),
        version: z.string(),
        credits: z.string()
      })
    )
    .nonempty(),
  skipped: z.array(
    z.object({
      source: z.string(),
      reason: artworkImportSkipReasonSchema
    })
  ),
  characters: z.array(
    z.object({
      name: z.string(),
      outfits: z.array(
        z.object({
          number: count,
          render: artworkImportStatusSchema.nullable(),
          portrait: artworkImportStatusSchema.nullable()
        })
      )
    })
  )
});

export const artworkImportResultSchema = z.object({
  installed: count,
  preserved: count,
  failed: count,
  needsRetry: z.boolean(),
  revision: count
});

export type ArtworkImportPreview = z.infer<typeof artworkImportPreviewSchema>;
export type ArtworkImportResult = z.infer<typeof artworkImportResultSchema>;
export type ArtworkImportKind = z.infer<typeof artworkImportKindSchema>;
export type ArtworkImportStatus = z.infer<typeof artworkImportStatusSchema>;

export const streamHelperGallerySchema = z.object({
  packs: artworkImportPreviewSchema.shape.credits.element.extend({ folder: z.string() }).array().nonempty(),
  images: z.array(
    z.object({
      id: count,
      folder: z.string(),
      character: z.string(),
      outfit: count,
      libraryOutfit: count,
      bytes: count,
      inLibrary: z.boolean(),
      canImportEyePosition: z.boolean().default(false)
    })
  )
});

export const artworkEyeImportSchema = z.object({ saved: count, revision: count });

export const artworkDownloadProgressSchema = z.object({
  percent: count.max(100),
  saving: z.boolean()
});

export type StreamHelperGallery = z.infer<typeof streamHelperGallerySchema>;
export type GalleryImage = StreamHelperGallery['images'][number];
export type ArtworkDownloadProgress = z.infer<typeof artworkDownloadProgressSchema>;
