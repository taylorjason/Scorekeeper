import { describe, expect, it } from 'vitest';
import { appData, game, player, records } from './fixtures';

describe('importAll', () => {
  it('round-trips an export exactly', async () => {
    const { importAll, exportAll } = await import('../src/db');
    const data = appData();
    await importAll(data);
    expect(records(await exportAll())).toEqual(records(data));
  });

  it('keeps optional and unknown fields', async () => {
    const { importAll, exportAll } = await import('../src/db');
    const data = appData();
    Object.assign(data.matches[0], {
      winnerId: 2, firstDealerIndex: 1, roundComment: { key: 'k', text: 'Ouch.', createdAt: 5 }, fromTheFuture: 1,
    });
    data.scoreEntries.push({ ...data.scoreEntries[0], id: 99, matchId: 77, playerId: 88 }); // deleted match and player
    await importAll(data);
    expect(records(await exportAll())).toEqual(records(data));
  });

  const broken: [string, unknown][] = [
    ['an empty object', {}],
    ['a list', []],
    ['nothing', null],
    ['a single external game', { game_name: 'Crowns', date_played: '2026-02-15', players: [] }],
    ['a missing table', { ...appData(), matches: undefined }],
    ['a repeated ID', appData({ players: [player(1, 'Ann'), player(1, 'Ben')] })],
    ['markup in a color', appData({ players: [player(1, 'Ann', { color: 'red"><b>' })] })],
    ['an unknown scoring mode', appData({ games: [game(1, 'Dice', { scoringMode: 'x' as never })] })],
    ['a score that is not a number', appData({ scoreEntries: [{ ...appData().scoreEntries[0], value: '5' as never }] })],
    ['an impossible date', appData({ gameNights: [{ id: 1, title: 'A', date: '2026-02-31', createdAt: 1 }] })],
  ];
  it.each(broken)('rejects %s and keeps the current data', async (_name, input) => {
    const { importAll, exportAll } = await import('../src/db');
    await importAll(appData());
    await expect(importAll(input)).rejects.toThrow();
    expect(records(await exportAll())).toEqual(records(appData()));
  });

  it('names the right button for a single game file', async () => {
    const { importAll } = await import('../src/db');
    await expect(importAll({ game_name: 'Crowns' })).rejects.toThrow('Import External Game');
  });
});
