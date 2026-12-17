// @vitest-environment happy-dom
import { MantineProvider } from '@mantine/core';
import { act, createElement as h } from 'react';
import { expect, it, vi } from 'vitest';
import type { StartggEvent } from '@shared/models';
import type { LibraryPlayer } from '@shared/playerLibrary';
import { mountView } from '../../hooks/hookTestHarness';
import { initializeI18n, i18n } from '../../i18n';
import { newLibraryPlayer } from './newLibraryPlayer';
import { LoadedTournamentContext } from './LoadedTournamentContext';
import { LocalApiError } from '../../api';
import { MatchHistory } from './MatchHistory';
import { PlayersMenu } from './PlayersMenu';

const transport = vi.hoisted(() => ({
  videogames: vi.fn(async () => ({
    games: [
      { id: '334', name: 'Samurai Shodown' },
      { id: '43868', name: 'Street Fighter 6' },
      { id: '1386', name: 'Smash Ultimate' }
    ],
    cached: false
  })),
  events: vi.fn(async (): Promise<{ events: StartggEvent[] }> => ({
    events: [
      { id: '1', name: 'Side event', videogame: { id: '14', name: 'Other sport' } },
      { id: '2', name: 'Singles', videogame: { id: '334', name: 'Samurai Shodown' } }
    ]
  })),
  matchPage: vi.fn(async () => ({
    pages: 1,
    skipped: 0,
    excluded: [],
    players: { a: { name: 'Anna', remote: '1' }, b: { name: 'Ben', remote: '2' } },
    results: Array.from({ length: 32 }, (_, i) => ({
      id: String(i),
      winner: 'a',
      loser: 'b',
      round: 'Round ' + (i + 1),
      high: 2,
      low: 1,
      played: 1000 - i,
      online: true
    }))
  })),
  importMatches: vi.fn(async () => ({ count: 32 })),
  gameHistory: vi.fn(async () => ({ page: 1, total: 0, rows: [] as unknown[] })),
  matches: vi.fn(),
  saveMatch: vi.fn(async () => ({ saved: true })),
  matchNote: vi.fn(async () => ({ note: '' })),
  searchPlayers: vi.fn(async () => ({ players: [], total: 0 })),
  lookupLibraryPlayer: vi.fn(),
  saveLibraryPlayer: vi.fn(async (player: LibraryPlayer) => ({ player, warnings: [] }))
}));
vi.mock('../../api', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../api')>();
  return { ...original, api: { ...original.api, ...transport } };
});

