import { describe, expect, it } from 'vitest';
import { parseExpression } from '../src/expression';

const row = {
  playerCount: 4, matchIndexInNight: 1, value: 42, isWinner: true, isFirstOut: false,
  scoringMode: 'high', gameName: 'Catan', nightDate: '2025-06-01', matchPlayerIds: [1, 2, 3, 4], roundDuration: undefined,
};

describe('parseExpression', () => {
  it.each<[string, unknown]>([
    ['row.playerCount > 3', true],
    ['row.matchIndexInNight + 1', 2],
    ['1 + 2 * 3 - 4 / 2', 5],
    ['(1 + 2) * 3 % 5', 4],
    ['10 - 3 - 2', 5],
    ['-row.value + .5', -41.5],
    ['row.isWinner && !row.isFirstOut', true],
    ['false && true || true', true],
    ['row.roundDuration ?? 7', 7],
    ['row.value >= 40 ? "big" : \'small\'', 'big'],
    ['row.gameName === "Catan" || row.gameName == "Uno"', true],
    ['row.gameName.toLowerCase().includes("cat")', true],
    ['row.nightDate.startsWith("2025") && row.nightDate < "2025-07"', true],
    ['["Catan", "Uno"].includes(row.gameName)', true],
    ['row.matchPlayerIds.length * 2', 8],
    ['Math.round(row.value / 10)', 4],
    ['Math.max(1, row.playerCount, 3);', 4],
    ['"it\\\'s"', "it's"],
  ])('%s', (source, expected) => {
    expect(parseExpression(source)(row)).toEqual(expected);
  });

  it.each([
    '', 'row', 'row.', 'row.value +', 'row.value)', '1 2', 'row.value = 1', 'row["value"]', 'window.x', 'alert(1)', 'this',
    'row.value.constructor', 'row.gameName.constructor("x")', 'Math.constructor("x")', '(() => 1)()', '`x`', 'row.gameName.replace("a", "b")',
    'new Date()', '#',
  ])('refuses %s', source => {
    expect(() => parseExpression(source)).toThrow();
  });

  it('sees only the row’s own values', () => {
    expect(parseExpression('row.constructor')(row)).toBeUndefined();
    expect(parseExpression('row.__proto__')(row)).toBeUndefined();
  });
});
