import { getMatch, getGameNight, getPlayersById, getScoreEntriesForMatch, deletedGame, db } from '../db';
import { navigate } from '../router';
import { notSyncedReason, REMOTE_UPDATED, SYNC_STATUS } from '../firebase-sync';
import { matchStandings, phaseLabel, roundLabel } from '../ranking';
import { getTotalPhases } from '../round-entry';
import { escHtml, safeColor, formatClock, formatDuration, computeRoundDurations, matchTimers } from '../utils';
import {
  currentRoundComment, loadRoundCommentSettings, saveRoundCommentSettings, ScoreboardSpeaker,
} from '../round-comment';
import { primeSpeech, speak, speechPrimed, speechSupported } from '../speech';
import type { Match, Game, GameNight, Player, ScoreEntry } from '../types';

interface PlayerScore {
  player: Player;
  total: number;
  phase?: number;
  rank: number;
}

const REFRESH_ON = ['scorekeeper:datachanged', REMOTE_UPDATED, SYNC_STATUS];

export class Scoreboard {
  private matchId = 0;
  private match: Match | null = null;
  private game: Game | null = null;
  private night: GameNight | null = null;
  private players: Player[] = [];
  private entries: ScoreEntry[] = [];
  private playerScores: PlayerScore[] = [];
  private currentRound = 0;
  private lastUpdated = new Date();
  private _view: 'cards' | 'table' = 'cards';
  private _shownBadge = '';

  private _pollInterval: ReturnType<typeof setInterval> | null = null;
  private _clockInterval: ReturnType<typeof setInterval> | null = null;
  private _dataChangedHandler: (() => void) | null = null;
  private _speaker = new ScoreboardSpeaker(null);
  // Any tap or key press on the page is enough for the browser to allow sound
  private _unlockSound = (): void => {
    if (speechPrimed() || !loadRoundCommentSettings().speakOnScoreboard) return;
    primeSpeech();
    this._syncSound();
  };

  async load(matchId: number): Promise<void> {
    this.matchId = matchId;
    await this._fetchData();
    this._speaker = new ScoreboardSpeaker(this.match);
  }

  private async _fetchData(): Promise<void> {
    this.match = (await getMatch(this.matchId)) ?? null;
    if (!this.match) return;

    const [game, night, players, entries] = await Promise.all([
      db.games.get(this.match.gameId),
      getGameNight(this.match.gameNightId),
      getPlayersById(this.match.playerIds),
      getScoreEntriesForMatch(this.matchId),
    ]);

    this.game = game ?? deletedGame(this.match.gameId);
    this.night = night ?? null;
    this.entries = entries;
    this.players = players;
    this._computeScores();
    this.currentRound = this.entries.length > 0
      ? Math.max(...this.entries.map(e => e.roundNumber))
      : 0;
    this.lastUpdated = new Date();
  }

  private _computeScores(): void {
    if (!this.match) return;
    this.playerScores = matchStandings(this.match, this.game ?? undefined, this.entries)
      .map(s => ({ ...s, player: this.players.find(p => p.id === s.playerId)! }));
  }

  private _roundLabel(roundNumber: number): string {
    return roundLabel(this.game, roundNumber);
  }

  private _phaseLabel(n: number): string {
    return phaseLabel(this.game, n);
  }

  private _totalPhases(): number {
    return getTotalPhases(this.game?.roundLabels);
  }

  private _getPhaseAttemptCount(player: Player, phase: number): number {
    return this.entries.filter(e => {
      if (e.playerId !== player.id) return false;
      try {
        return (JSON.parse(e.note ?? '{}') as { phase?: number }).phase === phase;
      } catch { return false; }
    }).length;
  }

  private _currentDealerId(): number | null {
    if (this.match?.firstDealerIndex == null || this.players.length === 0) return null;
    // Active round = last scored + 1 (matches what the round banner shows)
    const idx = (this.match.firstDealerIndex + this.currentRound) % this.players.length;
    return this.match.playerIds[idx] ?? null;
  }

