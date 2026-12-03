import { expect, it } from 'vitest';
import { scoreLimitForPlayer } from '@shared/gameProfiles';
import { startggReportReadiness } from '@shared/startggReporting';
import { matchQueueSchema } from '@shared/matchQueue';
import { applyQueuedScores } from '../operator/useQuickScoreActions';
import { multistreamMatches } from './multistreamMatches';

it('places the first queued matches in order and keeps each scoreboard tied to its own players', () => {
  const queue = matchQueueSchema.parse({
    context: { eventId: 'series', eventName: 'Tekken singles', tournamentSlug: 'weekly', gameId: 'tekken-8' },
    entries: ['a', 'b', 'c', 'd', 'e'].map((setId) => ({
      setId,
      playerOne: setId,
      playerTwo: 'Opponent',
      entrantOneId: setId,
      entrantTwoId: 'two',
      scoreboardScores: [1, 2]
    })),
    stationEntries: [0, 1, 2, 3],
    mode: 'manual',
    running: false,
    cursor: 3,
    delayMinutes: 1,
    remainingMs: null,
    revision: 2,
    status: 'paused'
  });
  const [first, second] = multistreamMatches(queue, 2);
  const live = { ...second, customScoreboardId: 'weekly-frame', playerOne: { ...second.playerOne, score: 3 } };
  for (const count of [2, 3, 4]) {
    const tiles = multistreamMatches(queue, count, live);
    expect(tiles.map((tile) => tile.setId)).toEqual(['a', 'b', 'c', 'd'].slice(0, count));
    expect(tiles[1].playerOne.score).toBe(3);
    expect(tiles[1].customScoreboardId).toBeUndefined();
    expect(tiles[0]).toMatchObject({ customScoreboardId: undefined, playerOne: first.playerOne });
  }
  expect(
    multistreamMatches({ ...queue, multistreamStyle: 'custom:local-frame' }, 2, live).map(
      (tile) => tile.customScoreboardId
    )
  ).toEqual(['local-frame', 'local-frame']);
  queue.entries[1].resultStatus = 'reported';
  queue.stationEntries = [0, 3, 2];
  expect(multistreamMatches(queue, 3).map((tile) => tile.setId)).toEqual(['a', 'd', 'c']);
  queue.entries[1].resultStatus = undefined;
  queue.stationEntries = [0, 1];
  const shorter = { ...queue, entries: [queue.entries[3], queue.entries[0]] };
  expect(multistreamMatches(shorter, 4, live).map((tile) => tile.playerOne.name)).toEqual(['d', 'a']);
  expect(multistreamMatches({ ...queue, stationEntries: [], entries: [] }, 2, live)).toEqual([]);
  const otherEvent = multistreamMatches(queue, 2, { ...live, eventId: 'other' });
  expect(otherEvent[1].playerOne.score).toBe(1);

  queue.entries[1] = {
    ...queue.entries[1],
    bestOf: 3,
    startggBestOf: 5,
    scoreboardScores: [3, 1]
  };
  const [short, long] = multistreamMatches(queue, 2);
  expect(scoreLimitForPlayer(short, 'one')).toBe(2);
  expect(scoreLimitForPlayer(long, 'one')).toBe(3);
  expect(startggReportReadiness(long)).toMatchObject({ ready: true, result: { winnerScore: 3 } });
});

it('uses temporary names only for the matching scoreboard and prefills reporting by entrant', () => {
  const entry = matchQueueSchema.shape.entries.element.parse({
    setId: '123',
    playerOne: 'Alpha',
    playerTwo: 'Beta',
    entrantOneId: 'a',
    entrantTwoId: 'b',
    temporaryNames: ['New tag', ''],
    boardDetails: { round: 'Finals', flags: ['JP', ''], scores: [2, null] }
  });
  const queue = matchQueueSchema.parse({
    context: { eventId: 'event', eventName: 'Singles', tournamentSlug: 'weekly', gameId: 'tekken-8' },
    entries: [entry],
    stationEntries: [0],
    mode: 'manual',
    running: false,
    cursor: null,
    delayMinutes: 1,
    remainingMs: null,
    revision: 1,
    status: 'paused'
  });
  const [board] = multistreamMatches(queue, 2);
  expect(board.playerOne).toMatchObject({ name: 'New tag', country: 'JP', score: 2 });
  const swapped = {
    ...board,
    playerOne: { entrantId: 'b', name: 'Beta', score: 1 },
    playerTwo: { entrantId: 'a', name: 'Alpha', score: 0 },
    gameHistory: [{ winnerId: 'b' }]
  };
  const report = applyQueuedScores(swapped, entry, 'event');
  expect(report.playerOne.score).toBe(1);
  expect(report.playerTwo).toMatchObject({ name: 'Alpha', score: 2 });
  expect(report.gameHistory).toBeUndefined();
  expect(() => applyQueuedScores(swapped, entry, 'another-event')).toThrow();
});
