import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appData, game, match, player, records, rounds } from './fixtures';

const show = async (view: { load(id: number): Promise<void>; render(): string; afterRender(): void }, id = 1) => {
  await view.load(id);
  const el = document.getElementById('view-container')!;
  el.innerHTML = view.render();
  view.afterRender();
  return el;
};
const click = (selector: string): void => document.querySelector<HTMLElement>(selector)!.click();

describe('deleting', () => {
  const finished = () => appData({
    players: [player(1, 'Ann'), player(2, 'Ben'), player(3, 'Cat')],
    games: [game(1, 'Dice'), game(2, 'Darts')],
    matches: [match(1, { status: 'completed', winnerId: 1, winnerIds: [1], firstDealerIndex: 1 })],
    scoreEntries: rounds(1, [1, 2], [[10, 5], [3, 7]]),
  });

  it('keeps old matches as they were when a player or game is deleted', async () => {
    const db = await import('../src/db');
    const { History } = await import('../src/views/History');
    await db.importAll(finished());
    const before = (await show(new History())).querySelector('.match-result')!.innerHTML;
    expect(await db.deletePlayer(1)).toBe('archived');
    expect(await db.deleteGame(1)).toBe('archived');
    expect((await show(new History())).querySelector('.match-result')!.innerHTML).toBe(before);
    expect((await db.getPlayers()).find(p => p.id === 1)).toMatchObject({ archived: true, active: false });
  });

  it('really removes what no match uses', async () => {
    const db = await import('../src/db');
    await db.importAll(finished());
    expect(await db.deletePlayer(3)).toBe('deleted');
    expect(await db.deleteGame(2)).toBe('deleted');
    expect((await db.getPlayers()).map(p => p.id)).toEqual([1, 2]);
  });

  it('names records that an older version removed', async () => {
    const db = await import('../src/db');
    await db.importAll({ ...finished(), players: [player(2, 'Ben')], games: [] });
    const { History } = await import('../src/views/History');
    const { ActiveMatch } = await import('../src/views/ActiveMatch');
    const { Scoreboard } = await import('../src/views/Scoreboard');
    const board = new Scoreboard();
    for (const view of [new History(), new ActiveMatch(), board]) {
      const text = (await show(view)).textContent;
      expect(text).toContain('Deleted player');
      expect(text).toContain('Deleted game');
    }
    board.teardown();
  });

  it('deletes one match, or a night with all its matches', async () => {
    const db = await import('../src/db');
    await db.importAll(appData({ matches: [match(1), match(2)], scoreEntries: [...rounds(1, [1, 2], [[1, 2]]), ...rounds(2, [1, 2], [[3, 4]], 10)] }));
    await db.deleteMatch(1);
    expect(records(await db.exportAll())).toMatchObject({ matches: [{ id: 2 }], scoreEntries: [{ value: 3 }, { value: 4 }] });
    await db.deleteGameNight(1);
    expect(records(await db.exportAll())).toMatchObject({ gameNights: [], matches: [], scoreEntries: [] });
  });

  it('adds demo data only once', async () => {
    const db = await import('../src/db');
    const { seedDemoData } = await import('../src/demo');
    await seedDemoData(false);
    expect(await db.getPlayers()).toHaveLength(4);
    await db.clearAll();
    await seedDemoData(false);
    expect(await db.getPlayers()).toEqual([]);
  });

  it('adds no demo data to a device that has only game nights, or a room', async () => {
    const db = await import('../src/db');
    const { seedDemoData } = await import('../src/demo');
    await db.createGameNight({ title: 'Mine', date: '2026-01-01', createdAt: 1 });
    await seedDemoData(false);
    expect(await db.getPlayers()).toEqual([]);
  });
});