  private _currentRoundBannerText(): string {
    const isPhase10 = this.game?.scoringMode === 'phase10';
    const isCompleted = this.match?.status === 'completed';

    if (isPhase10) {
      // completed: show total hands played; active: show hand currently being played
      return isCompleted
        ? `${this.currentRound} Hand${this.currentRound !== 1 ? 's' : ''} Played`
        : `Hand ${this.currentRound + 1}`;
    }

    // For regular games: show the round currently being played (last scored + 1),
    // or last scored when match is complete.
    const activeRound = isCompleted ? this.currentRound : this.currentRound + 1;
    return this._roundLabel(activeRound);
  }

  private _renderCards(): string {
    const isPhase10 = this.game?.scoringMode === 'phase10';
    const isLow = this.game?.scoringMode === 'low';
    const dealerId = this._currentDealerId();

    // Compute per-player gap trend (only for round-based, non-phase10 games with ≥2 rounds)
    const trendMap = new Map<number, number>(); // playerId → positive=improved, negative=worsened
    if (!isPhase10 && this.currentRound >= 2) {
      const prevRound = this.currentRound - 1;
      const prevTotals = new Map<number, number>();
      for (const p of this.players) {
        prevTotals.set(
          p.id!,
          this.entries
            .filter(e => e.playerId === p.id && e.roundNumber <= prevRound)
            .reduce((s, e) => s + e.value, 0)
        );
      }

      const prevTotalValues = [...prevTotals.values()];
      const prevLeader = isLow ? Math.min(...prevTotalValues) : Math.max(...prevTotalValues);
      const currentLeader = this.playerScores[0].total;

      for (const ps of this.playerScores) {
        const pid = ps.player.id!;
        const prevGap = isLow
          ? (prevTotals.get(pid) ?? 0) - prevLeader
          : prevLeader - (prevTotals.get(pid) ?? 0);
        const currentGap = isLow
          ? ps.total - currentLeader
          : currentLeader - ps.total;
        const delta = prevGap - currentGap; // positive = gap shrank = improved
        if (delta !== 0) trendMap.set(pid, delta);
      }
    }

    return this.playerScores.map(ps => {
      const er = ps.rank;
      const rankClass = er === 0 ? 'sb-rank-1' : er === 1 ? 'sb-rank-2' : er === 2 ? 'sb-rank-3' : '';
      const isDealer = ps.player.id === dealerId;
      const medal = er === 0 ? '🥇' : er === 1 ? '🥈' : er === 2 ? '🥉' : String(er + 1);
      const medalHtml = er < 3
        ? `<span class="sb-medal">${medal}</span>`
        : `<span class="sb-rank-num">${medal}</span>`;

      const leaderBadge = er === 0 && this.currentRound > 0
        ? `<div class="sb-leader-badge">${this.match?.status === 'completed' ? 'WINNER' : 'LEADER'}</div>`
        : `<div class="sb-leader-badge sb-leader-badge--ghost"></div>`;

      let scoreHtml: string;
      if (isPhase10) {
        const phase = ps.phase ?? 1;
        const done = phase > this._totalPhases();
        const attempts = done ? 0 : this._getPhaseAttemptCount(ps.player, phase);
        const attemptBadge = attempts >= 2 ? `<span class="phase-attempt-badge">${attempts}x</span>` : '';
        scoreHtml = `
          <div class="sb-phase">${done ? '🏆 Done' : escHtml(this._phaseLabel(phase))}${attemptBadge}</div>
          <div class="sb-penalty">${escHtml(ps.total)} pts</div>
          ${leaderBadge}`;
      } else {
        let gapHtml = '';
        if (er > 0 && this.playerScores.length > 1) {
          const gap = isLow
            ? ps.total - this.playerScores[0].total
            : this.playerScores[0].total - ps.total;
          const trend = trendMap.get(ps.player.id!);
          const trendHtml = trend !== undefined
            ? ` <span class="sb-trend ${trend > 0 ? 'sb-trend--up' : 'sb-trend--down'}">${trend > 0 ? '▲' : '▼'} ${Math.abs(trend)}</span>`
            : '';
          if (gap > 0) gapHtml = `<div class="sb-gap">${isLow ? '+' : '−'}${escHtml(gap)} behind${trendHtml}</div>`;
          else if (gap === 0) gapHtml = `<div class="sb-gap sb-gap--tie">Tied, higher median</div>`;
        }
        scoreHtml = `
          <div class="sb-score-area">
            <div class="sb-score">${escHtml(ps.total)}</div>
            ${gapHtml}${leaderBadge}
          </div>`;
      }

      return `
        <div class="sb-player ${rankClass}" style="--pc:${safeColor(ps.player.color)}">
          <div class="sb-rank-area">${medalHtml}</div>
          <div class="sb-player-body">
            <div class="sb-name">
              ${escHtml(ps.player.displayName)}
              ${isDealer && this.match?.status !== 'completed' ? '<span class="sb-dealer-badge">🃏</span>' : ''}
            </div>
            ${scoreHtml}
          </div>
        </div>`;
    }).join('');
  }

