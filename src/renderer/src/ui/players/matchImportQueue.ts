import type { StartggEvent } from '@shared/models';
import type { MatchPage } from '@shared/matchHistory';
import { normalizeTournamentSlug } from '@shared/startgg';
import { api, LocalApiError } from '../../api';

export type EventChoice = StartggEvent & { slug: string; videogame: NonNullable<StartggEvent['videogame']> };
const smashTeamFormat =
  /\b(?:doubles|double trouble|dobles|2\s*(?:vs?\.?|x|×)\s*2|squad[\s_-]*strike|squads|duos|parejas)\b/i;

export function eligibleForImport(event: StartggEvent) {
  if (event.videogame?.id !== '1386') return true;
  const name = event.name.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('_', ' ');
  return !event.isTeam && !smashTeamFormat.test(name);
}

export function tournamentSlugs(text: string) {
  return [
    ...new Set(
      text
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => normalizeTournamentSlug(s).toLowerCase())
    )
  ];
}

function delay(ms: number, signal: AbortSignal) {
  signal.throwIfAborted();
  if (ms <= 0) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop);
      resolve();
    }, ms);
    function stop() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    signal.addEventListener('abort', stop, { once: true });
  });
}

// Share pacing between discovery, previews and retries, including after cancellation.
let nextRequest = 0;
export async function paced<T>(signal: AbortSignal, wait: () => void, request: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    while (nextRequest > Date.now()) await delay(nextRequest - Date.now(), signal);
    signal.throwIfAborted();
    nextRequest = Date.now() + 1500;
    try {
      const response = await request();
      signal.throwIfAborted();
      return response;
    } catch (e) {
      if (!(e instanceof LocalApiError) || e.code === 'query-complexity' || attempt >= 2) throw e;
      if (e.status === 429) {
        nextRequest = Date.now() + 60000;
        wait();
      } else if (![502, 503, 504].includes(e.status)) throw e;
    }
  }
}

export function emptyPage(): MatchPage {
  return { players: {}, results: [], skipped: 0, pages: 1, excluded: [] };
}

export async function readEvent(
  id: string,
  signal: AbortSignal,
  wait: () => void,
  progress: (page: number, total: number) => void
) {
  // Changing page size changes every offset. Restart only the affected event.
  for (const perPage of [20, 10, 5]) {
    try {
      return await readPages(id, signal, wait, progress, perPage);
    } catch (error) {
      if (!(error instanceof LocalApiError) || error.code !== 'query-complexity') throw error;
    }
  }
  return readPages(id, signal, wait, progress, 1);
}
async function readPages(
  id: string,
  signal: AbortSignal,
  wait: () => void,
  progress: (page: number, total: number) => void,
  perPage: number
) {
  const data = emptyPage();
  const seen = new Set<string>();
  for (let page = 1; page <= data.pages; page++) {
    progress(page, data.pages);
    const next = await paced(signal, wait, () => api.matchPage(id, page, perPage));
    if (page === 1) data.pages = next.pages;
    Object.assign(data.players, next.players);
    for (const row of next.results)
      if (!seen.has(row.id)) {
        seen.add(row.id);
        data.results.push(row);
      }
    data.excluded.push(...next.excluded);
    data.skipped += next.skipped;
  }
  return data;
}

export function combine(events: EventChoice[], pages: Map<string, MatchPage>) {
  const batch = emptyPage();
  const labels: Record<string, string> = {};
  for (const event of events) {
    const page = pages.get(event.id);
    if (!page) continue;
    const key = (id: string) => event.id + '-' + id;
    for (const [id, p] of Object.entries(page.players)) batch.players[key(id)] = p;
    for (const row of page.results) {
      labels[row.id] = event.slug + ' · ' + event.name;
      batch.results.push({ ...row, winner: key(row.winner), loser: key(row.loser) });
    }
    batch.skipped += page.skipped;
    batch.excluded.push(...page.excluded);
  }
  batch.results.sort((a, b) => b.played - a.played);
  return { batch, labels };
}
