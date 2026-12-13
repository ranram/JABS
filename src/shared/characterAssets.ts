import { z } from 'zod';
import type { GameCharacterAsset } from './models';
import { playerCharacters } from './characterTeams';
import { artworkFramingSchema } from './artworkFraming';

type CharacterArtworkSubject = {
  character?: string;
  characters?: string[];
  characterAssetId?: string;
};

export function leadCharacterAsset(
  subject: CharacterArtworkSubject,
  assets: readonly GameCharacterAsset[]
): GameCharacterAsset | undefined {
  const lead = playerCharacters(subject)[0];
  return lead ? assets.find((asset) => asset.character === lead) : undefined;
}

export function selectedCharacterAssetId(
  subject: CharacterArtworkSubject,
  assets: readonly GameCharacterAsset[]
): string | undefined {
  const asset = leadCharacterAsset(subject, assets);
  return asset?.variants.find(({ assetId }) => assetId === subject.characterAssetId)?.assetId ?? asset?.assetId;
}

export function selectedCharacterPortraitId(
  subject: CharacterArtworkSubject,
  assets: readonly GameCharacterAsset[]
): string | undefined {
  const asset = leadCharacterAsset(subject, assets);
  const variant = selectedVariant(asset, subject.characterAssetId);
  return variant?.portraitAssetId ?? asset?.portraitAssetId;
}

export function characterOutfitOptions(
  subject: CharacterArtworkSubject,
  assets: readonly GameCharacterAsset[],
  includePortraits = false
): Array<{ value: string; label: string }> {
  const asset = leadCharacterAsset(subject, assets);
  return asset?.variants.flatMap(({ assetId, portraitAssetId, label }) => {
    const value = assetId ?? (includePortraits ? portraitAssetId : undefined);
    return value ? [{ value, label }] : [];
  }) ?? [];
}

export function selectedCharacterOutfitId(
  subject: CharacterArtworkSubject,
  assets: readonly GameCharacterAsset[]
): string | undefined {
  const asset = leadCharacterAsset(subject, assets);
  const variant = selectedVariant(asset, subject.characterAssetId)
    ?? asset?.variants.find(({ label }) => label === 'Default');
  return variant?.assetId ?? variant?.portraitAssetId ?? asset?.assetId ?? asset?.portraitAssetId;
}

function selectedVariant(asset: GameCharacterAsset | undefined, selected?: string) {
  return selected ? asset?.variants.find(({ assetId, portraitAssetId }) =>
    assetId === selected || portraitAssetId === selected
  ) : undefined;
}

export const characterEyePositionSchema = z.object({
  x: z.number().min(0).lt(1),
  y: z.number().min(0).lt(1)
});
export type CharacterEyePosition = z.infer<typeof characterEyePositionSchema>;

export const characterFramingGroupMemberLimit = 64;
const framingAssetId = z.string().min(1).max(255);
const characterFramingGroupSchema = z.object({
  number: z.number().int().positive(),
  anchor: framingAssetId,
  members: z.array(framingAssetId).max(characterFramingGroupMemberLimit),
  useSharedForAdjusted: z.boolean(),
  framingKey: z
    .string()
    .regex(/^@group\/\d+$/)
    .optional(),
  framingSnapshot: artworkFramingSchema.optional()
});
export const characterFramingGroupsResponseSchema = z.object({
  revision: z.number().int().nonnegative(),
  framingGroups: z.array(characterFramingGroupSchema).max(512)
});
export const gameCharacterAssetsResponseSchema = z.object({
  assets: z.array(
    z.object({
      character: z.string(),
      assetId: z.string().optional(),
      portraitAssetId: z.string().optional(),
      variants: z.array(
        z.object({ label: z.string(), assetId: z.string().optional(), portraitAssetId: z.string().optional() })
      )
    })
  ),
  framingGroups: z.array(characterFramingGroupSchema).max(512).optional()
});
export type CharacterCatalog = z.infer<typeof gameCharacterAssetsResponseSchema>;
export type CharacterFramingGroup = z.infer<typeof characterFramingGroupSchema>;
export type CharacterFramingGroupEdit = Pick<CharacterFramingGroup, 'anchor' | 'members' | 'useSharedForAdjusted'> & {
  number?: number;
};

export function characterFramingGroup(assetId: string | undefined, groups: readonly CharacterFramingGroup[] = []) {
  if (assetId === undefined) return undefined;
  return groups.find(({ anchor, members }) => anchor === assetId || members.includes(assetId));
}
