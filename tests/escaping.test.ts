import { beforeEach, describe, expect, it, vi } from 'vitest';

// Databases filled before imports were checked can hold anything, so every
// screen has to show stored values as text.
const X = `'"><img src=x data-injected>`;
const bad = X as never;

const seed = async (scoringMode: string, status: string) => {
  const { db } = await import('../src/db');
  await db.players.bulkAdd([
    { id: 1, displayName: X, color: bad, active: true, createdAt: 1 },
    { id: X as never, displayName: `<img data-injected>`, color: `red;"><img data-injected>`, active: true, createdAt: 1 },
  ]);
  await db.games.add({ id: 1, name: X, scoringMode: scoringMode as never, rules: X, targetScore: bad, roundLabels: [X, X, X], createdAt: 1 });
  await db.gameNights.add({ id: 1, title: X, date: X, notes: X, createdAt: 1 });
  await db.matches.add({ id: 1, gameNightId: 1, gameId: 1, playerIds: [1, X as never], status: status as never, winnerId: 1, firstDealerIndex: 0, createdAt: 1 });
  await db.matches.add({ id: X as never, gameNightId: 1, gameId: 1, playerIds: [1], status: 'active', createdAt: 1 });
  for (const [i, playerId] of [1, X as never].entries()) {
    await db.scoreEntries.add({
      id: (i ? X : 1) as never, matchId: 1, playerId, roundNumber: 1, value: bad, createdAt: 1,
      note: JSON.stringify({ phase: X, completed: true }),
    });
  }
};

type View = { load(id?: number): Promise<void>; render(): string; afterRender(): unknown; teardown?(): void };

async function show(view: View): Promise<void> {
  await view.load(1);
  const container = document.getElementById('view-container')!;
  container.innerHTML = view.render();
  await view.afterRender();
}

const injected = () => document.querySelectorAll('[data-injected]').length;

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

const VIEWS: [string, () => Promise<View>, string[]][] = [
  ['Dashboard', async () => new (await import('../src/views/Dashboard')).Dashboard(), []],
  ['NewNight', async () => new (await import('../src/views/NewNight')).NewNight(), []],
  ['ActiveMatch', async () => new (await import('../src/views/ActiveMatch')).ActiveMatch(), ['#toggle-table', '.score-cell-editable']],
  ['ScoreInput', async () => new (await import('../src/views/ScoreInput')).ScoreInput(), []],
  ['Scoreboard', async () => new (await import('../src/views/Scoreboard')).Scoreboard(), ['#sb-view-table']],
  ['RoundDisplay', async () => new (await import('../src/views/RoundDisplay')).RoundDisplay(), []],
  ['History', async () => new (await import('../src/views/History')).History(), ['.view-scores-btn', '.add-match-btn', '#sort-toggle']],
  ['Settings', async () => new (await import('../src/views/Settings')).Settings(), ['.edit-player-btn', '.edit-game-btn']],
  ['Stats', async () => new (await import('../src/views/Stats')).Stats(), ['#stats-tab-explorer', '#add-condition-btn', '[data-insight="avg-score"]']],
];

describe.each(VIEWS)('%s', (_name, create, clicks) => {
  it.each([['phase10', 'active'], ['rounds', 'active'], ['high', 'completed'], ['finish-order', 'active'], [X, 'completed']])(
    'shows stored markup as text (%s, %s)', async (mode, status) => {
      await seed(mode, status);
      const view = await create();
      await show(view);
      expect(document.getElementById('view-container')!.textContent!.length).toBeGreaterThan(20);
      expect(injected()).toBe(0);
      for (const selector of clicks) {
        document.querySelector<HTMLElement>(selector)?.click();
        await new Promise(r => setTimeout(r, 0));
        expect(injected(), selector).toBe(0);
      }
      view.teardown?.();
    });
});
