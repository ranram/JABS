// @vitest-environment happy-dom
import { notifications } from '@mantine/notifications';
import * as native from '../../nativeCommand';
import { photoTransport, photo } from './scoreboardPhotoTestHarness';
import { act, createElement as h } from 'react';
import { MantineProvider } from '@mantine/core';
import { expect, it, vi } from 'vitest';
import { createTestOverlayState, createTestCustomScoreboard } from '@shared/testFixtures';
import type { LibraryPlayer } from '@shared/playerLibrary';
import type { SelectedSetState } from '@shared/models';
import {
  scoreboardPhotoLayout,
  scoreboardPhotoPlacement,
  scoreboardPhotoSettingsSchema,
  scoreboardPhotoSchema,
  type ScoreboardPhoto
} from '@shared/scoreboardPhotos';
import { customScoreboardRegionIds } from '@shared/customScoreboards';
import { deferred, mountView } from '../../hooks/hookTestHarness';
import { invalidateCatalogConsumers } from '../../hooks/useCatalogRevision';
import { ScoreboardPlayerPhotos } from './ScoreboardPlayerPhotos';
import { CustomScoreboardCanvas } from '../CustomScoreboardCanvas';
import { PlayerHeadshotEditor } from '../players/PlayerHeadshotEditor';
import { PlayerPhotoFraming, PlayerPhotoFramingControls } from '../players/PlayerPhotoFraming';
import { ScoreboardPhotoControls } from './ScoreboardPhotoControls';

