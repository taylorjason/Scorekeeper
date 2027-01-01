import {
  getGameNights, getMatchesForNight, getScoreEntriesForMatch,
  deleteGameNight, deleteMatch, createMatch, reopenMatch, deletedPlayer, deletedGame, db
} from '../db';
import { hasOverlay } from '../dialog';
import { canonical } from '../merge';
import { navigate } from '../router';
import { tabStorage } from '../storage';
import { showToast } from '../toast';
import { escHtml, safeColor, computeRoundDurations, formatDuration, matchStart } from '../utils';
import { matchStandings, matchWinnerIds, phaseLabel, roundLabel } from '../ranking';
import { getTotalPhases } from '../round-entry';
import { dateFromPreset } from '../query-engine';
import { PlayerOrderPicker } from '../player-order';
import type { GameNight, Match, Player, Game, ScoreEntry } from '../types';

interface NightWithMatches {
  night: GameNight;
  matches: MatchDetails[];
}

interface MatchDetails {
  match: Match;
  game: Game;
  players: Player[];
  winners: Player[];
  /** Best first. */
  playerTotals: { player: Player; total: number; phase?: number }[];
  entries: ScoreEntry[];
}

export class History {
  private nights: NightWithMatches[] = [];
  private allPlayers: Player[] = [];
  private allGames: Game[] = [];
  private filterPlayerId: number | null = null;
  private filterGameId: number | null = null;
  private filterDateFrom: string = '';
  private filterDateTo: string = '';
  private sortOrder: 'desc' | 'asc' = 'desc';
  private openNights = new Set<number>();
  private active = true;

  async load(): Promise<void> {
    const [nights, players, games] = await Promise.all([
      getGameNights(),
      db.players.toArray(),
      db.games.toArray(),
    ]);
    this.allPlayers = players;
    this.allGames = games;

    this.nights = await Promise.all(
      nights.map(async (night) => {
        const matches = await getMatchesForNight(night.id!);
        const matchDetails = await Promise.all(
          matches.map(async (match) => {
            const game = games.find(g => g.id === match.gameId) ?? deletedGame(match.gameId);
            const matchPlayers = match.playerIds.map(pid => players.find(p => p.id === pid) ?? deletedPlayer(pid));
            const entries = await getScoreEntriesForMatch(match.id!);
            const winnerIds = matchWinnerIds(match, game, entries);
            return {
              match, game, players: matchPlayers, entries,
              winners: matchPlayers.filter(p => winnerIds.includes(p.id!)),
              playerTotals: matchStandings(match, game, entries).map(({ playerId, total, phase }) =>
                ({ player: matchPlayers.find(p => p.id === playerId)!, total, phase })),
            };
          })
        );
        return { night, matches: matchDetails };
      })
    );
  }

  private formatDate(dateStr: string): string {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  }

  private getFilteredNights(): NightWithMatches[] {
    let result = this.nights;
    if (this.filterPlayerId !== null) {
      const pid = this.filterPlayerId;
      result = result.filter(n =>
        n.matches.some(m => m.match.playerIds.includes(pid))
      );
    }
    if (this.filterGameId !== null) {
      const gid = this.filterGameId;
      result = result.filter(n =>
        n.matches.some(m => m.match.gameId === gid)
      );
    }
    if (this.filterDateFrom) {
      result = result.filter(n => n.night.date >= this.filterDateFrom);
    }
    if (this.filterDateTo) {
      result = result.filter(n => n.night.date <= this.filterDateTo);
    }
    if (this.sortOrder === 'asc') {
      result = [...result].reverse();
    }
    return result;
  }