  private _footerText(): string {
    const notSynced = notSyncedReason();
    return `Updated ${this.lastUpdated.toLocaleTimeString()}`
      + (notSynced ? ` · ⚠️ Not synced: ${notSynced}` : '');
  }

  private _timerTexts(): { round: string; game: string } {
    const { round, game } = matchTimers(this.match!, this.entries);
    const text = (ms: number | null): string => (ms === null ? '–' : formatClock(ms));
    return { round: text(round), game: text(game) };
  }

  private _updateTimers(): void {
    if (!this.match) return;
    const texts = this._timerTexts();
    for (const key of ['round', 'game'] as const) {
      const el = document.getElementById(`sb-${key}-timer`);
      if (el && el.textContent !== texts[key]) el.textContent = texts[key];
    }
  }

  private _renderTableView(): string {
    if (this.players.length === 0) return '<p class="sb-error">No players</p>';

    const rounds = this.currentRound > 0
      ? Array.from({ length: this.currentRound }, (_, i) => i + 1)
      : [];

    const header = `<tr>
      <th class="sbt-corner"></th>
      ${this.players.map(p => `<th class="sbt-player-head" style="--pc:${safeColor(p.color)}">
        <span class="sbt-dot" style="background:${safeColor(p.color)}"></span>
        ${escHtml(p.displayName)}
      </th>`).join('')}
    </tr>`;

    const roundDurations = computeRoundDurations(this.match!, this.entries);
    const bodyRows = rounds.map(r => {
      const dur = roundDurations.get(r);
      const durHtml = dur !== undefined ? ` <span class="sbt-dur">${formatDuration(dur)}</span>` : '';
      const cells = this.players.map(p => {
        const entry = this.entries.find(e => e.playerId === p.id && e.roundNumber === r);
        if (entry == null) return `<td class="sbt-cell">—</td>`;
        let fo = false;
        if (entry.note === 'first_out') {
          fo = true;
        } else if (entry.note) {
          try { fo = !!(JSON.parse(entry.note) as { firstOut?: boolean }).firstOut; } catch { /* ignore */ }
        }
        return `<td class="sbt-cell">${fo ? '⚡ ' : ''}${escHtml(entry.value)}</td>`;
      }).join('');
      return `<tr><td class="sbt-label">${escHtml(this._roundLabel(r))}${durHtml}</td>${cells}</tr>`;
    }).join('');

    const totals = this.players.map(p => {
      const t = this.entries.filter(e => e.playerId === p.id).reduce((s, e) => s + e.value, 0);
      return `<td class="sbt-total">${escHtml(t)}</td>`;
    }).join('');
    const totalRow = `<tr class="sbt-total-row"><td class="sbt-label sbt-label--total">Total</td>${totals}</tr>`;

    return `<div class="sbt-wrap"><table class="sbt">
      <thead>${header}</thead>
      <tbody>${bodyRows}${totalRow}</tbody>
    </table></div>`;
  }

  private _statusBadge(): string {
    return this.match?.status === 'completed'
      ? `<span class="sb-badge-final">Final</span>`
      : `<div class="sb-live"><div class="sb-live-dot"></div><span>Live</span></div>`;
  }

