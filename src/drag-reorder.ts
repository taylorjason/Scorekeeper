const SCROLL_ZONE = 96; // px from the top or bottom edge; the header and bottom nav cover part of it
const MAX_SCROLL_STEP = 12; // px per frame

/** Nearest ancestor that really scrolls: the sheet of a dialog, otherwise the page. */
function scrollerOf(el: HTMLElement): Element {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1) return p;
  }
  return document.scrollingElement ?? document.documentElement;
}

/**
 * Lets the rows of `listEl` be dragged by their `.drag-handle`, with a mouse, finger or pen.
 * Rows must be equally tall. They only move visually until the drop, when `onMove` has to
 * redraw the list. Call again after each redraw.
 *
 * Pointer events, because HTML drag and drop is unreliable on touch screens. The handle needs
 * `touch-action: none`, or the browser scrolls the page and cancels the drag.
 */
export function enableDragReorder(listEl: HTMLElement, onMove: (from: number, to: number) => void): void {
  const rows = [...listEl.children] as HTMLElement[];
  rows.forEach((row, from) => {
    const handle = row.querySelector<HTMLElement>('.drag-handle');
    handle?.addEventListener('pointerdown', e => {
      if (e.button !== 0 || rows.length < 2 || listEl.classList.contains('reordering')) return;
      e.preventDefault(); // no text selection
      startDrag(e, listEl, rows, from, handle, onMove);
    });
  });
}

function startDrag(
  start: PointerEvent, listEl: HTMLElement, rows: HTMLElement[], from: number,
  handle: HTMLElement, onMove: (from: number, to: number) => void,
): void {
  const row = rows[from];
  const rowStep = rows[1].offsetTop - rows[0].offsetTop;
  const minOffset = -from * rowStep;
  const maxOffset = (rows.length - 1 - from) * rowStep;
  const scroller = scrollerOf(listEl);
  const startScroll = scroller.scrollTop;
  const listeners = new AbortController();
  let pointerY = start.clientY;
  let offset = 0;
  let to = from;
  let frame = 0;

  const update = () => {
    const wanted = pointerY - start.clientY + scroller.scrollTop - startScroll;
    offset = Math.min(maxOffset, Math.max(minOffset, wanted));
    to = from + Math.round(offset / rowStep);
    rows.forEach((other, i) => {
      const shift = i > from && i <= to ? -rowStep : i < from && i >= to ? rowStep : 0;
      other.style.transform = i === from ? `translateY(${offset}px)` : shift ? `translateY(${shift}px)` : '';
    });
  };

  const finish = (drop: boolean) => {
    cancelAnimationFrame(frame);
    listeners.abort();
    listEl.classList.remove('reordering');
    row.classList.remove('dragging');
    rows.forEach(r => { r.style.transform = ''; });
    if (drop && to !== from && row.isConnected) onMove(from, to);
  };

  /** Long lists: scroll while the row is held near an edge and can still go further. */
  const autoScroll = () => {
    if (!row.isConnected) return finish(false); // redrawn or closed during the drag
    const isPage = scroller === document.scrollingElement;
    const box = scroller.getBoundingClientRect();
    const top = (isPage ? 0 : box.top) + SCROLL_ZONE;
    const bottom = (isPage ? window.innerHeight : box.bottom) - SCROLL_ZONE;
    const moved = pointerY - start.clientY;
    const depth = moved < 0 && offset > minOffset ? Math.min(0, pointerY - top)
      : moved > 0 && offset < maxOffset ? Math.max(0, pointerY - bottom) : 0;
    if (depth) {
      const step = Math.sign(depth) * Math.min(MAX_SCROLL_STEP, Math.ceil(Math.abs(depth) / 6));
      scroller.scrollBy({ top: step, behavior: 'instant' });
      update();
    }
    frame = requestAnimationFrame(autoScroll);
  };

  const on = (type: 'pointermove' | 'pointerup' | 'pointercancel' | 'lostpointercapture', run: (e: PointerEvent) => void) =>
    handle.addEventListener(type, e => { if (e.pointerId === start.pointerId) run(e); }, { signal: listeners.signal });
  on('pointermove', e => { pointerY = e.clientY; update(); });
  on('pointerup', e => { pointerY = e.clientY; update(); finish(true); });
  on('pointercancel', () => finish(false));
  on('lostpointercapture', () => finish(false));

  handle.setPointerCapture(start.pointerId); // keeps the drag when the pointer leaves the handle
  listEl.classList.add('reordering');
  row.classList.add('dragging');
  frame = requestAnimationFrame(autoScroll);
}
