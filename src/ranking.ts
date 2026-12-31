// The one place that decides who is ahead and who won, for every scoring mode.
import { getPlayerCurrentPhase, getTotalPhases } from './round-entry';
import type { Game, Match, ScoreEntry } from './types';

export interface Standing {
  playerId: number;
  total: number;
  /** Phase 10 only: the phase being played, one past the last when all are done. */
  phase?: number;
  /** 0-based. Players who share a place have the same rank. */
  rank: number;
}

export type GameRules = Pick<Game, 'scoringMode' | 'roundLabels'>;

/** Used when a match refers to a game that no longer exists. */
export const DEFAULT_RULES: GameRules = { scoringMode: 'high' };

const round6 = (n: number): number => Math.round(n * 1e6) / 1e6; // 0.1 + 0.2 ties with 0.3

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return round6(sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2);
}

export function lowWins(mode: Game['scoringMode']): boolean {
  return mode === 'low' || mode === 'phase10';
}

/** All players, best first. A tie for first place goes to the lowest median
 *  round score; if those match too, the players share the win. */
export function rankPlayers(game: GameRules, playerIds: number[], entries: ScoreEntry[]): Standing[] {
  const sign = lowWins(game.scoringMode) ? 1 : -1;
  const isPhase10 = game.scoringMode === 'phase10';
  const rows = playerIds.map((playerId, seat) => {
    const mine = entries.filter(e => e.playerId === playerId);
    const total = round6(mine.reduce((sum, e) => sum + e.value, 0));
    const phase = isPhase10 ? getPlayerCurrentPhase(entries, playerId, getTotalPhases(game.roundLabels)) : undefined;
    return { playerId, total, phase, seat, median: median(mine.map(e => e.value)), first: false };
  });
  type Row = typeof rows[number];
  const byScore = (a: Row, b: Row): number => ((b.phase ?? 0) - (a.phase ?? 0)) || sign * (a.total - b.total);

  rows.sort((a, b) => byScore(a, b) || a.seat - b.seat);
  for (const r of rows) r.first = byScore(r, rows[0]) === 0;
  const compare = (a: Row, b: Row): number => byScore(a, b) || (a.first && b.first ? a.median - b.median : 0);
  rows.sort((a, b) => compare(a, b) || a.seat - b.seat);

  const result: Standing[] = [];
  rows.forEach((r, i) => {
    const rank = i > 0 && compare(rows[i - 1], r) === 0 ? result[i - 1].rank : i;
    result.push({ playerId: r.playerId, total: r.total, ...(isPhase10 ? { phase: r.phase } : {}), rank });
  });
  return result;
}

/** The winners by score. Nobody has won a match without scores. */
export function computeWinnerIds(game: GameRules, playerIds: number[], entries: ScoreEntry[]): number[] {
  if (entries.length === 0) return [];
  return rankPlayers(game, playerIds, entries).filter(s => s.rank === 0).map(s => s.playerId);
}

/** The fields to store for a set of winners. `winnerId` is for older app versions. */
export function winnerFields(winnerIds: number[]): Pick<Match, 'winnerId' | 'winnerIds'> {
  return { winnerIds, winnerId: winnerIds[0] };
}

/** Who won a completed match. Matches finished by older versions stored one
 *  winner, picked by seat when there was a tie, so ties are settled again here. */
export function matchWinnerIds(match: Match, game: GameRules | undefined, entries: ScoreEntry[]): number[] {
  if (match.status !== 'completed') return [];
  const { winnerId, winnerIds } = match;
  // An older version may have changed winnerId and left winnerIds behind
  if (winnerIds?.length && winnerIds[0] === winnerId) return winnerIds;
  if (winnerId == null) return [];
  const table = rankPlayers(game ?? DEFAULT_RULES, match.playerIds, entries);
  const [best, stored] = [table[0], table.find(s => s.playerId === winnerId)];
  const tiedForFirst = entries.length > 0 && stored && stored.total === best.total && stored.phase === best.phase;
  return tiedForFirst ? table.filter(s => s.rank === 0).map(s => s.playerId) : [winnerId];
}

/** The standings to show for a match. The winners of a completed match lead,
 *  also when an imported result doesn't follow from the scores. */
export function matchStandings(match: Match, game: GameRules | undefined, entries: ScoreEntry[]): Standing[] {
  const table = rankPlayers(game ?? DEFAULT_RULES, match.playerIds, entries);
  const winners = matchWinnerIds(match, game, entries);
  if (winners.length === 0 || winners.length === table.filter(s => s.rank === 0).length
    && table.every(s => (s.rank === 0) === winners.includes(s.playerId))) return table;
  const rest = table.filter(s => !winners.includes(s.playerId));
  return [
    ...table.filter(s => winners.includes(s.playerId)).map(s => ({ ...s, rank: 0 })),
    ...rest.map(s => ({ ...s, rank: winners.length + rest.findIndex(x => x.rank === s.rank) })),
  ];
}

// ─── Labels ───────────────────────────────────────────────────────────────────

/** Name of a round. In Phase 10 the labels name phases, which players reach at
 *  their own pace, so its rounds are just hands. */
export function roundLabel(game: GameRules | null | undefined, round: number): string {
  if (game?.scoringMode === 'phase10') return `Hand ${round}`;
  return game?.roundLabels?.[round - 1] ?? `Round ${round}`;
}

export function phaseLabel(game: GameRules | null | undefined, phase: number): string {
  return game?.roundLabels?.[phase - 1] ?? `Phase ${phase}`;
}
