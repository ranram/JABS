// @vitest-environment happy-dom
import { act, createElement as h } from 'react';
import { MantineProvider } from '@mantine/core';
import { afterEach, expect, it, vi } from 'vitest';
import { gameProfiles } from '@shared/gameProfiles';
import type { LibraryIdentity, LibraryPlayer } from '@shared/playerLibrary';
import type { TopEightFraming } from '@shared/topEight';
import type { MediaTransform } from '@shared/mediaPlacement';
import { mountView } from '../renderer/src/hooks/hookTestHarness';
import { initializeI18n, i18n } from '../renderer/src/i18n';
import { TopEightGenerator } from '../renderer/src/ui/operator/TopEightGenerator';
import { useTopEightDraft } from '../renderer/src/ui/operator/useTopEightDraft';

const transport = vi.hoisted(() => ({
  topEightFraming: vi.fn(async (_game: string): Promise<TopEightFraming> => ({})),
  saveTopEightFraming: vi.fn(async (_game: string, _key: string, _transform: MediaTransform | null) => {}),
  resolvePlayers: vi.fn(async (_players: LibraryIdentity[], _game: string): Promise<unknown[]> => []),
  libraryPlayer: vi.fn<(id: string) => Promise<LibraryPlayer>>(),
  saveLibraryPlayer: vi.fn(async (player: LibraryPlayer) => ({ player, warnings: [] }))
}));
vi.mock('../renderer/src/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('../renderer/src/api')>();
  return {
    ...original,
    api: {
      ...original.api,
      ...transport,
      gameCharacterAssets: async () => ({
        assets: [{ character: 'Ryu', assetId: 'Ryu.png', variants: [{ label: 'Outfit 2', assetId: 'Ryu2.png' }] }]
      }),
      gameCharacterAssetUrl: async (game: string, asset: string) => `data:image/png;base64,${game}-${asset}`,
      identityMedia: async (subjects: unknown[]) => ({ matches: subjects.map(() => ({})) })
    }
  };
});
const profiles = Object.values(gameProfiles);
afterEach(() => vi.useRealTimers());

