// @vitest-environment happy-dom
import { act, createElement as h, type ComponentProps } from 'react';
import { MantineProvider } from '@mantine/core';
import { afterEach, expect, it, vi } from 'vitest';
import type { ExhibitionGameSelection, OverlayState, SelectedSetState } from '@shared/models';
import type { GameCharacterPreparation } from '@shared/startggVideogames';
import { createTestOverlayState } from '@shared/testFixtures';
import { mountView } from '../renderer/src/hooks/hookTestHarness';
import { initializeI18n, i18n } from '../renderer/src/i18n';
import { OperatorDashboard } from '../renderer/src/ui/OperatorDashboard';
import { invalidateCatalogConsumers } from '../renderer/src/hooks/useCatalogRevision';

vi.mock('../renderer/src/hooks/useScoreboardPhotos', () => ({
  useScoreboardPhotos: () => ({
    state: { enabled: false, logoBackdrop: false, sponsorBackdrop: false, updatedAt: '1' }
  })
}));

const transport = vi.hoisted(() => ({
  state: vi.fn(),
  inspect: vi.fn(),
  saveOfflineFormat: vi.fn(),
  selectGame: vi.fn(),
  clear: vi.fn(),
  clearPlayers: vi.fn(),
  saveLibraryPlayer: vi.fn(),
  save: vi.fn(),
  score: vi.fn(),
  reset: vi.fn(),
  characters: vi.fn(),
  prepare: vi.fn(),
  notice: vi.fn()
}));
vi.mock('../renderer/src/matchQueueApi', () => ({
  matchQueueApi: {
    current: async () => ({
      entries: [],
      cursor: null,
      mode: 'manual',
      delayMinutes: 1,
      running: false,
      remainingMs: null,
      revision: 0,
      status: 'empty'
    }),
    heartbeat: async () => undefined
  }
}));
vi.mock('@mantine/notifications', () => ({ notifications: { show: transport.notice } }));
vi.mock('../renderer/src/ui/operator/OperatorTopbar', () => ({ OperatorTopbar: () => null }));
// Keep tournament navigation small while exercising the dashboard's real controller.
vi.mock('../renderer/src/ui/operator/StartggPanel', () => ({
  StartggPanel: ({
    bracket,
    children,
    setSelector
  }: ComponentProps<typeof import('../renderer/src/ui/operator/StartggPanel').StartggPanel>) =>
    h(
      'div',
      null,
      h('button', { onClick: () => void bracket.actions.loadEvents('autumn-finals') }, 'Load tournament'),
      h('button', { onClick: () => void bracket.actions.unloadTournament() }, 'Unload tournament'),
      children,
      setSelector
    )
}));
vi.mock('../renderer/src/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('../renderer/src/api')>();
  const bracketSet: SelectedSetState = {
    ...createTestOverlayState('tekken-8').selectedSet,
    setId: 'set',
    bestOf: 7,
    startggBestOf: 7,
    playerOne: { entrantId: 'p1', name: 'Bracket Alpha', score: 0 },
    playerTwo: { entrantId: 'p2', name: 'Bracket Beta', score: 0 }
  };
  return {
    ...original,
    websocketUrl: async () => 'ws://127.0.0.1/ws',
    api: {
      ...original.api,
      state: transport.state,
      selectExhibitionGame: transport.selectGame,
      clearSelectedSet: transport.clear,
      clearPlayerDetails: transport.clearPlayers,
      saveLibraryPlayer: transport.saveLibraryPlayer,
      updateSelectedSet: transport.save,
      setScore: transport.score,
      resetScores: transport.reset,
      reportRendererDiagnostic: vi.fn(),
      gameCharacterAssets: transport.characters,
      prepareGameCharacters: transport.prepare,
      countries: async () => ({ countries: [] }),
      logos: async () => ({ logos: [] }),
      tokenStatus: async () => ({ configured: true, storageAvailable: true, sessionOnly: false }),
      recentTournaments: async () => ({ tournaments: [] }),
      health: async () => ({ port: 4279, recoveryNotices: [] }),
      videogames: async () => ({
        cached: false,
        games: [
          { id: '334', name: 'Samurai Shodown' },
          { id: '49783', name: 'Tekken 8' }
        ]
      }),
      events: async () => ({
        source: 'live',
        events: [{ id: 'event', name: 'Singles', videogame: { id: '49783', name: 'Tekken 8' } }]
      }),
      phases: async () => ({ source: 'live', phases: [] }),
      roundFormats: async (_eventId: string, page: number) => ({
        formats: page === 1 ? [7, 19] : [1, 19],
        totalPages: 2
      }),
      sets: async () => ({
        source: 'live',
        sets: [
          {
            id: 'set',
            state: '1',
            entrantOne: { id: 'p1', name: 'Bracket Alpha' },
            entrantTwo: { id: 'p2', name: 'Bracket Beta' }
          }
        ],
        pageInfo: { page: 1, totalPages: 1, total: 1, perPage: 20 }
      }),
      saveOfflineFormat: transport.saveOfflineFormat,
      inspectStartggSet: async () => ({
        source: 'live',
        selectedSet: transport.inspect() ?? bracketSet
      }),
      selectStartggSet: async () => ({
        source: 'live',
        state: { selectedSet: bracketSet }
      }),
      streamQueue: async () => ({ source: 'live', assignments: [] })
    }
  };
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it.each([false, true])('clears the current players without saving profiles (start.gg match: %s)', async (linked) => {
  await initializeI18n();
  await i18n.changeLanguage('en');
  vi.useFakeTimers();
  vi.stubGlobal(
    'WebSocket',
    class extends EventTarget {
      close() {}
    }
  );
  let live = createTestOverlayState();
  live.selectedSet = {
    ...live.selectedSet,
    setId: linked ? '100' : undefined,
    gameName: 'Street Fighter 6',
    broadcast: { infoBarEnabled: true, logoEnabled: false, infoLeft: '!bracket' },
    playerOne: {
      entrantId: '10',
      playerId: '101',
      localPlayerId: 'alpha',
      name: 'Alpha',
      prefix: 'Team',
      score: 1,
      pronouns: 'they/them'
    },
    playerTwo: { entrantId: '20', playerId: '202', name: 'Beta', score: 0 }
  };
  const original = structuredClone(live);
  const cleared = createTestOverlayState();
  cleared.selectedSet.gameName = live.selectedSet.gameName;
  cleared.selectedSet.broadcast = live.selectedSet.broadcast;
  cleared.selectedSet.updatedAt = '2026-08-12T00:00:01.000Z';
  transport.state.mockImplementation(async () => live);
  transport.characters.mockResolvedValue({ assets: [] });
  transport.prepare.mockResolvedValue({ rosterAvailable: true, created: 0 });
  transport.save.mockImplementation(async (selectedSet: SelectedSetState) => (live = { selectedSet }));
  transport.clearPlayers.mockImplementation(async () => (live = cleared));
  const view = await mountView(() => h(MantineProvider, { env: 'test' }, h(OperatorDashboard)));
  const name = () => view.container.querySelector<HTMLInputElement>('[data-testid="editor-one-name"]')!.value;
  function fieldLabel(testId: string) {
    const input = view.container.querySelector<HTMLInputElement>(`[data-testid="${testId}"]`)!;
    return [...view.container.querySelectorAll('label')].find((label) => label.htmlFor === input.id)?.textContent;
  }
  expect(fieldLabel('editor-display-name')).toBe(linked ? 'Display name' : 'Exhibition title');
  expect(fieldLabel('editor-logo-asset')).toBe(linked ? 'Logo' : 'Exhibition logo');
  expect(fieldLabel('editor-logo-enabled')).toBe(linked ? 'Show tournament / sponsor logo' : 'Show exhibition logo');
  expect(name()).toBe('Alpha');
  if (linked) {
    const phase = view.container.querySelector<HTMLInputElement>('[data-testid="editor-phase"]')!;
    const round = view.container.querySelector<HTMLInputElement>('[data-testid="editor-round"]')!;
    expect(phase.readOnly).toBe(false);
    for (const [field, value] of [
      [phase, 'Top 32'],
      [round, 'Top 8 Qualifier (W)']
    ] as const) {
      await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, value);
        field.dispatchEvent(new Event('input', { bubbles: true }));
        await vi.advanceTimersByTimeAsync(1500);
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(200);
      });
    }
    expect(live.selectedSet.phase).toBe('Top 32');
    expect(live.selectedSet.round).toBe('Top 8 Qualifier (W)');
    transport.save.mockClear();
  } else {
    expect(view.container.querySelector('[data-testid="editor-phase"]')).toBeNull();
  }
  const clear = [...view.container.querySelectorAll('button')].find(
    (button) => button.textContent === 'Clear player details'
  )!;
  expect(clear.disabled).toBe(false);
  await act(async () => clear.click());
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1000);
  });
  expect(transport.clearPlayers).toHaveBeenCalledExactlyOnceWith(original.selectedSet.updatedAt);
  expect(name()).toBe('Player 1');
  expect(view.container.querySelector<HTMLInputElement>('[data-testid="editor-two-name"]')!.value).toBe('Player 2');
  expect(live.selectedSet.broadcast).toEqual(original.selectedSet.broadcast);
  expect(fieldLabel('editor-display-name')).toBe('Exhibition title');
  expect(fieldLabel('editor-logo-asset')).toBe('Exhibition logo');
  expect(fieldLabel('editor-logo-enabled')).toBe('Show exhibition logo');
  const reportingHelp = document.getElementById(clear.getAttribute('aria-describedby')!);
  expect(reportingHelp?.textContent).toContain('load the match through Matches → Set Selector');
  expect(reportingHelp?.textContent).toContain(
    'Entering players manually will not link a match to the ongoing tournament.'
  );
  expect(transport.saveLibraryPlayer).not.toHaveBeenCalled();
  expect(transport.save).not.toHaveBeenCalled();
  expect(transport.notice).not.toHaveBeenCalledWith(expect.objectContaining({ color: 'red' }));
  await view.unmount();
});

