import { getMatch, getScoreEntriesForMatch, deletedGame, db } from '../db';
import { navigate } from '../router';
import { REMOTE_UPDATED } from '../firebase-sync';
import { roundLabel } from '../ranking';
import { escHtml } from '../utils';
import type { Match, Game } from '../types';

export class RoundDisplay {
  private matchId = 0;
  private match: Match | null = null;
  private game: Game | null = null;
  private maxRound = 0;
  private lastUpdated = new Date();

  private _pollInterval: ReturnType<typeof setInterval> | null = null;
  private _refresh = (): void => {
    this._fetchData().then(() => this._patch()).catch(() => {/* non-fatal */});
  };

  async load(matchId: number): Promise<void> {
    this.matchId = matchId;
    await this._fetchData();
  }

  private async _fetchData(): Promise<void> {
    this.match = (await getMatch(this.matchId)) ?? null;
    if (!this.match) return;
    const [game, entries] = await Promise.all([
      db.games.get(this.match.gameId),
      getScoreEntriesForMatch(this.matchId),
    ]);
    this.game = game ?? deletedGame(this.match.gameId);
    this.maxRound = entries.length > 0 ? Math.max(...entries.map(e => e.roundNumber)) : 0;
    this.lastUpdated = new Date();
  }

  private _headline(): string {
    if (!this.match) return 'Match deleted';
    if (this.match.status === 'completed') return 'Game Over';
    if (this.game?.scoringMode === 'phase10' && this.maxRound > 0) {
      return `${this.maxRound} Hand${this.maxRound !== 1 ? 's' : ''} Played`;
    }
    return roundLabel(this.game, this.maxRound + 1);
  }

  render(): string {
    if (!this.match || !this.game) {
      return `
        <div class="rd-screen">
          <div class="rd-inner">
            <p class="rd-error">Match not found</p>
            <button class="btn btn-primary" id="rd-close">Back to Dashboard</button>
          </div>
        </div>`;
    }

    return `
      <div class="rd-screen">
        <button class="rd-close" id="rd-close" aria-label="Close">✕</button>
        <div class="rd-inner">
          <div class="rd-game-name">${escHtml(this.game.name)}</div>
          <div class="rd-headline" id="rd-headline">${escHtml(this._headline())}</div>
          <div class="rd-updated" id="rd-updated">Updated ${this.lastUpdated.toLocaleTimeString()}</div>
        </div>
      </div>`;
  }

  afterRender(): void {
    document.getElementById('rd-close')?.addEventListener('click', () => {
      if (window.history.length > 1) window.history.back();
      else navigate('dashboard');
    });

    this._fit();
    void document.fonts?.ready.then(this._fit);
    window.addEventListener('resize', this._fit);
    this._pollInterval = setInterval(this._refresh, 5000);

    window.addEventListener('scorekeeper:datachanged', this._refresh);
    window.addEventListener(REMOTE_UPDATED, this._refresh);
  }

  /** Make the text as large as the screen allows, without breaking words. */
  private _fit = (): void => {
    const el = document.getElementById('rd-headline');
    if (!el) return;
    const maxHeight = window.innerHeight * 0.6;
    let [low, high] = [24, 560];
    while (high - low > 2) {
      const size = (low + high) / 2;
      el.style.fontSize = `${size}px`;
      if (el.scrollWidth <= el.clientWidth && el.offsetHeight <= maxHeight) low = size;
      else high = size;
    }
    el.style.fontSize = `${low}px`;
  };

  private _patch(): void {
    const headlineEl = document.getElementById('rd-headline');
    if (headlineEl && headlineEl.textContent !== this._headline()) {
      headlineEl.textContent = this._headline();
      this._fit();
    }
    const updEl = document.getElementById('rd-updated');
    if (updEl) updEl.textContent = `Updated ${this.lastUpdated.toLocaleTimeString()}`;
  }

  teardown(): void {
    if (this._pollInterval) { clearInterval(this._pollInterval); this._pollInterval = null; }
    window.removeEventListener('resize', this._fit);
    window.removeEventListener('scorekeeper:datachanged', this._refresh);
    window.removeEventListener(REMOTE_UPDATED, this._refresh);
  }
}