it('keeps a series link on import and recalls framing for the same artwork in later graphics', async () => {
  await initializeI18n();
  vi.useFakeTimers();
  const saved: TopEightFraming = {};
  transport.topEightFraming.mockImplementation(async () => ({ ...saved }));
  transport.saveTopEightFraming.mockImplementation(async (_game, key, transform) => {
    if (transform) saved[key] = transform;
    else delete saved[key];
  });
  let controller!: ReturnType<typeof useTopEightDraft>;
  const view = await mountView(() => {
    controller = useTopEightDraft();
    return h(
      MantineProvider,
      { env: 'test' },
      h(TopEightGenerator, {
        profiles,
        logos: [],
        countries: [],
        assetCatalogRevision: 0,
        moderationRevision: 0,
        controller
      })
    );
  });
  const borderSwitch = view.container.querySelector<HTMLInputElement>('input[role="switch"]')!;
  const canvas = view.container.querySelector('.top8-canvas')!;
  expect(borderSwitch.checked).toBe(false);
  expect(canvas.hasAttribute('data-top-eight-borders')).toBe(false);
  await act(async () => borderSwitch.click());
  expect(canvas.hasAttribute('data-top-eight-borders')).toBe(true);
  await act(async () => borderSwitch.click());
  expect(canvas.hasAttribute('data-top-eight-borders')).toBe(false);

  const importEvent = async (eventName: string) => {
    await act(async () =>
      controller.useFinalStandings({
        eventName,
        eventUrl: `https://start.gg/tournament/${eventName}/event/singles`,
        finalized: true,
        standings: [1, 2, 3, 4, 5, 5, 7, 7].map((placement, index) => ({
          placement,
          name: `${eventName} player ${index + 1}`,
          character: index === 0 ? 'Ryu' : undefined,
          isFinal: true
        }))
      })
    );
    await act(async () => vi.advanceTimersByTimeAsync(300));
    expect(controller.draft.tournamentName).toBe(eventName);
  };
  const footerLink = () => view.container.querySelector('.top8-canvas-footer .top8-footer-url')?.textContent;
  const loadLink = view.container.querySelector<HTMLInputElement>('input[placeholder="https://start.gg/your-series"]')!;
  async function setCustomLink(value: string) {
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(loadLink, value);
      loadLink.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }
  await setCustomLink('start.gg/MySeries');
  await importEvent('first');
  expect(footerLink()).toBe('https://start.gg/MySeries');
  expect(controller.draft.eventUrl).toBe('https://start.gg/tournament/first/event/singles');

  const featured = () => view.container.querySelector<HTMLImageElement>('.top8-neon-feature .top8-character-art')!;
  await act(async () => featured().dispatchEvent(new KeyboardEvent('keydown', { key: '+', bubbles: true })));
  const adjusted = featured().style.transform;
  expect(adjusted).toContain('scale(1.04)');
  expect(transport.saveTopEightFraming).toHaveBeenCalledWith(
    'street-fighter-6',
    expect.any(String),
    expect.objectContaining({ scale: 1.04 })
  );
  await importEvent('second');
  expect(featured().style.transform).toBe(adjusted);
  expect(footerLink()).toBe('https://start.gg/MySeries');
  await setCustomLink('');
  expect(footerLink()).toBe('https://start.gg/tournament/second/event/singles');

  await act(async () => controller.setEntrant(0, { characterAssetId: 'Ryu2.png' }));
  expect(featured().style.transform).toContain('scale(1)');
  await act(async () => controller.setEntrant(0, { characterAssetId: undefined }));
  expect(featured().style.transform).toBe(adjusted);
  await act(async () => controller.setSelectedLayer({ entrant: 0, layer: 'character' }));
  const reset = [...view.container.querySelectorAll('button')].find(
    (button) => button.textContent === i18n.t('operator:topEight.resetSavedFraming')
  )!;
  await act(async () => reset.click());
  await importEvent('third');
  expect(featured().style.transform).toContain('scale(1)');
  const vertical = view.container.querySelector<HTMLInputElement>('input[value="vertical"]')!;
  await act(async () => vertical.click());
  await act(async () => vi.advanceTimersByTimeAsync(300));
  expect(controller.draft.style).toBe('vertical');
  expect([...view.container.querySelectorAll('.top8-vertical-grid > .top8-card')].map(
    (card) => card.querySelector('.top8-name-row')?.textContent
  )).toEqual(Array.from({ length: 8 }, (_, index) => `third player ${index + 1}`));
  expect(footerLink()).toBe('https://start.gg/tournament/third/event/singles');
  await act(async () => controller.setEntrant(1, { character: 'Ryu', characters: ['Ryu'], characterAssetId: 'Ryu.png' }));
  await act(async () => vi.advanceTimersByTimeAsync(300));
  const verticalArt = () => [...view.container.querySelectorAll<HTMLImageElement>('.top8-vertical-grid .top8-character-art')];
  expect(verticalArt()).toHaveLength(2);
  await act(async () => verticalArt()[0].dispatchEvent(new KeyboardEvent('keydown', { key: '+', bubbles: true })));
  const sharedFraming = verticalArt()[0].style.transform;
  expect(sharedFraming).toContain('scale(1.04)');
  expect(verticalArt()[1].style.transform).toBe(sharedFraming);
  await act(async () => controller.setMediaMode('combined'));
  expect(verticalArt()[0].style.transform).toContain('scale(1)');
  await act(async () => controller.setMediaMode('character'));
  expect(verticalArt()[1].style.transform).toBe(sharedFraming);

  const photoMove = { x: 0, y: 0.25, scale: 1.2, flipped: false };
  await act(async () => controller.setMediaMode('combined'));
  await act(async () => controller.setMediaTransform(0, 'photo', photoMove));
  await act(async () => controller.setMediaMode('photo'));
  expect(controller.placementsWithFraming()[0].photo).toEqual({ x: 0, y: 0, scale: 1, flipped: false });
  await act(async () => controller.setMediaMode('combined'));
  expect(controller.placementsWithFraming()[0].photo).toEqual(photoMove);
}, 15_000);

