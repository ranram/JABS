import type { NoticeSink } from './operatorNotice';
import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import { useTranslation } from 'react-i18next';
import { gameIdForStartggVideogame, type GameId } from '@shared/gameProfiles';
import type {
  RecentTournament,
  SetSummary,
  StartggEvent,
  StartggPageInfo,
  StartggSetsResult,
  StartggPhaseGroupsResult,
  StartggResultMeta,
  StartggSetScope,
  StartggStreamAssignment
} from '@shared/models';
import { normalizeTournamentSlug } from '@shared/startgg';
import type { StartggGateway } from '@shared/startggGateway';
import { errorMessage, localizedScopeLabel, setScopeKey } from './operatorUtils';
import { useBracketBrowserState } from './bracketBrowserState';
import type { BracketController } from './bracketController';

type UseBracketBrowserOptions = {
  onContextChange?(event?: StartggEvent): Promise<void>;
  startgg: StartggGateway;
  setMessage: NoticeSink;
  setLoading: Dispatch<SetStateAction<boolean>>;
  setTokenVerified: Dispatch<SetStateAction<boolean>>;
};

export function useBracketBrowser({
  onContextChange,
  startgg,
  setMessage,
  setLoading,
  setTokenVerified
}: UseBracketBrowserOptions): BracketController {
  const { t } = useTranslation('operator');
  const { state, setField, patch, reset } = useBracketBrowserState();
  const {
    tournamentSlug,
    events,
    selectedEventId,
    selectedPhaseId,
    stationNumber,
    setScope,
    sets,
    setSearch,
    setSearchCatalog,
    setSearchCatalogKey,
    setPageInfo
  } = state;
  const setTournamentSlug = (value: SetStateAction<string>) => setField('tournamentSlug', value);
  const setRecentTournaments = (value: SetStateAction<RecentTournament[]>) => setField('recentTournaments', value);
  const setSelectionGameId = (value: SetStateAction<GameId | ''>) => setField('selectionGameId', value);
  const setStationNumber = (value: SetStateAction<string>) => setField('stationNumber', value);
  const setSets = (value: SetStateAction<SetSummary[]>) => setField('sets', value);
  const setStreamAssignments = (value: SetStateAction<StartggStreamAssignment[]>) =>
    setField('streamAssignments', value);
  const setSetSearch = (value: SetStateAction<string>) => setField('setSearch', value);
  const setSetSearchCatalog = (value: SetStateAction<SetSummary[] | undefined>) => setField('setSearchCatalog', value);
  const setSetSearchCatalogKey = (value: SetStateAction<string | undefined>) => setField('setSearchCatalogKey', value);
  const setSetSearchLoading = (value: SetStateAction<boolean>) => setField('setSearchLoading', value);
  const setSetSearchProgress = (value: SetStateAction<{ loaded: number; total: number } | undefined>) =>
    setField('setSearchProgress', value);
  const setSetPageInfo = (value: SetStateAction<StartggPageInfo | undefined>) => setField('setPageInfo', value);
  const setSearchRequestRef = useRef(0);
  const loadedContextRef = useRef({ slug: '', eventId: '' });
  const setPageRequestRef = useRef(0);
  const setPageLoadingRef = useRef(false);
  const setScopeRef = useRef<StartggSetScope | undefined>(undefined);
  const setSearchLoadingKeyRef = useRef<string | undefined>(undefined);
  const currentSetScopeKey = setScopeKey(setScope);
  const searchCatalogIsCurrent = setSearchCatalog !== undefined && setSearchCatalogKey === currentSetScopeKey;

  async function loadAllPhaseGroups(phaseId: string): Promise<StartggPhaseGroupsResult> {
    const pageSize = 100;
    const first = await startgg.phaseGroups(phaseId, 1, pageSize);
    recordResult(first);
    const byId = new Map(first.phaseGroups.map((group) => [group.id, group]));
    for (let page = 2; page <= first.pageInfo.totalPages; page += 1) {
      const response = await startgg.phaseGroups(phaseId, page, pageSize);
      recordResult(response);
      response.phaseGroups.forEach((group) => byId.set(group.id, group));
    }
    const phaseGroups = [...byId.values()];
    return {
      ...first,
      phaseGroups,
      pageInfo: {
        page: 1,
        perPage: Math.max(1, phaseGroups.length),
        total: Math.max(first.pageInfo.total, phaseGroups.length),
        totalPages: phaseGroups.length > 0 ? 1 : 0
      }
    };
  }

  function recordResult(result: StartggResultMeta): void {
    setTokenVerified(result.source === 'live');
  }

  function recordFailure(): void {
    setTokenVerified(false);
  }

  function recordSetRefresh(result: StartggResultMeta): void {
    setField('bracketRefresh', {
      source: result.source,
      at: new Date().toISOString()
    });
  }

  function setPaging(loading: boolean): void {
    setPageLoadingRef.current = loading;
    setField('setPageLoading', loading);
  }

  function replaceSetScope(scope: StartggSetScope | undefined): void {
    if (setScopeKey(scope) !== setScopeKey(setScopeRef.current)) {
      patch({ bracketRefresh: undefined });
      resetSearchCatalog(true);
      setPageRequestRef.current += 1;
      setPaging(false);
    }
    setScopeRef.current = scope;
    setField('setScope', scope);
  }

  async function readSetPage(
    scope: StartggSetScope,
    page: number,
    requestId: number,
    onLoaded?: (response: StartggSetsResult) => void,
    background = false
  ) {
    if (!background) setLoading(true);
    try {
      const response = await startgg.sets(scope, page);
      if (requestId === setPageRequestRef.current) {
        recordResult(response);
        recordSetRefresh(response);
        patch({ sets: response.sets, setPageInfo: response.pageInfo });
        onLoaded?.(response);
      }
      return response;
    } finally {
      if (requestId === setPageRequestRef.current) {
        if (background) setPaging(false);
        else setLoading(false);
      }
    }
  }

  function announceInitialSets(
    result: PromiseSettledResult<StartggSetsResult>,
    notices: Array<string | undefined>,
    label: 'messages.showingEventSets' | 'messages.showingPhaseSets',
    tone: 'success' | 'error' | 'warning'
  ) {
    if (result.status === 'fulfilled') {
      notices.push(t(label, { shown: result.value.sets.length, total: result.value.pageInfo.total }));
    } else {
      recordFailure();
      notices.push(t('messages.setsFailed', { message: errorMessage(result.reason, t('messages.loadSetsFailed')) }));
      tone = 'error';
    }
    setMessage(notices.filter(Boolean).join(' '), tone);
  }

  const searchAbort = useRef<AbortController | undefined>(undefined);
  useEffect(() => () => {
    searchAbort.current?.abort();
    setSearchRequestRef.current += 1;
  }, []);

  function resetSearchCatalog(clearSearch = false): void {
    searchAbort.current?.abort();
    setSearchRequestRef.current += 1;
    setSearchLoadingKeyRef.current = undefined;
    patch({
      ...(clearSearch ? { setSearch: '' } : {}),
      setSearchCatalog: undefined,
      setSearchCatalogKey: undefined,
      setSearchLoading: false,
      setSearchProgress: undefined
    });
  }

  function cancelSetSearch(): void {
    searchAbort.current?.abort();
    setSearchRequestRef.current += 1;
    setSearchLoadingKeyRef.current = undefined;
    patch({
      setSearchCatalogKey: undefined,
      setSearchLoading: false,
      setSearchProgress: undefined
    });
  }

  async function ensureCompleteSetSearchCatalog(scope = setScope, forceRefresh = false): Promise<void> {
    if (!scope) return;
    const scopeKey = setScopeKey(scope)!;
    if (!forceRefresh && setSearchCatalogKey === scopeKey && setSearchCatalog !== undefined) return;
    if (setSearchLoadingKeyRef.current === scopeKey) return;

    if (!forceRefresh && setPageInfo && setPageInfo.totalPages <= 1) {
      setSetSearchCatalog(sets);
      setSetSearchCatalogKey(scopeKey);
      return;
    }

    const requestId = setSearchRequestRef.current + 1;
    setSearchRequestRef.current = requestId;
    setSearchLoadingKeyRef.current = scopeKey;
    setSetSearchLoading(true);
    searchAbort.current?.abort();
    const controller = new AbortController();
    searchAbort.current = controller;
    try {
      const firstPage = await startgg.sets(scope, 1, 20, controller.signal);
      if (setSearchRequestRef.current !== requestId) return;
      recordResult(firstPage);
      const byId = new Map(firstPage.sets.map((set) => [set.id, set]));
      setSetSearchCatalog([...byId.values()]);
      setSetSearchCatalogKey(scopeKey);
      setSetSearchProgress({ loaded: 1, total: firstPage.pageInfo.totalPages });
      for (let page = 2; page <= firstPage.pageInfo.totalPages; page += 2) {
        if (setSearchRequestRef.current !== requestId) return;
        const pages = [page, page + 1].filter((candidate) => candidate <= firstPage.pageInfo.totalPages);
        const responses = await Promise.all(pages.map((candidate) => startgg.sets(scope, candidate, 20, controller.signal)));
        for (const response of responses) {
          recordResult(response);
          for (const set of response.sets) byId.set(set.id, set);
        }
        if (setSearchRequestRef.current !== requestId) return;
        setSetSearchProgress({
          loaded: Math.min(page + responses.length - 1, firstPage.pageInfo.totalPages),
          total: firstPage.pageInfo.totalPages
        });
        setSetSearchCatalog([...byId.values()]);
      }
      if (setSearchRequestRef.current !== requestId) return;
      setSetSearchCatalog([...byId.values()]);
      setSetSearchCatalogKey(scopeKey);
    } catch (error) {
      if (setSearchRequestRef.current !== requestId) return;
      recordFailure();
      // Clearing the catalog key lets the next search or Queued filter retry failed pages.
      setSetSearchCatalogKey(undefined);
      setMessage(errorMessage(error, t('messages.loadSearch')), 'error');
    } finally {
      if (setSearchRequestRef.current === requestId) {
        setSearchLoadingKeyRef.current = undefined;
        setSetSearchLoading(false);
        setSetSearchProgress(undefined);
      }
    }
  }

  async function clearCachedBracketData(): Promise<void> {
    if (!window.confirm(t('messages.clearCacheConfirm'))) return;

    setLoading(true);
    try {
      await startgg.clearStartggCache();
      setSearchRequestRef.current += 1;
      setPageRequestRef.current += 1;
      setSearchLoadingKeyRef.current = undefined;
      setPageLoadingRef.current = false;
      setScopeRef.current = undefined;
      reset();
      loadedContextRef.current = { slug: '', eventId: '' };
      recordFailure();
      setMessage(t('messages.cacheCleared'), 'success');
    } catch (error) {
      setMessage(errorMessage(error, t('messages.clearCacheFailed')), 'error');
    } finally {
      setLoading(false);
    }
  }

  function unloadTournament(): void {
    loadedContextRef.current = { slug: '', eventId: '' };
    setSearchRequestRef.current += 1;
    setPageRequestRef.current += 1;
    setSearchLoadingKeyRef.current = undefined;
    setPageLoadingRef.current = false;
    setScopeRef.current = undefined;
    patch({
      tournamentSlug: '',
      loadedTournamentSlug: '',
      bracketRefresh: undefined,
      events: [],
      selectedEventId: '',
      selectionGameId: '',
      phases: [],
      selectedPhaseId: '',
      phaseGroups: [],
      selectedPhaseGroupId: '',
      phaseGroupPageInfo: undefined,
      stationNumber: '',
      setScope: undefined,
      sets: [],
      streamAssignments: [],
      setSearch: '',
      setSearchCatalog: undefined,
      setSearchCatalogKey: undefined,
      setSearchLoading: false,
      setSearchProgress: undefined,
      setPageInfo: undefined,
      setPageLoading: false
    });
    setMessage(t('messages.tournamentUnloaded'), 'success');
  }

  async function loadEvents(slug = tournamentSlug): Promise<void> {
    let normalizedSlug: string;
    try {
      normalizedSlug = normalizeTournamentSlug(slug);
    } catch (error) {
      setMessage(errorMessage(error, t('messages.tournamentRequired')), 'error');
      return;
    }

    setLoading(true);
    let loadingSetPage = false;
    try {
      const response = await startgg.events(normalizedSlug);
      recordResult(response);
      const previous = loadedContextRef.current;
      const retainedEvent =
        previous.slug === normalizedSlug
          ? response.events.find((event) => String(event.id) === previous.eventId)
          : undefined;
      const nextEvent = retainedEvent ?? response.events[0];
      const firstEventId = nextEvent ? String(nextEvent.id) : '';
      if (previous.slug !== normalizedSlug || previous.eventId !== firstEventId) await onContextChange?.(nextEvent);
      loadedContextRef.current = { slug: normalizedSlug, eventId: firstEventId };
      patch({
        tournamentSlug: normalizedSlug,
        loadedTournamentSlug: normalizedSlug,
        events: response.events,
        selectedEventId: firstEventId,
        selectionGameId: gameIdForStartggVideogame(nextEvent?.videogame) ?? '',
        phases: [],
        selectedPhaseId: '',
        phaseGroups: [],
        selectedPhaseGroupId: '',
        phaseGroupPageInfo: undefined,
        stationNumber: '',
        sets: [],
        streamAssignments: [],
        setPageInfo: undefined
      });
      replaceSetScope(undefined);
      setRecentTournaments((current) =>
        [
          { slug: normalizedSlug, openedAt: new Date().toISOString() },
          ...current.filter((tournament) => tournament.slug !== normalizedSlug)
        ].slice(0, 8)
      );
      const streamQueueRequest = startgg
        .streamQueue(normalizedSlug)
        .then((streamQueue) => {
          recordResult(streamQueue);
          setStreamAssignments(streamQueue.assignments);
        })
        .catch(() => setStreamAssignments([]));
      if (firstEventId) {
        const eventNotice =
          response.warning === 'recent-history-not-saved' ? t('messages.recentHistoryNotSaved') : undefined;
        loadingSetPage = true;
        await Promise.all([streamQueueRequest, selectEvent(firstEventId, eventNotice, response.events)]);
      } else {
        await streamQueueRequest;
        const noEventsNotice = t('messages.noEvents');
        setMessage(
          response.warning === 'recent-history-not-saved'
            ? `${noEventsNotice} ${t('messages.recentHistoryNotSaved')}`
            : noEventsNotice,
          'warning'
        );
      }
    } catch (error) {
      recordFailure();
      setMessage(errorMessage(error, t('messages.loadEventsFailed')), 'error');
    } finally {
      if (!loadingSetPage) setLoading(false);
    }
  }

  async function selectEvent(eventId: string, leadingNotice?: string, availableEvents = events): Promise<void> {
    const event = availableEvents.find((candidate) => String(candidate.id) === eventId);
    if (loadedContextRef.current.eventId !== eventId) {
      setLoading(true);
      try {
        await onContextChange?.(event);
        loadedContextRef.current = { ...loadedContextRef.current, eventId };
      } catch (error) {
        setMessage(errorMessage(error, t('messages.tournamentUnloadFailed')), 'error');
        setLoading(false);
        return;
      }
    }
    patch({
      selectedEventId: eventId,
      selectionGameId: gameIdForStartggVideogame(event?.videogame) ?? '',
      selectedPhaseId: '',
      selectedPhaseGroupId: '',
      phases: [],
      phaseGroups: [],
      phaseGroupPageInfo: undefined,
      stationNumber: '',
      sets: [],
      setSearch: '',
      setPageInfo: undefined
    });

    if (!eventId) {
      replaceSetScope(undefined);
      setLoading(false);
      return;
    }

    const scope: StartggSetScope = { type: 'event', eventId };
    replaceSetScope(scope);
    const requestId = ++setPageRequestRef.current;
    const [setResult, phaseResult] = await Promise.allSettled([
      readSetPage(scope, 1, requestId),
      startgg.phases(eventId).then((response) => {
        if (requestId === setPageRequestRef.current) setField('phases', response.phases);
        return response;
      })
    ]);
    if (requestId === setPageRequestRef.current) {
      if (phaseResult.status === 'fulfilled') {
        recordResult(phaseResult.value);
        const notice = t('messages.loadedPhases', { count: phaseResult.value.phases.length });
        announceInitialSets(setResult, [leadingNotice, notice], 'messages.showingEventSets', leadingNotice ? 'warning' : 'success');
      } else {
        recordFailure();
        const notice = t('messages.phasesFailed', { message: errorMessage(phaseResult.reason, t('messages.loadPhasesFailed')) });
        announceInitialSets(setResult, [leadingNotice, notice], 'messages.showingEventSets', 'error');
      }
    }
  }

  async function selectPhase(phaseId: string): Promise<void> {
    patch({ selectedPhaseId: phaseId, selectedPhaseGroupId: '', phaseGroups: [], phaseGroupPageInfo: undefined, stationNumber: '' });
    if (!selectedEventId) {
      setMessage(t('messages.selectEvent'), 'warning');
      return;
    }
    if (!phaseId) {
      await loadSets({ type: 'event', eventId: selectedEventId }, 1);
      return;
    }

    const scope: StartggSetScope = { type: 'phase', eventId: selectedEventId, phaseId };
    replaceSetScope(scope);
    const requestId = ++setPageRequestRef.current;
    const [setResult, groupResult] = await Promise.allSettled([
      readSetPage(scope, 1, requestId),
      loadAllPhaseGroups(phaseId).then((response) => {
        if (requestId === setPageRequestRef.current) {
          patch({ phaseGroups: response.phaseGroups, phaseGroupPageInfo: response.pageInfo });
        }
        return response;
      })
    ]);
    if (requestId === setPageRequestRef.current) {
      if (groupResult.status === 'fulfilled') {
        recordResult(groupResult.value);
        const notice = t('messages.loadedPools', {
          shown: groupResult.value.phaseGroups.length,
          total: groupResult.value.pageInfo.total
        });
        announceInitialSets(setResult, [notice], 'messages.showingPhaseSets', 'success');
      } else {
        recordFailure();
        const notice = t('messages.poolsFailed', { message: errorMessage(groupResult.reason, t('messages.loadPoolsFailed')) });
        announceInitialSets(setResult, [notice], 'messages.showingPhaseSets', 'error');
      }
    }
  }

  async function loadPhaseGroups(_page: number): Promise<void> {
    if (!selectedPhaseId) return;
    setLoading(true);
    try {
      const response = await loadAllPhaseGroups(selectedPhaseId);
      patch({ phaseGroups: response.phaseGroups, phaseGroupPageInfo: response.pageInfo });
      setMessage(
        t('messages.loadedPools', { shown: response.phaseGroups.length, total: response.pageInfo.total }),
        'success'
      );
    } catch (error) {
      recordFailure();
      setMessage(errorMessage(error, t('messages.loadPoolsFailed')), 'error');
    } finally {
      setLoading(false);
    }
  }

  async function selectPhaseGroup(phaseGroupId: string): Promise<void> {
    patch({ selectedPhaseGroupId: phaseGroupId, stationNumber: '' });
    if (!selectedEventId || !selectedPhaseId) {
      setMessage(t('messages.selectPhase'), 'warning');
      return;
    }
    const scope: StartggSetScope = phaseGroupId
      ? { type: 'phaseGroup', eventId: selectedEventId, phaseGroupId }
      : { type: 'phase', eventId: selectedEventId, phaseId: selectedPhaseId };
    await loadSets(scope, 1);
  }

  async function browseStation(): Promise<void> {
    const parsedStationNumber = Number(stationNumber);
    if (!selectedEventId) {
      setMessage(t('messages.selectEvent'), 'warning');
      return;
    }
    if (!Number.isSafeInteger(parsedStationNumber) || parsedStationNumber < 1) {
      setMessage(t('messages.positiveStation'), 'warning');
      return;
    }
    patch({ selectedPhaseId: '', selectedPhaseGroupId: '', phaseGroups: [], phaseGroupPageInfo: undefined });
    await loadSets({ type: 'station', eventId: selectedEventId, stationNumber: parsedStationNumber }, 1);
  }

  async function browseAllEventSets(): Promise<void> {
    if (!selectedEventId) {
      setMessage(t('messages.selectEvent'), 'warning');
      return;
    }
    patch({ selectedPhaseId: '', selectedPhaseGroupId: '', phaseGroups: [], phaseGroupPageInfo: undefined, stationNumber: '' });
    await loadSets({ type: 'event', eventId: selectedEventId }, 1);
  }

  async function loadSets(scope = setScope, page = 1, keepListedSetsUsable = false): Promise<void> {
    if (!scope) {
      setMessage(t('messages.selectEvent'), 'warning');
      return;
    }
    const background = keepListedSetsUsable && Boolean(setPageInfo) && setScopeKey(scope) === currentSetScopeKey;
    const refreshActiveSearch = Boolean(setSearch.trim() && searchCatalogIsCurrent);
    replaceSetScope(scope);
    const requestId = ++setPageRequestRef.current;
    setPaging(background);
    let searchRefresh: Promise<void> | undefined;
    try {
      const [setsResult, queueResult] = await Promise.allSettled([
        readSetPage(
          scope, page, requestId,
          () => {
            resetSearchCatalog();
            if (refreshActiveSearch) searchRefresh = ensureCompleteSetSearchCatalog(scope, true);
          },
          background
        ),
        tournamentSlug
          ? startgg.streamQueue(tournamentSlug).then((response) => {
              if (requestId === setPageRequestRef.current) setStreamAssignments(response.assignments);
            })
          : Promise.resolve()
      ]);
      if (requestId !== setPageRequestRef.current) return;
      if (setsResult.status === 'rejected') throw setsResult.reason;
      const response = setsResult.value;
      if (setScopeKey(setScopeRef.current) !== setScopeKey(scope)) return;
      setMessage(
        t('messages.showingScopeSets', {
          shown: response.sets.length,
          total: response.pageInfo.total,
          scope: localizedScopeLabel(scope)
        }) + (queueResult.status === 'rejected' ? ` ${t('selector.streamRefreshFailed')}` : ''),
        queueResult.status === 'rejected' ? 'warning' : 'success'
      );
    } catch (error) {
      if (requestId !== setPageRequestRef.current) return;
      recordFailure();
      setMessage(errorMessage(error, t('messages.loadSetsFailed')), 'error');
    }
    await searchRefresh;
  }

  async function loadMoreSets(): Promise<void> {
    if (!setScope || !setPageInfo || setPageLoadingRef.current || setPageInfo.page >= setPageInfo.totalPages) return;
    const scope = setScope;
    const scopeKey = setScopeKey(scope);
    const nextPage = setPageInfo.page + 1;
    const requestId = setPageRequestRef.current;
    setPaging(true);
    try {
      const response = await startgg.sets(scope, nextPage);
      if (setPageRequestRef.current !== requestId || setScopeKey(setScopeRef.current) !== scopeKey) return;
      recordResult(response);
      setSets((current) => {
        const byId = new Map(current.map((set) => [set.id, set]));
        for (const set of response.sets) byId.set(set.id, set);
        return [...byId.values()];
      });
      setSetPageInfo(response.pageInfo);
    } catch (error) {
      if (setPageRequestRef.current !== requestId) return;
      recordFailure();
      setMessage(errorMessage(error, t('messages.loadSetsFailed')), 'error');
    } finally {
      if (setPageRequestRef.current === requestId) {
        setPaging(false);
      }
    }
  }

  async function refreshAfterReport(): Promise<boolean> {
    if (!setScope) return true;
    const requestId = ++setPageRequestRef.current;
    try {
      setPaging(false);
      const [response, streamQueue] = await Promise.all([
        startgg.sets(setScope, 1),
        tournamentSlug ? startgg.streamQueue(tournamentSlug) : Promise.resolve(undefined)
      ]);
      if (requestId !== setPageRequestRef.current || setScopeKey(setScopeRef.current) !== setScopeKey(setScope)) return false;
      recordResult(response);
      setSets(response.sets);
      setSetPageInfo(response.pageInfo);
      recordSetRefresh(response);
      if (streamQueue) {
        recordResult(streamQueue);
        setStreamAssignments(streamQueue.assignments);
      }
      resetSearchCatalog();
      return true;
    } catch {
      if (requestId === setPageRequestRef.current) resetSearchCatalog();
      return false;
    }
  }

  return {
    state: {
      ...state,
      tournamentLoaded: Boolean(state.loadedTournamentSlug),
      searchCatalogIsCurrent
    },
    actions: {
      setTournamentSlug,
      setRecentTournaments,
      setSelectionGameId,
      setStationNumber,
      setSetSearch,
      ensureCompleteSetSearchCatalog,
      cancelSetSearch,
      unloadTournament,
      clearCachedBracketData,
      loadEvents,
      selectEvent,
      selectPhase,
      loadPhaseGroups,
      selectPhaseGroup,
      browseStation,
      browseAllEventSets,
      loadSets,
      loadMoreSets,
      refreshAfterReport
    }
  };
}
