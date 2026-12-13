// @vitest-environment happy-dom
import { act } from 'react';
import { expect, it, vi } from 'vitest';
import { createThumbnailDraft } from '@shared/thumbnail';
import type { TopEightFraming } from '@shared/topEight';
import { mountHook } from '../../hooks/hookTestHarness';
import { useThumbnailFraming } from './useThumbnailFraming';

const saved: TopEightFraming = {};
vi.mock('../../api', () => ({
  api: {
    topEightFraming: async () => ({ ...saved }),
    saveTopEightFraming: async (_game: string, key: string, value: TopEightFraming[string] | null) => {
      if (value) saved[key] = value;
      else delete saved[key];
    }
  }
}));

it('restores thumbnail framing by side, layout and mode and preserves outfit overrides until opted in', async () => {
  const draft = createThumbnailDraft();
  draft.mediaMode = 'combined';
  const media = ['a.png', 'a.png'].map((leadAssetId) => ({
    leadAssetId,
    playerPhotoAssetId: 'player.png',
    characterPortraits: []
  }));
  const groups = [{ number: 1, anchor: 'a.png', members: ['b.png'], useSharedForAdjusted: false }];
  const render = () => useThumbnailFraming(draft, media, groups);
  const first = await mountHook(render);
  const edit = { x: 0.4, y: 0, scale: 2, flipped: true };
  await act(async () => {
    first.current.change(0, 'character', edit);
    first.current.change(0, 'photo', edit);
  });
  await first.unmount();
  media[0].leadAssetId = 'b.png';
  const hook = await mountHook(render);
  expect(hook.current.placements[0]).toEqual({ character: edit, photo: edit });
  expect(hook.current.placements[1].character.scale).toBe(1);
  media[0].playerPhotoAssetId = 'other.png';
  draft.style = 'spotlight';
  await hook.rerender();
  expect(hook.current.placements[0].character.scale).toBe(1);
  draft.style = 'versus';
  draft.mediaMode = 'character';
  await hook.rerender();
  expect(hook.current.placements[0].character.scale).toBe(1);
  draft.mediaMode = 'combined';
  groups[0].members = [];
  await hook.rerender();
  expect(hook.current.placements[0].photo.scale).toBe(1);
  await act(async () => hook.current.change(0, 'character', { ...edit, scale: 1.5 }));
  groups[0].members = ['b.png'];
  await hook.rerender();
  expect(hook.current.placements[0].character.scale).toBe(1.5);
  groups[0].useSharedForAdjusted = true;
  await hook.rerender();
  expect(hook.current.placements[0].character).toEqual(edit);
  await act(async () => hook.current.change(0, 'character'));
  expect(hook.current.placements[0].character.scale).toBe(1);
});
