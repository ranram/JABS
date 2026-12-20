import type { SelectedSetState, SetGameCharacterSelection, ReportOutcome } from './models';
import { scoreLimitForMatch } from './gameProfiles';

export type ReportableStartggResult = {
  outcome?: ReportOutcome;
  setId: string;
  winnerId: string;
  winnerName: string;
  winnerScore: number;
  loserScore: number;
  gameData?: StartggReportedGame[];
};

export type StartggReportedGame = {
  gameNum: number;
  winnerId: string;
  selections?: SetGameCharacterSelection[];
};

export type StartggReportReadiness =
  | { ready: true; result: ReportableStartggResult }
  | {
      ready: false;
      reason: string;
      reasonCode:
        | 'already-complete'
        | 'upstream-reset'
        | 'invalid-winner'
        | 'set-missing'
        | 'exhibition-local-only'
        | 'entrants-missing'
        | 'offline-format-required'
        | 'format-unavailable'
        | 'score-incomplete'
        | 'history-mismatch';
      bestOf?: number;
      target?: number;
    };

export function startggReportReadiness(selectedSet: SelectedSetState, outcome?: ReportOutcome): StartggReportReadiness {
  if (selectedSet.upstreamReset && !outcome) {
    return {
      ready: false,
      reasonCode: 'upstream-reset',
      reason: 'Reset or update the local score before reporting this result.'
    };
  }
  if (selectedSet.state === '3') {
    return { ready: false, reason: 'This set is already marked complete on start.gg.', reasonCode: 'already-complete' };
  }
  if (!selectedSet.setId) {
    return { ready: false, reason: 'Load a start.gg set before reporting a result.', reasonCode: 'set-missing' };
  }
  if (selectedSet.matchFormat === 'first-to' || selectedSet.matchFormat === 'topanga') {
    return {
      ready: false,
      reason: 'Exhibition scores stay in JABS and cannot be reported to start.gg.',
      reasonCode: 'exhibition-local-only'
    };
  }
  if (!selectedSet.playerOne.entrantId || !selectedSet.playerTwo.entrantId) {
    return {
      ready: false,
      reason: 'Both start.gg entrant IDs are required to report a result.',
      reasonCode: 'entrants-missing'
    };
  }

  if (outcome) {
    const players = [selectedSet.playerOne, selectedSet.playerTwo];
    const winner = players.find((player) => player.entrantId === outcome.winnerId);
    if (!winner) return { ready: false, reasonCode: 'invalid-winner', reason: 'Choose the winning entrant.' };
    const loser = winner === selectedSet.playerOne ? selectedSet.playerTwo : selectedSet.playerOne;
    return {
      ready: true,
      result: {
        setId: selectedSet.setId,
        winnerId: winner.entrantId,
        winnerName: winner.name,
        winnerScore: winner.score,
        loserScore: loser.score,
        outcome
      }
    };
  }
  if (selectedSet.offlineFormatConfirmed === false && selectedSet.startggBestOf === undefined) {
    return {
      ready: false,
      reasonCode: 'offline-format-required',
      reason: 'Choose Best of 3 or Best of 5 in the stream editor before reporting.'
    };
  }
  const offlineFormat = selectedSet.startggBestOf === undefined &&
    selectedSet.offlineFormatConfirmed && [3, 5].includes(selectedSet.bestOf);
  if (!offlineFormat && selectedSet.startggBestOf !== selectedSet.bestOf) {
    return {
      ready: false,
      reasonCode: 'format-unavailable',
      reason: 'Check the set’s Best of format on start.gg and reload the set to report a score.'
    };
  }
  const target = scoreLimitForMatch(selectedSet);
  const oneWon = selectedSet.playerOne.score === target && selectedSet.playerTwo.score < target;
  const twoWon = selectedSet.playerTwo.score === target && selectedSet.playerOne.score < target;
  if (!oneWon && !twoWon) {
    return {
      ready: false,
      reason: `Complete the local score first. This best-of-${selectedSet.bestOf} ends at ${target} wins.`,
      reasonCode: 'score-incomplete',
      bestOf: selectedSet.bestOf,
      target
    };
  }

  const winner = oneWon ? selectedSet.playerOne : selectedSet.playerTwo;
  const loser = oneWon ? selectedSet.playerTwo : selectedSet.playerOne;
  let gameData: StartggReportedGame[] | undefined;
  if (selectedSet.gameHistory !== undefined) {
    const playerOneWins = selectedSet.gameHistory.filter(
      (game) => game.winnerId === selectedSet.playerOne.entrantId
    ).length;
    const playerTwoWins = selectedSet.gameHistory.filter(
      (game) => game.winnerId === selectedSet.playerTwo.entrantId
    ).length;
    const hasUnknownWinner = selectedSet.gameHistory.some(
      (game) => game.winnerId !== selectedSet.playerOne.entrantId && game.winnerId !== selectedSet.playerTwo.entrantId
    );
    if (
      hasUnknownWinner ||
      playerOneWins !== selectedSet.playerOne.score ||
      playerTwoWins !== selectedSet.playerTwo.score
    ) {
      return {
        ready: false,
        reason: 'Recorded game history does not match the live score. Correct or reset the score before reporting.',
        reasonCode: 'history-mismatch'
      };
    }
    gameData = selectedSet.gameHistory.map((game, index) => ({
      gameNum: index + 1,
      winnerId: game.winnerId,
      ...(game.selections?.length ? { selections: game.selections.map((selection) => ({ ...selection })) } : {})
    }));
  }
  return {
    ready: true,
    result: {
      setId: selectedSet.setId,
      winnerId: winner.entrantId,
      winnerName: winner.name,
      winnerScore: winner.score,
      loserScore: loser.score,
      gameData
    }
  };
}
