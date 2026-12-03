// @vitest-environment happy-dom
import { act } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import type { StartggGateway } from '@shared/startggGateway';
import { deferred, mountHook } from '../../hooks/hookTestHarness';
import { useBracketBrowser } from './useBracketBrowser';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
afterEach(() => { vi.useRealTimers(); });
const pageInfo = { page: 1, totalPages: 1, total: 0, perPage: 20 };
const scope = { type: 'event' as const, eventId: '1' };

it('refreshes stream assignments with sets and reports queue failure without discarding loaded data', async () => {
  const sets = vi.fn().mockResolvedValue({ source: 'live', sets: [{ id: '1' }], pageInfo });
  const assignment = { setId: '1', streamName: 'Main', queuePosition: 1 };
  const queueResponse = { source: 'live', assignments: [assignment] };
  const firstQueue = deferred<typeof queueResponse>();
  const streamQueue = vi.fn().mockResolvedValue(queueResponse).mockReturnValueOnce(firstQueue.promise);
  const setMessage = vi.fn();
  const setLoading = vi.fn();
  const hook = await mountHook(() => useBracketBrowser({ startgg: { sets, streamQueue } as unknown as StartggGateway,
    setMessage, setLoading, setTokenVerified: vi.fn() }));
  await act(async () => hook.current.actions.setTournamentSlug('tournament'));
  let initialLoad!: Promise<void>;
  await act(async () => { initialLoad = hook.current.actions.loadSets(scope); });
  expect(streamQueue).toHaveBeenCalledWith('tournament');
  expect(hook.current.state.sets).toEqual([{ id: '1' }]);
  expect(setLoading).toHaveBeenLastCalledWith(false);
  await act(async () => { firstQueue.resolve(queueResponse); await initialLoad; });
  expect(hook.current.state.streamAssignments).toEqual([assignment]);

  const refreshed = deferred<{ source: string; sets: { id: string }[]; pageInfo: typeof pageInfo }>();
  sets.mockReturnValueOnce(refreshed.promise);
  setLoading.mockClear();
  let reopening!: Promise<void>;
  await act(async () => { reopening = hook.current.actions.loadSets(scope, 1, true); });
  expect(hook.current.state.sets).toEqual([{ id: '1' }]);
  expect(setLoading).not.toHaveBeenCalled();
  await act(async () => { refreshed.resolve({ source: 'live', sets: [{ id: '1' }], pageInfo }); await reopening; });

  streamQueue.mockRejectedValueOnce(new Error('Unavailable'));
  await act(async () => hook.current.actions.loadSets(scope));
  expect(hook.current.state.sets).toEqual([{ id: '1' }]);
  expect(hook.current.state.streamAssignments).toEqual([assignment]);
  expect(setMessage).toHaveBeenLastCalledWith(expect.stringContaining('selector.streamRefreshFailed'), 'warning');
  const older = deferred<{ source: string; sets: { id: string }[]; pageInfo: typeof pageInfo }>();
  sets.mockReturnValueOnce(older.promise).mockResolvedValueOnce({ source: 'live', sets: [{ id: 'new' }], pageInfo });
  let pending: Promise<void>;
  await act(async () => { pending = hook.current.actions.loadSets(scope); await hook.current.actions.loadSets(scope); });
  await act(async () => { older.resolve({ source: 'live', sets: [{ id: 'old' }], pageInfo }); await pending; });
  expect(hook.current.state.sets).toEqual([{ id: 'new' }]);
});