it('opens Quick Add from Players and supports start.gg lookup and local creation', async () => {
  await initializeI18n();
  await i18n.changeLanguage('en');
  transport.lookupLibraryPlayer.mockResolvedValue({ source: 'startgg', player: newLibraryPlayer('Remote Tag') });
  const view = await mountView(() => h(MantineProvider, { env: 'test' }, h(PlayersMenu, {})));
  const getDialog = () => document.querySelector('[role="dialog"]');
  const openQuickAdd = async () => {
    await act(async () => view.container.querySelector<HTMLButtonElement>('[data-tutorial="players-menu"]')!.click());
    const items = [...document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')];
    expect(items.map((item) => item.textContent)).toEqual([
      i18n.t('operator:players.database'),
      i18n.t('operator:matches.title'),
      i18n.t('operator:players.quickAdd')
    ]);
    await act(async () => items[2].click());
  };
  const enter = async (input: HTMLInputElement, value: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });

  await openQuickAdd();
  const tabs = [...getDialog()!.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  expect(tabs.map((tab) => tab.textContent)).toEqual(['start.gg profile', 'Local player']);
  expect(tabs[0].getAttribute('aria-selected')).toBe('true');
  const profile = getDialog()!.querySelector<HTMLInputElement>('input[placeholder="Profile URL or numeric player ID"]');
  expect(profile).toBeTruthy();
  await enter(profile!, 'https://www.start.gg/user/example');
  const lookup = getDialog()!.querySelector<HTMLButtonElement>('button[aria-label="Find player"]')!;
  await act(async () => lookup.click());
  expect(transport.lookupLibraryPlayer).toHaveBeenCalledWith('https://www.start.gg/user/example');
  expect(getDialog()).toBeNull();

  await openQuickAdd();
  const localTab = getDialog()!.querySelectorAll<HTMLButtonElement>('[role="tab"]')[1];
  await act(async () => localTab.click());
  const name = getDialog()!.querySelector<HTMLInputElement>('form input[required]')!;
  await enter(name, ' Local Tag ');
  await act(async () => getDialog()!.querySelector<HTMLButtonElement>('button[type="submit"]')!.click());
  expect(transport.saveLibraryPlayer).toHaveBeenCalledWith(
    expect.objectContaining({
      playerId: null,
      localId: expect.stringMatching(/^[a-f0-9]{32}$/),
      overrides: { name: 'Local Tag' }
    })
  );
  expect(getDialog()).toBeNull();
});

it('opens the styled history dialog and loads the fighting game catalog on demand', async () => {
  await initializeI18n();
  await i18n.changeLanguage('en');
  const view = await mountView(() => h(MantineProvider, { env: 'test' }, h(PlayersMenu, {})));
  await act(async () => view.container.querySelector<HTMLButtonElement>('[data-tutorial="players-menu"]')!.click());
  const items = [...document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')];
  await act(async () => items.find((item) => item.textContent === 'Match history')!.click());
  const dialog = document.querySelector('[role="dialog"]')!;
  expect(dialog.querySelector('.operator-section-header')?.textContent).toContain('Match history');
  expect(transport.videogames).not.toHaveBeenCalled();
  await act(async () =>
    dialog.querySelector<HTMLInputElement>('[role=tabpanel]:not([style*="display: none"]) input')!.click()
  );
  const option = [...document.querySelectorAll<HTMLElement>('[role=option]')].find(
    (item) => item.textContent === 'Samurai Shodown'
  );
  expect(option).toBeTruthy();
  await act(async () => option!.click());
  expect(dialog.querySelector<HTMLInputElement>('[role=tabpanel]:not([style*="display: none"]) input')!.value).toBe(
    'Samurai Shodown'
  );
  await view.unmount();
});

it('restricts imports to fighting games, derives the game and keeps the preview bounded', async () => {
  await initializeI18n();
  await i18n.changeLanguage('en');
  const view = await mountView(() =>
    h(
      MantineProvider,
      { env: 'test' },
      h(
        LoadedTournamentContext.Provider,
        {
          value: {
            loadedTournamentSlug: 'loaded',
            selectedEventId: '33',
            events: [{ id: '33', name: 'Finals', videogame: { id: '334', name: 'Samurai Shodown' } }]
          }
        },
        h(PlayersMenu, {})
      )
    )
  );
  const click = async (selector: string, label: string) =>
    act(async () =>
      [...document.querySelectorAll<HTMLElement>(selector)].find((item) => item.textContent === label)!.click()
    );
  await act(async () => view.container.querySelector<HTMLButtonElement>('[data-tutorial="players-menu"]')!.click());
  await click('[role=menuitem]', 'Match history');
  await click('[role=tab]', 'Import from start.gg');
  const panel = () => document.querySelector<HTMLElement>('[role=tabpanel]:not([style*="display: none"])')!;
  const enter = async (input: HTMLInputElement, value: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  const input = panel().querySelector('textarea')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(
      input,
      'weekly\nhttps://www.start.gg/tournament/weekly'
    );
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const advance = () =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(1600);
    });
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  try {
    await click('button', 'Find events');
    await advance();
    expect(transport.events).toHaveBeenCalledTimes(1);
    expect(
      [...panel().querySelectorAll<HTMLInputElement>('input:not([type=hidden])')].slice(1, 3).map((el) => el.value)
    ).toEqual(['Singles', 'Samurai Shodown']);
    expect(panel().querySelectorAll<HTMLInputElement>('input:not([type=hidden])')[2].readOnly).toBe(true);
    expect(panel().textContent).not.toContain('Preview import');
    expect(transport.importMatches).not.toHaveBeenCalled();
    expect(transport.matchPage).toHaveBeenCalledWith('2', 1, 20);
    expect(panel().querySelectorAll('tbody tr')).toHaveLength(8);
    await click('button', 'Cancel');
    expect(panel().querySelector('tbody')).toBeNull();
    await act(async () => panel().querySelectorAll<HTMLInputElement>('input:not([type=hidden])')[1].click());
    await click('[role=option]', 'Singles');
    await advance();
    expect(transport.matchPage).toHaveBeenCalledTimes(2);
    expect(panel().querySelectorAll('tbody tr')).toHaveLength(8);
    await click('button', '2');
    expect(panel().querySelector('tbody tr')?.textContent).toContain('Round 9');
    await enter(panel().querySelector('input[placeholder="Search by player or round"]')!, 'Round 32');
    expect(panel().querySelectorAll('tbody tr')).toHaveLength(1);
    await click('button', 'Save to match history');
    expect(transport.importMatches).toHaveBeenCalledWith([
      expect.objectContaining({
        game: 'startgg-game-334',
        results: expect.arrayContaining([expect.objectContaining({ id: '0' })])
      })
    ]);
    expect(panel().textContent).toContain('(32)');
    const original = await transport.matchPage.mock.results[0].value;
    transport.matchPage
      .mockResolvedValueOnce({
        ...original,
        pages: 2,
        results: [{ ...original.results[0], round: 'Discard this page' }]
      })
      .mockRejectedValueOnce(new LocalApiError('complex', 502, 'query-complexity'));
    await click('button', 'Import loaded tournament');
    await advance();
    await advance();
    await advance();
    expect(transport.events).toHaveBeenCalledTimes(1);
    expect(transport.matchPage).toHaveBeenCalledWith('33', 2, 20);
    expect(transport.matchPage).toHaveBeenLastCalledWith('33', 1, 10);
    expect(panel().textContent).not.toContain('Discard this page');
    expect(panel().querySelectorAll('tbody tr')).toHaveLength(8);
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(input, 'first\nsecond');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    transport.events.mockResolvedValueOnce({
      events: [{ id: '3', name: 'Finals', videogame: { id: '334', name: 'Samurai Shodown' } }]
    });
    const sample = await transport.matchPage.mock.results[0].value;
    transport.matchPage.mockResolvedValueOnce({
      ...sample,
      players: { ...sample.players, a: { name: 'Carol', remote: '3' } },
      results: [{ ...sample.results[0], id: '99' }]
    });
    await click('button', 'Find events');
    for (let i = 0; i < 4; i++) await advance();
    expect(panel().querySelector('tbody')?.textContent).toContain('Carol');
    expect(panel().querySelector('tbody')?.textContent).toContain('Anna');
    await click('button', 'Save to match history');
    expect(transport.importMatches).toHaveBeenLastCalledWith([
      expect.objectContaining({ players: expect.objectContaining({ a: { name: 'Carol', remote: '3' } }) }),
      expect.objectContaining({ players: sample.players })
    ]);

    const smash = { id: '1386', name: 'Smash Ultimate' };
    const sf6 = { id: '43868', name: 'Street Fighter 6' };
    const other = { id: '334', name: 'Samurai Shodown' };
    transport.events
      .mockResolvedValueOnce({
        events: [
          { id: '41', name: 'Main', videogame: sf6 },
          { id: '42', name: 'Side', videogame: other },
          { id: '45', name: 'Double elimination', videogame: smash },
          { id: '46', name: 'Dobles', videogame: smash },
          { id: '47', name: 'Squad Strike', videogame: smash },
          { id: '48', name: 'Singles', videogame: smash },
          { id: '49', name: 'Pairs', videogame: smash, isTeam: true }
        ]
      })
      .mockResolvedValueOnce({
        events: [
          { id: '43', name: 'Main', videogame: sf6 },
          { id: '44', name: 'Amateur', videogame: sf6 }
        ]
      });
    transport.matchPage.mockClear();
    const games = panel().querySelector<HTMLInputElement>('input:not([type=hidden])')!;
    await act(async () => games.click());
    await click('[role=option]', 'Street Fighter 6');
    await click('[role=option]', 'Smash Ultimate');
    await click('button', 'Find events');
    for (let i = 0; i < 7; i++) await advance();
    expect(transport.matchPage.mock.calls.map((args: unknown[]) => args[0])).toEqual(['41', '45', '48', '43', '44']);
  } finally {
    vi.useRealTimers();
  }
  await click('[role=tab]', 'Records');
  expect(panel().querySelector('input')!.value).toBe('Street Fighter 6');
  await view.unmount();
});

it('opens the correct opponent from a loss and keeps the score in player order', async () => {
  await initializeI18n();
  await i18n.changeLanguage('en');
  const loss = {
    source: 'startgg',
    opponent: 'Juno',
    result: {
      id: 'gg:44',
      winner: 'juno-id',
      loser: 'ranram-id',
      high: 3,
      low: 2,
      played: 1700000000,
      online: false,
      event: 'Weekly',
      round: 'Losers Final'
    }
  };
  transport.matches
    .mockResolvedValueOnce([
      loss,
      { ...loss, opponent: 'Andres', result: { ...loss.result, id: 'gg:45', winner: 'ranram-id', loser: 'andres-id' } }
    ])
    .mockResolvedValueOnce([loss]);
  const view = await mountView(() =>
    h(
      MantineProvider,
      { env: 'test' },
      h(MatchHistory, { initial: { value: 'ranram-id', label: 'ranram' }, onClose: vi.fn() })
    )
  );
  const table = () => document.querySelector('table[aria-label="Records"]')!;
  expect(table().querySelectorAll('tbody tr')).toHaveLength(2);
  expect(document.body.textContent).toContain('Games (W/L)  5–5 (50%)');
  expect(
    [...table().querySelectorAll('tbody tr')].map((row) =>
      [...row.querySelectorAll('td')].slice(0, 2).map((cell) => cell.textContent)
    )
  ).toEqual([
    ['L', '2–3'],
    ['W', '3–2']
  ]);
  await act(async () =>
    table().querySelector<HTMLButtonElement>('button[aria-label="Head-to-head with Juno"]')!.click()
  );
  expect(transport.matches).toHaveBeenLastCalledWith('street-fighter-6', 'ranram-id', 'juno-id');
  expect(table().querySelectorAll('tbody tr')).toHaveLength(1);
  expect(document.body.textContent).toContain('Sets (W/L)  0–1 (0%)');
  expect(document.body.textContent).toContain('Games (W/L)  2–3 (40%)');
  expect(table().querySelector('button[aria-label^="Head-to-head"]')).toBeNull();
  expect(table().textContent).toContain('Losers Final');
  await view.unmount();

  transport.gameHistory.mockResolvedValueOnce({
    page: 1,
    total: 1,
    rows: [{ ...loss, winnerName: 'Juno', opponent: 'ranram' }]
  });
  transport.matches.mockResolvedValueOnce([{ ...loss, opponent: 'ranram' }]);
  const all = await mountView(() => h(MantineProvider, { env: 'test' }, h(MatchHistory, { onClose: vi.fn() })));
  expect(transport.gameHistory).toHaveBeenLastCalledWith('street-fighter-6', 1, 6);
  expect([...table().querySelectorAll('tbody td')].slice(0, 3).map((cell) => cell.textContent)).toEqual([
    'Juno', '3–2', 'ranram'
  ]);
  await act(async () => table().querySelector<HTMLButtonElement>('button[aria-label="Head-to-head with ranram"]')!.click());
  expect(transport.matches).toHaveBeenLastCalledWith('street-fighter-6', 'juno-id', 'ranram-id');
  expect(document.body.textContent).toContain('Sets (W/L)  1–0 (100%)');
  transport.matches.mockResolvedValueOnce([]);
  await act(async () => table().querySelector<HTMLButtonElement>('button[aria-label="Delete set"]')!.click());
  expect(transport.saveMatch).not.toHaveBeenCalled();
  await act(async () => [...document.querySelectorAll('button')].find((b) => b.textContent === 'Confirm deletion')!.click());
  expect(transport.saveMatch).toHaveBeenCalledWith('street-fighter-6', loss.result, true, loss.result);
  await all.unmount();
});
