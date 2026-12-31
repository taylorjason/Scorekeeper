import { describe, expect, it } from 'vitest';
import { computeWinnerIds, matchStandings, matchWinnerIds, rankPlayers, roundLabel } from '../src/ranking';
import { game, match, rounds } from './fixtures';
import type { ScoringMode } from '../src/types';

const ids = [1, 2, 3];
const wins = (mode: ScoringMode, scores: number[][]) => computeWinnerIds({ scoringMode: mode }, ids, rounds(1, ids, scores));

describe('rankPlayers', () => {
  it.each<[ScoringMode, number]>([['high', 2], ['rounds', 2], ['custom', 2], ['finish-order', 2], ['low', 3]])(
    '%s: finds the winner', (mode, winner) => {
      expect(wins(mode, [[5, 9, 1], [5, 9, 1]])).toEqual([winner]);
    });

  it('settles a tie for first place by the lowest median, in every mode', () => {
    // Totals 12, 12 and 6, medians 1, 4 and 2
    const scores = [[10, 4, 2], [1, 4, 2], [1, 4, 2]];
    expect(wins('high', scores)).toEqual([1]);
    expect(wins('low', [[10, 4, 20], [1, 4, 20], [1, 4, 20]])).toEqual([1]);
  });

  it('averages the middle two scores for an even number of rounds', () => {
    expect(wins('high', [[9, 6, 0], [1, 4, 0], [1, 4, 0], [3, 0, 0]])).toEqual([1]); // medians 2 and 4
  });

  it('shares the win when the medians match too', () => {
    expect(wins('high', [[5, 3, 0], [3, 5, 0]])).toEqual([1, 2]);
    expect(rankPlayers({ scoringMode: 'high' }, ids, rounds(1, ids, [[5, 5, 0]])).map(s => s.rank)).toEqual([0, 0, 2]);
  });

  it('leaves ties below first place shared', () => {
    const table = rankPlayers({ scoringMode: 'high' }, ids, rounds(1, ids, [[90, 9, 5], [0, 1, 5]]));
    expect(table.map(s => [s.playerId, s.rank])).toEqual([[1, 0], [2, 1], [3, 1]]);
  });

  it('ties decimals that add up to the same', () => {
    const [a, b] = rankPlayers({ scoringMode: 'high' }, ids, rounds(1, ids, [[0.1, 0.3, 0], [0.2, 0, 0]]));
    expect(a.total).toBe(b.total);
  });

  it('Phase 10: more phases first, then fewer points', () => {
    const entries = rounds(1, ids, [[50, 0, 5]]).map((e, i) =>
      ({ ...e, note: JSON.stringify({ phase: 1, completed: i !== 1 }) }));
    const table = rankPlayers({ scoringMode: 'phase10' }, ids, entries);
    expect(table.map(s => s.playerId)).toEqual([3, 1, 2]);
    expect(table.map(s => s.phase)).toEqual([2, 2, 1]);
  });

  it('has no winner without scores', () => {
    expect(wins('high', [])).toEqual([]);
  });
});

describe('completed matches', () => {
  const entries = rounds(1, [1, 2], [[10, 4], [1, 4], [1, 4]]);

  it('settles ties of matches finished by an older version', () => {
    const old = match(1, { status: 'completed', winnerId: 2 });
    expect(matchWinnerIds(old, game(1, 'Dice'), entries)).toEqual([1]);
  });

  it('keeps an imported winner that does not follow from the scores', () => {
    const imported = match(1, { status: 'completed', winnerId: 2 });
    const scores = rounds(1, [1, 2], [[10, 4]]);
    expect(matchWinnerIds(imported, game(1, 'Dice'), scores)).toEqual([2]);
    expect(matchStandings(imported, game(1, 'Dice'), scores).map(s => [s.playerId, s.rank])).toEqual([[2, 0], [1, 1]]);
  });

  it('ignores winnerIds when an older version changed winnerId', () => {
    const m = match(1, { status: 'completed', winnerIds: [2], winnerId: 1 });
    expect(matchWinnerIds(m, game(1, 'Dice'), rounds(1, [1, 2], [[10, 4]]))).toEqual([1]);
  });
});

it('names the rounds of Phase 10 after hands, not phases', () => {
  expect(roundLabel({ scoringMode: 'phase10', roundLabels: ['Two sets'] }, 1)).toBe('Hand 1');
  expect(roundLabel({ scoringMode: 'high', roundLabels: ['Threes'] }, 1)).toBe('Threes');
  expect(roundLabel({ scoringMode: 'high', roundLabels: ['Threes'] }, 2)).toBe('Round 2');
});
