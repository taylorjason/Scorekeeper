import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appData, game, match, rounds } from './fixtures';
import type { AppData } from '../src/types';

async function open(data: AppData, View: 'ActiveMatch' | 'ScoreInput' = 'ActiveMatch') {
  const db = await import('../src/db');
  const actions = await import('../src/match-actions');
  if ((await db.getPlayers()).length === 0) await db.importAll(data);
  const views = { ...await import('../src/views/ActiveMatch'), ...await import('../src/views/ScoreInput') };
  const view = new views[View]();
  await view.load(1);
  const container = document.getElementById('view-container')!;
  container.innerHTML = view.render();
  view.afterRender();
  return {
    ...db, ...actions, view, container,
    scores: async () => (await db.getScoreEntriesForMatch(1)).map(e => [e.roundNumber, e.playerId, e.value]),
  };
}
const el = <T extends HTMLElement>(selector: string): T => {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Not on the page: ${selector}`);
  return found;
};
const type = (id: number, value: string): void => { el<HTMLInputElement>(`#score-input-${id}`).value = value; };
const value = (id: number): string => el<HTMLInputElement>(`#score-input-${id}`).value;
const click = (selector: string): void => el(selector).click();
const choose = async (id: string): Promise<void> => {
  await vi.waitFor(() => el(`[data-choice="${id}"]`));
  click(`[data-choice="${id}"]`);
};
const toasts = (): string => el('#toast-container').textContent ?? '';
const fresh = (extra: Partial<AppData> = {}): AppData => appData({ scoreEntries: [], ...extra });

beforeEach(() => { vi.stubGlobal('requestAnimationFrame', () => 0); });

describe.each([
  ['ActiveMatch', '#add-round-btn', '#undo-btn', '#finish-match-btn'],
  ['ScoreInput', '#si-save', '#si-undo', '#si-finish'],
] as const)('%s', (name, save, undo, finish) => {
  it('saves a round once when Save is tapped twice', async () => {
    const page = await open(fresh(), name);
    type(1, '7'); type(2, '3');
    click(save); click(save);
    await vi.waitFor(() => expect(value(1)).toBe(''));
    expect(await page.scores()).toEqual([[1, 1, 7], [1, 2, 3]]);
  });

  it('asks before saving an empty round', async () => {
    const page = await open(fresh(), name);
    click(save);
    await choose('cancel');
    expect(await page.scores()).toEqual([]);
    click(save);
    await choose('save');
    await vi.waitFor(async () => expect(await page.scores()).toEqual([[1, 1, 0], [1, 2, 0]]));
  });

  it('asks what to do when the round was saved in another tab', async () => {
    const page = await open(fresh(), name);
    type(1, '7'); type(2, '3');
    await page.saveRound(1, 1, [{ playerId: 1, value: 20 }, { playerId: 2, value: 30 }]);
    click(save);
    await choose('next');
    await vi.waitFor(async () => expect(await page.scores()).toEqual([[1, 1, 20], [1, 2, 30], [2, 1, 7], [2, 2, 3]]));
  });

  it('offers to save typed scores when finishing', async () => {
    const page = await open(fresh(), name);
    type(1, '7'); type(2, '3');
    click(finish);
    await choose('save');
    await vi.waitFor(async () => expect(await page.getMatch(1)).toMatchObject({ status: 'completed', winnerIds: [1], winnerId: 1 }));
    expect(await page.scores()).toHaveLength(2);
    await vi.waitFor(() => expect(page.container.textContent).toContain('Ann wins!'));
  });

  it('does not finish without scores', async () => {
    const page = await open(fresh(), name);
    click(finish);
    await vi.waitFor(() => expect(toasts()).toContain('Add at least one round'));
    expect((await page.getMatch(1))?.status).toBe('active');
  });

  it('finishes after the last named round and shows a shared win', async () => {
    const page = await open(fresh({ games: [game(1, 'Short', { roundLabels: ['Only'] })] }), name);
    type(1, '5'); type(2, '5');
    click(save);
    await vi.waitFor(() => expect(page.container.textContent).toContain('Ann and Ben share the win!'));
    expect((await page.getMatch(1))?.winnerIds).toEqual([1, 2]);
  });

  it('undoes only the round it shows', async () => {
    const page = await open(appData(), name);
    await page.saveRound(1, 3, [{ playerId: 1, value: 1 }, { playerId: 2, value: 1 }]);
    click(undo);
    await vi.waitFor(() => expect(toasts()).toContain('Nothing was removed'));
    expect(await page.scores()).toHaveLength(6);
  });

  it('keeps what is typed when another device saves', async () => {
    const page = await open(fresh(), name);
    type(1, '7');
    await page.saveRound(1, 1, [{ playerId: 1, value: 20 }, { playerId: 2, value: 30 }]);
    await page.view.refresh();
    expect(value(1)).toBe('7');
    expect(el('#round-notice').hidden).toBe(false);
  });

  it('shows new scores right away while the form is empty', async () => {
    const page = await open(fresh(), name);
    await page.saveRound(1, 1, [{ playerId: 1, value: 20 }, { playerId: 2, value: 30 }]);
    await page.view.refresh();
    expect(page.container.textContent).toContain('Round 2');
  });

  it('draws nothing after the page was left', async () => {
    const page = await open(fresh(), name);
    type(1, '7'); type(2, '3');
    click(save);
    page.view.teardown();
    page.container.innerHTML = 'another page';
    await vi.waitFor(async () => expect(await page.scores()).toHaveLength(2));
    await new Promise(r => setTimeout(r, 20));
    expect(page.container.innerHTML).toBe('another page');
  });
});

it('works out the winner again when a score of a finished match changes', async () => {
  const page = await open(appData({ matches: [match(1, { status: 'completed', winnerId: 1 })] }));
  await page.editScore(2, 50);
  expect(await page.getMatch(1)).toMatchObject({ winnerId: 2, winnerIds: [2] });
});

it('works out winners again when the scoring of a game changes', async () => {
  const page = await open(appData({
    matches: [match(1, { status: 'completed', winnerId: 1 })], scoreEntries: rounds(1, [1, 2], [[10, 5]]),
  }));
  await page.updateGame(1, { scoringMode: 'low' });
  await page.updateGameWinners(1);
  expect((await page.getMatch(1))?.winnerIds).toEqual([2]);
});

it('keeps typed scores when switching between cards and table', async () => {
  await open(appData());
  type(1, '7');
  click('#toggle-table');
  expect(value(1)).toBe('7');
  expect(document.querySelector('.score-table')).not.toBeNull();
});

it('redraws the history list without adding filter listeners again', async () => {
  const { importAll } = await import('../src/db');
  const { History } = await import('../src/views/History');
  await importAll(appData());
  const view = new History();
  await view.load();
  el('#view-container').innerHTML = view.render();
  view.afterRender();
  const label = (): string => el('#sort-toggle').textContent!.trim();
  click('.history-header');
  for (const expected of ['↑ Oldest', '↓ Newest', '↑ Oldest', '↓ Newest']) {
    click('#sort-toggle');
    expect(label()).toBe(expected);
  }
  expect(el('.history-body').classList.contains('open')).toBe(true);
});
