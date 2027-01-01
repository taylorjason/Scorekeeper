import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatClock, matchTimers } from '../src/utils';
import { appData, match, rounds } from './fixtures';

const T0 = Date.UTC(2026, 0, 2, 20);
const MIN = 60_000;
const played = rounds(1, [1, 2], [[10, 5], [3, 8]]); // saved at 1 and 2 minutes

describe('formatClock', () => {
  it.each([[0, '0:00'], [-5, '0:00'], [65_999, '1:05'], [3_599_000, '59:59'], [3_845_000, '1:04:05'], [90_000_000, '25:00:00']])(
    '%i ms is %s', (ms, text) => expect(formatClock(ms)).toBe(text));
});

describe('matchTimers', () => {
  const started = match(1, { startedAt: T0 });

  it('counts the round from the last saved round and the game from its start', () => {
    expect(matchTimers(started, played, T0 + 5 * MIN)).toEqual({ round: 3 * MIN, game: 5 * MIN });
  });
  it('counts the first round from the start', () => {
    expect(matchTimers(started, [], T0 + MIN)).toEqual({ round: MIN, game: MIN });
  });
  it('goes back to the earlier round start after an undo', () => {
    expect(matchTimers(started, played.slice(0, 2), T0 + 5 * MIN).round).toBe(4 * MIN);
  });
  it('uses the creation time of older matches', () => {
    expect(matchTimers(match(1, { createdAt: T0 }), played, T0 + 5 * MIN).game).toBe(5 * MIN);
  });
  it('waits at zero until a match is opened for scoring', () => {
    expect(matchTimers(match(1), [], T0 + 5 * MIN)).toEqual({ round: 0, game: 0 });
  });
  it('never goes below zero when another device has a faster clock', () => {
    expect(matchTimers(started, played, T0 - MIN)).toEqual({ round: 0, game: 0 });
  });
  it('stops at the last score of a completed match', () => {
    expect(matchTimers({ ...started, status: 'completed' }, played, T0 + 500 * MIN)).toEqual({ round: MIN, game: 2 * MIN });
  });
  it('has no times for a match saved in one go', () => {
    const done = match(1, { status: 'completed', createdAt: T0 + 2 * MIN });
    expect(matchTimers(done, played.map(e => ({ ...e, createdAt: T0 + 2 * MIN })))).toEqual({ round: null, game: null });
  });
});

describe('Scoreboard timers', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] }); });
  afterEach(() => { vi.useRealTimers(); });

  it('tick every second beside the round and stop when the page is left', async () => {
    vi.setSystemTime(T0 + 5 * MIN);
    const { db } = await import('../src/db');
    const data = appData({ matches: [match(1, { startedAt: T0 })] });
    await db.players.bulkAdd(data.players);
    await db.games.bulkAdd(data.games);
    await db.gameNights.bulkAdd(data.gameNights);
    await db.matches.bulkAdd(data.matches);
    await db.scoreEntries.bulkAdd(data.scoreEntries);

    const view = new (await import('../src/views/Scoreboard')).Scoreboard();
    await view.load(1);
    document.getElementById('view-container')!.innerHTML = view.render();
    view.afterRender();
    const shown = () => ['sb-round-timer', 'sb-round-banner', 'sb-game-timer'].map(id => document.getElementById(id)!.textContent);
    expect(shown()).toEqual(['3:00', 'Round 3', '5:00']);
    vi.advanceTimersByTime(2000);
    expect(shown()).toEqual(['3:02', 'Round 3', '5:02']);
    view.teardown();
    vi.advanceTimersByTime(2000);
    expect(shown()).toEqual(['3:02', 'Round 3', '5:02']);
  });
});
