// @vitest-environment happy-dom
import { act, createElement as h } from 'react';
import { expect, it, vi } from 'vitest';
import {
  matchupCharacterKey,
  topEightMatchupsStateSchema,
  updateMatchupCharacterFraming
} from '@shared/topEightMatchups';
import { api } from '../renderer/src/api';
import { mountView } from '../renderer/src/hooks/hookTestHarness';
import { initializeI18n } from '../renderer/src/i18n';
import { topEightMatchupsPhotoEntrances } from '../renderer/src/ui/topEightMatchupsEntrance';
import { TopEightMatchupsPresentation } from '../renderer/src/ui/TopEightMatchupsOverlay';

vi.mock('../renderer/src/hooks/useBroadcastLogo', () => ({ useBroadcastLogo: () => undefined }));
vi.mock('../renderer/src/api', () => ({
  api: {
    identityMedia: vi.fn(async () => ({ matches: [] })),
    resolvePlayers: vi.fn(async () => [{ playerPhotoAssetId: 'winner.png' }, { playerPhotoAssetId: 'runner-up.png' }]),
    playerPhotoAssetUrl: vi.fn(async (id: string) => `data:image/png;base64,${id}`),
    gameCharacterAssets: vi.fn(async () => ({ assets: [{ character: 'Ryu', assetId: 'Ryu.png', variants: [] }] }))
  }
}));
vi.mock('../renderer/src/characterPortraits', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../renderer/src/characterPortraits')>()),
  loadMatchupPortrait: vi.fn(async () => ({ url: 'data:image/png;base64,Ryu.png' }))
}));

it('uses saved player photos and applies preview drag placement to the OBS artwork', async () => {
  await initializeI18n();
  let state = topEightMatchupsStateSchema.parse({
    stylingGameId: 'street-fighter-6',
    assetCatalogSlug: 'street-fighter-6',
    tournamentName: 'Finals',
    showTournamentLogo: false,
    photoPosition: 'right',
    updatedAt: '2026-12-09T01:00:00Z',
    matchups: Array.from({ length: 4 }, (_, index) => ({
      bracket: index < 2 ? 'winners' : 'losers',
      players:
        index === 0
          ? [
              { name: 'Winner', playerId: '123', character: 'Ryu' },
              { name: 'Runner-up', playerId: '456', character: 'Ryu' }
            ]
          : [{ name: 'One' }, { name: 'Two' }]
    }))
  });
  let preview = true;
  const key = matchupCharacterKey(state.assetCatalogSlug, state.matchups[0].players[0])!;
  const view = await mountView(() =>
    h(TopEightMatchupsPresentation, {
      state,
      preview,
      onCharacterPlacementChange: (index, placement) => {
        expect(index).toBe(0);
        state = updateMatchupCharacterFraming(state, key, placement);
      }
    })
  );
  expect(api.identityMedia).not.toHaveBeenCalled();
  expect(view.container.querySelector('.top8-matchup-photo')).toBeNull();
  state.showPlayerPhotos = true;
  await view.rerender();
  const photo = view.container.querySelector('.top8-matchup-photo')!;
  expect(photo.getAttribute('src')).toBe('data:image/png;base64,winner.png');
  expect(photo.getAttribute('data-entrance')).toBe('matchup-photo-0');
  for (const [position, from] of [
    ['left', 'right'],
    ['center', 'bottom'],
    ['right', 'left']
  ] as const) {
    const cues = topEightMatchupsPhotoEntrances[position];
    const portrait = cues.find(({ target }) => target === 'portrait-0')!;
    const photoCue = cues.find(({ target }) => target === 'matchup-photo-0')!;
    expect(photoCue).toMatchObject({
      from,
      boundary: 'parent',
      delay: portrait.delay,
      movementDuration: portrait.movementDuration
    });
    expect(photoCue.silhouette).toBeUndefined();
  }
  const photoWindows = () => [...view.container.querySelectorAll('.top8-matchup-photo-window')];
  expect(photoWindows().map((window) => window.getAttribute('data-position'))).toEqual(['right', 'right']);
  state.photoPosition = 'left';
  await view.rerender();
  expect(photoWindows().map((window) => window.getAttribute('data-position'))).toEqual(['left', 'left']);

  const artwork = view.container.querySelector<HTMLImageElement>('.top8-matchup-character')!;
  const frame = artwork.parentElement!;
  vi.spyOn(frame, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 100));
  vi.spyOn(artwork, 'setPointerCapture').mockImplementation(() => {});
  const drag = (type: string, clientX: number, clientY: number) =>
    artwork.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX, clientY, bubbles: true }));
  await act(async () => drag('pointerdown', 20, 20));
  await act(async () => drag('pointermove', 60, 30));
  await act(async () => drag('pointerup', 60, 30));
  expect(state.characterFraming[key]).toMatchObject({ x: 0.2, y: 0.1 });

  preview = false;
  await view.rerender();
  const artworkElements = () => [...view.container.querySelectorAll<HTMLImageElement>('.top8-matchup-character')];
  expect(artworkElements().map((artwork) => artwork.style.transform)).toEqual([
    'translate(20cqw, 10cqh) scale(1)',
    'translate(20cqw, 10cqh) scale(1)'
  ]);
  expect(artworkElements().every((artwork) => !artwork.classList.contains('keyboard-adjustable-media'))).toBe(true);
  state = updateMatchupCharacterFraming(state, key, undefined);
  await view.rerender();
  expect(artworkElements().every((artwork) => artwork.style.transform === 'translate(0cqw, 0cqh) scale(1)')).toBe(true);
  expect(api.identityMedia).toHaveBeenCalledTimes(1);

  const catalog = {
    assets: [{ character: 'Ryu', assetId: 'Ryu.png', variants: [{ label: '2', assetId: 'Ryu-2.png' }] }],
    framingGroups: [{ number: 4, anchor: 'Ryu.png', members: ['Ryu-2.png'], useSharedForAdjusted: false }]
  };
  vi.mocked(api.gameCharacterAssets).mockResolvedValue(catalog);
  const [anchor, variant] = state.matchups[0].players;
  variant.characterAssetId = 'Ryu-2.png';
  const shared = matchupCharacterKey(state.assetCatalogSlug, anchor, catalog)!;
  expect(shared).not.toBe(key);
  state = updateMatchupCharacterFraming(state, shared, { x: 0.3, y: 0, scale: 1, flipped: false });
  await view.rerender();
  expect(artworkElements().map((image) => image.style.transform)).toEqual([
    'translate(30cqw, 0cqh) scale(1)',
    'translate(30cqw, 0cqh) scale(1)'
  ]);
  expect(matchupCharacterKey(state.assetCatalogSlug, variant, catalog)).toBe(shared);
  await view.unmount();
});
