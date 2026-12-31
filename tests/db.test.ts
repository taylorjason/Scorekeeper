import { describe, expect, it } from 'vitest';
import { FALLBACK_COLOR } from '../src/utils';
import type { AppData } from '../src/types';
import { appData, game, match, player, records } from './fixtures';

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
    ['an unknown scoring mode', appData({ games: [game(1, 'Dice', { scoringMode: 'x' as never })] })],
  ];
  it.each(broken)('rejects %s and keeps the current data', async (_name, input) => {
    const { importAll, exportAll } = await import('../src/db');
    await importAll(appData());
    await expect(importAll(input)).rejects.toThrow();
    expect(records(await exportAll())).toEqual(records(appData()));
  });

  // Older versions really saved some of these
  const row = <T extends object>(r: T, extra: object) => ({ ...r, ...extra }) as T;
  const [score] = appData().scoreEntries;
  const older: [string, AppData, (d: AppData) => unknown, unknown][] = [
    ['a round comment without a time', appData({ matches: [match(1, { roundComment: { key: 'k', text: 'Ouch.' } as never })] }),
      d => d.matches[0].roundComment, { key: 'k', text: 'Ouch.', createdAt: 0 }],
    ['an unreadable round comment', appData({ matches: [match(1, { roundComment: 'Ouch.' as never })] }), d => d.matches[0].roundComment, undefined],
    ['markup in a color', appData({ players: [player(1, 'Ann', { color: 'red"><b>' })] }), d => d.players[0].color, FALLBACK_COLOR],
    ['a very long name', appData({ players: [player(1, 'A'.repeat(500))] }), d => d.players[0].displayName, 'A'.repeat(200)],
    ['an empty score', appData({ scoreEntries: [row(score, { value: null })] }), d => d.scoreEntries[0].value, 0],
    ['a score as text', appData({ scoreEntries: [row(score, { value: '5' })] }), d => d.scoreEntries[0].value, 5],
    ['round 0', appData({ scoreEntries: [row(score, { roundNumber: 0 })] }), d => d.scoreEntries[0].roundNumber, 0],
    ['no creation time', appData({ scoreEntries: [row(score, { createdAt: undefined })] }), d => d.scoreEntries[0].createdAt, 0],
    ['a broken winner list', appData({ matches: [match(1, { winnerIds: ['x'] as never })] }), d => d.matches[0].winnerIds, undefined],
    ['a date with a time', appData({ gameNights: [row(appData().gameNights[0], { date: '2026-01-05T20:00:00Z' })] }), d => d.gameNights[0].date, '2026-01-05'],
    ['a short date', appData({ gameNights: [row(appData().gameNights[0], { date: '2026-1-5' })] }), d => d.gameNights[0].date, '2026-01-05'],
    ['an impossible date', appData({ gameNights: [row(appData().gameNights[0], { date: 'someday' })] }), d => d.gameNights[0].date, '2026-01-02'],
  ];
  it.each(older)('accepts %s and keeps the rest', async (_name, input, read, expected) => {
    const { importAll, exportAll, db } = await import('../src/db');
    await importAll(input);
    const data = await exportAll();
    expect(read(data)).toEqual(expected);
    for (const t of ['players', 'games', 'gameNights', 'matches', 'scoreEntries'] as const) expect(data[t]).toHaveLength(input[t].length);
    // Also when it is already on this device
    await db.transaction('rw', db.tables, async () => {
      for (const t of ['players', 'gameNights', 'matches', 'scoreEntries'] as const) await db.table(t).bulkPut(input[t]);
    });
    expect(read(await exportAll())).toEqual(expected);
  });

  it('names the right button for a single game file', async () => {
    const { importAll } = await import('../src/db');
    await expect(importAll({ game_name: 'Crowns' })).rejects.toThrow('Import External Game');
  });
});