  render(): string {
    const filtered = this.getFilteredNights();

    const playerFilterBtns = [
      `<button class="tab-btn ${this.filterPlayerId === null ? 'active' : ''}" data-player-filter="null">All Players</button>`,
      ...this.allPlayers.map(p =>
        `<button class="tab-btn ${this.filterPlayerId === p.id ? 'active' : ''}" data-player-filter="${escHtml(p.id)}">
          <span class="player-dot" style="background:${safeColor(p.color)}"></span>
          ${escHtml(p.displayName)}
        </button>`
      )
    ].join('');

    const gameOptions = this.allGames.map(g =>
      `<option value="${escHtml(g.id)}" ${this.filterGameId === g.id ? 'selected' : ''}>${escHtml(g.name)}</option>`
    ).join('');

    const datePresets: [string, string][] = [['', 'All'], ['30d', '30d'], ['3mo', '3mo'], ['6mo', '6mo'], ['1yr', '1yr']];
    const activePreset = datePresets.find(([val]) =>
      this.filterDateFrom === dateFromPreset(val) && !this.filterDateTo
    )?.[0] ?? null;

    let nightsHtml = '';
    if (filtered.length === 0) {
      nightsHtml = `
        <div class="empty-state">
          <div class="empty-state-icon">📅</div>
          <div class="empty-state-title">No game nights found</div>
          <p>${this.nights.length === 0 ? 'Start your first game night!' : 'No results for current filter.'}</p>
          ${this.nights.length === 0 ? `<button class="btn btn-primary mt-4" id="go-new-night">Start a Night</button>` : ''}
        </div>
      `;
    } else {
      nightsHtml = filtered.map(item => this.renderNightItem(item)).join('');
    }

    return `
      <main class="view" aria-label="History">
        <header class="page-header">
          <h1 class="page-title">History</h1>
          <p class="page-subtitle">${this.nights.length} game night${this.nights.length !== 1 ? 's' : ''} recorded</p>
        </header>

        <section class="mb-4" aria-label="Filters">
          <div class="section-title mb-2">Filter by Player</div>
          <div class="filter-bar" role="group" aria-label="Player filter">${playerFilterBtns}</div>

          <div class="history-filter-row">
            <div class="history-filter-group" style="flex:0 0 auto;min-width:130px;max-width:180px">
              <div class="section-title mb-1">Game</div>
              <select id="game-filter-select" class="form-input" style="min-width:0;width:100%">
                <option value="">All Games</option>
                ${gameOptions}
              </select>
            </div>

            <div class="history-filter-group" style="flex:1;min-width:0">
              <div class="section-title mb-1">Date Range</div>
              <div style="display:flex;gap:0.5rem;align-items:center;margin-bottom:0.5rem">
                <input type="date" id="date-from" class="form-input" value="${this.filterDateFrom}"
                  aria-label="From date" style="flex:1;min-width:0;padding:6px 8px;font-size:0.85rem">
                <span style="color:var(--text-muted);flex-shrink:0;font-size:0.9rem">–</span>
                <input type="date" id="date-to" class="form-input" value="${this.filterDateTo}"
                  aria-label="To date" style="flex:1;min-width:0;padding:6px 8px;font-size:0.85rem">
              </div>
              <div class="filter-bar" role="group" aria-label="Date presets" style="flex-wrap:nowrap;gap:0.3rem">
                ${datePresets.map(([val, label]) =>
                  `<button class="tab-btn ${activePreset === val ? 'active' : ''}" data-date-preset="${val}" style="padding:4px 10px;font-size:0.8rem">${label}</button>`
                ).join('')}
              </div>
            </div>

            <div style="display:flex;flex-direction:column;justify-content:flex-end;flex-shrink:0">
              <button class="btn btn-secondary btn-sm" id="sort-toggle" style="white-space:nowrap">
                ${this.sortOrder === 'desc' ? '↓ Newest' : '↑ Oldest'}
              </button>
            </div>
          </div>
        </section>

        <section aria-label="Game nights list" id="nights-list">
          ${nightsHtml}
        </section>
      </main>
    `;
  }

