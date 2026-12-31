import { getMatch, getPlayersById, getScoreEntriesForMatch, deletedGame, markStarted, db } from '../db';
import { canonical } from '../merge';
import { navigate } from '../router';
import { escHtml, safeColor } from '../utils';
import { matchStandings, phaseLabel, roundLabel } from '../ranking';
import {
  getTotalPhases, getPlayerCurrentPhase, applyFirstOutSelection, reorderPlayerRows, isRoundFormBlank,
} from '../round-entry';
import { finishFromForm, submitRound, undoFromForm, winnerNames, type FormContext } from '../round-form';
import type { Match, Game, Player, ScoreEntry } from '../types';

export class ScoreInput {
  private matchId = 0;
  private match: Match | null = null;
  private game: Game | null = null;
  private players: Player[] = [];
  private entries: ScoreEntry[] = [];
  /** The round the form was opened for. */
  private currentRound = 1;
  private busy = false;
  private active = true;

  async load(matchId: number): Promise<void> {
    this.matchId = matchId;
    this.match = (await getMatch(matchId)) ?? null;
    if (!this.match) return;

    const [game, players, entries] = await Promise.all([
      db.games.get(this.match.gameId),
      getPlayersById(this.match.playerIds),
      getScoreEntriesForMatch(matchId),
    ]);

    this.game = game ?? deletedGame(this.match.gameId);
    this.entries = entries;
    this.players = players;
    this.currentRound = entries.length > 0
      ? Math.max(...entries.map(e => e.roundNumber)) + 1
      : 1;
  }

  private roundLabel(n: number): string {
    return roundLabel(this.game, n);
  }

  private currentPhase(player: Player): number {
    return getPlayerCurrentPhase(this.entries, player.id!, getTotalPhases(this.game?.roundLabels));
  }