it('clears stream state on context changes but preserves it on refresh and failed transitions', async () => {
  const onContextChange = vi.fn().mockResolvedValue(undefined);
  const events = vi.fn().mockResolvedValue({ source: 'live', events: [{ id: '1', name: 'One' }, { id: '2', name: 'Two' }] });
  const startgg = { events, phases: vi.fn().mockResolvedValue({ source: 'live', phases: [] }),
    sets: vi.fn().mockResolvedValue({ source: 'live', sets: [], pageInfo }),
    streamQueue: vi.fn().mockResolvedValue({ source: 'live', assignments: [] }) };
  const hook = await mountHook(() => useBracketBrowser({ startgg: startgg as unknown as StartggGateway, onContextChange,
    setMessage: vi.fn(), setLoading: vi.fn(), setTokenVerified: vi.fn() }));
  await act(async () => hook.current.actions.loadEvents('first'));
  expect(onContextChange).toHaveBeenCalledTimes(1);
  await act(async () => hook.current.actions.selectEvent('2'));
  expect(onContextChange).toHaveBeenCalledTimes(2);
  await act(async () => hook.current.actions.loadEvents('first'));
  expect(hook.current.state.selectedEventId).toBe('2');
  await act(async () => hook.current.actions.selectEvent('2'));
  await act(async () => hook.current.actions.loadSets());
  expect(onContextChange).toHaveBeenCalledTimes(2);
  events.mockRejectedValueOnce(new Error('Offline'));
  await act(async () => hook.current.actions.loadEvents('second'));
  expect(onContextChange).toHaveBeenCalledTimes(2);
  expect(hook.current.state.selectedEventId).toBe('2');
  onContextChange.mockRejectedValueOnce(new Error('Reset failed'));
  await act(async () => hook.current.actions.selectEvent('1'));
  expect(hook.current.state.selectedEventId).toBe('2');
  await act(async () => hook.current.actions.loadEvents('second'));
  expect(onContextChange).toHaveBeenCalledTimes(4);
  expect(hook.current.state.selectedEventId).toBe('1');
  await act(async () => hook.current.actions.selectEvent(''));
  expect(onContextChange).toHaveBeenCalledTimes(5);
});

it('aborts the current search batch on cancellation and does not request later pages', async () => {
  let signal: AbortSignal | undefined;
  const sets = vi.fn().mockImplementation((_scope, page, _perPage, requestSignal?: AbortSignal) => {
    signal = requestSignal;
    if (page === 1) return Promise.resolve({ source: 'live', sets: [], pageInfo: { ...pageInfo, totalPages: 5 } });
    return new Promise((_resolve, reject) => requestSignal?.addEventListener('abort', () => reject(new DOMException('', 'AbortError'))));
  });
  const setMessage = vi.fn();
  const hook = await mountHook(() => useBracketBrowser({ startgg: { sets } as unknown as StartggGateway,
    setMessage, setLoading: vi.fn(), setTokenVerified: vi.fn() }));
  let search: Promise<void>;
  await act(async () => { search = hook.current.actions.ensureCompleteSetSearchCatalog(scope); });
  expect(sets).toHaveBeenCalledTimes(3);
  await act(async () => { hook.current.actions.cancelSetSearch(); await search; });
  expect(signal?.aborted).toBe(true);
  expect(sets).toHaveBeenCalledTimes(3);
  expect(hook.current.state.setSearchLoading).toBe(false);
  expect(setMessage).not.toHaveBeenCalled();
});

it('ignores an older post-report refresh after a newer selector refresh finishes', async () => {
  const older = deferred<{ source: string; sets: { id: string }[]; pageInfo: typeof pageInfo }>();
  const sets = vi.fn().mockResolvedValue({ source: 'live', sets: [], pageInfo });
  const hook = await mountHook(() => useBracketBrowser({ startgg: { sets } as unknown as StartggGateway,
    setMessage: vi.fn(), setLoading: vi.fn(), setTokenVerified: vi.fn() }));
  await act(async () => hook.current.actions.loadSets(scope));
  sets.mockReturnValueOnce(older.promise).mockResolvedValueOnce({ source: 'live', sets: [{ id: 'new' }], pageInfo });
  let pending!: Promise<boolean>;
  await act(async () => { pending = hook.current.actions.refreshAfterReport(); await hook.current.actions.loadSets(scope); });
  await act(async () => { older.resolve({ source: 'live', sets: [{ id: 'old' }], pageInfo }); expect(await pending).toBe(false); });
  expect(hook.current.state.sets).toEqual([{ id: 'new' }]);
});
