// @vitest-environment happy-dom
import { photoTransport, photo } from './scoreboardPhotoTestHarness';
import { act, createElement as h } from 'react';
import { expect, it, vi } from 'vitest';
import { createTestOverlayState, createTestCustomScoreboard } from '@shared/testFixtures';
import { scoreboardPhotoLayout } from '@shared/scoreboardPhotos';
import { mountView } from '../../hooks/hookTestHarness';
import { ScoreboardPlayerPhotos } from './ScoreboardPlayerPhotos';
import { CustomScoreboardCanvas } from '../CustomScoreboardCanvas';
import { ScoreboardSource } from './ScoreboardSource';

const transport = photoTransport();

it.each(['mortal-kombat-1', 'knock-off-battle-for-imagination'] as const)(
  'keeps %s portraits contained in extend-above mode',
  async (gameId) => {
    transport.enabled = true;
    transport.framing = 'extendAbove';
    transport.resolve.mockResolvedValue({ photos: [photo('one'), photo('two')] });
    const selectedSet = createTestOverlayState(gameId).selectedSet;
    const view = await mountView(() => h(ScoreboardPlayerPhotos, { selectedSet }));
    try {
      const layer = view.container.querySelector(`[data-scoreboard-photo-layout="${gameId}"]`)!;
      expect(layer.querySelectorAll('mask path')).toHaveLength(2);
      expect(layer.querySelectorAll('[data-photo-framing="contained"]')).toHaveLength(2);
      expect(layer.querySelector('[data-photo-extension]')).toBeNull();
    } finally {
      await view.unmount();
    }
  }
);