  private renderNightItem(item: NightWithMatches): string {
    const { night, matches } = item;
    const highlightId = tabStorage.getItem('highlight-night');
    const isHighlighted = String(night.id) === highlightId;
    if (isHighlighted) {
      tabStorage.removeItem('highlight-night');
      this.openNights.add(night.id!);
    }
    const isOpen = this.openNights.has(night.id!);

    const completedMatches = matches.filter(m => m.match.status === 'completed');
    const lastUsed = (m: MatchDetails): number => Math.max(matchStart(m.match), ...m.entries.map(e => e.createdAt));
    const activeMatches = matches.filter(m => m.match.status === 'active').sort((a, b) => lastUsed(b) - lastUsed(a));

    const meta = [
      `${matches.length} match${matches.length !== 1 ? 'es' : ''}`,
      completedMatches.length > 0 ? `${completedMatches.length} completed` : '',
      activeMatches.length > 0 ? `${activeMatches.length} active` : '',
    ].filter(Boolean).join(' · ');

    const matchesHtml = matches.map(md => this.renderMatchDetail(md)).join('');

    return `
      <div class="history-item ${isHighlighted ? 'highlighted' : ''}" id="night-${escHtml(night.id)}" data-night-id="${escHtml(night.id)}">
        <div class="history-header" role="button" aria-expanded="${isOpen}" aria-controls="night-body-${escHtml(night.id)}" tabindex="0" aria-label="Toggle ${escHtml(night.title)}">
          <div>
            <div class="history-date">${escHtml(this.formatDate(night.date))}</div>
            <div class="history-title">${escHtml(night.title)}</div>
            <div class="history-meta">${meta}</div>
          </div>
          <svg class="expand-icon" width="20" height="20" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
            style="flex-shrink:0; transition: transform 0.2s; color:var(--text-muted)${isOpen ? '; transform:rotate(180deg)' : ''}">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </div>
        <div class="history-body ${isOpen ? 'open' : ''}" id="night-body-${escHtml(night.id)}">
          ${night.notes ? `<p class="text-sm text-muted" style="padding: 0.5rem 0; font-style:italic">${escHtml(night.notes)}</p>` : ''}
          ${matchesHtml}
          <div style="padding-top:0.75rem; display:flex; justify-content:flex-end; gap:0.5rem; border-top: 1px solid var(--border); margin-top: 0.5rem">
            ${activeMatches.length > 0 ? `<button class="btn btn-primary btn-sm resume-btn" data-match-id="${escHtml(activeMatches[0].match.id)}">Resume Match</button>` : ''}
            <button class="btn btn-secondary btn-sm add-match-btn" data-night-id="${escHtml(night.id)}" aria-label="Add match to ${escHtml(night.title)}">
              + Add Match
            </button>
            <button class="btn btn-danger btn-sm delete-night-btn" data-night-id="${escHtml(night.id)}" aria-label="Delete ${escHtml(night.title)}">
              Delete Night
            </button>
          </div>
        </div>
      </div>
    `;
  }

  private scoreText(game: Game, { total, phase }: MatchDetails['playerTotals'][number]): string {
    if (phase === undefined) return escHtml(total);
    const reached = phase > getTotalPhases(game.roundLabels) ? 'All phases' : phaseLabel(game, phase);
    return `${escHtml(reached)} · ${escHtml(total)} pts`;
  }

  private renderMatchDetail(md: MatchDetails): string {
    const statusBadge = md.match.status === 'completed'
      ? '<span class="badge badge-success" style="font-size:0.7rem">Done</span>'
      : '<span class="badge badge-primary" style="font-size:0.7rem">Active</span>';

    const scoresHtml = md.playerTotals.map(pt => `
      <div class="flex items-center gap-2" style="padding: 3px 0">
        ${md.winners.includes(pt.player) ? '🏆' : ''}
        <span class="player-dot" style="background:${safeColor(pt.player.color)}"></span>
        <span class="text-sm">${escHtml(pt.player.displayName)}</span>
        <span class="text-sm font-semibold" style="margin-left:auto">${this.scoreText(md.game, pt)}</span>
      </div>
    `).join('');

    const hasRounds = md.entries.length > 0;
    const maxRound = hasRounds ? Math.max(...md.entries.map(e => e.roundNumber)) : 0;

    const isCompleted = md.match.status === 'completed';
    return `
      <div class="match-result">
        <div class="match-result-title">
          ${escHtml(md.game.name)}
          ${statusBadge}
          ${md.winners.length > 0 ? `<span class="winner-label">🏆 ${escHtml(md.winners.map(p => p.displayName).join(' & '))}</span>` : ''}
          <span style="margin-left:auto;display:flex;gap:0.35rem;align-items:center">
            ${hasRounds ? `<button class="btn btn-sm btn-secondary view-scores-btn" data-match-id="${escHtml(md.match.id)}" style="font-size:0.7rem;padding:2px 8px">📊 ${maxRound} round${maxRound !== 1 ? 's' : ''}</button>` : ''}
            ${isCompleted ? `<button class="btn btn-sm btn-secondary reopen-match-btn" data-match-id="${escHtml(md.match.id)}" style="font-size:0.7rem;padding:2px 8px">↩ Re-open</button>` : ''}
            <button class="btn btn-sm btn-secondary delete-match-btn" data-match-id="${escHtml(md.match.id)}" style="font-size:0.7rem;padding:2px 8px" aria-label="Delete this ${escHtml(md.game.name)} match">🗑</button>
          </span>
        </div>
        <div style="padding-left: 0.25rem">
          ${scoresHtml}
        </div>
      </div>
    `;
  }

