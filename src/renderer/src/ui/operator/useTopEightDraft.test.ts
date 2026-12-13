// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import type { StartggEventStandingsResult } from '@shared/models';
import { conventionalTopEightPlacements } from '@shared/topEight';
import { libraryPresentationSchema } from '@shared/playerLibrary';
import { deferred, mountHook } from '../../hooks/hookTestHarness';
import { topEightCardFramingKeys } from './TopEightCardArtwork';
import { resolveTopEightFramingGroup } from './topEightMediaPlacement';
import { useTopEightDraft } from './useTopEightDraft';

const resolvePlayers = vi.hoisted(() => vi.fn());
vi.mock('../../api', () => ({ api: { resolvePlayers } }));
afterEach(() => vi.resetAllMocks());

it('shares outfit framing from the group anchor and preserves adjusted outfits by default', async () => {
  resolvePlayers.mockResolvedValue([]);
  const hook = await mountHook(() => useTopEightDraft('street-fighter-6'));
  const key = (assetId: string) => topEightCardFramingKeys({ characterUrl: assetId, leadAssetId: assetId }, 1, 'character', 5, 'neon').character!;
  const group = { number: 7, anchor: 'ryu.png', members: ['ryu-alt.png'], useSharedForAdjusted: false };
  const anchor = key(group.anchor);
  const member = key(group.members[0]);
  const placement = { x: 0, y: -0.2, scale: 1.3, flipped: false };
  const saved = { [anchor]: placement };
  const shared = resolveTopEightFramingGroup(member, [group], saved);
  expect(shared).toEqual({ key: resolveTopEightFramingGroup(anchor, [group], saved).key, initial: placement });
  const second = resolveTopEightFramingGroup(anchor, [group], saved, undefined, 'neon:2');
  const third = resolveTopEightFramingGroup(member, [group], saved, undefined, 'neon:3');
  expect(new Set([shared.key, second.key, third.key]).size).toBe(3);
  expect(resolveTopEightFramingGroup(member, [group], saved, placement)).toEqual({ key: member });
  expect(resolveTopEightFramingGroup(member, [{ ...group, useSharedForAdjusted: true }], saved, placement)).toEqual(shared);
  await act(async () => hook.current.setMediaTransform(4, 'character', placement, shared.key));
  const cardKeys = Array.from({ length: 8 }, () => ({ character: shared.key }));
  expect(hook.current.placementsWithFraming(cardKeys)[0].character).toEqual(placement);
});

function savedPlayer(character = 'Ryu', asset = 'ryu-2.png') {
  return libraryPresentationSchema.parse({
    localPlayerId: '1'.padStart(32, '0'),
    playerId: '1',
    name: 'Player One',
    prefix: null,
    sponsor: null,
    xHandle: null,
    pronouns: null,
    country: null,
    state: null,
    displayFlag: null,
    playerPhotoAssetId: null,
    characters: [character],
    character,
    characterAssetId: asset,
    portraitAssetId: `${asset}-portrait`
  });
}

function standings(event = 'first', character?: string): StartggEventStandingsResult {
  return {
    eventName: event,
    eventUrl: `https://start.gg/tournament/example/event/${event}`,
    finalized: true,
    standings: conventionalTopEightPlacements.map((placement, index) => ({
      playerId: index === 0 ? '1' : undefined,
      placement,
      name: `Player ${index + 1}`,
      character: index === 0 ? character : undefined,
      isFinal: true
    }))
  };
}

it('keeps outfit edits on re-import and reloads saved outfits for a new event', async () => {
  resolvePlayers.mockResolvedValue([savedPlayer()]);
  const hook = await mountHook(() => useTopEightDraft('street-fighter-6'));
  await act(async () => hook.current.useFinalStandings(standings('first', 'Ryu')));
  expect(hook.current.draft.entrants[0]).toMatchObject({
    character: 'Ryu',
    characterAssetId: 'ryu-2.png',
    portraitAssetId: 'ryu-2.png-portrait'
  });
  const lookupsAfterFirstEvent = resolvePlayers.mock.calls.length;

  await act(async () => hook.current.setEntrant(0, { characterAssetId: 'ryu-3.png' }));
  await act(async () => {
    hook.current.setGameContext('street-fighter-6', 'Street Fighter 6', 'street-fighter-6');
    hook.current.useFinalStandings(standings('first'));
  });
  expect(hook.current.draft.entrants[0]).toMatchObject({
    character: 'Ryu',
    characterAssetId: 'ryu-3.png',
    portraitAssetId: 'ryu-2.png-portrait'
  });
  expect(resolvePlayers).toHaveBeenCalledTimes(lookupsAfterFirstEvent + 1);
  await act(async () => {
    hook.current.setMediaMode('combined');
    hook.current.setHeadlineColor('#ff0000');
  });
  expect(resolvePlayers).toHaveBeenCalledTimes(lookupsAfterFirstEvent + 1);

  await act(async () => hook.current.useFinalStandings(standings('second')));
  expect(hook.current.draft.entrants[0]?.characterAssetId).toBe('ryu-2.png');
  await act(async () => hook.current.useFinalStandings(standings('third', 'Ken')));
  expect(hook.current.draft.entrants[0]).toMatchObject({ character: 'Ken' });
  expect(hook.current.draft.entrants[0]?.characterAssetId).toBeUndefined();
  expect(hook.current.draft.entrants[0]?.portraitAssetId).toBeUndefined();
});

