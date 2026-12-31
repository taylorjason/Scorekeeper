import type { AppData, Game, Match, Player, ScoreEntry } from '../src/types';

const T0 = Date.UTC(2026, 0, 2, 20);

export function player(id: number, displayName: string, extra: Partial<Player> = {}): Player {
  return { id, displayName, color: '#3b82f6', active: true, createdAt: T0 + id, ...extra };
}

export function game(id: number, name: string, extra: Partial<Game> = {}): Game {
  return { id, name, scoringMode: 'high', createdAt: T0 + id, ...extra };
}

export function match(id: number, extra: Partial<Match> = {}): Match {
  return { id, gameNightId: 1, gameId: 1, playerIds: [1, 2], status: 'active', createdAt: T0 + id, ...extra };
}

/** Score entries for one match, one array of player scores per round. */
export function rounds(matchId: number, playerIds: number[], scores: number[][], firstId = 1): ScoreEntry[] {
  let id = firstId;
  return scores.flatMap((round, r) => round.map((value, i) => ({
    id: id++, matchId, playerId: playerIds[i], roundNumber: r + 1, value, createdAt: T0 + (r + 1) * 60_000,
  })));
}

export function appData(extra: Partial<AppData> = {}): AppData {
  return {
    players: [player(1, 'Ann'), player(2, 'Ben')],
    games: [game(1, 'Dice')],
    gameNights: [{ id: 1, title: 'Friday', date: '2026-01-02', createdAt: T0 }],
    matches: [match(1)],
    scoreEntries: rounds(1, [1, 2], [[10, 5], [3, 8]]),
    exportedAt: T0,
    version: '1.0.0',
    ...extra,
  };
}

/** Everything but the export time, which changes on every export. */
export function records({ players, games, gameNights, matches, scoreEntries }: AppData) {
  return { players, games, gameNights, matches, scoreEntries };
}