const standardHeadroom = [
  'street-fighter-6',
  '2xko',
  'tekken-8',
  'marvel-tokon',
  'blazblue-centralfiction',
  'fatal-fury-city-of-the-wolves',
  'granblue-fantasy-versus-rising',
  'king-of-fighters-xv',
  'melty-blood-type-lumina',
  'under-night-in-birth-ii-sys-celes',
  'e-s-laf'
] as const;
it.each([
  ...standardHeadroom.map((game) => [game, 60, 60] as const),
  ['avatar-legends', 35, 35],
  ['ultimate-marvel-vs-capcom-3', 30, 30],
  ['guilty-gear-strive', 0, 25]
] as const)(
  '%s photo extension preserves the required headroom and custom frame placement',
  async (gameId, headroom, photoExtension) => {
    let sourceHeight = 1080 + headroom;
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(1920);
    vi.spyOn(window, 'innerHeight', 'get').mockImplementation(() => sourceHeight);
    const selectedSet = createTestOverlayState(gameId).selectedSet;
    const layout = scoreboardPhotoLayout(selectedSet)!;
    const prepared = {
      ...photo('one'),
      extendedPlacements: { [gameId]: { left: { x: 0, y: -0.2, scale: 1.3, flipped: false } } }
    };
    transport.enabled = true;
    transport.logoBackdrop = true;
    const logoUrl = 'data:image/png;base64,event-logo';
    transport.resolve.mockResolvedValue({ photos: [prepared, photo('two')] });
    const view = await mountView(() =>
      h(ScoreboardSource, {
        selectedSet,
        children: h('main', { className: 'overlay' }, h(ScoreboardPlayerPhotos, { selectedSet, logoUrl }))
      })
    );
    const scoreboard = createTestCustomScoreboard();
    scoreboard.regions.infoRight.y = 900;
    const custom = await mountView(() =>
      h(ScoreboardSource, {
        selectedSet,
        children: h(
          'main',
          { className: 'overlay' },
          h(CustomScoreboardCanvas, { scoreboard, frameUrl: 'frame.png', selectedSet })
        )
      })
    );
    const name = () => custom.container.querySelector<HTMLElement>('[data-custom-scoreboard-region=playerOneName]')!;
    const bottom = () => custom.container.querySelector<HTMLElement>('[data-custom-scoreboard-region=infoRight]')!;
    const bottomTop = bottom().style.top;
    const source = () => custom.container.querySelector<HTMLElement>('.scoreboard-source')!;
    const sourceRoom = source().style.getPropertyValue('--scoreboard-source-headroom');
    expect(name().style.top).toBe('0%');
    expect(custom.container.querySelectorAll('.custom-scoreboard-frame')).toHaveLength(1);
    expect(view.container.querySelector('[data-photo-extension]')).toBeNull();
    transport.framing = 'extendAbove';
    await view.rerender();
    await custom.rerender();
    expect(source().style.getPropertyValue('--scoreboard-source-headroom')).toBe(sourceRoom);
    expect(sourceRoom).toBe(`${headroom / 19.2}vw`);
    expect(Number.parseFloat(name().style.top)).toBeCloseTo(0);
    expect(bottom().style.top).toBe(bottomTop);
    for (const scoreboardView of [view, custom]) {
      for (const side of ['left', 'right'] as const) {
        const layer = scoreboardView.container.querySelector(`[data-scoreboard-photo-side=${side}]`)!;
        expect(layer.hasAttribute('data-placeholder')).toBe(false);
        const extension = layer.querySelector('[data-photo-extension]')!;
        const viewport = layer.querySelector('svg')!;
        const [, y, , height] = layout.sides[side].bounds;
        expect(Number(extension.getAttribute('height'))).toBe(headroom ? photoExtension : height + photoExtension);
        expect(Number(extension.getAttribute('y'))).toBe(y - photoExtension);
        expect(Number(extension.closest('mask')!.getAttribute('y'))).toBe(Math.min(0, y - photoExtension));
        expect(Number(viewport.getAttribute('y'))).toBe(y - photoExtension);
        expect(Number(viewport.getAttribute('height'))).toBe(height + photoExtension);
      }
    }
    for (const side of ['left', 'right'] as const) {
      const layer = view.container.querySelector(`[data-scoreboard-photo-side=${side}]`)!;
      const logo = layer.querySelector('[data-scoreboard-photo-logo]')!;
      const clipId = logo.parentElement!.getAttribute('clip-path')!.slice(5, -1);
      const clip = [...layer.querySelectorAll('clipPath')].find((element) => element.id === clipId)!;
      expect(clip.querySelector('path')!.getAttribute('d')).toBe(layout.sides[side].path);
      expect(clip.querySelector('[data-photo-extension]')).toBeNull();
    }
    transport.framing = 'contained';
    await view.rerender();
    await custom.rerender();
    expect(name().style.top).toBe('0%');
    expect(bottom().style.top).toBe(bottomTop);
    expect(view.container.querySelector('[data-photo-extension]')).toBeNull();
    if (headroom) {
      sourceHeight -= 1;
      await act(async () => window.dispatchEvent(new Event('resize')));
      transport.framing = 'extendAbove';
      await view.rerender();
      await custom.rerender();
      expect(custom.container.querySelector('[data-photo-extension]')).toBeNull();
      expect(view.container.querySelector('[data-photo-extension]')).toBeNull();
      expect(name().style.top).toBe('0%');
      sourceHeight += 1;
      await act(async () => window.dispatchEvent(new Event('resize')));
      expect(view.container.querySelectorAll('[data-photo-extension]')).toHaveLength(2);
      expect(custom.container.querySelectorAll('[data-photo-extension]')).toHaveLength(2);
    } else {
      sourceHeight = 1140;
      await act(async () => window.dispatchEvent(new Event('resize')));
      transport.framing = 'extendAbove';
      for (const scoreboardView of [view, custom]) {
        await scoreboardView.rerender();
        const source = scoreboardView.container.querySelector<HTMLElement>('.scoreboard-source')!;
        expect(source.style.getPropertyValue('--scoreboard-source-headroom')).toBe('3.125vw');
        const panel = scoreboardView.container.querySelector('[data-scoreboard-photo-background]');
        expect(panel?.getAttribute('d')).toBe(layout.sides.left.path);
        const extension = scoreboardView.container.querySelector('[data-photo-extension]');
        expect(extension?.getAttribute('ry')).toBe('72');
      }
    }
  }
);
