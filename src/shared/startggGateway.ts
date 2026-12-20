import type {
  ReportOutcome,
  StartggEventsResult,
  StartggPhaseGroupsResult,
  StartggPhasesResult,
  StartggQuickReportResult,
  StartggSetInspectionResult,
  StartggSetScope,
  StartggSetsResult,
  StartggStreamQueueResult
} from './models';

export type StartggSetContext = {
  eventId?: string;
  tournamentSlug?: string;
  assetCatalogSlug?: string;
};

export type StartggQuickReportInput = {
  assetCatalogSlug?: string;
  outcome?: ReportOutcome;
  setId: string;
  gameId: string;
  expected: {
    state?: string;
    bestOf?: number;
    playerOneEntrantId: string;
    playerTwoEntrantId: string;
    playerOneScore: number;
    playerTwoScore: number;
  };
  playerOneScore: number;
  playerTwoScore: number;
  gameHistory?: Array<{
    winnerId: string;
    selections?: Array<{ entrantId: string; character: string }>;
  }>;
  confirmed: true;
};

/**
 * The start.gg operations used by bracket browsing and Quick Score,
 * implemented through the desktop loopback service.
 */
export interface StartggGateway {
  saveOfflineFormat(eventId: string, bestOf: number): Promise<{ bestOf: number }>;
  clearStartggCache(): Promise<{ cleared: true }>;
  events(tournamentSlug: string): Promise<StartggEventsResult>;
  streamQueue(tournamentSlug: string): Promise<StartggStreamQueueResult>;
  phases(eventId: string): Promise<StartggPhasesResult>;
  phaseGroups(phaseId: string, page?: number, perPage?: number): Promise<StartggPhaseGroupsResult>;
  sets(scope: StartggSetScope, page?: number, perPage?: number, signal?: AbortSignal): Promise<StartggSetsResult>;
  inspectStartggSet(
    setId: string,
    gameId: string,
    context?: StartggSetContext
  ): Promise<StartggSetInspectionResult>;
  quickReportStartggSet(input: StartggQuickReportInput): Promise<StartggQuickReportResult>;
}
