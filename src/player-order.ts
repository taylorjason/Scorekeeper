import { enableDragReorder } from './drag-reorder';
import { escHtml, safeColor } from './utils';
import type { Player } from './types';

// Hidden from screen readers and the keyboard, which have the arrow buttons.
const DRAG_HANDLE = `
  <span class="drag-handle" aria-hidden="true" title="Drag to reorder">
    <svg width="16" height="20" viewBox="0 0 16 20" fill="currentColor">
      <circle cx="5" cy="4" r="1.75"/><circle cx="11" cy="4" r="1.75"/>
      <circle cx="5" cy="10" r="1.75"/><circle cx="11" cy="10" r="1.75"/>
      <circle cx="5" cy="16" r="1.75"/><circle cx="11" cy="16" r="1.75"/>
    </svg>
  </span>`;

/**
 * Player order + first dealer picker, shared by New Night and History's Add Match.
 * Draws itself into `listEl` and redraws on every change.
 */
export class PlayerOrderPicker {
  readonly playerIds: number[];
  firstDealerIndex = 0; // index into playerIds

  constructor(
    private readonly listEl: HTMLElement,
    private readonly players: Player[],
    playerIds: number[],
  ) {
    this.playerIds = [...playerIds];
    this.refresh();
  }

  private refresh(): void {
    this.listEl.innerHTML = this.render();
    this.bind('.configure-dealer-btn', idx => { this.firstDealerIndex = idx; this.refresh(); });
    this.bind('.move-up-btn', idx => this.move(idx, idx - 1));
    this.bind('.move-down-btn', idx => this.move(idx, idx + 1));
    enableDragReorder(this.listEl, (from, to) => this.move(from, to));
  }

  private bind(selector: string, onTap: (index: number) => void): void {
    this.listEl.querySelectorAll<HTMLElement>(selector).forEach(btn => {
      btn.addEventListener('click', () => onTap(parseInt(btn.dataset['index'] ?? '0', 10)));
    });
  }

  private move(from: number, to: number): void {
    const ids = this.playerIds;
    if (to < 0 || to >= ids.length) return;

    const dealerId = ids[this.firstDealerIndex];
    ids.splice(to, 0, ...ids.splice(from, 1));
    this.firstDealerIndex = ids.indexOf(dealerId); // the same player keeps dealing

    this.refresh();
  }

  private render(): string {
    return this.playerIds.map((pid, index) => {
      const player = this.players.find(p => p.id === pid);
      if (!player) return '';
      const isDealer = index === this.firstDealerIndex;
      const isFirst = index === 0;
      const isLast = index === this.playerIds.length - 1;
      return `
        <div class="configure-player-row">
          ${this.playerIds.length > 1 ? DRAG_HANDLE : ''}
          <div class="configure-player-info">
            <span class="player-dot" style="background:${safeColor(player.color)}; flex-shrink:0"></span>
            <span class="configure-player-name">${escHtml(player.displayName)}</span>
          </div>
          <div class="configure-player-actions">
            <button type="button" class="btn btn-icon btn-sm configure-dealer-btn ${isDealer ? 'dealer-selected' : ''}"
              data-index="${index}" aria-label="Set as first dealer" title="First dealer" aria-pressed="${isDealer}">
              🃏
            </button>
            <button type="button" class="btn btn-icon btn-sm move-up-btn" data-index="${index}"
              ${isFirst ? 'disabled' : ''} aria-label="Move up">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="18 15 12 9 6 15"/></svg>
            </button>
            <button type="button" class="btn btn-icon btn-sm move-down-btn" data-index="${index}"
              ${isLast ? 'disabled' : ''} aria-label="Move down">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }
}
