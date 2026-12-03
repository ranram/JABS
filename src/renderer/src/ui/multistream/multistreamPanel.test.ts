// @vitest-environment happy-dom
import { MantineProvider } from '@mantine/core';
import { act, createElement as h } from 'react';
import { expect, it, vi } from 'vitest';
import { matchQueueSchema } from '@shared/matchQueue';
import { initializeI18n, i18n } from '../../i18n';
import { api } from '../../api';
import { mountView } from '../../hooks/hookTestHarness';
import { MatchQueueContext, type QueueController } from '../operator/matchQueueContext';
import { MultistreamPanel } from './MultistreamPanel';

it('locks Multistream for a different event and unlocks it when the operator returns', async () => {
  await initializeI18n();
  const catalog = vi.spyOn(api, 'customScoreboards').mockResolvedValue({ scoreboards: [] });
  const queue: QueueController = {
    state: matchQueueSchema.parse({
      context: { eventId: 'weekly', eventName: 'Weekly', tournamentSlug: 'weekly', gameId: 'street-fighter-6' },
      multistreamCount: 2,
      stationEntries: [0],
      entries: [
        {
          setId: '123',
          playerOne: 'Alpha',
          playerTwo: 'Beta',
          entrantOneId: 'a',
          entrantTwoId: 'b',
          bestOf: 3,
          startggBestOf: 3,
          scoreboardScores: [2, 1]
        }
      ],
      mode: 'manual',
      status: 'paused',
      cursor: null,
      delayMinutes: 1,
      remainingMs: null,
      running: false,
      revision: 1
    }),
    opened: false,
    busy: false,
    blocked: false,
    open: vi.fn(),
    close: vi.fn(),
    add: vi.fn(),
    act: vi.fn(),
    hold: vi.fn()
  };
  const render = () =>
    h(
      MantineProvider,
      { env: 'test' },
      h(
        MatchQueueContext.Provider,
        { value: queue },
        h(MultistreamPanel, {
          countries: [],
          scoring: {
            busy: false,
            reportingEnabled: true,
            onLiveScore: vi.fn(),
            onLiveReport: vi.fn(),
            onLiveReset: vi.fn(),
            onQueuedReport: vi.fn()
          }
        })
      )
    );
  const button = (container: HTMLElement, label: string) =>
    [...container.querySelectorAll('button')].find(
      (candidate) => candidate.textContent?.includes(label) || candidate.getAttribute('aria-label') === label
    )!;

  try {
    const { container, rerender } = await mountView(render);
    expect(container.textContent).toContain(i18n.t('operator:queue.otherEvent'));
    for (const label of [
      'Alpha vs Beta',
      i18n.t('operator:live.report'),
      i18n.t('common:actions.resetScores'),
      i18n.t('operator:aria.increaseScore', { player: 'Beta' })
    ]) {
      expect(button(container, label).disabled).toBe(true);
    }
    expect(container.querySelector<HTMLInputElement>('input[value="2"]')?.disabled).toBe(true);
    expect(container.querySelector<HTMLInputElement>('input[aria-haspopup="listbox"]')?.disabled).toBe(true);
    expect(button(container, i18n.t('operator:multistream.queue')).disabled).toBe(false);

    queue.context = queue.state?.context;
    await rerender();
    expect(container.textContent).not.toContain(i18n.t('operator:queue.otherEvent'));
    expect(button(container, i18n.t('operator:live.report')).disabled).toBe(false);
    await act(async () => button(container, 'Alpha vs Beta').click());
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();

    queue.context = { ...queue.context!, eventId: 'another-event' };
    await rerender();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(queue.act).not.toHaveBeenCalled();
  } finally {
    catalog.mockRestore();
  }
});