  render(): string {
    if (!this.match || !this.game || !this.night) {
      return `
        <div class="scoreboard">
          <p class="sb-error">Match not found</p>
          <button class="btn btn-primary" id="sb-close" style="margin:0 auto">Back to Dashboard</button>
        </div>`;
    }

    const isCompleted = this.match.status === 'completed';
    const roundText = this.currentRound > 0
      ? `Round ${this.currentRound}${isCompleted ? ' · Final' : ''}`
      : isCompleted ? 'Final' : 'No scores yet';

    const roundBannerText = this._currentRoundBannerText();
    const timers = this._timerTexts();
    const timer = (key: 'round' | 'game', label: string): string => `
      <div class="sb-timer">
        <div class="sb-timer-label" id="sb-${key}-timer-label">${label}</div>
        <div class="sb-timer-value" id="sb-${key}-timer" role="timer" aria-labelledby="sb-${key}-timer-label">${timers[key]}</div>
      </div>`;

    const cardsActive = this._view === 'cards';
    const viewToggle = `
      <button class="sb-view-btn ${cardsActive ? 'sb-view-btn--active' : ''}" id="sb-view-cards" aria-label="Card view" title="Card view">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
          <rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
        </svg>
      </button>
      <button class="sb-view-btn ${!cardsActive ? 'sb-view-btn--active' : ''}" id="sb-view-table" aria-label="Table view" title="Table view">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/>
          <line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="9" x2="9" y2="21"/>
        </svg>
      </button>`;

    return `
      <div class="scoreboard">
        <div class="sb-header">
          <div class="sb-header-left">
            <div class="sb-game-name">${escHtml(this.game.name)}</div>
            <div class="sb-night-name" id="sb-night-name">${escHtml(this.night.title)} · ${roundText}</div>
          </div>
          <div class="sb-header-center">
            ${timer('round', 'Round time')}
            <div class="sb-round-inline" id="sb-round-banner">${escHtml(roundBannerText)}</div>
            ${timer('game', 'Game time')}
          </div>
          <div class="sb-header-right">
            ${speechSupported() ? '<button class="sb-view-btn" id="sb-sound"></button>' : ''}
            ${viewToggle}
            <span id="sb-status" style="display:contents">${this._statusBadge()}</span>
            <button class="sb-close" id="sb-close" aria-label="Close scoreboard">✕</button>
          </div>
        </div>

        <button class="sb-sound-prompt" id="sb-sound-prompt" hidden>🔊 Click to hear the round comments</button>

        <div class="sb-comment" id="sb-comment" aria-live="polite">${escHtml(currentRoundComment(this.match, this.entries))}</div>

        <div class="sb-players" id="sb-players">
          ${cardsActive ? this._renderCards() : this._renderTableView()}
        </div>

        <div class="sb-footer" id="sb-footer">
          ${escHtml(this._footerText())}
        </div>
      </div>`;
  }

  afterRender(): void {
    document.getElementById('sb-close')?.addEventListener('click', () => {
      if (window.history.length > 1) window.history.back();
      else navigate('dashboard');
    });

    document.getElementById('sb-view-cards')?.addEventListener('click', () => {
      if (this._view !== 'cards') { this._view = 'cards'; this._patch(); }
    });
    document.getElementById('sb-view-table')?.addEventListener('click', () => {
      if (this._view !== 'table') { this._view = 'table'; this._patch(); }
    });

    document.addEventListener('click', this._unlockSound);
    document.addEventListener('keydown', this._unlockSound);
    document.getElementById('sb-sound-prompt')?.addEventListener('click', () => this._setSound(true));
    document.getElementById('sb-sound')?.addEventListener('click', () => {
      this._setSound(!loadRoundCommentSettings().speakOnScoreboard);
    });
    this._syncSound();

    this._pollInterval = setInterval(() => {
      this._fetchData()
        .then(() => this._patch())
        .catch(() => {/* non-fatal */});
    }, 5000);

    this._clockInterval = setInterval(() => this._updateTimers(), 1000);

    this._dataChangedHandler = () => {
      this._fetchData().then(() => this._patch()).catch(() => {/* non-fatal */});
    };
    for (const e of REFRESH_ON) window.addEventListener(e, this._dataChangedHandler);
  }

