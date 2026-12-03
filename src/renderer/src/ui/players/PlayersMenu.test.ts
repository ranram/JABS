// @vitest-environment happy-dom
import { MantineProvider } from '@mantine/core';
import { act, createElement as h } from 'react';
import { expect, it, vi } from 'vitest';
import type { LibraryPlayer } from '@shared/playerLibrary';
import { mountView } from '../../hooks/hookTestHarness';
import { initializeI18n, i18n } from '../../i18n';
import { newLibraryPlayer } from './newLibraryPlayer';
import { PlayersMenu } from './PlayersMenu';

const transport = vi.hoisted(() => ({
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
      i18n.t('operator:players.quickAdd')
    ]);
    await act(async () => items[1].click());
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
