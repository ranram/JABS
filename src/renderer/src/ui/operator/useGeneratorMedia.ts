import { useEffect, useMemo, useState } from 'react';
import { playerPortraitCharacters } from '@shared/characterTeams';
import { selectedCharacterAssetId, type CharacterFramingGroup } from '@shared/characterAssets';
import type { GameCharacterAsset } from '@shared/models';
import { useCatalogRevision, useAssetRevision } from '../../hooks/useCatalogRevision';
import { api } from '../../api';
import { loadCharacterPortraits, type CharacterArtworkFrame, type CharacterPortrait } from '../../characterPortraits';
import { nextGeneratorWarning, type GeneratorWarning } from './useGeneratorWarningToast';
import { generatorCharacterKey, generatorIdentityKey, type GeneratorSubject } from './generatorMediaKeys';

const identityLookupDelayMs = 250;
const emptyCharacterAssets: GameCharacterAsset[] = [];

export type GeneratorCharacterMedia = {
  characterUrl?: string;
  leadAssetId?: string;
  leadFrame?: CharacterArtworkFrame;
  characterPortraits: Array<CharacterPortrait & CharacterArtworkFrame>;
};

export type GeneratorSubjectMedia = GeneratorCharacterMedia & {
  playerPhotoAssetId?: string;
  playerPhotoUrl?: string;
  playerPhotoFrame?: CharacterArtworkFrame;
  sponsorLogoUrl?: string;
};

type GeneratorMediaOptions<TDraft> = {
  draft: TDraft;
  subjects: readonly GeneratorSubject[];
  assetCatalogSlug: string;
  assetCatalogRevision: number;
  context: { tournamentName?: string; headline?: string };
  loadArtwork?: typeof loadGeneratorArtwork;
  artworkVariant?: string;
  framePlayerPhoto?(url: string): Promise<CharacterArtworkFrame>;
};