  private _setSound(on: boolean): void {
    saveRoundCommentSettings({ ...loadRoundCommentSettings(), speakOnScoreboard: on });
    if (on) {
      primeSpeech();
      speak('Sound on.', loadRoundCommentSettings().voiceURI, () => this._syncSound());
    } else {
      speechSynthesis.cancel();
    }
    this._syncSound();
  }

  /** Show whether sound is on, and ask for a click when the browser still needs one. */
  private _syncSound(): void {
    if (!speechSupported()) return;
    const on = loadRoundCommentSettings().speakOnScoreboard;
    const btn = document.getElementById('sb-sound');
    if (btn) {
      const label = on ? 'Mute round comments' : 'Read round comments aloud';
      btn.textContent = on ? '🔊' : '🔇';
      btn.title = label;
      btn.setAttribute('aria-label', label);
    }
    const prompt = document.getElementById('sb-sound-prompt');
    if (prompt) prompt.hidden = !on || speechPrimed() || this.match?.status === 'completed';
  }

  private _patch(): void {
    if (!this._pollInterval) return; // the page was left while loading
    if (!this.match) {
      document.getElementById('view-container')!.innerHTML = this.render();
      document.getElementById('sb-close')?.addEventListener('click', () => navigate('dashboard'));
      return;
    }
    const statusEl = document.getElementById('sb-status');
    const badge = this._statusBadge();
    // Only on change, so polling doesn't restart the animation
    if (statusEl && this._shownBadge !== badge) statusEl.innerHTML = badge;
    this._shownBadge = badge;

    this._speaker.update(this.match, this.entries, () => this._syncSound());
    this._syncSound();

    const playersEl = document.getElementById('sb-players');
    if (playersEl) {
      const scroller = document.querySelector('.main-content') as HTMLElement | null;
      const savedScrollTop = scroller?.scrollTop ?? 0;
      const savedScrollLeft = (playersEl.querySelector('.sbt-wrap') as HTMLElement | null)?.scrollLeft ?? 0;

      playersEl.innerHTML = this._view === 'cards' ? this._renderCards() : this._renderTableView();

      if (scroller) scroller.scrollTop = savedScrollTop;
      const newWrap = playersEl.querySelector('.sbt-wrap') as HTMLElement | null;
      if (newWrap) newWrap.scrollLeft = savedScrollLeft;
    }

    // Sync view toggle button active states
    document.getElementById('sb-view-cards')?.classList.toggle('sb-view-btn--active', this._view === 'cards');
    document.getElementById('sb-view-table')?.classList.toggle('sb-view-btn--active', this._view === 'table');

    if (this.game && this.night) {
      const isCompleted = this.match?.status === 'completed';
      const roundText = this.currentRound > 0
        ? `Round ${this.currentRound}${isCompleted ? ' · Final' : ''}`
        : isCompleted ? 'Final' : 'No scores yet';
      const nightEl = document.getElementById('sb-night-name');
      if (nightEl) nightEl.textContent = `${this.night.title} · ${roundText}`;
    }

    const roundBanner = document.getElementById('sb-round-banner');
    if (roundBanner) roundBanner.textContent = this._currentRoundBannerText();

    this._updateTimers();

    const commentEl = document.getElementById('sb-comment');
    const comment = currentRoundComment(this.match, this.entries);
    // Only touch the DOM on change, so polling doesn't restart the animation
    if (commentEl && commentEl.textContent !== comment) commentEl.textContent = comment;

    const footer = document.getElementById('sb-footer');
    if (footer) footer.textContent = this._footerText();
  }

  teardown(): void {
    document.removeEventListener('click', this._unlockSound);
    document.removeEventListener('keydown', this._unlockSound);
    if (this._pollInterval) { clearInterval(this._pollInterval); this._pollInterval = null; }
    if (this._clockInterval) { clearInterval(this._clockInterval); this._clockInterval = null; }
    if (this._dataChangedHandler) {
      for (const e of REFRESH_ON) window.removeEventListener(e, this._dataChangedHandler);
      this._dataChangedHandler = null;
    }
  }
}