describe('dates', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); });

  it('uses the local date for a night in the evening', async () => {
    vi.stubEnv('TZ', 'America/New_York');
    vi.setSystemTime(new Date('2026-12-31T01:00:00Z')); // 8 pm on the 30th
    const { localDate } = await import('../src/utils');
    expect(localDate()).toBe('2026-12-30');
    const { NewNight } = await import('../src/views/NewNight');
    const view = new NewNight();
    await view.load();
    document.getElementById('view-container')!.innerHTML = view.render();
    expect((document.getElementById('night-date') as HTMLInputElement).value).toBe('2026-12-30');
    vi.unstubAllEnvs();
  });

  it('sorts nights by their date', async () => {
    const db = await import('../src/db');
    const night = (id: number, date: string) => ({ id, title: String(id), date, createdAt: id });
    await db.importAll(appData({ gameNights: [night(1, '2026-03-01'), night(2, '2026-01-01'), night(3, '2026-03-01')] }));
    expect((await db.getGameNights()).map(n => n.id)).toEqual([3, 1, 2]);
  });
});

describe('matches', () => {
  it('resumes the match used last', async () => {
    const db = await import('../src/db');
    await db.importAll(appData({ matches: [match(1), match(2), match(3)], scoreEntries: rounds(2, [1, 2], [[1, 2]]) }));
    expect((await db.getActiveMatch())?.id).toBe(2);
    await db.markStarted(3);
    expect((await db.getActiveMatch())?.id).toBe(3);
  });

  it('notes the start once, and never for a match with scores', async () => {
    const db = await import('../src/db');
    await db.importAll(appData({ matches: [match(1), match(2)] }));
    expect(await db.markStarted(1)).toBeNull();
    expect(await db.markStarted(2)).toBeGreaterThan(0);
    expect(await db.markStarted(2)).toBeNull();
  });

  it('leaves out durations of rounds saved in one go', async () => {
    const { computeRoundDurations } = await import('../src/utils');
    const entries = rounds(1, [1], [[1], [2], [3]]);
    const start = match(1, { createdAt: entries[0].createdAt, startedAt: entries[0].createdAt - 5000 });
    expect([...computeRoundDurations(start, entries).values()]).toEqual([5000, 60_000, 60_000]);
    const imported = entries.map(e => ({ ...e, createdAt: start.createdAt }));
    expect(computeRoundDurations(match(1, { createdAt: start.createdAt }), imported).size).toBe(0);
  });
});

describe('settings', () => {
  it('adds a player once when the button is tapped twice', async () => {
    vi.stubGlobal('requestAnimationFrame', () => 0);
    const db = await import('../src/db');
    const { Settings } = await import('../src/views/Settings');
    const view = new Settings();
    await show(view);
    (document.getElementById('player-name') as HTMLInputElement).value = 'Zoe';
    click('#save-player-btn'); click('#save-player-btn');
    await vi.waitFor(() => expect(document.getElementById('players-list')!.textContent).toContain('Zoe'));
    expect(await db.getPlayers()).toHaveLength(1);
    view.teardown();
  });

  it('keeps the theme switch and the saved theme in step', async () => {
    const { Settings } = await import('../src/views/Settings');
    const { setTheme, loadTheme, getTheme } = await import('../src/theme');
    const view = new Settings();
    await show(view);
    setTheme('light');
    expect((document.getElementById('dark-mode-switch') as HTMLInputElement).checked).toBe(false);
    click('#dark-mode-switch');
    document.documentElement.removeAttribute('data-theme');
    loadTheme();
    expect(getTheme()).toBe('dark');
    view.teardown();
  });
});

it('ScoreInput can enter a negative score without a minus key', async () => {
  const { importAll } = await import('../src/db');
  const { ScoreInput } = await import('../src/views/ScoreInput');
  await importAll(appData());
  await show(new ScoreInput());
  const input = document.getElementById('score-input-1') as HTMLInputElement;
  const type = (v: string) => { input.value = v; input.dispatchEvent(new Event('input')); };
  type('12'); click('.si-sign');
  expect(input.value).toBe('-12');
  click('.si-sign');
  expect(input.value).toBe('12');
  type(''); 
  click('.si-sign'); type('7');
  expect(input.value).toBe('-7');
});