/** Resolves the common identity and character media pipeline used by graphic generators. */
export function useGeneratorMedia<TDraft>({
  draft,
  subjects,
  assetCatalogSlug,
  assetCatalogRevision,
  context,
  loadArtwork = loadGeneratorArtwork,
  artworkVariant,
  framePlayerPhoto
}: GeneratorMediaOptions<TDraft>): {
  previewDraft: TDraft;
  media: GeneratorSubjectMedia[];
  characterAssets: GameCharacterAsset[];
  framingGroups?: CharacterFramingGroup[];
  availableCharacterNames: string[];
  warning?: GeneratorWarning;
  ready: boolean;
  refreshing: boolean;
} {
  const catalogRevision = useCatalogRevision();
  const assetRevision = useAssetRevision();
  const [preview, setPreview] = useState<{ draft: TDraft; media: GeneratorSubjectMedia[]; contentKey?: string }>(
    () => ({
      draft,
      media: subjects.map(() => ({ characterPortraits: [] }))
    })
  );
  const [resolvedIdentityKey, setResolvedIdentityKey] = useState<string>();
  const [identityMedia, setIdentityMedia] = useState<
    Array<Pick<GeneratorSubjectMedia, 'playerPhotoAssetId' | 'playerPhotoUrl' | 'playerPhotoFrame' | 'sponsorLogoUrl'>>
  >([]);
  const [characterCatalog, setCharacterCatalog] = useState<{
    key: string;
    slug: string;
    assets: GameCharacterAsset[];
    framingGroups?: CharacterFramingGroup[];
  }>();
  const [characterMedia, setCharacterMedia] = useState<{
    key: string;
    subjects: GeneratorCharacterMedia[];
  }>();
  const [warning, setWarning] = useState<GeneratorWarning>();
  const [identityWarning, setIdentityWarning] = useState<GeneratorWarning>();

  const identityInputs = subjects.map(({ name, sponsor }) => ({ name, sponsor }));
  const identityKey = generatorIdentityKey(subjects, context);
  const revisionKey = JSON.stringify([assetCatalogRevision, catalogRevision]);
  const identityMediaKey = JSON.stringify([identityKey, revisionKey]);
  const catalogKey = JSON.stringify([assetCatalogSlug, assetCatalogRevision, assetRevision]);
  const characterKey = generatorCharacterKey(subjects);
  const contentKey = JSON.stringify([assetCatalogSlug, identityKey, characterKey, artworkVariant]);
  const characterMediaKey = JSON.stringify([catalogKey, characterKey, artworkVariant]);
  const characterAssets = characterCatalog?.slug === assetCatalogSlug ? characterCatalog.assets : emptyCharacterAssets;
  const availableCharacterNames = useMemo(() => characterAssets.map((asset) => asset.character), [characterAssets, assetRevision])
  const currentCharacterMedia = characterMedia?.key === characterMediaKey ? characterMedia : undefined;

  useEffect(() => {
    let active = true;
    // Keep the current artwork visible until its replacement is ready.
    void api
      .gameCharacterAssets(assetCatalogSlug)
      .then(({ assets, framingGroups }) => {
        if (!active) return;
        setCharacterCatalog({ key: catalogKey, slug: assetCatalogSlug, assets, framingGroups });
      })
      .catch((error) => {
        if (!active) return;
        setWarning((current) => nextGeneratorWarning(error, current));
      });
    return () => {
      active = false;
    };
  }, [catalogKey]);

  useEffect(() => {
    let active = true;
    if (characterCatalog?.key !== catalogKey) return;
    void loadArtwork(assetCatalogSlug, subjects, characterAssets)
      .then((resolved) => {
        if (!active) return;
        setCharacterMedia({
          key: characterMediaKey,
          subjects: resolved
        });
        setWarning(undefined);
      })
      .catch((error) => {
        if (active) setWarning((current) => nextGeneratorWarning(error, current));
      });
    return () => {
      active = false;
    };
  }, [catalogKey, characterCatalog, characterMediaKey, loadArtwork]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      const named = identityInputs.flatMap((identity, index) => (identity.name.trim() ? [{ identity, index }] : []));
      if (!named.length) {
        setIdentityMedia([]);
        setResolvedIdentityKey(identityMediaKey);
        setIdentityWarning(undefined);
        return;
      }
      void api
        .identityMedia(
          named.map(({ identity }) => identity),
          context
        )
        .then(({ matches }) => {
          const byIndex = new Map(named.map(({ index }, resultIndex) => [index, matches[resultIndex]]));
          return Promise.all(
            subjects.map(async (subject, index) => {
              const match = byIndex.get(index);
              if (!match) return {};
              const playerPhotoAssetId = subject.playerPhotoAssetId ?? match.playerPhotoAssetId;
              const [playerPhotoUrl, sponsorLogoUrl] = await Promise.all([
                playerPhotoAssetId
                  ? api.playerPhotoAssetUrl(playerPhotoAssetId).catch(() => undefined)
                  : undefined,
                match.sponsorLogoAssetId
                  ? api.sponsorLogoAssetUrl(match.sponsorLogoAssetId).catch(() => undefined)
                  : undefined
              ])
              const playerPhotoFrame = playerPhotoUrl && framePlayerPhoto ? await framePlayerPhoto(playerPhotoUrl) : undefined;
              return { playerPhotoAssetId, playerPhotoUrl, playerPhotoFrame, sponsorLogoUrl }
            })
          );
        })
        .then((resolved) => {
          if (!active) return;
          setIdentityMedia(resolved);
          setResolvedIdentityKey(identityMediaKey);
          setIdentityWarning(undefined);
        })
        .catch((error) => {
          if (!active) return;
          setIdentityWarning((current) => nextGeneratorWarning(error, current));
        });
    }, identityLookupDelayMs);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [identityMediaKey, framePlayerPhoto]);

  useEffect(() => {
    if (resolvedIdentityKey !== identityMediaKey || !currentCharacterMedia) return;
    // Show the new names and images together once both requests have finished.
    setPreview({
      draft,
      contentKey,
      media: currentCharacterMedia.subjects.map((subject, index) => ({
        ...identityMedia[index],
        ...subject
      }))
    });
  }, [draft, identityMediaKey, resolvedIdentityKey, currentCharacterMedia, identityMedia, contentKey]);

  const ready = preview.draft === draft && resolvedIdentityKey === identityMediaKey && Boolean(currentCharacterMedia);

  return {
    previewDraft: preview.draft,
    media: preview.media,
    ready,
    refreshing: !ready && preview.contentKey === contentKey,
    characterAssets,
    framingGroups: characterCatalog?.key === catalogKey ? characterCatalog.framingGroups : undefined,
    availableCharacterNames,
    warning: warning ?? identityWarning
  };
}

async function loadGeneratorArtwork(
  slug: string,
  subjects: readonly GeneratorSubject[],
  assets: readonly GameCharacterAsset[]
): Promise<GeneratorCharacterMedia[]> {
  const characters = subjects.flatMap(playerPortraitCharacters);
  const [portraits, urls] = await Promise.all([
    loadCharacterPortraits(slug, characters, assets, { alignEyes: true }),
    Promise.all(subjects.map((subject) => {
      const assetId = selectedCharacterAssetId(subject, assets);
      return assetId ? api.gameCharacterAssetUrl(slug, assetId) : undefined;
    }))
  ]);
  const byCharacter = new Map(portraits.map((portrait) => [portrait.character, portrait]));
  return subjects.map((subject, index) => ({
    leadAssetId: selectedCharacterAssetId(subject, assets),
    characterUrl: urls[index],
    characterPortraits: playerPortraitCharacters(subject).flatMap((character) => {
      const portrait = byCharacter.get(character);
      return portrait ? [portrait] : [];
    })
  }));
}
