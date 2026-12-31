import { escHtml, safeColor } from './utils';
import type { Player } from './types';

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
    this.bind('.move-up-btn', idx => this.move(idx, -1));
    this.bind('.move-down-btn', idx => this.move(idx, 1));
  }

  private bind(selector: string, onTap: (index: number) => void): void {
    this.listEl.querySelectorAll<HTMLElement>(selector).forEach(btn => {
      btn.addEventListener('click', () => onTap(parseInt(btn.dataset['index'] ?? '0', 10)));
    });
  }

  private move(index: number, direction: -1 | 1): void {
    const ids = this.playerIds;
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= ids.length) return;

    [ids[index], ids[newIndex]] = [ids[newIndex], ids[index]];

    // Keep dealer pointing to the same player after swap
    if (this.firstDealerIndex === index) {
      this.firstDealerIndex = newIndex;
    } else if (this.firstDealerIndex === newIndex) {
      this.firstDealerIndex = index;
    }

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