  private showScoreTableModal(matchId: number): void {
    const md = this.nights.flatMap(n => n.matches).find(m => m.match.id === matchId);
    if (!md) return;

    const isPhase10 = md.game.scoringMode === 'phase10';
    const rounds = [...new Set(md.entries.map(e => e.roundNumber))].sort((a, b) => a - b);

    const isFirstOutFn = (note?: string): boolean => {
      if (note === 'first_out') return true;
      if (note) {
        try { return !!(JSON.parse(note) as { firstOut?: boolean }).firstOut; }
        catch { /* not JSON */ }
      }
      return false;
    };

    const roundDurations = computeRoundDurations(md.match, md.entries);

    // Header: players in match order
    const headerCells = md.players.map(p =>
      `<th style="background:${safeColor(p.color)}22; border-bottom:2px solid ${safeColor(p.color)}">
        <div class="flex items-center gap-1 justify-center">
          <span class="player-dot" style="background:${safeColor(p.color)}; flex-shrink:0"></span>
          <span>${escHtml(p.displayName)}</span>
          ${md.winners.includes(p) ? ' 🏆' : ''}
        </div>
      </th>`
    ).join('');

    // Totals row
    const totalCells = md.players.map(p => {
      const pt = md.playerTotals.find(t => t.player.id === p.id);
      return `<td class="score-table-footer">${escHtml(pt?.total ?? 0)}</td>`;
    }).join('');

    // Running cumulative totals per round
    const cumulative = new Map<number, number>(md.players.map(p => [p.id!, 0]));
    const runningTotals = new Map<number, Map<number, number>>();
    for (const rn of rounds) {
      const roundEntries = md.entries.filter(e => e.roundNumber === rn);
      for (const p of md.players) {
        const val = roundEntries.find(e => e.playerId === p.id)?.value ?? 0;
        cumulative.set(p.id!, (cumulative.get(p.id!) ?? 0) + val);
      }
      runningTotals.set(rn, new Map(cumulative));
    }

    // Rounds newest-first
    let rowsHtml = '';
    for (const rn of [...rounds].reverse()) {
      const roundEntries = md.entries.filter(e => e.roundNumber === rn);
      const dur = roundDurations.get(rn);
      const durHtml = dur !== undefined ? ` <span class="score-table-dur">${formatDuration(dur)}</span>` : '';

      const scoreCells = md.players.map(p => {
        const entry = roundEntries.find(e => e.playerId === p.id);
        if (!entry) return `<td class="score-table-score">–</td>`;
        if (isPhase10) {
          try {
            const data = JSON.parse(entry.note ?? '{}') as { phase?: number; completed?: boolean; firstOut?: boolean };
            const phaseLabel = data.phase ? `Ph.${escHtml(data.phase)}` : '';
            const completedMark = data.completed ? ' ✓' : '';
            const foMark = data.firstOut ? ' ⚡' : '';
            return `<td class="score-table-score">${phaseLabel}${completedMark}${foMark}<br><small>${escHtml(entry.value)}pts</small></td>`;
          } catch { /* fall through */ }
        }
        const fo = isFirstOutFn(entry.note);
        return `<td class="score-table-score">${fo ? '⚡ ' : ''}${escHtml(entry.value)}</td>`;
      }).join('');

      const runCells = md.players.map(p => {
        const cum = runningTotals.get(rn)?.get(p.id!) ?? 0;
        return `<td class="score-table-total">= ${escHtml(cum)}</td>`;
      }).join('');

      rowsHtml += `
        <tr class="score-table-round-row">
          <td class="score-table-label">${escHtml(roundLabel(md.game, rn))}${durHtml}</td>
          ${scoreCells}
        </tr>
        <tr class="score-table-total-row">
          <td class="score-table-label-total">∑</td>
          ${runCells}
        </tr>`;
    }

    const modal = document.createElement('div');
    modal.id = 'score-table-modal';
    modal.className = 'modal-host';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Score Table');
    modal.innerHTML = `
      <div class="modal-backdrop"></div>
      <div class="modal-sheet">
        <div class="modal-header">
          <h2 class="modal-title">${escHtml(md.game.name)}</h2>
          <button class="icon-btn modal-close-btn" aria-label="Close">✕</button>
        </div>
        <div class="score-table-wrapper" style="overflow:auto;flex:1">
          <table class="score-table" aria-label="Scores by round">
            <thead>
              <tr>
                <th class="score-table-corner">Round</th>
                ${headerCells}
              </tr>
              <tr class="score-table-totals-row">
                <td class="score-table-label-total">Total</td>
                ${totalCells}
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    modal.querySelectorAll('.modal-close-btn, .modal-backdrop').forEach(el => {
      el.addEventListener('click', () => modal.remove());
    });
  }

  private showAddMatchModal(nightId: number): void {
    const existing = document.getElementById('add-match-modal');
    if (existing) existing.remove();

    const gameOptions = this.allGames.filter(g => !g.archived).map(g =>
      `<option value="${escHtml(g.id)}">${escHtml(g.name)}</option>`
    ).join('');

    const playerChecks = this.allPlayers.filter(p => p.active).map(p => `
      <label class="flex items-center gap-2" style="padding:0.25rem 0; cursor:pointer">
        <input type="checkbox" name="player" value="${escHtml(p.id)}" style="accent-color:${safeColor(p.color)}">
        <span class="player-dot" style="background:${safeColor(p.color)}"></span>
        <span>${escHtml(p.displayName)}</span>
      </label>
    `).join('');

    const modal = document.createElement('div');
    modal.id = 'add-match-modal';
    modal.className = 'modal-host';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Add Match');
    modal.innerHTML = `
      <div class="modal-backdrop"></div>
      <div class="modal-sheet">
        <div class="modal-header">
          <h2 class="modal-title">Add Match</h2>
          <button class="icon-btn modal-close-btn" aria-label="Close">✕</button>
        </div>
        <form id="add-match-form" data-night-id="${nightId}">
          <div class="form-group">
            <label class="form-label" for="add-match-game">Game</label>
            <select id="add-match-game" class="form-input" required>
              <option value="">— select a game —</option>
              ${gameOptions}
            </select>
          </div>
          <div class="form-group">
            <div class="form-label">Players</div>
            <div style="max-height:200px;overflow-y:auto;padding:0.25rem 0">
              ${playerChecks}
            </div>
          </div>
          <div class="flex gap-2" style="margin-top:1rem">
            <button type="button" class="btn btn-secondary flex-1 modal-close-btn">Cancel</button>
            <button type="submit" class="btn btn-primary flex-1">Next</button>
          </div>
        </form>
        <div id="add-match-order" style="display:none">
          <div class="configure-panel-header">
            <span class="configure-panel-title">Player Order &amp; First Dealer</span>
            <span class="configure-panel-hint">Drag the dots to reorder. Tap 🃏 to set the first dealer.</span>
          </div>
          <div id="add-match-order-list"></div>
          <div class="flex gap-2" style="margin-top:1rem">
            <button type="button" class="btn btn-secondary flex-1" id="add-match-back-btn">Back</button>
            <button type="button" class="btn btn-primary flex-1" id="add-match-start-btn">Start Match</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Close handlers
    modal.querySelectorAll('.modal-close-btn, .modal-backdrop').forEach(el => {
      el.addEventListener('click', () => modal.remove());
    });

    const form = modal.querySelector('#add-match-form') as HTMLFormElement;
    const orderPanel = modal.querySelector('#add-match-order') as HTMLElement;
    const orderList = modal.querySelector('#add-match-order-list') as HTMLElement;
    const startBtn = modal.querySelector('#add-match-start-btn') as HTMLButtonElement;
    let order: PlayerOrderPicker | null = null;

    // Step 1: game + players
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const checked = Array.from(form.querySelectorAll<HTMLInputElement>('input[name="player"]:checked'));
      const playerIds = checked.map(cb => parseInt(cb.value, 10));
      if (playerIds.length === 0) {
        showToast('Select at least one player', 'error');
        return;
      }
      // Coming back with the same players keeps the order already set
      const samePlayers = order !== null
        && order.playerIds.length === playerIds.length
        && playerIds.every(id => order!.playerIds.includes(id));
      if (!samePlayers) order = new PlayerOrderPicker(orderList, this.allPlayers, playerIds);
      form.style.display = 'none';
      orderPanel.style.display = 'block';
    });

    // Step 2: player order + first dealer
    modal.querySelector('#add-match-back-btn')?.addEventListener('click', () => {
      orderPanel.style.display = 'none';
      form.style.display = '';
    });

    startBtn.addEventListener('click', async () => {
      const gameId = parseInt((form.querySelector('#add-match-game') as HTMLSelectElement).value, 10);
      if (!gameId || !order) return;
      startBtn.disabled = true;
      try {
        const matchId = await createMatch({
          gameNightId: nightId,
          gameId,
          playerIds: order.playerIds,
          status: 'active',
          firstDealerIndex: order.firstDealerIndex,
          createdAt: Date.now(),
        });
        modal.remove();
        navigate('match', { id: String(matchId) });
      } catch (err) {
        console.error(err);
        showToast('Failed to create match', 'error');
        startBtn.disabled = false;
      }
    });
  }

  afterRender(): void {
    document.getElementById('go-new-night')?.addEventListener('click', () => {
      navigate('new-night');
    });

    // Player filter buttons
    document.querySelectorAll<HTMLButtonElement>('[data-player-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = btn.dataset['playerFilter'];
        this.filterPlayerId = val === 'null' ? null : parseInt(val ?? '', 10);
        this.refreshList();
      });
    });

    // Game dropdown
    document.getElementById('game-filter-select')?.addEventListener('change', (e) => {
      const val = (e.target as HTMLSelectElement).value;
      this.filterGameId = val ? parseInt(val, 10) : null;
      this.refreshList();
    });

    // Date preset buttons
    document.querySelectorAll<HTMLButtonElement>('[data-date-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.filterDateFrom = dateFromPreset(btn.dataset['datePreset'] ?? '');
        this.filterDateTo = '';
        const toEl = document.getElementById('date-to') as HTMLInputElement | null;
        if (toEl) toEl.value = '';
        this.refreshList();
      });
    });

    // From/to date inputs
    document.getElementById('date-from')?.addEventListener('change', (e) => {
      this.filterDateFrom = (e.target as HTMLInputElement).value;
      this.refreshList();
    });
    document.getElementById('date-to')?.addEventListener('change', (e) => {
      this.filterDateTo = (e.target as HTMLInputElement).value;
      this.refreshList();
    });

    // Sort toggle
    document.getElementById('sort-toggle')?.addEventListener('click', () => {
      this.sortOrder = this.sortOrder === 'desc' ? 'asc' : 'desc';
      this.refreshList();
    });

    this.bindList();
    document.querySelector('.history-item.highlighted')?.scrollIntoView({ block: 'center' });
  }

  /** Listeners inside the list, which is redrawn on every filter change. */
  private bindList(): void {
    // Toggle expand
    document.querySelectorAll('.history-header').forEach(header => {
      const toggle = () => {
        const nightId = (header.closest('.history-item') as HTMLElement)?.dataset['nightId'];
        const body = document.getElementById(`night-body-${nightId}`);
        const icon = header.querySelector('.expand-icon') as SVGElement;
        if (!body) return;
        const isOpen = body.classList.contains('open');
        body.classList.toggle('open', !isOpen);
        if (isOpen) this.openNights.delete(Number(nightId));
        else this.openNights.add(Number(nightId));
        if (icon) icon.style.transform = !isOpen ? 'rotate(180deg)' : '';
        header.setAttribute('aria-expanded', String(!isOpen));
      };
      header.addEventListener('click', toggle);
      header.addEventListener('keydown', (e) => {
        if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') {
          e.preventDefault();
          toggle();
        }
      });
    });

    // Delete night buttons
    document.querySelectorAll('.delete-night-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const nightId = parseInt((e.currentTarget as HTMLElement).dataset['nightId'] ?? '', 10);
        const night = this.nights.find(n => n.night.id === nightId);
        if (!night) return;

        if (!confirm(`Delete "${night.night.title}" and all its matches? This cannot be undone.`)) return;

        try {
          await deleteGameNight(nightId);
          this.nights = this.nights.filter(n => n.night.id !== nightId);
          this.refreshList();
          showToast('Game night deleted', 'info');
        } catch (err) {
          console.error(err);
          showToast('Failed to delete game night', 'error');
        }
      });
    });

    // Delete match buttons
    document.querySelectorAll<HTMLButtonElement>('.delete-match-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset['matchId']);
        const md = this.nights.flatMap(n => n.matches).find(m => m.match.id === id);
        if (!md || !confirm(`Delete this ${md.game.name} match and its scores? This cannot be undone.`)) return;
        try {
          await deleteMatch(id);
          await this.load();
          if (this.active) this.refreshList();
          showToast('Match deleted', 'info');
        } catch (err) {
          console.error(err);
          showToast('Failed to delete match', 'error');
        }
      });
    });

    // Add match buttons
    document.querySelectorAll('.add-match-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nightId = parseInt((e.currentTarget as HTMLElement).dataset['nightId'] ?? '', 10);
        this.showAddMatchModal(nightId);
      });
    });

    // View score table buttons
    document.querySelectorAll('.view-scores-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const matchId = parseInt((e.currentTarget as HTMLElement).dataset['matchId'] ?? '', 10);
        document.getElementById('score-table-modal')?.remove();
        this.showScoreTableModal(matchId);
      });
    });

    // Resume match buttons
    document.querySelectorAll('.resume-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const matchId = (e.currentTarget as HTMLElement).dataset['matchId'];
        if (matchId) navigate('match', { id: matchId });
      });
    });

    // Re-open completed match
    document.querySelectorAll('.reopen-match-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const matchId = parseInt((e.currentTarget as HTMLElement).dataset['matchId'] ?? '', 10);
        if (isNaN(matchId)) return;
        try {
          await reopenMatch(matchId);
          navigate('match', { id: String(matchId) });
        } catch (err) {
          console.error(err);
          showToast('Failed to re-open match', 'error');
        }
      });
    });
  }

  async refresh(): Promise<void> {
    if (hasOverlay()) return; // a dialog is open on top of the list
    const state = (): string => canonical([this.nights, this.allPlayers, this.allGames]);
    const before = state();
    await this.load();
    const container = document.getElementById('view-container');
    if (!this.active || !container || hasOverlay() || state() === before) return;
    container.innerHTML = this.render();
    this.afterRender();
  }

  teardown(): void {
    this.active = false;
  }

  private refreshList(): void {
    const list = document.getElementById('nights-list');
    if (!list) return;
    const filtered = this.getFilteredNights();
    if (filtered.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📅</div>
          <div class="empty-state-title">No results</div>
          <p>Try removing a filter.</p>
        </div>
      `;
    } else {
      list.innerHTML = filtered.map(item => this.renderNightItem(item)).join('');
      this.bindList();
    }

    // Update filter active states
    document.querySelectorAll<HTMLButtonElement>('[data-player-filter]').forEach(btn => {
      const val = btn.dataset['playerFilter'];
      btn.classList.toggle('active', val === 'null' ? this.filterPlayerId === null : parseInt(val ?? '', 10) === this.filterPlayerId);
    });
    const gameSelect = document.getElementById('game-filter-select') as HTMLSelectElement | null;
    if (gameSelect) gameSelect.value = this.filterGameId !== null ? String(this.filterGameId) : '';
    const activePreset = ['', '30d', '3mo', '6mo', '1yr'].find(val =>
      this.filterDateFrom === dateFromPreset(val) && !this.filterDateTo
    ) ?? null;
    document.querySelectorAll<HTMLButtonElement>('[data-date-preset]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset['datePreset'] === activePreset);
    });
    const fromEl = document.getElementById('date-from') as HTMLInputElement | null;
    if (fromEl) fromEl.value = this.filterDateFrom;
    const toEl = document.getElementById('date-to') as HTMLInputElement | null;
    if (toEl) toEl.value = this.filterDateTo;
    const sortBtn = document.getElementById('sort-toggle');
    if (sortBtn) sortBtn.textContent = this.sortOrder === 'desc' ? '↓ Newest' : '↑ Oldest';
  }
}