it('loads the new game defaults and ignores library replies that arrive after an artwork edit', async () => {
  resolvePlayers.mockResolvedValue([savedPlayer()]);
  const hook = await mountHook(() => useTopEightDraft('street-fighter-6'));
  await act(async () => hook.current.useFinalStandings(standings()));
  resolvePlayers.mockResolvedValue([savedPlayer('King', 'king-2.png')]);
  await act(async () => hook.current.setGameContext('tekken-8', 'Tekken 8', 'tekken-8'));
  expect(hook.current.draft.entrants[0]).toMatchObject({ character: 'King', characterAssetId: 'king-2.png' });
  expect(resolvePlayers).toHaveBeenLastCalledWith(
    expect.arrayContaining([{ localPlayerId: '1'.padStart(32, '0'), playerId: '1' }]),
    'tekken-8'
  );

  const pending = deferred<ReturnType<typeof savedPlayer>[]>();
  resolvePlayers.mockReturnValue(pending.promise);
  await act(async () => hook.current.useFinalStandings(standings('second')));
  await act(async () =>
    hook.current.setEntrant(0, { character: 'Paul', characters: ['Paul'], characterAssetId: 'paul.png' })
  );
  await act(async () => pending.resolve([savedPlayer('King', 'king-3.png')]));
  expect(hook.current.draft.entrants[0]).toMatchObject({ character: 'Paul', characterAssetId: 'paul.png' });
});

it('applies saved artwork while preserving an unrelated field edited during the library lookup', async () => {
  const pending = deferred<ReturnType<typeof savedPlayer>[]>();
  resolvePlayers.mockReturnValue(pending.promise);
  const hook = await mountHook(() => useTopEightDraft('street-fighter-6'));
  await act(async () => hook.current.useFinalStandings(standings('first', 'Ryu')));
  await act(async () => hook.current.setEntrant(0, { country: 'HN' }));
  await act(async () => pending.resolve([savedPlayer()]));
  expect(hook.current.draft.entrants[0]).toMatchObject({ country: 'HN', characterAssetId: 'ryu-2.png' });
});

it('preserves large artwork pans and restores the automatic crop on reset', async () => {
  resolvePlayers.mockResolvedValue([]);
  const hook = await mountHook(() => useTopEightDraft('street-fighter-6'));
  const handstandFraming = { x: 1.15, y: -1.48, scale: 3, flipped: false };

  await act(async () => hook.current.setMediaTransform(6, 'character', handstandFraming));
  expect(hook.current.placementsWithFraming()[6].character).toEqual(handstandFraming);
  expect(hook.current.placementsWithFraming()[5].character).toEqual({ x: 0, y: 0, scale: 1, flipped: false });

  await act(async () => hook.current.resetMediaTransform(6, 'character'));
  expect(hook.current.placementsWithFraming()[6].character).toEqual({ x: 0, y: 0, scale: 1, flipped: false });
});

it('shares matching small-card artwork and keeps photo edits in their media mode', async () => {
  resolvePlayers.mockResolvedValue([]);
  const hook = await mountHook(() => useTopEightDraft('street-fighter-6'));
  await act(async () => hook.current.useFinalStandings(standings()));
  const photoMove = { x: 0, y: 0.25, scale: 1.2, flipped: false };
  const ryu = { characterUrl: 'ryu.png', leadAssetId: 'ryu.png' };
  for (const style of ['neon', 'mosaic'] as const) {
    await act(async () => {
      hook.current.setStyle(style);
      hook.current.setMediaMode('character');
    });
    const keys = hook.current.draft.entrants.map(({ placement }, index) =>
      topEightCardFramingKeys(index === 7 ? { ...ryu, leadAssetId: 'other.png' } : ryu, 1, 'character', placement, style)
    );
    await act(async () => hook.current.setMediaTransform(4, 'character', photoMove, keys[4].character));
    const placements = hook.current.placementsWithFraming(keys);
    expect(placements[5].character).toEqual(photoMove);
    expect(placements[6].character).toEqual(photoMove);
    expect(placements[7].character.scale).toBe(1);
    expect(placements[3].character.scale).toBe(1);
    await act(async () => hook.current.setMediaMode('combined'));
    await act(async () => hook.current.setMediaTransform(0, 'photo', photoMove));
    await act(async () => hook.current.setMediaMode('photo'));
    expect(hook.current.placementsWithFraming()[0].photo.scale).toBe(1);
    await act(async () => hook.current.setMediaMode('combined'));
    expect(hook.current.placementsWithFraming()[0].photo).toEqual(photoMove);
  }
});
