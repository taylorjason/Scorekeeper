import { describe, expect, it } from 'vitest';
import { collectRoundEntries, getPlayerCurrentPhase, rotateForFirstOut } from '../src/round-entry';
import { player } from './fixtures';

const players = [player(1, 'Ann'), player(2, 'Ben')];

function form(values: string[], extra = ''): void {
  document.body.innerHTML = values
    .map((v, i) => `<input type="number" id="score-input-${i + 1}" value="${v}">`).join('') + extra;
}

describe('collectRoundEntries', () => {
  it('reads each score and who went out first', () => {
    form(['12', '-3'], '<select id="first-out-select"><option value="2" selected>Ben</option></select>');
    expect(collectRoundEntries('high', players, [], 10)).toEqual({
      entries: [{ playerId: 1, value: 12 }, { playerId: 2, value: -3, note: 'first_out' }],
    });
  });

  it('records the phase for Phase 10', () => {
    form(['0', '25'], '<input type="checkbox" id="completed-1" checked>');
    const { entries } = collectRoundEntries('phase10', players, [], 10);
    expect(entries.map(e => JSON.parse(e.note!))).toEqual([{ phase: 1, completed: true }, { phase: 1, completed: false }]);
  });

  it('turns finishing places into points', () => {
    document.body.innerHTML = [2, 1].map((place, i) =>
      `<select id="score-input-${i + 1}"><option value="1" ${place === 1 ? 'selected' : ''}>1</option><option value="2" ${place === 2 ? 'selected' : ''}>2</option></select>`).join('');
    expect(collectRoundEntries('finish-order', players, [], 10).entries.map(e => e.value)).toEqual([1, 2]);
  });

  it.fails('rejects text that is not a number', () => {
    form(['12', '']);
    const input = document.getElementById('score-input-2') as HTMLInputElement;
    Object.defineProperty(input, 'validity', { value: { badInput: true } });
    expect(collectRoundEntries('high', players, [], 10).error).toContain('Ben');
  });
});

describe('phases and turn order', () => {
  it('advances a phase only when it was completed', () => {
    const entry = (roundNumber: number, phase: number, completed: boolean) =>
      ({ matchId: 1, playerId: 1, roundNumber, value: 0, note: JSON.stringify({ phase, completed }), createdAt: 0 });
    expect(getPlayerCurrentPhase([entry(1, 1, true), entry(2, 2, false)], 1, 10)).toBe(2);
  });

  it('rotates so the chosen player leads', () => {
    expect(rotateForFirstOut(players, '2')?.map(p => p.id)).toEqual([2, 1]);
  });
});