it('saves selected defaults to the linked player and recalls them in a later Top 8', async () => {
  await initializeI18n();
  const localId = '1'.repeat(32);
  const updatedAt = '2026-10-01T00:00:00Z';
  let record: LibraryPlayer = {
    localId, playerId: '12',
    imported: {
      name: 'Tournament Tag', prefix: null, xHandle: null, pronouns: null, country: null, state: null, profileSlug: null
    },
    overrides: { xHandle: 'savedHandle' },
    aliases: ['Older Tag'],
    games: [{ gameKey: 'tekken-8', characters: ['King'], characterAssetId: null, portraitAssetId: null }],
    updatedAt, seenAt: updatedAt
  };
  transport.libraryPlayer.mockImplementation(async () => record);
  transport.saveLibraryPlayer.mockImplementation(async (player) => {
    record = player;
    return { player, warnings: [] };
  });
  transport.resolvePlayers.mockImplementation(async (identities, gameKey) => identities.map(({ playerId }) => {
    if (playerId !== record.playerId) return null;
    const game = record.games.find((item) => item.gameKey === gameKey);
    return {
      localPlayerId: record.localId, playerId,
      name: record.overrides.name || record.imported.name, overriddenFields: Object.keys(record.overrides),
      prefix: null, sponsor: null, xHandle: record.overrides.xHandle, pronouns: null, country: null, state: null,
      displayFlag: null, playerPhotoAssetId: null,
      characters: game?.characters, character: game?.characters[0], characterAssetId: game?.characterAssetId
    };
  }));
  let controller!: ReturnType<typeof useTopEightDraft>;
  const view = await mountView(() => {
    controller = useTopEightDraft('street-fighter-6');
    return h(MantineProvider, { env: 'test' }, h(TopEightGenerator, {
      profiles, logos: [], countries: [], assetCatalogRevision: 0, moderationRevision: 0, controller
    }));
  });
  const importEvent = (eventName: string) => controller.useFinalStandings({
    eventName,
    eventUrl: `https://start.gg/tournament/${eventName}/event/singles`,
    finalized: true,
    standings: [1, 2, 3, 4, 5, 5, 7, 7].map((placement, index) => ({
      placement,
      name: index < 2 ? 'Tournament Tag' : `Player ${index}`,
      playerId: index === 0 ? '12' : index === 1 ? '13' : undefined,
      isFinal: true
    }))
  });
  await act(async () => importEvent('first'));
  await act(async () => controller.setEntrant(0, {
    character: 'Ryu', characters: ['Ryu', 'Ken'], characterAssetId: 'Ryu2.png', xHandle: 'graphicOnly'
  }));

  const saveLabel = i18n.t('operator:players.saveDefaults');
  const save = [...view.container.querySelectorAll('button')].find((item) => item.textContent === saveLabel)!;
  expect(transport.saveLibraryPlayer).not.toHaveBeenCalled();
  await act(async () => save.click());
  const dialog = document.querySelector('[role="dialog"]')!;
  const preferredName = [...dialog.querySelectorAll('label')].find(
    (label) => label.textContent === i18n.t('operator:players.saveNameDefault')
  )!;
  await act(async () => document.getElementById(preferredName.htmlFor)!.click());
  const name = dialog.querySelector<HTMLInputElement>('input:not([type="checkbox"])')!;
  expect(name).toBeTruthy();
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(name, 'Preferred Tag');
    name.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const submit = [...dialog.querySelectorAll('button')].find((item) => item.textContent === saveLabel)!;
  await act(async () => submit.click());
  expect(transport.saveLibraryPlayer).toHaveBeenCalledOnce();
  expect(record).toMatchObject({
    localId, playerId: '12', aliases: ['Older Tag'],
    overrides: { name: 'Preferred Tag', xHandle: 'savedHandle' },
    games: [
      { gameKey: 'tekken-8', characters: ['King'] },
      { gameKey: 'street-fighter-6', characters: ['Ryu'], characterAssetId: 'Ryu2.png' }
    ]
  });
  expect(controller.draft.entrants[0].xHandle).toBe('graphicOnly');
  expect(controller.draft.entrants[0].characters).toEqual(['Ryu', 'Ken']);
  await act(async () => importEvent('later'));
  expect(controller.draft.entrants[0]).toMatchObject({
    name: 'Preferred Tag', characters: ['Ryu'], characterAssetId: 'Ryu2.png', xHandle: 'savedHandle'
  });
  expect(controller.draft.entrants[1].name).toBe('Tournament Tag');
  await view.unmount();
  transport.resolvePlayers.mockResolvedValue([]);
});
