import { mergeSavedPlayerDefaults, useSavedPlayerDefaults } from '../players/useSavedPlayerDefaults';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { matchCharacterName } from '@shared/characterRosters';
import { gameProfiles, type GameId } from '@shared/gameProfiles';
import type { StartggEventStandingsResult } from '@shared/models';
import {
  defaultMediaTransform,
  defaultPlayerMediaPlacement,
  type MediaTransform
} from '@shared/mediaPlacement';
import {
  createTopEightDraft,
  type TopEightDraft,
  type TopEightEntrant,
  type TopEightFraming,
  type TopEightMediaMode,
  type TopEightStyleId
} from '@shared/topEight';
import { generatorCharacterSelection } from './generatorGameContext';
import type { TopEightFramingSnapshot } from './useTopEightFraming';
import {
  clampTopEightMediaTransform,
  isTopEightGroupFramingKey,
  sharesTopEightArtworkFraming,
  type TopEightFramingKeys,
  type TopEightMediaLayer,
  type TopEightMediaPlacement
} from './topEightMediaPlacement';

type PlacementEdits = Partial<Record<TopEightMediaLayer, Record<string, MediaTransform>>>;

export type TopEightDraftController = {
  draft: TopEightDraft;
  framingRevision: number;
  framingSnapshot: RefObject<TopEightFramingSnapshot | undefined>;
  placementsWithFraming(keys?: TopEightFramingKeys[], framing?: TopEightFraming): TopEightMediaPlacement[];
  mediaEdit(index: number, layer: TopEightMediaLayer, key: string): MediaTransform | undefined;
  selectedLayer?: { entrant: number; layer: TopEightMediaLayer };
  setSelectedLayer(value: { entrant: number; layer: TopEightMediaLayer } | undefined): void;
  setGameContext(gameId: GameId | undefined, gameName: string | undefined, assetCatalogSlug?: string): void;
  setStyling(stylingGameId: GameId): void;
  setAssetCatalogSlug(assetCatalogSlug: string): void;
  setStyle(style: TopEightStyleId): void;
  setMediaMode(mediaMode: TopEightMediaMode): void;
  setTournamentName(value: string): void;
  setHeadline(value: string): void;
  setHeadlineColor(value: string): void;
  setLogo(assetId: string | undefined): void;
  setBackground(background: TopEightDraft['background']): void;
  setCustomEventUrl(value: string): void;
  setParticipantCount(value: number | undefined): void;
  setEntrant(index: number, patch: Partial<TopEightEntrant>): void;
  setMediaTransform(index: number, layer: TopEightMediaLayer, transform: MediaTransform, key?: string): void;
  resetMediaTransform(index: number, layer: TopEightMediaLayer, key?: string): void;
  useFinalStandings(result: StartggEventStandingsResult): void;
};