const transport = photoTransport();
it('does no photo work while disabled and uses placeholders for missing or failed photos when enabled', async () => {
  const selectedSet = createTestOverlayState('2xko').selectedSet;
  selectedSet.broadcast = {
    infoBarEnabled: false,
    ...selectedSet.broadcast,
    logoEnabled: false,
    logoAssetId: 'event.png'
  };
  const logoUrl = 'data:image/png;base64,wide-event-logo';
  expect(scoreboardPhotoSettingsSchema.parse({ enabled: true, updatedAt: '1' })).toMatchObject({
    logoBackdrop: false,
    sponsorBackdrop: false,
    cameraWindows: false,
    showCharacterNames: false
  });
  expect(
    scoreboardPhotoSettingsSchema.safeParse({
      enabled: true,
      logoBackdrop: true,
      sponsorBackdrop: true,
      updatedAt: '1'
    }).success
  ).toBe(false);
  const pending = deferred<{ photos: Array<ScoreboardPhoto | null> }>();
  transport.resolve.mockReturnValue(pending.promise);
  const view = await mountView(() => h(ScoreboardPlayerPhotos, { selectedSet, logoUrl }));
  expect(transport.resolve).not.toHaveBeenCalled();
  expect(transport.identity).not.toHaveBeenCalled();
  expect(view.container.querySelector('svg')).toBeNull();
  transport.enabled = true;
  await view.rerender();
  expect(view.container.querySelectorAll('[data-placeholder=true]')).toHaveLength(2);
  await act(async () => pending.resolve({ photos: [photo('one'), photo('broken')] }));
  expect(view.container.querySelectorAll('[data-placeholder=true]')).toHaveLength(1);
  const left = view.container.querySelector('[data-scoreboard-photo-side=left]')!;
  expect(left.querySelector('image')?.getAttribute('href')).toContain('one.png');
  expect(view.container.querySelector('[data-scoreboard-photo-logo]')).toBeNull();
  await act(async () => left.querySelector('image')!.dispatchEvent(new Event('error')));
  expect(view.container.querySelectorAll('[data-placeholder=true]')).toHaveLength(2);
  const controls = await mountView(() =>
    h(MantineProvider, { env: 'test' }, h(ScoreboardPhotoControls, { selectedSet }))
  );
  const libraryLink = controls.container.querySelector('.mantine-Checkbox-description button');
  expect(libraryLink?.textContent).toBe('Players');
  const logoSwitch = () =>
    [...controls.container.querySelectorAll<HTMLInputElement>('input')].find((input) =>
      input.closest('.mantine-Checkbox-root')?.textContent?.includes('Tournament logo behind players')
    )!;
  expect(logoSwitch().checked).toBe(false);
  await act(async () => logoSwitch().click());
  expect(transport.save).toHaveBeenCalledWith({
    enabled: true,
    framing: 'contained',
    logoBackdrop: true,
    sponsorBackdrop: false,
    cameraWindows: false,
    showCharacterNames: false,
    updatedAt: '1'
  });
  await view.rerender();
  const logos = [...view.container.querySelectorAll('[data-scoreboard-photo-logo]')];
  expect(logos).toHaveLength(2);
  for (const logo of logos) expect(logo.getAttribute('href')).toBe(logoUrl);
  expect(transport.resolve).toHaveBeenCalledTimes(1);
  const cameraSwitch = () =>
    [...controls.container.querySelectorAll<HTMLInputElement>('input')].find((input) =>
      input.closest('.mantine-Checkbox-root')?.textContent?.includes('Use camera windows')
    )!;
  await act(async () => cameraSwitch().click());
  await controls.rerender();
  await view.rerender();
  expect(view.container.querySelectorAll('.scoreboard-camera-windows path')).toHaveLength(2);
  expect(view.container.querySelector('image, [data-scoreboard-photo-background]')).toBeNull();
  vi.stubGlobal('__TAURI_INTERNALS__', {});
  const filename = 'JABS-2xko-player-photo-cameras (1).png';
  const saveMask = vi.spyOn(native, 'invokeNative').mockResolvedValue(filename);
  const notice = vi.spyOn(notifications, 'show').mockReturnValue('camera');
  for (const [label, side] of [['Both players', 'both'], ['Player 1', 'left'], ['Player 2', 'right']] as const) {
    const download = [...controls.container.querySelectorAll('button')].find((button) => button.textContent === label)!;
    await act(async () => download.click());
    expect(saveMask).toHaveBeenLastCalledWith('save_camera_mask', { maskId: '2xko-player-photo', side });
    expect(notice).toHaveBeenLastCalledWith(expect.objectContaining({ message: expect.stringContaining(filename) }));
  }
  vi.unstubAllGlobals();
  await act(async () => cameraSwitch().click());
  await controls.rerender();
  await view.rerender();
  expect(view.container.querySelectorAll('[data-scoreboard-photo-logo]')).toHaveLength(2);
  const sponsorSwitch = () =>
    [...controls.container.querySelectorAll<HTMLInputElement>('input')].find((input) =>
      input.closest('.mantine-Checkbox-root')?.textContent?.includes('Sponsor logos behind players')
    )!;
  await act(async () => sponsorSwitch().click());
  expect(transport.save).toHaveBeenLastCalledWith({
    enabled: true,
    framing: 'contained',
    logoBackdrop: false,
    sponsorBackdrop: true,
    cameraWindows: false,
    showCharacterNames: false,
    updatedAt: '2'
  });
  await controls.rerender();
  expect(logoSwitch().checked).toBe(false);
  expect(sponsorSwitch().checked).toBe(true);
  await act(async () => logoSwitch().click());
  expect(transport.save).toHaveBeenLastCalledWith({
    enabled: true,
    framing: 'contained',
    logoBackdrop: true,
    sponsorBackdrop: false,
    cameraWindows: false,
    showCharacterNames: false,
    updatedAt: '2'
  });
  await controls.rerender();
  expect(sponsorSwitch().checked).toBe(false);
  await view.rerender(() => h(ScoreboardPlayerPhotos, { selectedSet }));
  expect(view.container.querySelector('[data-scoreboard-photo-logo]')).toBeNull();
  await act(async () => logoSwitch().click());
  expect(transport.save).toHaveBeenLastCalledWith({
    enabled: true,
    framing: 'contained',
    logoBackdrop: false,
    sponsorBackdrop: false,
    cameraWindows: false,
    showCharacterNames: false,
    updatedAt: '2'
  });
  selectedSet.broadcast = { ...selectedSet.broadcast!, logoAssetId: undefined };
  await controls.rerender();
  expect(logoSwitch().disabled).toBe(true);
  expect(controls.container.textContent).toContain('Choose a tournament logo under Logo.');
  await controls.rerender(() =>
    h(MantineProvider, { env: 'test' }, h(ScoreboardPhotoControls, { selectedSet, isExhibition: true }))
  );
  expect(controls.container.textContent).toContain('Exhibition logo behind players');
  expect(controls.container.textContent).toContain('Choose an exhibition logo under Exhibition logo.');
  transport.enabled = false;
  transport.framing = 'contained';
  await view.rerender();
  expect(view.container.querySelector('svg')).toBeNull();
  transport.enabled = true;
  const calls = transport.resolve.mock.calls.length;
  const smash = {
    ...createTestOverlayState('super-smash-bros-ultimate').selectedSet,
    stylingGameId: 'street-fighter-6' as const
  };
  await view.rerender(() => h(ScoreboardPlayerPhotos, { selectedSet: smash, logoUrl }));
  expect(scoreboardPhotoLayout(smash)).toBeUndefined();
  expect(view.container.querySelector('svg')).toBeNull();
  expect(transport.resolve).toHaveBeenCalledTimes(calls);
});
it('keeps identities through swaps and late loads without reloading media for scores, styling, or game geometry', async () => {
  transport.enabled = true;
  transport.resolve.mockResolvedValue({ photos: [photo('one'), photo('two')] });
  let selectedSet = createTestOverlayState().selectedSet;
  const view = await mountView(() => h(ScoreboardPlayerPhotos, { selectedSet }));
  expect(transport.resolve).toHaveBeenCalledTimes(1);
  const originalPath = view.container.querySelector('mask path')!.getAttribute('d');
  const originalColors = [...view.container.querySelectorAll('linearGradient stop')].map((stop) =>
    stop.getAttribute('stop-color')
  );
  selectedSet = { ...selectedSet, stylingGameId: 'tekken-8', playerOne: { ...selectedSet.playerOne, score: 1 } };
  await view.rerender();
  expect(transport.resolve).toHaveBeenCalledTimes(1);
  expect(view.container.querySelector('mask path')!.getAttribute('d')).toBe(originalPath);
  expect(view.container.querySelector('[stroke], [stroke-width], [stop-opacity]')).toBeNull();
  const styledColors = [...view.container.querySelectorAll('linearGradient stop')].map((stop) =>
    stop.getAttribute('stop-color')
  );
  expect(styledColors).not.toEqual(originalColors);
  expect(styledColors.slice(0, 2)).not.toEqual(styledColors.slice(2));
  expect(styledColors[0]).toContain('--appearance-primary');
  expect(styledColors[2]).toContain('--appearance-secondary');
  expect(styledColors[1]).toContain('#30d5ff');
  const pending = deferred<{ photos: Array<ScoreboardPhoto | null> }>();
  transport.resolve
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValue({ photos: [photo('new-one'), photo('new-two')] });
  selectedSet = { ...selectedSet, playerOne: selectedSet.playerTwo, playerTwo: selectedSet.playerOne };
  await view.rerender();
  expect(view.container.querySelectorAll('[data-placeholder=true]')).toHaveLength(0);
  expect(view.container.querySelector('[data-scoreboard-photo-side=left] image')?.getAttribute('href')).toContain(
    'two.png'
  );
  expect(view.container.querySelector('[data-scoreboard-photo-side=right] image')?.getAttribute('href')).toContain(
    'one.png'
  );
  selectedSet = { ...selectedSet, playerOne: { ...selectedSet.playerOne, name: 'Next match' } };
  await view.rerender();
  await act(async () => pending.resolve({ photos: [photo('stale-one'), photo('stale-two')] }));
  expect(view.container.querySelector('image')?.getAttribute('href')).toContain('new-one.png');
  expect(view.container.innerHTML).not.toContain('stale-one.png');
  const calls = transport.resolve.mock.calls.length;
  selectedSet = {
    ...selectedSet,
    gameId: 'ultimate-marvel-vs-capcom-3',
    assetCatalogSlug: 'ultimate-marvel-vs-capcom-3'
  };
  await view.rerender();
  expect(transport.resolve).toHaveBeenCalledTimes(calls);
  expect(scoreboardPhotoLayout(selectedSet)?.maskId).toBe('ultimate-marvel-vs-capcom-3-side-photo');
  const refresh = deferred<{ photos: Array<ScoreboardPhoto | null> }>();
  const decoded = deferred<void>();
  vi.stubGlobal(
    'Image',
    class {
      src = '';
      naturalWidth = 600;
      naturalHeight = 900;
      async decode() {
        if (this.src.includes('refreshed')) await decoded.promise;
        if (this.src.includes('broken')) throw new Error('Bad image');
      }
    }
  );
  transport.resolve.mockReturnValueOnce(refresh.promise);
  const leftPhoto = () => view.container.querySelector('[data-scoreboard-photo-side=left] image')?.getAttribute('href');
  await act(async () => invalidateCatalogConsumers());
  expect(transport.resolve).toHaveBeenCalledTimes(calls + 1);
  expect(view.container.querySelectorAll('[data-placeholder=true]')).toHaveLength(0);
  expect(leftPhoto()).toContain('new-one.png');
  await act(async () => refresh.resolve({ photos: [photo('refreshed'), photo('new-two')] }));
  expect(leftPhoto()).toContain('new-one.png');
  expect(view.container.querySelectorAll('[data-placeholder=true]')).toHaveLength(0);
  await act(async () => decoded.resolve());
  expect(leftPhoto()).toContain('refreshed.png');
  transport.resolve.mockRejectedValueOnce(new Error('Connection interrupted'));
  await act(async () => invalidateCatalogConsumers());
  expect(leftPhoto()).toContain('refreshed.png');
  transport.resolve.mockResolvedValueOnce({ photos: [photo('broken'), photo('new-two')] });
  await act(async () => invalidateCatalogConsumers());
  expect(leftPhoto()).toContain('refreshed.png');
  transport.resolve.mockResolvedValueOnce({ photos: [null, photo('new-two')] });
  await act(async () => invalidateCatalogConsumers());
  expect(view.container.querySelectorAll('[data-placeholder=true]')).toHaveLength(1);
  expect(leftPhoto()).not.toContain('refreshed.png');
  const next = deferred<{ photos: Array<ScoreboardPhoto | null> }>();
  transport.resolve.mockReturnValueOnce(next.promise);
  selectedSet = { ...selectedSet, playerTwo: { ...selectedSet.playerTwo, name: 'New player without a photo' } };
  await view.rerender();
  expect(view.container.querySelectorAll('[data-placeholder=true]')).toHaveLength(2);
  expect(view.container.innerHTML).not.toContain('new-two.png');
  await act(async () => next.resolve({ photos: [null, null] }));
  selectedSet = { ...selectedSet, assetCatalogSlug: 'unsupported-game' };
  await view.rerender();
  expect(view.container.querySelector('svg')).toBeNull();
});
it('uses selected-game geometry in custom scoreboards without exposing photo regions to drag or keyboard editing', async () => {
  transport.enabled = true;
  transport.logoBackdrop = true;
  const scoreboard = createTestCustomScoreboard({ id: 'custom' });
  Object.assign(scoreboard.visibility, { flags: false, round: false, bottomRails: false });
  const selectedSet: SelectedSetState = {
    ...createTestOverlayState('2xko').selectedSet,
    stylingGameId: 'street-fighter-6'
  };
  const move = vi.fn();
  const view = await mountView(() =>
    h(CustomScoreboardCanvas, {
      scoreboard,
      frameUrl: 'frame.png',
      logoUrl: 'data:image/png;base64,custom-event-logo',
      selectedSet,
      editingRegion: 'playerOneName',
      onMoveRegion: move
    })
  );
  const photos = view.container.querySelector('.scoreboard-player-photos')!;
  expect(photos.querySelectorAll('[data-scoreboard-photo-side]')).toHaveLength(2);
  expect(photos.querySelectorAll('[data-scoreboard-photo-logo]')).toHaveLength(2);
  expect(photos.querySelector('path')?.getAttribute('d')).toBe(scoreboardPhotoLayout(selectedSet)!.sides.left.path);
  expect(photos.querySelector('[tabindex]')).toBeNull();
  expect(photos.querySelector('.custom-scoreboard-region')).toBeNull();
  expect(customScoreboardRegionIds.some((id) => /photo/i.test(id))).toBe(false);
  await act(async () => photos.dispatchEvent(new Event('pointerdown', { bubbles: true })));
  expect(move).not.toHaveBeenCalled();
  transport.logoBackdrop = false;
  transport.sponsorBackdrop = true;
  selectedSet.playerOne.prefix = 'Team One';
  selectedSet.playerTwo.prefix = 'Team Two';
  await view.rerender();
  expect(transport.identity).toHaveBeenLastCalledWith([
    { name: selectedSet.playerOne.name, prefix: 'Team One' },
    { name: selectedSet.playerTwo.name, prefix: 'Team Two' }
  ]);
  const logoFor = (side: string) =>
    view.container.querySelector(`[data-scoreboard-photo-side=${side}] [data-scoreboard-photo-logo]`);
  expect(logoFor('left')?.getAttribute('href')).toContain('one-square-logo.png');
  expect(logoFor('right')?.getAttribute('href')).toContain('two-wide-logo.png');
  const layout = scoreboardPhotoLayout(selectedSet)!;
  const [, , leftWidth, leftHeight] = layout.sides.left.bounds;
  const [, , rightWidth, rightHeight] = layout.sides.right.bounds;
  expect(logoFor('left')?.getAttribute('transform')).toBeNull();
  expect(Number(logoFor('left')?.getAttribute('width'))).toBeGreaterThanOrEqual(leftWidth);
  expect(Number(logoFor('left')?.getAttribute('height'))).toBeGreaterThanOrEqual(leftHeight);
  expect(Number(logoFor('right')?.getAttribute('width'))).toBeCloseTo(Math.hypot(rightWidth, rightHeight) * 0.9);
  const rightAngle = Number(
    logoFor('right')
      ?.getAttribute('transform')
      ?.match(/^rotate\(([-\d.]+)/)?.[1]
  );
  expect(rightAngle).toBeLessThan(0);
  expect(Math.tan((-rightAngle * Math.PI) / 180)).toBeCloseTo(rightHeight / rightWidth);
  for (const side of ['left', 'right']) {
    expect(logoFor(side)?.getAttribute('opacity')).toBe('0.14');
    expect(logoFor(side)?.closest('g[mask]')?.getAttribute('mask')).toMatch(/^url\(#.+-photo\)$/);
  }
  const reads = transport.identity.mock.calls.length;
  selectedSet.playerOne.score = 1;
  selectedSet.stylingGameId = 'guilty-gear-strive';
  await view.rerender();
  expect(transport.identity).toHaveBeenCalledTimes(reads);
  await act(async () => invalidateCatalogConsumers());
  expect(transport.identity).toHaveBeenCalledTimes(reads + 1);
  transport.identity.mockResolvedValueOnce({ matches: [{}, { sponsorLogoAssetId: 'two-wide-logo.png' }] });
  selectedSet.playerOne.prefix = 'No matching logo';
  await view.rerender();
  expect(logoFor('left')).toBeNull();
  expect(logoFor('right')?.getAttribute('href')).toContain('two-wide-logo.png');
  const late = deferred<{ matches: Array<{ sponsorLogoAssetId: string }> }>();
  transport.identity.mockReturnValueOnce(late.promise);
  selectedSet.playerOne.prefix = 'Changed team';
  await view.rerender();
  transport.sponsorBackdrop = false;
  transport.logoBackdrop = true;
  await view.rerender();
  await act(async () => late.resolve({ matches: [{ sponsorLogoAssetId: 'stale.png' }] }));
  expect(logoFor('left')?.getAttribute('href')).toBe('data:image/png;base64,custom-event-logo');
  expect(logoFor('right')?.getAttribute('href')).toBe('data:image/png;base64,custom-event-logo');
  await view.rerender(() =>
    h(CustomScoreboardCanvas, {
      scoreboard,
      frameUrl: 'frame.png',
      logoUrl: 'data:image/png;base64,custom-event-logo',
      selectedSet: {
        ...selectedSet,
        gameId: 'super-smash-bros-ultimate',
        assetCatalogSlug: 'super-smash-bros-ultimate'
      }
    })
  );
  expect(view.container.querySelector('.scoreboard-player-photos')).toBeNull();
});
it('saves independent photo adjustments by game, side and mode', async () => {
  transport.resolve.mockResolvedValue({ photos: [{ ...photo('one'), fingerprint: 'abcdef1234567890' }] });
  let current: LibraryPlayer = {
    localId: '1'.repeat(32),
    playerId: null,
    imported: {
      name: 'One',
      prefix: null,
      xHandle: null,
      pronouns: null,
      country: null,
      state: null,
      profileSlug: null
    },
    overrides: {},
    aliases: [],
    games: [],
    updatedAt: '',
    seenAt: '',
    scoreboardPhoto: { ...photo('one'), crop: { x: 0.2, y: 0.4, zoom: 2 } }
  };
  const changed = vi.fn((next: ScoreboardPhoto | null) => {
    current = { ...current, scoreboardPhoto: next };
  });
  let gameKey = '2xko';
  const view = await mountView(() =>
    h(
      MantineProvider,
      {},
      h(PlayerPhotoFraming, {
        children: h(
          'div',
          {},
          h(PlayerPhotoFramingControls),
          h(PlayerHeadshotEditor, {
            player: current,
            gameKey,
            selectedSet: createTestOverlayState('2xko').selectedSet,
            onChange: changed
          })
        )
      })
    )
  );
  expect(view.container.textContent).toContain('This image changed.');
  expect(changed).not.toHaveBeenCalled();
  expect(view.container.querySelector('[role=combobox]')).toBeNull();
  const button = [...view.container.querySelectorAll('button')].find(
    (button) => button.textContent === 'Use current image'
  )!;
  await act(async () => button.click());
  expect(current.scoreboardPhoto!.fingerprint).toBe('abcdef1234567890');
  expect(current.scoreboardPhoto!.autoFrame).toBe(true);
  await view.rerender();
  expect(view.container.textContent).not.toContain('This image changed.');
  const reset = [...view.container.querySelectorAll('button')].find(
    (button) => button.textContent === 'Reset framing'
  )!;
  await act(async () => reset.click());
  expect(current.scoreboardPhoto!.autoFrame).toBe(true);
  expect(scoreboardPhotoPlacement(current.scoreboardPhoto!, '2xko', 'left')).toEqual({
    x: 0,
    y: 0,
    scale: 1,
    flipped: false
  });
  await view.rerender();
  expect(view.container.querySelectorAll('.headshot-framing-preview')).toHaveLength(1);
  expect(view.container.querySelector('[role=slider]')).toBeNull();
  const editable = () => view.container.querySelector<SVGGElement>('.keyboard-adjustable-media')!;
  async function press(key: string, shiftKey = false) {
    const before = editable().getAttribute('transform');
    await act(async () => {
      editable().dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true }));
      editable().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    });
    await view.rerender();
    expect(editable().getAttribute('transform')).not.toBe(before);
  }
  await press('ArrowRight');
  await press('ArrowUp', true);
  await press('+');
  await press('f');
  const left = { ...current.scoreboardPhoto!.placements!['2xko'].left! };
  expect(left).toEqual({ x: 0.012, y: -0.05, scale: 1.04, flipped: true });
  await act(async () => view.container.querySelector<HTMLInputElement>('input[value=right]')!.click());
  await press('ArrowLeft');
  expect(current.scoreboardPhoto!.placements!['2xko'].left).toEqual(left);
  const legacySmash = scoreboardPhotoSchema.parse({
    ...current.scoreboardPhoto!,
    placements: {
      ...current.scoreboardPhoto!.placements,
      'super-smash-bros-ultimate': { left: { x: 0.2, y: 0.1, scale: 1.2, flipped: false } }
    }
  });
  expect(legacySmash.placements!['super-smash-bros-ultimate'].left!.scale).toBe(1.2);
  current = { ...current, scoreboardPhoto: legacySmash };
  gameKey = 'super-smash-bros-ultimate';
  await view.rerender();
  expect(view.container.querySelector('.headshot-framing-preview')).toBeNull();
  expect(view.container.textContent).toContain('This game has no scoreboard photo layout.');
  expect(current.scoreboardPhoto!.placements!['2xko'].right!.x).toBe(-0.012);
  const resolvedCalls = transport.resolve.mock.calls.length;
  gameKey = 'street-fighter-6';
  await view.rerender();
  await press('-');
  expect(current.scoreboardPhoto!.placements!['street-fighter-6'].right!.scale).toBe(0.96);
  expect(current.scoreboardPhoto!.placements!['2xko'].left).toEqual(left);
  expect(transport.resolve).toHaveBeenCalledTimes(resolvedCalls);
  const preview = view.container.querySelector<SVGSVGElement>('.headshot-framing-preview')!;
  vi.spyOn(preview, 'getBoundingClientRect').mockReturnValue({ width: 200, height: 100 } as DOMRect);
  const target = editable();
  target.setPointerCapture = vi.fn();
  target.hasPointerCapture = () => true;
  target.releasePointerCapture = vi.fn();
  await act(async () => {
    target.dispatchEvent(
      new PointerEvent('pointerdown', { pointerId: 1, button: 0, clientX: 20, clientY: 20, bubbles: true })
    );
    target.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: 40, clientY: 30, bubbles: true }));
    target.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, bubbles: true }));
  });
  expect(current.scoreboardPhoto!.placements!['street-fighter-6'].right).toEqual({
    x: 0.2,
    y: 0.1,
    scale: 0.96,
    flipped: false
  });
  expect(current.scoreboardPhoto!.placements!['2xko'].left).toEqual(left);
  const scope = () => view.container.querySelector('[aria-label="Apply framing to"]')!;
  await act(async () => scope().querySelector<HTMLInputElement>('input[value=both]')!.click());
  await view.rerender();
  const both = { ...current.scoreboardPhoto!.placements!['street-fighter-6'].right! };
  expect(current.scoreboardPhoto!.placements!['street-fighter-6'].left).toEqual(both);
  await press('f');
  const shared = { ...current.scoreboardPhoto!.placements!['street-fighter-6'].right! };
  expect(shared.flipped).toBe(true);
  expect(current.scoreboardPhoto!.placements!['street-fighter-6'].left).toEqual(shared);
  await act(async () => scope().querySelector<HTMLInputElement>('input[value=side]')!.click());
  await press('ArrowRight');
  expect(current.scoreboardPhoto!.placements!['street-fighter-6'].left).toEqual(shared);
  expect(current.scoreboardPhoto!.placements!['street-fighter-6'].right!.x).toBeGreaterThan(shared.x);
  expect(current.scoreboardPhoto!.placements!['2xko'].left).toEqual(left);
  expect(current.scoreboardPhoto!.autoFrame).toBe(true);
  const contained = structuredClone(current.scoreboardPhoto!.placements);
  current.scoreboardPhoto!.extendedPlacements = {
    '2xko': { right: { x: 0, y: 0.25, scale: 1, flipped: false } }
  };
  gameKey = '2xko';
  await act(async () =>
    view.container.querySelector<HTMLInputElement>('[aria-label="Photo framing"] input[value=extendAbove]')!.click()
  );
  expect(transport.save).toHaveBeenLastCalledWith(expect.objectContaining({ framing: 'extendAbove' }));
  await view.rerender();
  const extension = view.container.querySelector('[data-photo-extension]')!;
  const [, top, width] = scoreboardPhotoLayout(createTestOverlayState('2xko').selectedSet)!.sides.right.bounds;
  const extensionTop = Number(extension.getAttribute('y'));
  expect(extensionTop).toBeLessThan(0);
  expect(Number(extension.getAttribute('height'))).toBeCloseTo(top - extensionTop);
  const previewBox = view.container
    .querySelector('.headshot-framing-preview')!
    .getAttribute('viewBox')!
    .split(' ')
    .map(Number);
  expect(previewBox[1]).toBeLessThan(extensionTop);
  expect(view.container.querySelector('[data-photo-frame-top]')).not.toBeNull();
  expect(extension.getAttribute('width')).toBe(String(width));
  expect(scoreboardPhotoPlacement(current.scoreboardPhoto!, '2xko', 'right', 'extendAbove').x).toBe(0);
  await press('ArrowUp');
  expect(current.scoreboardPhoto!.extendedPlacements!['2xko'].right!.y).toBeLessThan(0.25);
  expect(current.scoreboardPhoto!.placements).toEqual(contained);
  const editingPreview = view.container.querySelector<SVGSVGElement>('.headshot-framing-preview')!;
  vi.spyOn(editingPreview, 'getBoundingClientRect').mockImplementation(
    () =>
      ({
        left: 0,
        top: 0,
        width: Number.parseFloat(editingPreview.style.maxWidth),
        height: 240
      }) as DOMRect
  );
  const imageTarget = editable();
  imageTarget.setPointerCapture = vi.fn();
  imageTarget.hasPointerCapture = () => true;
  imageTarget.releasePointerCapture = vi.fn();
  const fixedViewBox = editingPreview.getAttribute('viewBox');
  const beforeDrag = current.scoreboardPhoto!.extendedPlacements!['2xko'].right!.y;
  const dragHeight = (editingPreview.getBoundingClientRect().width * (126 + 60)) / 196;
  await act(async () => {
    imageTarget.dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerId: 2, clientY: 0, bubbles: true }));
    imageTarget.dispatchEvent(new PointerEvent('pointermove', { pointerId: 2, clientY: -10, bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 110));
  });
  await view.rerender();
  expect(editingPreview.getAttribute('viewBox')).toBe(fixedViewBox);
  await act(async () => {
    imageTarget.dispatchEvent(new PointerEvent('pointermove', { pointerId: 2, clientY: -20, bubbles: true }));
    imageTarget.dispatchEvent(new PointerEvent('pointerup', { pointerId: 2, bubbles: true }));
  });
  await view.rerender();
  expect(current.scoreboardPhoto!.extendedPlacements!['2xko'].right!.y).toBeCloseTo(beforeDrag - 20 / dragHeight);
  expect(editingPreview.getAttribute('viewBox')).toBe(fixedViewBox);
  await act(async () => imageTarget.dispatchEvent(new KeyboardEvent('keydown', { key: '+', bubbles: true })));
  await view.rerender();
  expect(editingPreview.getAttribute('viewBox')).toBe(fixedViewBox);
  const extended = structuredClone(current.scoreboardPhoto!.extendedPlacements);
  await act(async () =>
    view.container.querySelector<HTMLInputElement>('[aria-label="Photo framing"] input[value=contained]')!.click()
  );
  await view.rerender();
  expect(view.container.querySelector('[data-photo-extension]')).toBeNull();
  expect(current.scoreboardPhoto!.extendedPlacements).toEqual(extended);
  expect(scoreboardPhotoPlacement(current.scoreboardPhoto!, '2xko', 'left')).toEqual(left);
});
