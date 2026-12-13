import { createContext } from 'react';
import type { BracketBrowserState } from '../operator/bracketBrowserState';
export const LoadedTournamentContext = createContext<
  Pick<BracketBrowserState, 'loadedTournamentSlug' | 'events' | 'selectedEventId'> | undefined
>(undefined);
