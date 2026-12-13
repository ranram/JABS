// @vitest-environment happy-dom
import { createElement as h } from 'react';
import { expect, it, vi } from 'vitest';
import { createTestOverlayState } from '@shared/testFixtures';
import { versusScreenStateSchema } from '@shared/versusScreen';
import { useVersusDetails } from './useVersusDetails';
import { mountHook, mountView } from '../../hooks/hookTestHarness';
import { initializeI18n, i18n } from '../../i18n';
import { LocalHeadToHead } from './LocalHeadToHead';
const transport = vi.hoisted(() => ({ matches: vi.fn(), lifetimeRecords: vi.fn() }));
vi.mock('../../api', () => ({ api: transport }));

it('uses the full local record for unlinked profiles and only scrolls overflow', async () => {
  await initializeI18n();
  await i18n.changeLanguage('en');
  const set = createTestOverlayState('tekken-8').selectedSet;
  Object.assign(set, { gameName: 'Other', assetCatalogSlug: 'other', videogameId: '123' });
  Object.assign(set.playerOne, { localPlayerId: 'a', playerId: undefined });
  Object.assign(set.playerTwo, { localPlayerId: 'b', playerId: undefined });
  const settings = versusScreenStateSchema.parse({
    mediaMode: 'photo',
    showTournamentLogo: false,
    showSponsorLogos: false,
    showHeadToHead: false,
    showLocalHeadToHead: true,
    updatedAt: set.updatedAt
  });
  expect(versusScreenStateSchema.safeParse({ ...settings, showHeadToHead: true }).success).toBe(false);
  const results = Array.from({ length: 7 }, (_, i) => ({
    source: 'manual',
    opponent: 'B',
    result: {
      id: String(i),
      winner: i < 5 ? 'a' : 'b',
      loser: i < 5 ? 'b' : 'a',
      played: 1700000000 - i,
      high: i === 6 ? null : 3,
      low: i === 6 ? null : 1,
      event: 'Weekly ' + i,
      round: '',
      online: false
    }
  }));
  transport.matches.mockResolvedValueOnce(results).mockResolvedValueOnce(results.slice(0, 4));
  const view = await mountView(() => h(LocalHeadToHead, { set, profiles: [] }));
  expect(transport.matches).toHaveBeenCalledWith('startgg-game-123', 'a', 'b');
  expect(view.container.querySelector('.versus-h2h h2')?.textContent).toMatch(/5.*Head-to-head.*2/);
  expect(view.container.querySelector('.versus-h2h-games')?.textContent).toMatch(/16.*Recorded games.*8/);
  expect(view.container.querySelectorAll('.versus-local-scroll .versus-h2h-row')).toHaveLength(7);
  expect(view.container.querySelector('.versus-local-scroll')?.textContent).toContain('Offline');
  [set.playerOne, set.playerTwo] = [set.playerTwo, set.playerOne];
  await view.rerender();
  expect(view.container.querySelector('.versus-local-scroll')).toBeNull();
  expect(view.container.querySelector('.versus-h2h-games')?.textContent).toMatch(/4.*Games.*12/);
  expect(view.container.querySelectorAll('.versus-h2h-row')).toHaveLength(4);
  expect(view.container.querySelector('.versus-h2h h2')?.textContent).toMatch(/0.*Head-to-head.*4/);
  await view.unmount();
});

it('loads lifetime rows on demand for both players without fetching individual sets', async () => {
  await initializeI18n();
  await i18n.changeLanguage('en');
  const set = createTestOverlayState('tekken-8').selectedSet;
  set.playerOne.localPlayerId = 'a';
  set.playerTwo.localPlayerId = 'b';
  const settings = versusScreenStateSchema.parse({
    mediaMode: 'photo',
    showTournamentLogo: false,
    showSponsorLogos: false,
    statRows: [],
    updatedAt: set.updatedAt
  });
  const hook = await mountHook(() => useVersusDetails(set, settings, []));
  expect(transport.lifetimeRecords).not.toHaveBeenCalled();
  transport.lifetimeRecords.mockResolvedValueOnce([
    { wins: 8, losses: 3, gameWins: 23, gameLosses: 17, scored: 11 },
    { wins: 2, losses: 4, gameWins: 0, gameLosses: 0, scored: 0 }
  ]);
  settings.statRows = ['setWinRate', 'gameWinRate'];
  await hook.rerender();
  expect(hook.current.rows.map((row) => row.values)).toEqual([
    ['72.7%', '33.3%'],
    ['57.5%', '—']
  ]);
  expect(hook.current.tickers[0]).toContain('Game win rate 57.5%');
  settings.statRows = ['lifetimeSets', 'lifetimeGames'];
  await hook.rerender();
  expect(transport.lifetimeRecords).toHaveBeenCalledTimes(1);
  expect(transport.lifetimeRecords).toHaveBeenCalledWith('tekken-8', 'a', 'b');
  expect(hook.current.rows.map((row) => row.values)).toEqual([
    ['8–3', '2–4'],
    ['23–17', '—']
  ]);
  expect(hook.current.rows[1].label).toBe('Recorded games');
});