it('plays best-of, first-to and Topanga exhibitions and clears the game after unloading a tournament', async () => {
  await initializeI18n();
  await i18n.changeLanguage('en');
  vi.useFakeTimers();
  vi.stubGlobal(
    'WebSocket',
    class extends EventTarget {
      close() {}
    }
  );
  function freshState(): OverlayState {
    const state = createTestOverlayState();
    delete state.selectedSet.assetCatalogSlug;
    return state;
  }
  let live = freshState();
  let rosterReady = false;
  transport.state.mockImplementation(async () => live);
  transport.clear.mockImplementation(async () => {
    live = freshState();
    return live;
  });
  transport.characters.mockImplementation(async (slug: string) => ({
    assets: rosterReady && slug === 'samurai-shodown' ? [{ character: 'Haohmaru', variants: [] }] : []
  }));
  transport.prepare.mockImplementation(async (slug: string): Promise<GameCharacterPreparation> => {
    if (slug === 'samurai-shodown' && !rosterReady) {
      rosterReady = true;
      invalidateCatalogConsumers();
    }
    return { rosterAvailable: true, created: 0 };
  });
  transport.selectGame.mockImplementation(async (selection: ExhibitionGameSelection) => {
    live = { selectedSet: { ...live.selectedSet, ...selection } };
    return live;
  });
  transport.save.mockImplementation(async (selectedSet: SelectedSetState) => {
    live = { selectedSet };
    return live;
  });
  transport.score.mockImplementation(async (side: 'one' | 'two', score: number) => {
    const player = side === 'one' ? 'playerOne' : 'playerTwo';
    live = {
      selectedSet: {
        ...live.selectedSet,
        gameHistory: undefined,
        [player]: { ...live.selectedSet[player], score }
      }
    };
    return live;
  });
  transport.reset.mockImplementation(async () => {
    live = {
      selectedSet: {
        ...live.selectedSet,
        playerOne: { ...live.selectedSet.playerOne, score: 0 },
        playerTwo: { ...live.selectedSet.playerTwo, score: 0 },
        gameHistory: []
      }
    };
    return live;
  });
  const view = await mountView(() => h(MantineProvider, { env: 'test' }, h(OperatorDashboard)));
  for (const side of ['one', 'two']) {
    const details = view.container.querySelector(`[data-testid="editor-${side}-details"]`)!;
    expect(details.querySelector(`[data-testid="editor-${side}-country"]`)).not.toBeNull();
    expect(details.querySelector(`[data-testid="editor-${side}-pronouns"]`)).not.toBeNull();
  }

  function gameInput(labelText: string) {
    const label = [...view.container.querySelectorAll('.editor-panel label')].find(
      (label) => label.textContent === labelText
    ) as HTMLLabelElement | undefined;
    expect(label).toBeDefined();
    return document.getElementById(label!.htmlFor) as HTMLInputElement;
  }
  async function chooseGame(name: string) {
    await act(async () => gameInput('Game').click());
    const option = [...document.querySelectorAll('[role="option"]')].find((item) => item.textContent === name);
    expect(option).toBeDefined();
    await act(async () => (option as HTMLElement).click());
  }
  async function click(label: string) {
    const button = [...view.container.querySelectorAll('button')].find((item) => item.textContent === label);
    await act(async () => button!.click());
  }
  expect(gameInput('Game').value).toBe('');
  expect(gameInput('Game').readOnly).toBe(false);
  // Broadcast inputs are available directly, and still flow through the guarded stream autosave.
  const rails = view.container.querySelector<HTMLInputElement>('[data-testid=editor-info-bar-enabled]')!;
  const leftRail = view.container.querySelector<HTMLInputElement>('[data-testid=editor-info-left]')!;
  await act(async () => {
    if (!rails.checked) rails.click();
    await vi.advanceTimersByTimeAsync(200);
  });
  expect(leftRail.disabled).toBe(false);
  expect(view.container.querySelector('[data-testid="editor-phase"]')).toBeNull();
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(leftRail, '!bracket');
    leftRail.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1500);
  });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(200);
  });
  expect(live.selectedSet.broadcast).toMatchObject({ infoBarEnabled: true, infoLeft: '!bracket' });
  const playersLink = view.container.querySelector<HTMLButtonElement>('.editor-panel button.mantine-Anchor-root')!;
  expect(playersLink.textContent).toBe('Players');
  await act(async () => playersLink.click());
  const library = document.querySelector<HTMLElement>('[role=dialog]')!;
  expect(library.textContent).toContain('New player');
  await act(async () => library.querySelector<HTMLButtonElement>('.mantine-Modal-close')!.click());
  await chooseGame('Samurai Shodown');
  expect(gameInput('Game').value).toBe('Samurai Shodown');
  expect(view.container.querySelector('[data-testid="editor-one-seed"]')).toBeNull();
  expect(view.container.querySelector('[data-testid="editor-two-seed"]')).toBeNull();
  expect(view.container.querySelector('[data-testid="editor-seeds-enabled"]')).toBeNull();
  expect(transport.selectGame).toHaveBeenCalledWith(
    expect.objectContaining({
      gameName: 'Samurai Shodown',
      videogameId: '334',
      assetCatalogSlug: 'samurai-shodown'
    })
  );
  expect(transport.prepare).toHaveBeenCalledWith('samurai-shodown', '334');
  await act(async () =>
    view.container.querySelector<HTMLInputElement>('[data-testid="editor-one-character"]')?.click()
  );
  expect([...document.querySelectorAll('[role="option"]')].some((item) => item.textContent === 'Haohmaru')).toBe(true);
  await act(async () =>
    document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  );
  const formats = [
    { matchFormat: 'best-of', target: 2, label: 'Best of 3' },
    { matchFormat: 'first-to', target: 10, label: 'First to 10' }
  ];
  for (const { matchFormat, target, label } of formats) {
    const length = view.container.querySelector<HTMLInputElement>('[data-testid="editor-best-of"]')!;
    await act(async () => length.click());
    const option = [...document.querySelectorAll('[role="option"]')].find((item) => item.textContent === label);
    expect(option, `${label} is available without a tournament`).toBeDefined();
    await act(async () => {
      (option as HTMLElement).click();
      await vi.advanceTimersByTimeAsync(200);
    });
    expect(live.selectedSet).toMatchObject({ matchFormat, bestOf: target * 2 - 1 });
    expect(view.container.querySelector('.preview-panel')?.textContent).toContain(label);
    const increase = view.container.querySelector<HTMLButtonElement>('[aria-label="Increase Player 1 score"]')!;
    for (let score = 1; score <= target; score += 1) {
      expect(increase.disabled, `${label}: point ${score}`).toBe(false);
      await act(async () => increase.click());
      expect(live.selectedSet.playerOne.score).toBe(score);
    }
    expect(increase.disabled).toBe(true);
    const callsAtLimit = transport.score.mock.calls.length;
    await act(async () => increase.click());
    expect(transport.score).toHaveBeenCalledTimes(callsAtLimit);
    expect(view.container.querySelector<HTMLButtonElement>('[data-testid="report-startgg-result"]')?.disabled).toBe(
      true
    );
    await click('Reset scores');
    expect(live.selectedSet.playerOne.score).toBe(0);
    expect(increase.disabled).toBe(false);
  }
  const length = view.container.querySelector<HTMLInputElement>('[data-testid="editor-best-of"]')!;
  await act(async () => length.click());
  const lengthDropdown = document.getElementById(length.getAttribute('aria-controls')!)!;
  const lengthOptions = [...lengthDropdown.querySelectorAll<HTMLElement>('[role="option"]')];
  expect(lengthOptions.map((option) => option.textContent)).toEqual([
    'Best of 3',
    'Best of 5',
    'First to 2',
    'First to 3',
    'First to 5',
    'First to 7',
    'First to 10',
    'Topanga Rules'
  ]);
  await act(async () => {
    lengthOptions.at(-1)!.click();
    await vi.advanceTimersByTimeAsync(200);
  });
  expect(live.selectedSet).toMatchObject({ matchFormat: 'topanga', bestOf: 13 });
  expect(view.container.querySelector('.preview-panel')?.textContent).toContain('Topanga Rules');
  const rules = [...view.container.querySelectorAll<HTMLButtonElement>('button')].find(
    (button) => button.textContent === 'Topanga Rules'
  )!;
  await act(async () => rules.click());
  expect(document.body.textContent).toContain(i18n.t('common:match.topangaDescription'));
  await act(async () => {
    rules.click();
    await vi.advanceTimersByTimeAsync(200);
  });
  const reportButton = view.container.querySelector<HTMLButtonElement>('[data-testid="report-startgg-result"]')!;
  expect(reportButton.disabled).toBe(true);
  await act(async () => {
    reportButton.parentElement!.focus();
    await vi.advanceTimersByTimeAsync(500);
  });
  expect(document.querySelector('[role="tooltip"]')?.textContent).toBe(i18n.t('operator:readiness.setMissing'));
  await act(async () => reportButton.parentElement!.blur());
  const increaseOne = view.container.querySelector<HTMLButtonElement>('[aria-label="Increase Player 1 score"]')!;
  const increaseTwo = view.container.querySelector<HTMLButtonElement>('[aria-label="Increase Player 2 score"]')!;
  for (let score = 1; score <= 5; score += 1) {
    await act(async () => increaseOne.click());
    await act(async () => increaseTwo.click());
  }
  await act(async () => increaseOne.click());
  await act(async () => increaseOne.click());
  expect(live.selectedSet.playerOne.score).toBe(7);
  expect(increaseOne.disabled).toBe(true); // 7–5 is a win.
  await act(async () => increaseTwo.click());
  expect(increaseOne.disabled).toBe(false); // 7–6 still needs a second clear win.
  await act(async () => increaseOne.click());
  expect(live.selectedSet.playerOne.score).toBe(8);
  expect(increaseOne.disabled).toBe(true); // 8–6 is a win.
  await act(async () => increaseTwo.click());
  await act(async () => increaseTwo.click());
  await act(async () => increaseOne.click());
  expect(increaseOne.disabled).toBe(false); // 9–8 can reach 10.
  await act(async () => increaseTwo.click());
  expect(live.selectedSet.playerTwo.score).toBe(9);
  await act(async () => increaseOne.click());
  expect(live.selectedSet.playerOne.score).toBe(10);
  expect(increaseOne.disabled).toBe(true);
  await click('Reset scores');

  await click('Load tournament');
  expect(gameInput('Detected game').value).toBe('Tekken 8');
  expect(gameInput('Detected game').readOnly).toBe(true);
  const previewLength = view.container.querySelector<HTMLInputElement>('[data-testid="editor-best-of"]')!;
  await act(async () => previewLength.click());
  const previewFormats = [...document.getElementById(previewLength.getAttribute('aria-controls')!)!
    .querySelectorAll<HTMLElement>('[role="option"]')];
  expect(previewFormats.map((item) => item.textContent)).toEqual(['Best of 1', 'Best of 7', 'Best of 19']);
  await act(async () => {
    previewFormats[2].click();
    await vi.advanceTimersByTimeAsync(200);
  });
  expect(live.selectedSet).toMatchObject({ matchFormat: 'best-of', bestOf: 19 });
  expect(live.selectedSet.setId).toBeUndefined();
  await act(async () => view.container.querySelector<HTMLButtonElement>('[data-testid="set-set"]')!.click());
  await act(async () => document.querySelector<HTMLButtonElement>('.score-choice')!.click());
  const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
  const quickLength = dialog.querySelector<HTMLInputElement>('input')!;
  const quickIncrease = dialog.querySelector<HTMLButtonElement>('[aria-label="Increase Bracket Alpha score"]')!;
  const quickReport = dialog.querySelector<HTMLButtonElement>('[data-testid="quick-report-startgg-result"]')!;
  expect(quickLength.value).toBe('Best of 7');
  expect(quickLength.readOnly).toBe(true);
  for (let score = 1; score <= 4; score += 1) {
    expect(quickReport.disabled).toBe(true);
    expect(quickIncrease.disabled).toBe(false);
    await act(async () => quickIncrease.click());
    expect(dialog.querySelector('.quick-score-value')?.textContent).toBe(String(score));
  }
  expect(quickReport.disabled).toBe(false);
  expect(quickIncrease.disabled).toBe(true);
  expect(live.selectedSet.playerOne.score).toBe(0);
  await act(async () => dialog.querySelector<HTMLButtonElement>('.mantine-Modal-close')!.click());
  await act(async () => view.container.querySelector<HTMLButtonElement>('[data-testid="set-set"]')!.click());
  await act(async () => document.querySelector<HTMLButtonElement>('.stream-choice')!.click());
  const streamLength = view.container.querySelector<HTMLInputElement>('[data-testid="editor-best-of"]')!;
  expect(streamLength.value).toBe('Best of 7');
  await act(async () => streamLength.click());
  const formatOptions = document.getElementById(streamLength.getAttribute('aria-controls')!)!;
  const firstTo = [...formatOptions.querySelectorAll<HTMLElement>('[role="option"]')]
    .find((option) => option.textContent === 'First to 4')!;
  await act(async () => {
    firstTo.click();
    await vi.advanceTimersByTimeAsync(200);
  });
  expect(streamLength.value).toBe('First to 4');
  expect(live.selectedSet).toMatchObject({ bestOf: 7, startggBestOf: 7, matchFormat: 'best-of', showFirstTo: true });
  expect(view.container.querySelector('.preview-panel')?.textContent).toContain('start.gg · Best of 7');
  await click('Unload tournament');
  expect(gameInput('Game').value).toBe('');
  expect(gameInput('Game').readOnly).toBe(false);
  expect(live.selectedSet.gameName).toBeUndefined();
  await chooseGame("E's Laf++");
  expect(transport.selectGame).toHaveBeenCalledTimes(2);
  expect(transport.selectGame).toHaveBeenLastCalledWith(
    expect.objectContaining({
      gameId: 'e-s-laf',
      gameName: "E's Laf++",
      videogameId: undefined,
      assetCatalogSlug: 'e-s-laf'
    })
  );
  expect(gameInput('Scoreboard style').value).toBe('[ESL++] Fatal Shift');
  await chooseGame('Knock Off: The Battle for Imagination');
  expect(gameInput('Scoreboard style').value).toBe('[KOBI] Bootleg Legends');
  expect(transport.notice).not.toHaveBeenCalledWith(expect.objectContaining({ color: 'red' }));
  await view.unmount();
}, 15_000);

