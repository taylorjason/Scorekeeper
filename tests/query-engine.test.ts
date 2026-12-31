import { beforeEach, describe, expect, it } from 'vitest';
import { appData, match, rounds } from './fixtures';

async function facts() {
  const { buildFactTable } = await import('../src/query-engine');
  return buildFactTable();
}

describe('runQuery', () => {
  beforeEach(async () => {
    const { importAll } = await import('../src/db');
    await importAll(appData({
      gameNights: [
        { id: 1, title: 'A', date: '2026-01-02', createdAt: 1 },
        { id: 2, title: 'B', date: '2026-02-06', createdAt: 2 },
      ],
      matches: [
        match(1, { status: 'completed', winnerId: 2 }),
        match(2, { gameNightId: 2, status: 'completed', winnerId: 1 }),
        match(3, { gameNightId: 2, status: 'completed', winnerId: 1 }),
      ],
      scoreEntries: [
        ...rounds(1, [1, 2], [[10, 5], [3, 9]]),
        ...rounds(2, [1, 2], [[7, 1]], 10),
        ...rounds(3, [1, 2], [[8, 2]], 20),
      ],
    }));
  });

  it('counts each win once', async () => {
    const { runQuery } = await import('../src/query-engine');
    const result = runQuery(await facts(), { metric: 'count', field: 'isWin', groupBy: 'player', conditions: [] });
    expect(result.map(r => [r.label, r.value])).toEqual([['Ann', 2], ['Ben', 1]]);
  });

  it('averages scores for one player', async () => {
    const { runQuery } = await import('../src/query-engine');
    const result = runQuery(await facts(), {
      metric: 'avg', field: 'value', groupBy: 'none',
      conditions: [{ id: 'c', fieldKey: 'playerId', operator: 'eq', value: '1' }],
    });
    expect(result[0]).toMatchObject({ value: 7, sampleSize: 4 });
  });

  it.fails('filters by date', async () => {
    const { runQuery } = await import('../src/query-engine');
    const result = runQuery(await facts(), {
      metric: 'count', field: 'value', groupBy: 'none',
      conditions: [{ id: 'c', fieldKey: 'nightDate', operator: 'gte', value: '2026-02-01' }],
    });
    expect(result[0]?.value).toBe(4);
  });

  it.fails('lists months in time order', async () => {
    const { runQuery } = await import('../src/query-engine');
    const result = runQuery(await facts(), { metric: 'count', field: 'isWin', groupBy: 'month', conditions: [] });
    expect(result.map(r => r.label)).toEqual(['2026-01', '2026-02']);
  });
});