  render(): string {
    if (!this.match || !this.game) {
      return `
        <div class="si-screen" style="align-items:center;justify-content:center;gap:1rem">
          <p style="font-size:1.25rem;color:var(--danger)">Match not found</p>
          <button class="btn btn-primary" id="si-close">Back to Dashboard</button>
        </div>`;
    }

    if (this.match.status === 'completed') {
      const winners = matchStandings(this.match, this.game, this.entries).filter(s => s.rank === 0)
        .map(s => this.players.find(p => p.id === s.playerId)!);
      return `
        <div class="si-screen">
          <div class="si-header">
            <button class="si-close" id="si-close" aria-label="Close">✕</button>
            <div>
              <div class="si-game-name">${escHtml(this.game.name)}</div>
              <div class="si-round">Match complete</div>
            </div>
          </div>
          <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;padding:1rem;text-align:center">
            <div style="font-size:5rem">🏆</div>
            <div class="si-game-name" style="white-space:normal">${escHtml(winnerNames(winners))}</div>
          </div>
        </div>`;
    }

    const mode = this.game.scoringMode;
    const isPhase10 = mode === 'phase10';
    const isFinishOrder = mode === 'finish-order';

    const playerRows = this.players.map(p => {
      if (isPhase10) {
        const phase = this.currentPhase(p);
        const isDone = phase > getTotalPhases(this.game?.roundLabels);
        if (isDone) return `
          <div class="si-player" data-player-id="${escHtml(p.id)}" style="opacity:0.45">
            <div class="si-player-bar" style="background:${safeColor(p.color)}"></div>
            <div class="si-player-info">
              <div class="si-player-name">${escHtml(p.displayName)}</div>
              <div class="si-player-sub">All phases done 🏆</div>
            </div>
          </div>`;
        return `
          <div class="si-player" data-player-id="${escHtml(p.id)}">
            <div class="si-player-bar" style="background:${safeColor(p.color)}"></div>
            <div class="si-player-info">
              <div class="si-player-name">${escHtml(p.displayName)}</div>
              <div class="si-player-sub">${escHtml(phaseLabel(this.game, phase))}</div>
            </div>
            <div class="si-player-controls">
              <input class="si-score-input" type="number" id="score-input-${escHtml(p.id)}"
                placeholder="0" min="0" step="5" inputmode="numeric"
                aria-label="${escHtml(p.displayName)} penalty points" />
              <label class="si-checkbox-label">
                <input type="checkbox" id="completed-${escHtml(p.id)}" style="width:22px;height:22px;accent-color:${safeColor(p.color)}">
                <span>✓ Done</span>
              </label>
            </div>
          </div>`;
      }

      if (isFinishOrder) {
        return `
          <div class="si-player" data-player-id="${escHtml(p.id)}">
            <div class="si-player-bar" style="background:${safeColor(p.color)}"></div>
            <div class="si-player-info">
              <div class="si-player-name">${escHtml(p.displayName)}</div>
            </div>
            <select class="si-order-select" id="score-input-${escHtml(p.id)}" aria-label="${escHtml(p.displayName)} position">
              <option value="">Place</option>
              ${this.players.map((_, i) => `<option value="${i + 1}">${i + 1}${['st', 'nd', 'rd'][i] ?? 'th'}</option>`).join('')}
            </select>
          </div>`;
      }

      return `
        <div class="si-player" data-player-id="${escHtml(p.id)}">
          <div class="si-player-bar" style="background:${safeColor(p.color)}"></div>
          <div class="si-player-info">
            <div class="si-player-name">${escHtml(p.displayName)}</div>
          </div>
          <button type="button" class="si-sign" data-sign-for="${escHtml(p.id)}" aria-pressed="false"
            aria-label="Make ${escHtml(p.displayName)}'s score negative">±</button>
          <input class="si-score-input" type="number" id="score-input-${escHtml(p.id)}"
            placeholder="0" step="1" inputmode="numeric"
            aria-label="${escHtml(p.displayName)} score" />
        </div>`;
    }).join('');

    const firstOutSelector = !isFinishOrder ? `
      <div class="si-first-out">
        <div class="si-first-out-label">⚡ Who went out first?</div>
        <select class="si-first-out-select" id="first-out-select">
          <option value="">— none / unknown —</option>
          ${this.players.map(p => `<option value="${escHtml(p.id)}">${escHtml(p.displayName)}</option>`).join('')}
        </select>
      </div>` : '';

    return `
      <div class="si-screen">
        <div class="si-header">
          <button class="si-close" id="si-close" aria-label="Close">✕</button>
          <div style="flex:1;min-width:0">
            <div class="si-game-name">${escHtml(this.game.name)}</div>
            <div class="si-round">${escHtml(this.roundLabel(this.currentRound))}</div>
          </div>
        </div>

        <div class="si-players" id="player-rows-container">
          ${playerRows}
        </div>

        ${firstOutSelector}

        <div class="alert alert-warning" id="round-notice" role="status" style="margin:0.5rem 1rem" hidden></div>

        <div class="si-footer">
          <button class="btn btn-primary si-save-btn" id="si-save">
            ✓ Save ${escHtml(this.roundLabel(this.currentRound))}
          </button>
          <button class="btn btn-secondary si-undo-btn" id="si-undo" ${this.entries.length === 0 ? 'disabled' : ''}>
            ↩ Undo Last Round
          </button>
          <button class="btn btn-secondary si-undo-btn" id="si-finish">🏁 Finish Match</button>
        </div>
      </div>`;
  }