export function useTopEightDraft(initialGameId?: GameId): TopEightDraftController {
  const [draft, setDraft] = useState(() => createTopEightDraft(initialGameId));
  const [standingsRevision, setStandingsRevision] = useState(0);
  useSavedPlayerDefaults(
    draft.entrants,
    draft.assetCatalogSlug,
    (original, saved) => {
      setDraft((current) => ({
        ...current,
        entrants: current.entrants.map((entrant, index) =>
          mergeSavedPlayerDefaults(entrant, original[index], saved[index])
        )
      }));
    },
    String(standingsRevision),
    { useNameOverride: true }
  );
  const [selectedLayer, setSelectedLayer] = useState<{ entrant: number; layer: TopEightMediaLayer }>();
  useEffect(
    () => setSelectedLayer(undefined),
    [draft.gameId, draft.stylingGameId, draft.style, draft.mediaMode, JSON.stringify(draft.entrants.map((player) => player.name))]
  );
  const [framingRevision, setFramingRevision] = useState(0);
  const framingSnapshot = useRef<TopEightFramingSnapshot | undefined>(undefined);
  const [mediaEdits, setMediaEdits] = useState<PlacementEdits[]>(createPlacementEdits);
  const [sharedEdits, setSharedEdits] = useState<TopEightFraming>({});
  const unkeyedFraming = `${draft.style}:${draft.mediaMode}`;
  function resetDraftPlacements() {
    setSharedEdits({});
    setMediaEdits(createPlacementEdits());
    setFramingRevision((revision) => revision + 1);
  }

  function setMediaTransform(index: number, layer: TopEightMediaLayer, transform: MediaTransform, key = unkeyedFraming) {
    if (draft.mediaMode === 'photo' && layer !== 'photo') return;
    if (draft.mediaMode === 'character' && layer === 'photo') return;
    if (isTopEightGroupFramingKey(key) ||
        (key !== unkeyedFraming && sharesTopEightArtworkFraming(draft.style, draft.entrants[index]?.placement))) {
      setSharedEdits((current) => ({ ...current, [key]: clampTopEightMediaTransform(transform) }));
      return;
    }
    setMediaEdits((current) =>
      current.map((placement, placementIndex) =>
        placementIndex === index ? {
          ...placement,
          [layer]: { ...placement[layer], [key]: clampTopEightMediaTransform(transform) }
        } : placement
      )
    );
  }

  function placementsWithFraming(keys: TopEightFramingKeys[] = [], framing: TopEightFraming = {}) {
    return mediaEdits.map((edits, index) => {
      const placement: TopEightMediaPlacement = defaultPlayerMediaPlacement();
      const layerKeys = keys[index] ?? {};
      for (const [layer, key] of Object.entries(layerKeys) as [TopEightMediaLayer, string][]) {
        const saved = sharedEdits[key] ?? framing[key];
        if (saved) placement[layer] = saved;
      }
      for (const layer of Object.keys(edits) as TopEightMediaLayer[]) {
        const edit = edits[layer]?.[layerKeys[layer] ?? unkeyedFraming];
        if (edit) placement[layer] = edit;
      }
      return placement;
    });
  }

  return {
    draft,
    framingRevision,
    framingSnapshot,
    placementsWithFraming,
    mediaEdit: (index, layer, key) => sharedEdits[key] ?? mediaEdits[index]?.[layer]?.[key],
    selectedLayer,
    setSelectedLayer,
    setGameContext(gameId, gameName, assetCatalogSlug) {
      setDraft((current) => ({
        ...current,
        gameId,
        assetCatalogSlug: assetCatalogSlug ?? current.assetCatalogSlug,
        gameName: gameName?.trim() || (gameId ? gameProfiles[gameId].label : current.gameName),
        entrants: current.entrants.map((entrant) => ({
          ...entrant,
          ...generatorCharacterSelection(
            entrant,
            current.assetCatalogSlug,
            assetCatalogSlug ?? current.assetCatalogSlug
          )
        }))
      }));
      resetDraftPlacements();
    },
    setStyling: (stylingGameId) => setDraft((current) => ({ ...current, stylingGameId })),
    setAssetCatalogSlug: (assetCatalogSlug) => setDraft((current) => ({ ...current, assetCatalogSlug })),
    setStyle: (style) => setDraft((current) => ({ ...current, style })),
    setMediaMode: (mediaMode) => setDraft((current) => ({ ...current, mediaMode })),
    setTournamentName: (tournamentName) => setDraft((current) => ({ ...current, tournamentName })),
    setHeadline: (headline) => setDraft((current) => ({ ...current, headline })),
    setHeadlineColor: (headlineColor) => setDraft((current) => ({ ...current, headlineColor })),
    setLogo: (logoAssetId) => setDraft((current) => ({ ...current, logoAssetId })),
    setBackground: (background) => setDraft((current) => ({ ...current, background })),
    setCustomEventUrl: (customEventUrl) => setDraft((current) => ({ ...current, customEventUrl })),
    setParticipantCount: (participantCount) => setDraft((current) => ({ ...current, participantCount })),
    setEntrant(index, patch) {
      setDraft((current) => ({
        ...current,
        entrants: current.entrants.map((entrant, entrantIndex) =>
          entrantIndex === index ? { ...entrant, ...patch } : entrant
        )
      }));
    },
    setMediaTransform,
    resetMediaTransform(index, layer, key) {
      setMediaTransform(index, layer, defaultMediaTransform(), key);
    },
    useFinalStandings(result) {
      setDraft((current) => ({
        ...current,
        tournamentName: result.eventName,
        eventUrl: result.eventUrl,
        participantCount: result.numEntrants,
        entrants: result.standings.map((standing) => {
          const sameEvent = current.eventUrl === result.eventUrl &&
            (Boolean(result.eventUrl) || current.tournamentName === result.eventName);
          const existing = sameEvent && standing.playerId
            ? current.entrants.find((entrant) => entrant.playerId === standing.playerId)
            : undefined;
          const importedCharacter = current.gameId ? matchCharacterName(current.gameId, standing.character) : undefined;
          const characterChanged = Boolean(importedCharacter && importedCharacter !== existing?.character);
          return {
            playerId: standing.playerId ?? undefined,
            localPlayerId: existing?.localPlayerId,
            playerPhotoAssetId: existing?.playerPhotoAssetId,
            portraitAssetId: characterChanged ? undefined : existing?.portraitAssetId,
            placement: standing.placement,
            name: standing.name,
            character: importedCharacter ?? existing?.character,
            characters: importedCharacter ? [importedCharacter] : existing?.characters,
            characterAssetId: characterChanged ? undefined : existing?.characterAssetId,
            sponsor: standing.prefix ?? existing?.sponsor,
            xHandle: standing.xHandle ?? existing?.xHandle,
            country: standing.country ?? existing?.country,
            displayFlag: existing?.displayFlag
          };
        })
      }));
      setStandingsRevision((revision) => revision + 1);
      resetDraftPlacements();
    }
  };
}

function createPlacementEdits(): PlacementEdits[] {
  return Array.from({ length: 8 }, () => ({}));
}
