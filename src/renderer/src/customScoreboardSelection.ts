import type { GameId } from '@shared/gameProfiles';
import type { SelectedSetState } from '@shared/models';

export function automaticScoreboardSelection(stylingGameId: GameId): Partial<SelectedSetState> {
  return { stylingGameId, cabinets: undefined, customScoreboardId: undefined, customScoreboardRevision: undefined };
}

export function customScoreboardSelection(
  customScoreboardId?: string,
  customScoreboardRevision?: string
): Partial<SelectedSetState> {
  return { cabinets: undefined, customScoreboardId, customScoreboardRevision };
}