  afterRender(): void {
    void markStarted(this.matchId);
    document.getElementById('si-close')?.addEventListener('click', () => {
      if (window.history.length > 1) window.history.back();
      else navigate('dashboard');
    });

    document.getElementById('si-save')?.addEventListener('click', () => {
      void this.run(async form => await submitRound(form) !== 'kept');
    });
    document.getElementById('si-undo')?.addEventListener('click', () => void this.run(undoFromForm));
    document.getElementById('si-finish')?.addEventListener('click', () => {
      void this.run(async form => await finishFromForm(form) !== 'kept');
    });

    // The phone's number pad has no minus key
    document.querySelectorAll<HTMLButtonElement>('.si-sign').forEach(btn => {
      const input = document.getElementById(`score-input-${btn.dataset['signFor']}`) as HTMLInputElement;
      const show = (negative: boolean): void => {
        btn.setAttribute('aria-pressed', String(negative));
        if (input.value === '') input.placeholder = negative ? '−' : '0';
      };
      btn.addEventListener('click', () => {
        const negative = btn.getAttribute('aria-pressed') !== 'true';
        if (Number(input.value)) input.value = String(-Number(input.value));
        show(negative);
        input.focus();
      });
      input.addEventListener('input', () => {
        // Tapped before typing: the minus applies to what is typed next
        if (btn.getAttribute('aria-pressed') === 'true' && Number(input.value) > 0) input.value = `-${input.value}`;
        else if (input.value !== '') show(Number(input.value) < 0);
      });
    });

    // First-out: reorder rows, zero score, focus next
    document.getElementById('first-out-select')?.addEventListener('change', (e) => {
      const selectedId = (e.target as HTMLSelectElement).value;
      const container = document.getElementById('player-rows-container');
      if (!container) return;

      if (!selectedId) {
        reorderPlayerRows(this.players, container);
        return;
      }

      const nextPlayer = applyFirstOutSelection(this.players, container, selectedId);
      if (nextPlayer) (document.getElementById(`score-input-${nextPlayer.id}`) as HTMLInputElement | null)?.focus();
    });

    // Enter advances through inputs. Read the order on each press, since a
    // first-out selection moves the rows.
    const inputs = Array.from(document.querySelectorAll<HTMLInputElement>('.si-score-input'));
    inputs.forEach((input) => {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const all = Array.from(document.querySelectorAll<HTMLInputElement>('.si-score-input'));
          const next = all[all.indexOf(input) + 1];
          if (next) next.focus();
          else document.getElementById('si-save')?.click();
        }
      });
    });

    // Auto-focus first input
    inputs[0]?.focus();
  }

  /** Run one save, undo or finish at a time, then redraw if it changed something. */
  private async run(action: (form: FormContext) => Promise<boolean>): Promise<void> {
    if (!this.match || !this.game || this.busy) return;
    this.busy = true;
    const buttons = document.querySelectorAll<HTMLButtonElement>('#si-save, #si-undo, #si-finish');
    const enabled = [...buttons].filter(b => !b.disabled);
    enabled.forEach(b => { b.disabled = true; });
    let changed = false;
    try {
      changed = await action({
        matchId: this.matchId, game: this.game, players: this.players, entries: this.entries, round: this.currentRound,
      });
      if (changed) await this.load(this.matchId);
    } catch (err) {
      console.error(err);
    } finally {
      this.busy = false;
      enabled.forEach(b => { b.disabled = false; });
    }
    if (changed && this.active) this.reRender();
  }

  /** Show changes made on another screen. Leaves a form that is being filled in alone. */
  async refresh(): Promise<void> {
    if (!this.active || this.busy) return;
    const state = (): string => canonical([this.match?.status, this.game, this.players, this.entries]);
    const [old, round] = [state(), this.currentRound];
    await this.load(this.matchId);
    if (!this.active || state() === old) return;
    if (this.match?.status !== 'active' || isRoundFormBlank()) { this.reRender(); return; }
    const notice = document.getElementById('round-notice');
    if (notice) {
      notice.hidden = false;
      notice.textContent = `The scores changed on another screen. What you typed for ${this.roundLabel(round)} is still here.`;
    }
    this.currentRound = round;
  }

  teardown(): void {
    this.active = false;
  }

  private reRender(): void {
    const container = document.getElementById('view-container');
    if (!container) return;
    container.innerHTML = this.render();
    this.afterRender();
  }
}