it('changes an in-person BO3 to BO5 and FT2 in the stream format dropdown', async () => {
  await initializeI18n();
  await i18n.changeLanguage('en');
  vi.useFakeTimers();
  vi.stubGlobal('WebSocket', class extends EventTarget { close() {} });
  let live = createTestOverlayState();
  Object.assign(live.selectedSet, { setId: '100', eventId: '50', startggBestOf: 3, bestOf: 3, offlineFormatConfirmed: false });
  transport.state.mockImplementation(async () => live);
  transport.characters.mockResolvedValue({ assets: [] });
  transport.prepare.mockResolvedValue({ rosterAvailable: true, created: 0 });
  transport.save.mockImplementation(async (selectedSet: SelectedSetState) => (live = { selectedSet }));
  const view = await mountView(() => h(MantineProvider, { env: 'test' }, h(OperatorDashboard)));
  const input = view.container.querySelector<HTMLInputElement>('[data-testid="editor-best-of"]')!;
  for (const [choice, bestOf] of [['Best of 5', 5], ['First to 2', 3]] as const) {
    await act(async () => input.click());
    const menu = document.getElementById(input.getAttribute('aria-controls')!)!;
    const options = [...menu.querySelectorAll<HTMLElement>('[role="option"]')];
    expect(options.map((item) => item.textContent)).toEqual(['Best of 3', 'Best of 5', 'First to 2', 'First to 3']);
    await act(async () => options.find((item) => item.textContent === choice)!.click());
    await act(async () => { await vi.advanceTimersByTimeAsync(500); });
    expect(live.selectedSet).toMatchObject({ bestOf, startggBestOf: 3, offlineFormatConfirmed: true });
    expect(input.value).toBe(choice);
  }
  await view.unmount();
});

