import { describe, expect, it } from 'vitest';
import { guessBase, mergeData, sameRecords, type Records } from '../src/merge';
import type { ScoreEntry } from '../src/types';
import { appData, game, match, player, records, rounds } from './fixtures';

const base = (): Records => records(appData());
const round = (n: number, scores: [number, number], firstId: number, createdAt = 1000 + firstId): ScoreEntry[] =>
  scores.map((value, i) => ({ id: firstId + i, matchId: 1, playerId: i + 1, roundNumber: n, value, createdAt }));
const values = (d: Records) => d.scoreEntries.map(e => e.value).sort((a, b) => a - b);

function edit(change: (d: Records) => void): Records {
  const d = structuredClone(base());
  change(d);
  return d;
}

describe('mergeData', () => {
  it('returns the same data when nothing changed, whatever the key order', () => {
    const shuffled = JSON.parse(JSON.stringify(base()), (_k, v: unknown) =>
      v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).reverse()) : v) as Records;
    const { data, conflicts } = mergeData(base(), base(), shuffled);
    expect(conflicts).toEqual([]);
    expect(sameRecords(data, base())).toBe(true);
  });

  it('combines additions, edits and deletions from both sides', () => {
    const local = edit(d => { d.scoreEntries.push(...round(3, [30, 31], 5)); d.players[0].displayName = 'Anna'; });
    const remote = edit(d => { d.gameNights[0].notes = 'n'; d.scoreEntries = d.scoreEntries.filter(e => e.roundNumber !== 2); });
    const { data, conflicts } = mergeData(base(), local, remote);
    expect(conflicts).toEqual([]);
    expect(values(data)).toEqual([5, 10, 30, 31]);
    expect(data.players[0].displayName).toBe('Anna');
    expect(data.gameNights[0].notes).toBe('n');
  });

  it('merges different fields of one match, and keeps the newest round comment', () => {
    const local = edit(d => { d.matches[0].roundComment = { key: 'a', text: 'new', createdAt: 9 }; });
    const remote = edit(d => { Object.assign(d.matches[0], { status: 'completed', winnerId: 1, roundComment: { key: 'b', text: 'old', createdAt: 8 } }); });
    const { data, conflicts } = mergeData(base(), local, remote);
    expect(conflicts).toEqual([]);
    expect(data.matches[0]).toMatchObject({ status: 'completed', winnerId: 1, roundComment: { text: 'new' } });
  });

  it('gives local records a new ID when both sides used the same one', () => {
    const add = (title: string, at: number, scores: number[]) => edit(d => {
      d.gameNights.push({ id: 2, title, date: '2026-01-09', createdAt: at });
      d.matches.push(match(2, { gameNightId: 2, createdAt: at }));
      d.scoreEntries.push(...rounds(2, [1, 2], [scores], 5).map(e => ({ ...e, createdAt: at })));
    });
    const { data, conflicts, movedMatches } = mergeData(base(), add('Mine', 100, [71, 72]), add('Theirs', 200, [81, 82]));
    expect(conflicts).toEqual([]);
    expect([...movedMatches.keys()]).toEqual([2]);
    const night = (title: string) => data.gameNights.find(n => n.title === title)!;
    const scoresOf = (title: string) => {
      const m = data.matches.find(x => x.gameNightId === night(title).id)!;
      return data.scoreEntries.filter(e => e.matchId === m.id).map(e => e.value);
    };
    expect(scoresOf('Mine')).toEqual([71, 72]);
    expect(scoresOf('Theirs')).toEqual([81, 82]);
    expect(night('Theirs').id).toBe(2);
  });

  it('treats a player added on both sides under one name as one player', () => {
    const local = edit(d => {
      d.players.push(player(3, 'Cat', { createdAt: 100 }));
      d.matches.push(match(2, { playerIds: [1, 3], createdAt: 100 }));
    });
    const remote = edit(d => { d.players.push(player(3, 'Dan', { createdAt: 200 }), player(4, ' cat ', { createdAt: 201 })); });
    const { data } = mergeData(base(), local, remote);
    expect(data.players.map(p => p.displayName)).toEqual(['Ann', 'Ben', 'Dan', ' cat ']);
    expect(data.matches[1].playerIds).toEqual([1, 4]);
  });

  it('asks when both sides changed the same score, and follows the answer', () => {
    const local = edit(d => { d.scoreEntries[0].value = 11; d.scoreEntries.push(...round(3, [30, 31], 5)); });
    const remote = edit(d => { d.scoreEntries[0].value = 12; });
    expect(mergeData(base(), local, remote).conflicts).toMatchObject([{ label: 'Round 1 of Dice, Friday' }]);
    expect(values(mergeData(base(), local, remote, 'local').data)).toEqual([3, 5, 8, 11, 30, 31]);
    expect(values(mergeData(base(), local, remote, 'remote').data)).toEqual([3, 5, 8, 12, 30, 31]);
  });

  it('keeps one copy when both sides saved the same round', () => {
    const local = edit(d => { d.scoreEntries.push(...round(3, [30, 31], 5, 100)); });
    const same = edit(d => { d.scoreEntries.push(...round(3, [30, 31], 5, 200)); });
    const other = edit(d => { d.scoreEntries.push(...round(3, [40, 41], 5, 200)); });
    expect(mergeData(base(), local, same)).toMatchObject({ conflicts: [] });
    expect(values(mergeData(base(), local, same).data)).toEqual([3, 5, 8, 10, 30, 31]);
    expect(mergeData(base(), local, other).conflicts).toHaveLength(1);
    expect(values(mergeData(base(), local, other, 'local').data)).toEqual([3, 5, 8, 10, 30, 31]);
    expect(values(mergeData(base(), local, other, 'remote').data)).toEqual([3, 5, 8, 10, 40, 41]);
  });

  it('keeps a deleted match that was scored elsewhere', () => {
    const scored = edit(d => { d.scoreEntries.push(...round(3, [30, 31], 5)); });
    const deleted = edit(d => { d.matches = []; d.scoreEntries = []; d.gameNights = []; });
    for (const [local, remote] of [[scored, deleted], [deleted, scored]]) {
      const { data: kept, conflicts, restored } = mergeData(base(), local, remote);
      expect(conflicts).toEqual([]);
      expect(restored).toEqual(['Dice, Friday']);
      expect(values(kept)).toEqual([3, 5, 8, 10, 30, 31]);
      expect(kept.gameNights).toHaveLength(1);
    }
    expect(mergeData(base(), base(), deleted)).toMatchObject({ conflicts: [], data: { matches: [], scoreEntries: [] } });
  });

  it('restores a player deleted elsewhere when a new match uses them', () => {
    const local = edit(d => { d.matches.push(match(2)); });
    const remote = edit(d => { d.players.pop(); });
    expect(mergeData(base(), local, remote).data.players).toHaveLength(2);
  });

  it('without a base, recognizes records both sides already share', () => {
    const local = edit(d => { d.gameNights.push({ id: 2, title: 'Mine', date: '2026-01-09', createdAt: 100 }); });
    const remote = edit(d => { d.games.push(game(2, 'Chess')); });
    const { data, conflicts } = mergeData(null, local, remote);
    expect(conflicts).toEqual([]);
    expect([data.players.length, data.games.length, data.gameNights.length, data.scoreEntries.length]).toEqual([2, 2, 2, 4]);
  });
});

describe('guessBase', () => {
  it('keeps records newer than the last sync and takes the room\'s version of the rest', () => {
    const lastSync = Date.UTC(2026, 0, 3);
    const local = edit(d => { d.scoreEntries.push(...round(3, [30, 31], 5, lastSync + 5)); });
    const remote = edit(d => { d.matches[0].status = 'completed'; d.scoreEntries.shift(); });
    const { data, conflicts } = mergeData(guessBase(local, remote, lastSync), local, remote);
    expect(conflicts).toEqual([]);
    expect(values(data)).toEqual([3, 5, 8, 30, 31]);
    expect(data.matches[0].status).toBe('completed');
  });
});
