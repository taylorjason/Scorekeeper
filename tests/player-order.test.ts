import { beforeEach, describe, expect, it } from 'vitest';
import { PlayerOrderPicker } from '../src/player-order';
import type { Player } from '../src/types';

const ROW = 50;
const players = [1, 2, 3, 4].map(id => ({ id, displayName: `P${id}`, color: '#123456', active: true, createdAt: 1 })) as Player[];
let list: HTMLElement;

const handle = (i: number) => list.querySelectorAll<HTMLElement>('.drag-handle')[i];
const fire = (el: HTMLElement, type: string, clientY: number, pointerId = 1) =>
  el.dispatchEvent(new PointerEvent(type, { pointerId, clientY, button: 0, bubbles: true, cancelable: true }));

function picker(ids = [1, 2, 3, 4]): PlayerOrderPicker {
  return new PlayerOrderPicker(list, players, ids);
}

function drag(from: number, rows: number, end = 'pointerup'): void {
  const el = handle(from);
  fire(el, 'pointerdown', 100);
  fire(el, 'pointermove', 100 + rows * ROW);
  fire(el, end, 100 + rows * ROW);
}

beforeEach(() => {
  // happy-dom has no layout, so the rows get their positions here
  list = document.createElement('div');
  document.body.append(list);
  Object.defineProperty(HTMLElement.prototype, 'offsetTop', {
    configurable: true,
    get(this: HTMLElement) { return [...(this.parentElement?.children ?? [])].indexOf(this) * ROW; },
  });
  HTMLElement.prototype.setPointerCapture = () => {};
});

describe('player order', () => {
  it.each([
    [0, 2, [2, 3, 1, 4]],
    [3, -3, [4, 1, 2, 3]],
    [1, 99, [1, 3, 4, 2]], // past the end
    [1, 0.4, [1, 2, 3, 4]], // less than half a row
  ])('drags row %i by %f rows', (from, rows, expected) => {
    const order = picker();
    drag(from, rows);
    expect(order.playerIds).toEqual(expected);
    expect([...list.querySelectorAll('.configure-player-name')].map(el => el.textContent)).toEqual(expected.map(id => `P${id}`));
  });

  it('can drag again after a drop', () => {
    const order = picker();
    drag(0, 1);
    drag(0, 1);
    expect(order.playerIds).toEqual([1, 2, 3, 4]);
  });

  it.each([[0, 3], [3, -3], [1, 1]])('keeps the same first dealer (row %i by %i)', (from, rows) => {
    const order = picker();
    list.querySelectorAll<HTMLElement>('.configure-dealer-btn')[1].click();
    drag(from, rows);
    expect(order.playerIds[order.firstDealerIndex]).toBe(2);
  });

  it('puts the row back when the browser cancels the drag', () => {
    const order = picker();
    drag(0, 2, 'pointercancel');
    expect(order.playerIds).toEqual([1, 2, 3, 4]);
    expect(list.querySelector('.dragging, [style*="transform"]')).toBeNull();
    expect(list.classList.contains('reordering')).toBe(false);
  });

  it('ignores a second finger', () => {
    const order = picker();
    const el = handle(0);
    fire(el, 'pointerdown', 100);
    fire(el, 'pointermove', 100 + 3 * ROW, 2);
    fire(el, 'pointerup', 100 + 3 * ROW, 2);
    fire(el, 'pointerup', 100 + ROW);
    expect(order.playerIds).toEqual([2, 1, 3, 4]);
  });

  it('still moves with the arrows, and has no handle for a single player', () => {
    const order = picker();
    list.querySelectorAll<HTMLElement>('.move-down-btn')[0].click();
    list.querySelectorAll<HTMLElement>('.move-up-btn')[3].click();
    expect(order.playerIds).toEqual([2, 1, 4, 3]);
    picker([1]);
    expect(handle(0)).toBeUndefined();
  });
});