it('changes Quick Score to BO5 without changing the stream', async () => {
  await initializeI18n();
  await i18n.changeLanguage('en');
  vi.useFakeTimers();
  vi.stubGlobal('WebSocket', class extends EventTarget { close() {} });
  let live = createTestOverlayState();
  delete live.selectedSet.assetCatalogSlug;
  transport.clear.mockImplementation(async () => live);
  transport.save.mockImplementation(async (selectedSet: SelectedSetState) => (live = { selectedSet }));
  transport.state.mockImplementation(async () => live);
  transport.characters.mockResolvedValue({ assets: [] });
  transport.prepare.mockResolvedValue({ rosterAvailable: true, created: 0 });
  transport.selectGame.mockImplementation(async (selection: ExhibitionGameSelection) => {
    live = { selectedSet: { ...live.selectedSet, ...selection } };
    return live;
  });
  transport.inspect.mockReturnValueOnce({
    ...createTestOverlayState('tekken-8').selectedSet,
    setId: 'set', eventId: 'event', startggBestOf: 3, bestOf: 3, offlineFormatConfirmed: false,
    playerOne: { entrantId: 'p1', name: 'Bracket Alpha', score: 0 },
    playerTwo: { entrantId: 'p2', name: 'Bracket Beta', score: 0 }
  });
  const view = await mountView(() => h(MantineProvider, { env: 'test' }, h(OperatorDashboard)));
  await act(async () => [...view.container.querySelectorAll('button')].find(b => b.textContent === 'Load tournament')!.click());
  await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
  await act(async () => view.container.querySelector<HTMLButtonElement>('[data-testid="set-set"]')!.click());
  await act(async () => document.querySelector<HTMLButtonElement>('.score-choice')!.click());
  const input = document.querySelector<HTMLInputElement>('[data-testid="quick-best-of"]')!;
  await act(async () => input.click());
  const menu = document.getElementById(input.getAttribute('aria-controls')!)!;
  const options = [...menu.querySelectorAll<HTMLElement>('[role="option"]')];
  expect(options.map(item => item.textContent)).toEqual(['Best of 3', 'Best of 5']);
  await act(async () => options[1].click());
  expect(transport.saveOfflineFormat).toHaveBeenCalledWith('event', 5);
  expect(input.value).toBe('Best of 5');
  const increase = document.querySelector<HTMLButtonElement>('[aria-label="Increase Bracket Alpha score"]')!;
  const report = document.querySelector<HTMLButtonElement>('[data-testid="quick-report-startgg-result"]')!;
  for (let i = 0; i < 3; i++) {
    expect(report.disabled).toBe(true);
    await act(async () => increase.click());
  }
  expect(report.disabled).toBe(false);
  expect(live.selectedSet.playerOne.score).toBe(0);
  await view.unmount();
});
