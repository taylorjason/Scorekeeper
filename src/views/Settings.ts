import {
  getPlayers, createPlayer, updatePlayer, deletePlayer,
  getGames, createGame, updateGame, deleteGame,
  exportAll, importAll, clearAll
} from '../db';
import { importExternalGame, scoringQuestion } from '../import-game';
import { updateGameWinners } from '../match-actions';
import { lowWins } from '../ranking';
import { showChoice } from '../dialog';
import type { ExternalGameData } from '../import-game';
import { importErrorMessage, validateAppData } from '../validate';
import { getSyncConfig, saveSyncConfig, testConnection, syncToGitHub, syncFromGitHub, validateSyncConfig } from '../github';
import {
  getRoomConfig, saveRoomConfig, generateRoomId, isLongRoomId, buildShareableUrl, isFirebaseSyncActive,
  getSyncStatus, notSyncedReason, leaveRoom, resolveConflicts, startRoomSync, syncNow, SYNC_STATUS,
} from '../firebase-sync';
import { askSide, askToJoinRoom, askToMoveRoom } from '../room-join';
import { getBackup, listBackups, saveBackup } from '../sync-store';
import { SNARK_LEVELS, loadRoundCommentSettings, saveRoundCommentSettings } from '../round-comment';
import { loadApiKey } from '../custom-stats';
import { getVoices, speak, speechSupported } from '../speech';
import { parseExpression } from '../expression';
import { showToast } from '../toast';
import { IS_PREVIEW } from '../storage';
import { getTheme, setTheme } from '../theme';
import { escHtml, initial, localDate, safeColor } from '../utils';
import { PLAYER_COLORS } from '../constants';
import type { Player, Game, ScoringMode, SyncConfig, FirebaseRoomConfig } from '../types';
import {
  loadFieldConfig, saveFieldConfig, BUILTIN_FIELDS,
} from '../query-engine';
import type { FieldConfig } from '../query-engine';

const TOKEN_HINT: Record<SyncConfig['provider'], string> = {
  github: 'Use a fine-grained token for this one repository, with <strong>Contents: Read and write</strong> and nothing else',
  gitea: 'Settings → Applications → Generate Token (needs repository read/write)',
};

export class Settings {
  private players: Player[] = [];
  private games: Game[] = [];
  private syncConfig: SyncConfig | null = null;
  private roomConfig: FirebaseRoomConfig | null = null;
  private editingPlayerId: number | null = null;
  private editingGameId: number | null = null;
  private activeTab: 'players' | 'games' | 'comments' | 'sync' | 'data' | 'stats' = 'players';
  private fieldConfig: FieldConfig = loadFieldConfig();
  private active = true;

  async load(): Promise<void> {
    const [players, games] = await Promise.all([getPlayers(), getGames()]);
    this.players = players;
    this.games = games;
    this.syncConfig = getSyncConfig();
    this.roomConfig = getRoomConfig();
    this.fieldConfig = loadFieldConfig();
  }

  private formatTimestamp(ts: number | undefined): string {
    if (!ts) return 'Never';
    return new Date(ts).toLocaleString();
  }

  render(): string {
    const isDark = getTheme() === 'dark';
    const t = this.activeTab;
    const panel = (id: typeof t) => id === t ? '' : 'style="display:none"';

    return `
      <main class="view" aria-label="Settings">
        <header class="page-header">
          <h1 class="page-title">Settings</h1>
        </header>

        <div class="stats-main-tabs" role="tablist" aria-label="Settings sections">
          <button class="stats-main-tab-btn ${t === 'players' ? 'active' : ''}" data-settings-tab="players" role="tab">Players</button>
          <button class="stats-main-tab-btn ${t === 'games'   ? 'active' : ''}" data-settings-tab="games"   role="tab">Games</button>
          <button class="stats-main-tab-btn ${t === 'comments' ? 'active' : ''}" data-settings-tab="comments" role="tab">Comments</button>
          <button class="stats-main-tab-btn ${t === 'sync'    ? 'active' : ''}" data-settings-tab="sync"    role="tab">Sync</button>
          <button class="stats-main-tab-btn ${t === 'data'    ? 'active' : ''}" data-settings-tab="data"    role="tab">Data</button>
          <button class="stats-main-tab-btn ${t === 'stats'   ? 'active' : ''}" data-settings-tab="stats"   role="tab">Stats Fields</button>
        </div>

        <!-- Players tab -->
        <div id="settings-tab-players" role="tabpanel" ${panel('players')}>
          <div id="players-list">${this.renderPlayersList()}</div>
          <div class="card mt-4" id="add-player-form-container">
            <h3 class="card-title mb-3">${this.editingPlayerId !== null ? 'Edit Player' : 'Add Player'}</h3>
            ${this.renderPlayerForm()}
          </div>
        </div>

        <!-- Games tab -->
        <div id="settings-tab-games" role="tabpanel" ${panel('games')}>
          <div id="games-list">${this.renderGamesList()}</div>
          <div class="card mt-4" id="add-game-form-container">
            <h3 class="card-title mb-3">${this.editingGameId !== null ? 'Edit Game' : 'Add Game'}</h3>
            ${this.renderGameForm()}
          </div>
        </div>

        <!-- Comments tab -->
        <div id="settings-tab-comments" role="tabpanel" ${panel('comments')}>
          ${this.renderCommentsSection()}
        </div>

        <!-- Sync tab -->
        <div id="settings-tab-sync" role="tabpanel" ${panel('sync')}>
          <section class="settings-section" aria-labelledby="live-sync-heading">
            <h2 class="settings-section-title" id="live-sync-heading">
              <span>⚡</span> Live Sync
            </h2>
            <div id="fb-section">${this.renderFirebaseSection()}</div>
          </section>

          <section class="settings-section" aria-labelledby="git-sync-heading">
            <h2 class="settings-section-title" id="git-sync-heading">
              <span>☁️</span> Git Backup
            </h2>
            <div class="alert alert-warning mb-3">
              <span>⚠️</span>
              <span>Your API key / token is stored in localStorage. Never share it or use it on untrusted devices.</span>
            </div>
            <div class="card">
              <form id="sync-form" novalidate>
                <div class="form-group">
                  <label class="form-label">Provider</label>
                  <div class="provider-toggle" role="group" aria-label="Sync provider">
                    <button type="button" class="provider-btn ${(this.syncConfig?.provider ?? 'github') === 'github' ? 'active' : ''}"
                      id="provider-github" data-provider="github" aria-pressed="${(this.syncConfig?.provider ?? 'github') === 'github'}">GitHub</button>
                    <button type="button" class="provider-btn ${this.syncConfig?.provider === 'gitea' ? 'active' : ''}"
                      id="provider-gitea" data-provider="gitea" aria-pressed="${this.syncConfig?.provider === 'gitea'}">Gitea</button>
                  </div>
                </div>
                <div class="form-group" id="sync-baseurl-group" style="display:${this.syncConfig?.provider === 'gitea' ? 'block' : 'none'}">
                  <label class="form-label" for="sync-baseurl">Gitea Base URL</label>
                  <input class="form-input" type="url" id="sync-baseurl"
                    placeholder="https://gitea.example.com" autocomplete="off"
                    value="${this.syncConfig?.baseUrl ? escHtml(this.syncConfig.baseUrl) : ''}" />
                  <span class="form-hint">Your Gitea instance URL, no trailing slash</span>
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label" for="sync-username">Username</label>
                    <input class="form-input" type="text" id="sync-username" placeholder="octocat" autocomplete="off"
                      value="${this.syncConfig ? escHtml(this.syncConfig.username) : ''}" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="sync-repo">Repository</label>
                    <input class="form-input" type="text" id="sync-repo" placeholder="my-scores" autocomplete="off"
                      value="${this.syncConfig ? escHtml(this.syncConfig.repo) : ''}" />
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label" for="sync-pat" id="sync-pat-label">
                    ${this.syncConfig?.provider === 'gitea' ? 'API Key' : 'Personal Access Token'}
                  </label>
                  <input class="form-input" type="password" id="sync-pat"
                    placeholder="${this.tokenPlaceholder(this.syncConfig?.provider ?? 'github', !!this.syncConfig?.pat)}"
                    autocomplete="off" />
                  <span class="form-hint" id="sync-pat-hint">
                    ${TOKEN_HINT[this.syncConfig?.provider ?? 'github']}
                  </span>
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label" for="sync-filepath">File Path</label>
                    <input class="form-input" type="text" id="sync-filepath" placeholder="scorekeeper.json"
                      value="${this.syncConfig ? escHtml(this.syncConfig.filePath) : 'scorekeeper.json'}" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="sync-branch">Branch</label>
                    <input class="form-input" type="text" id="sync-branch" placeholder="main"
                      value="${this.syncConfig ? escHtml(this.syncConfig.branch) : 'main'}" />
                  </div>
                </div>
                <div class="text-sm text-muted mb-3">
                  Last sync: <strong id="last-sync-time">${this.formatTimestamp(this.syncConfig?.lastSync)}</strong>
                </div>
                <div class="btn-group">
                  <button type="button" class="btn btn-secondary" id="test-connection-btn">Test</button>
                  <button type="button" class="btn btn-primary flex-1" id="sync-to-github-btn">↑ Push</button>
                  <button type="button" class="btn btn-secondary flex-1" id="sync-from-github-btn">↓ Pull</button>
                </div>
              </form>
            </div>
          </section>
        </div>

        <!-- Data tab -->
        <div id="settings-tab-data" role="tabpanel" ${panel('data')}>
          <section class="settings-section" aria-labelledby="data-heading">
            <h2 class="settings-section-title" id="data-heading"><span>💾</span> Data</h2>
            <div class="card">
              <div class="btn-group" style="flex-direction:column;gap:0.625rem">
                <button class="btn btn-secondary btn-full" id="export-btn">📤 Export All Data (JSON)</button>
                <button class="btn btn-secondary btn-full" id="import-btn">📥 Import Data (JSON)</button>
                <input type="file" id="import-file-input" accept=".json,.JSON,application/json" style="display:none" aria-label="Import JSON file" />
                <button class="btn btn-secondary btn-full" id="import-external-btn">📥 Import External Game</button>
                <input type="file" id="import-external-file-input" accept=".json,.JSON,.txt,.TXT,application/json,text/plain" style="display:none" aria-label="Import external game file" />
                <div class="divider" style="margin:0.25rem 0"></div>
                <button class="btn btn-danger btn-full" id="clear-data-btn">🗑️ Clear All Data</button>
              </div>
            </div>
          </section>

          <section class="settings-section" aria-labelledby="backups-heading">
            <h2 class="settings-section-title" id="backups-heading"><span>🛟</span> Backups on This Device</h2>
            <p class="text-sm text-muted mb-2">Saved before something replaces your data. The newest 10 are kept.</p>
            <div class="card" id="backups-list"></div>
          </section>

          <section class="settings-section" aria-labelledby="appearance-heading">
            <h2 class="settings-section-title" id="appearance-heading"><span>🎨</span> Appearance</h2>
            <div class="card">
              <div class="toggle-row">
                <div>
                  <div class="font-semibold">Dark Mode</div>
                  <div class="text-sm text-muted">Use dark theme</div>
                </div>
                <label class="toggle" aria-label="Toggle dark mode">
                  <input type="checkbox" id="dark-mode-switch" ${isDark ? 'checked' : ''} role="switch" aria-checked="${isDark}" />
                  <span class="toggle-slider"></span>
                </label>
              </div>
            </div>
          </section>

          <section class="settings-section" aria-labelledby="about-heading">
            <h2 class="settings-section-title" id="about-heading"><span>ℹ️</span> About</h2>
            <div class="card">
              <div class="text-sm" style="display:flex;flex-direction:column;gap:0.4rem">
                <div class="flex items-center gap-2">
                  <span class="text-muted">Version</span>
                  <span class="font-semibold">v${__APP_VERSION__}</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-muted">Build</span>
                  <span class="font-semibold">${__BUILD_NUMBER__}</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-muted">Built</span>
                  <span class="font-semibold">${new Date(__BUILD_TIME__).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- Stats Fields tab -->
        <div id="settings-tab-stats" role="tabpanel" ${panel('stats')}>
          ${this.renderStatsFieldsTab()}
        </div>

        <div style="height:1rem"></div>
      </main>
    `;
  }

  private renderStatsFieldsTab(): string {
    const cfg = this.fieldConfig;

    const builtinRows = cfg.builtinOrder.map((key, idx) => {
      const def = BUILTIN_FIELDS.find(f => f.key === key);
      if (!def) return '';
      const enabled = cfg.builtinEnabled[key] !== false;
      return `
        <div class="sf-row" data-field-key="${escHtml(key)}">
          <label class="toggle sf-toggle" aria-label="Enable ${escHtml(def.label)}">
            <input type="checkbox" class="sf-builtin-toggle" data-field-key="${escHtml(key)}" ${enabled ? 'checked' : ''} role="switch">
            <span class="toggle-slider"></span>
          </label>
          <span class="sf-label ${enabled ? '' : 'text-muted'}">${escHtml(def.label)}</span>
          <span class="sf-type-pill">${def.type}</span>
          <div class="sf-reorder">
            <button class="btn btn-icon btn-sm sf-up" data-field-key="${escHtml(key)}" ${idx === 0 ? 'disabled' : ''} aria-label="Move up">↑</button>
            <button class="btn btn-icon btn-sm sf-down" data-field-key="${escHtml(key)}" ${idx === cfg.builtinOrder.length - 1 ? 'disabled' : ''} aria-label="Move down">↓</button>
          </div>
        </div>`;
    }).join('');

    const customRows = cfg.customFields.map(cf => `
      <div class="sf-row sf-custom-row">
        <span class="sf-label">${escHtml(cf.label)}</span>
        <span class="sf-type-pill">${escHtml(cf.type)}</span>
        <code class="sf-expr text-muted">${escHtml(cf.expression)}</code>
        ${this.expressionProblem(cf.expression) ? `<span class="text-xs" style="color:var(--danger)">Doesn't work any more, please edit it: ${escHtml(this.expressionProblem(cf.expression))}</span>` : ''}
        <div class="sf-reorder">
          <button class="btn btn-sm btn-secondary sf-edit-custom" data-custom-id="${escHtml(cf.id)}" style="font-size:0.75rem;padding:2px 8px">Edit</button>
          <button class="btn btn-sm btn-danger sf-del-custom" data-custom-id="${escHtml(cf.id)}" style="font-size:0.75rem;padding:2px 8px">✕</button>
        </div>
      </div>`).join('');

    return `
      <section class="settings-section" aria-labelledby="sf-builtin-heading">
        <h2 class="settings-section-title" id="sf-builtin-heading"><span>🔧</span> Built-in Filter Fields</h2>
        <p class="text-sm text-muted mb-2">Enable or disable fields that appear in the Stats Explorer condition builder. Use the arrows to reorder.</p>
        <div class="card sf-list" id="sf-builtin-list">
          ${builtinRows || '<p class="text-sm text-muted" style="padding:0.5rem">No built-in fields found.</p>'}
        </div>
      </section>

      <section class="settings-section" aria-labelledby="sf-custom-heading">
        <h2 class="settings-section-title" id="sf-custom-heading"><span>✨</span> Custom Fields</h2>
        <p class="text-sm text-muted mb-2">Write an expression using <code>row</code> to create a derived field.
          E.g. <code>row.playerCount > 3</code> (boolean) or <code>row.matchIndexInNight + 1</code> (number).</p>
        <div class="card sf-list mb-2" id="sf-custom-list">
          ${customRows || '<p class="text-sm text-muted" style="padding:0.5rem 0">No custom fields yet.</p>'}
        </div>
        <button class="btn btn-secondary btn-sm" id="sf-add-custom-btn">+ Add Custom Field</button>
      </section>

      <!-- Custom field editor (hidden by default) -->
      <div id="sf-custom-editor" style="display:none">
        <section class="settings-section">
          <div class="card">
            <h3 class="card-title mb-3" id="sf-editor-title">New Custom Field</h3>
            <div class="form-group">
              <label class="form-label" for="sf-cf-label">Name</label>
              <input class="form-input" type="text" id="sf-cf-label" placeholder="e.g. Big Match Night" />
            </div>
            <div class="form-group">
              <label class="form-label" for="sf-cf-type">Returns</label>
              <select class="form-input" id="sf-cf-type">
                <option value="boolean">Boolean (yes/no condition)</option>
                <option value="number">Number (use with =, >, &lt;, etc.)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="sf-cf-expr">Expression <span class="text-muted">(compare, calculate, <code>&amp;&amp;</code>, <code>||</code>, <code>?:</code>, <code>.includes()</code>, <code>Math.round()</code>)</span></label>
              <textarea class="form-input" id="sf-cf-expr" rows="3"
                placeholder="row.playerCount > 3"
                style="font-family:monospace;font-size:0.85rem;resize:vertical"></textarea>
              <div class="form-hint">Available: row.playerCount, row.matchIndexInNight, row.dayOfWeek, row.month, row.year, row.quarter, row.isWinner, row.isFirstOut, row.roundNumber, row.value, row.scoringMode, row.gameName, row.playerName, row.nightDate, row.matchPlayerIds</div>
            </div>
            <div id="sf-cf-test-result" style="min-height:1.5rem;font-size:0.85rem;margin-bottom:0.5rem"></div>
            <div class="btn-group">
              <button class="btn btn-secondary" id="sf-cf-cancel">Cancel</button>
              <button class="btn btn-secondary" id="sf-cf-test">Test Expression</button>
              <button class="btn btn-primary flex-1" id="sf-cf-save">Save Field</button>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  private renderFirebaseSection(): string {
    if (IS_PREVIEW) {
      return `
        <div class="alert alert-info mb-3">
          <span>ℹ️</span>
          <span>Room sync is off in this preview, so it can't change a real room.</span>
        </div>`;
    }

    const cfg = this.roomConfig;
    const active = isFirebaseSyncActive();

    if (cfg && active) {
      const shareUrl = buildShareableUrl(cfg);
      return `
        <div class="card">
          <div class="toggle-row mb-3">
            <div>
              <div class="font-semibold">Room ID</div>
              <div class="text-sm text-muted font-mono" style="overflow-wrap:anywhere">${escHtml(cfg.roomId)}</div>
            </div>
            ${this.renderSyncBadge()}
          </div>
          ${this.renderSyncProblem()}
          ${isLongRoomId(cfg.roomId) ? '' : `
          <div class="alert alert-warning mb-3">
            <span>🔑</span>
            <div>
              <div>This room has a short ID, which others could guess. A new room keeps all your data.</div>
              <button class="btn btn-secondary btn-sm mt-2" id="fb-move-btn" type="button">Move to a new room…</button>
            </div>
          </div>`}

          <div class="text-sm text-muted mb-3">
            Last sync: <strong id="fb-last-sync">${this.formatTimestamp(cfg.lastSync)}</strong>
          </div>

          <div class="form-group">
            <label class="form-label">Share with friends</label>
            <div class="input-group">
              <input class="form-input" type="text" id="fb-share-url"
                readonly value="${escHtml(shareUrl)}" aria-label="Shareable room link" />
              <button class="btn btn-secondary" id="fb-copy-url-btn" type="button">Copy</button>
            </div>
            <span class="form-hint">Anyone who opens this link can join your room.</span>
          </div>

          <div id="fb-qr-container" class="mb-3" style="text-align:center"></div>
          <button class="btn btn-secondary btn-full mb-2" id="fb-show-qr-btn" type="button">
            Show QR Code
          </button>

          <button class="btn btn-primary btn-full mb-2" id="fb-sync-btn" type="button">Sync Now</button>
          <button class="btn btn-danger btn-full" id="fb-disconnect-btn" type="button">
            Disconnect
          </button>
        </div>
      `;
    }

    // Not connected — show setup form
    const pendingRoomId = cfg?.roomId ?? generateRoomId();

    return `
      <div class="alert alert-info mb-3">
        <span>ℹ️</span>
        <span>Real-time sync for your friend group — no login needed. Create a room or enter one someone shared with you.</span>
      </div>

      <div class="card">
        <form id="fb-config-form" novalidate>
          <div class="form-group">
            <label class="form-label" for="fb-room-id">Room ID</label>
            <div class="input-group">
              <input class="form-input font-mono" type="text" id="fb-room-id"
                value="${escHtml(pendingRoomId)}" autocomplete="off"
                placeholder="Room ID" />
              <button class="btn btn-secondary" type="button" id="fb-new-room-btn">New</button>
            </div>
            <span class="form-hint">Keep this ID to create a new room, or enter the one a friend shared with you. The ID is the key to the room, so only give it to people you trust.</span>
          </div>
          <button class="btn btn-primary btn-full" type="submit" id="fb-connect-btn">
            Connect &amp; Sync
          </button>
        </form>
      </div>
    `;
  }

  private renderSyncBadge(): string {
    switch (getSyncStatus().state) {
      case 'synced': return '<span class="badge badge-success">● Live</span>';
      case 'connecting': return '<span class="badge badge-muted">Connecting…</span>';
      case 'pending': return '<span class="badge badge-muted">Syncing…</span>';
      default: return '<span class="badge badge-warning">Not synced</span>';
    }
  }

  private renderSyncProblem(): string {
    const reason = notSyncedReason();
    if (!reason) return '';
    const { state } = getSyncStatus();
    const action = state === 'conflict' ? 'Choose…' : state === 'missing' ? 'Create the room again…' : '';
    return `
      <div class="alert alert-warning mb-3">
        <span>⚠️</span>
        <div>
          <div>${escHtml(reason)} Changes made here are kept on this device.</div>
          ${action ? `<button class="btn btn-secondary btn-sm mt-2" id="fb-fix-btn" type="button">${action}</button>` : ''}
        </div>
      </div>`;
  }

  private renderPlayersList(): string {
    const shown = this.players.filter(p => !p.archived);
    if (shown.length === 0) return this.emptyList('players') + this.renderArchived('player');
    return shown.map(p => `
      <div class="player-list-item" data-player-id="${escHtml(p.id)}">
        <div class="player-avatar player-avatar-sm" style="background:${safeColor(p.color)}">
          ${initial(p.displayName)}
        </div>
        <div class="flex-1">
          <div class="font-semibold text-sm">${escHtml(p.displayName)}</div>
          <div class="text-xs text-muted">${p.active ? 'Active' : 'Inactive'}</div>
        </div>
        <div class="actions">
          <button class="btn btn-icon btn-sm edit-player-btn" data-player-id="${escHtml(p.id)}" aria-label="Edit ${escHtml(p.displayName)}">
            ✏️
          </button>
          <button class="btn btn-icon btn-sm delete-player-btn" data-player-id="${escHtml(p.id)}" aria-label="Delete ${escHtml(p.displayName)}">
            🗑️
          </button>
        </div>
      </div>
    `).join('') + this.renderArchived('player');
  }

  private emptyList(what: string): string {
    return `<p class="text-sm text-muted">No ${what} yet. Add one below.</p>`;
  }

  /** Deleted players or games that old matches still show. */
  private renderArchived(kind: 'player' | 'game'): string {
    const rows = kind === 'player'
      ? this.players.filter(p => p.archived).map(p => ({ id: p.id, name: p.displayName }))
      : this.games.filter(g => g.archived).map(g => ({ id: g.id, name: g.name }));
    if (rows.length === 0) return '';
    return `
      <details class="mt-2">
        <summary class="text-sm text-muted" style="cursor:pointer">Deleted, still shown in old matches (${rows.length})</summary>
        ${rows.map(r => `
          <div class="flex items-center gap-2" style="padding:0.4rem 0">
            <span class="text-sm flex-1">${escHtml(r.name)}</span>
            <button type="button" class="btn btn-secondary btn-sm restore-${kind}-btn" data-id="${escHtml(r.id)}"
              aria-label="Restore ${escHtml(r.name)}">Restore</button>
          </div>`).join('')}
      </details>`;
  }

  private renderPlayerForm(player?: Player): string {
    const name = player?.displayName ?? '';
    const selectedColor = player?.color ?? PLAYER_COLORS[0];
    const isActive = player?.active ?? true;

    const colorSwatches = PLAYER_COLORS.map(c => `
      <div class="color-swatch ${c === selectedColor ? 'selected' : ''}"
        style="background:${c}" data-color="${c}" role="option" aria-label="Color ${c}"
        aria-selected="${c === selectedColor}" tabindex="0"></div>
    `).join('');

    return `
      <form id="player-form" novalidate>
        <input type="hidden" id="player-editing-id" value="${escHtml(player?.id ?? '')}" />
        <div class="form-group">
          <label class="form-label" for="player-name">Name <span aria-hidden="true">*</span></label>
          <input class="form-input" type="text" id="player-name" placeholder="e.g. Alice"
            value="${escHtml(name)}" required maxlength="30" autocomplete="off" />
          <span class="form-error" id="player-name-error" role="alert" aria-live="polite"></span>
        </div>
        <div class="form-group">
          <label class="form-label">Color</label>
          <input type="hidden" id="player-color" value="${safeColor(selectedColor)}" />
          <div class="color-options" role="listbox" aria-label="Player color">
            ${colorSwatches}
          </div>
        </div>
        <div class="form-group">
          <label class="checkbox-item" for="player-active">
            <input type="checkbox" id="player-active" ${isActive ? 'checked' : ''} />
            <span>Active player</span>
          </label>
        </div>
        <div class="btn-group">
          <button type="submit" class="btn btn-primary flex-1" id="save-player-btn">
            ${player ? 'Update Player' : 'Add Player'}
          </button>
          ${player ? `<button type="button" class="btn btn-secondary" id="cancel-edit-player-btn">Cancel</button>` : ''}
        </div>
      </form>
    `;
  }

  private renderGamesList(): string {
    const shown = this.games.filter(g => !g.archived);
    if (shown.length === 0) return this.emptyList('games') + this.renderArchived('game');
    return shown.map(g => `
      <div class="game-list-item" data-game-id="${escHtml(g.id)}">
        <span style="font-size:1.25rem">🎯</span>
        <div class="flex-1">
          <div class="font-semibold text-sm">${escHtml(g.name)}</div>
          <div class="text-xs text-muted">${escHtml(g.scoringMode)} scoring${g.roundLabels?.length ? ` · ${g.roundLabels.length} round labels` : ''}${g.rules ? ' · ' + escHtml(g.rules.substring(0, 40)) : ''}</div>
        </div>
        <div class="actions">
          <button class="btn btn-icon btn-sm edit-game-btn" data-game-id="${escHtml(g.id)}" aria-label="Edit ${escHtml(g.name)}">
            ✏️
          </button>
          <button class="btn btn-icon btn-sm delete-game-btn" data-game-id="${escHtml(g.id)}" aria-label="Delete ${escHtml(g.name)}">
            🗑️
          </button>
        </div>
      </div>
    `).join('') + this.renderArchived('game');
  }

  private renderGameForm(game?: Game): string {
    const name = game?.name ?? '';
    const mode = game?.scoringMode ?? 'high';
    const rules = game?.rules ?? '';
    const target = game?.targetScore ?? '';
    const labels = (game?.roundLabels ?? []).join('\n');

    return `
      <form id="game-form" novalidate>
        <input type="hidden" id="game-editing-id" value="${escHtml(game?.id ?? '')}" />
        <div class="form-group">
          <label class="form-label" for="game-name">Game Name <span aria-hidden="true">*</span></label>
          <input class="form-input" type="text" id="game-name" placeholder="e.g. Five Crowns"
            value="${escHtml(name)}" required maxlength="50" autocomplete="off" />
          <span class="form-error" id="game-name-error" role="alert" aria-live="polite"></span>
        </div>
        <div class="form-group">
          <label class="form-label" for="game-mode">Scoring Mode</label>
          <select class="form-select" id="game-mode">
            <option value="high" ${mode === 'high' ? 'selected' : ''}>High score wins</option>
            <option value="low" ${mode === 'low' ? 'selected' : ''}>Low score wins</option>
            <option value="rounds" ${mode === 'rounds' ? 'selected' : ''}>Rounds (per-round input)</option>
            <option value="finish-order" ${mode === 'finish-order' ? 'selected' : ''}>Finish order (1st, 2nd...)</option>
            <option value="custom" ${mode === 'custom' ? 'selected' : ''}>Custom</option>
            <option value="phase10" ${mode === 'phase10' ? 'selected' : ''}>Phase 10 (track phases + penalty points)</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="game-round-labels">Round Labels (optional)</label>
          <textarea class="form-textarea" id="game-round-labels"
            placeholder="One label per line, e.g.&#10;Phase 1&#10;Phase 2&#10;Phase 3"
            rows="4">${escHtml(labels)}</textarea>
          <span class="form-hint">Names each round — great for Phase 10, Five Crowns, etc. Leave blank to use "Round 1, Round 2…"</span>
        </div>
        <div class="form-group">
          <label class="form-label" for="game-rules">Rules / Notes (optional)</label>
          <textarea class="form-textarea" id="game-rules" placeholder="Any rule notes..."
            maxlength="200" rows="2">${escHtml(rules)}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label" for="game-target">Target Score (optional)</label>
          <input class="form-input" type="number" id="game-target"
            placeholder="e.g. 10" value="${escHtml(target)}" min="1" />
          <span class="form-hint">Win condition score, if applicable</span>
        </div>
        <div class="btn-group">
          <button type="submit" class="btn btn-primary flex-1" id="save-game-btn">
            ${game ? 'Update Game' : 'Add Game'}
          </button>
          ${game ? `<button type="button" class="btn btn-secondary" id="cancel-edit-game-btn">Cancel</button>` : ''}
        </div>
      </form>
    `;
  }

  private renderCommentsSection(): string {
    const { snark, adultsOnly, speakOnScoreboard, speakOnSave } = loadRoundCommentSettings();
    return `
      <section class="settings-section" aria-labelledby="comments-heading">
        <h2 class="settings-section-title" id="comments-heading">
          <span>🎤</span> Round Comments
        </h2>
        <p class="text-sm text-muted mb-3">
          Claude posts a comment on the scoreboard after each round. These settings apply to rounds saved on this device.
        </p>
        ${loadApiKey() ? '' : `
        <div class="alert alert-warning mb-3">
          <span>⚠️</span>
          <span>No Claude API key on this device, so rounds saved here get no comment. Add one in Stats → ✨ Custom.</span>
        </div>`}
        <div class="card">
          <div class="form-group">
            <div class="snark-label">
              <label class="form-label" for="snark-level">Snark level</label>
              <strong id="snark-name">${SNARK_LEVELS[snark].label}</strong>
            </div>
            <input type="range" id="snark-level" class="snark-range" min="0" max="${SNARK_LEVELS.length - 1}" step="1"
              value="${snark}" aria-valuetext="${SNARK_LEVELS[snark].label}" aria-describedby="snark-hint" />
            <div class="snark-ends text-xs text-muted" aria-hidden="true"><span>Fun quips</span><span>Full roast</span></div>
            <span class="form-hint" id="snark-hint">${SNARK_LEVELS[snark].hint}</span>
          </div>
          <div class="form-group" style="margin-bottom:0">
            <span class="form-label" id="audience-label">Audience</span>
            <div class="provider-toggle" role="group" aria-labelledby="audience-label">
              <button type="button" class="provider-btn ${adultsOnly ? '' : 'active'}" data-adults-only="false" aria-pressed="${!adultsOnly}">🧸 Kid safe</button>
              <button type="button" class="provider-btn ${adultsOnly ? 'active' : ''}" data-adults-only="true" aria-pressed="${adultsOnly}">🔞 Adults only</button>
            </div>
            <span class="form-hint" id="audience-hint">${this.audienceHint(adultsOnly)}</span>
          </div>
        </div>
        ${speechSupported() ? `
        <div class="card mt-4">
          <div class="toggle-row" style="padding-top:0">
            <div>
              <div class="font-semibold">Read aloud on the scoreboard</div>
              <div class="text-sm text-muted">When the scoreboard is open on this device, it speaks each new comment</div>
            </div>
            <label class="toggle" aria-label="Read aloud on the scoreboard">
              <input type="checkbox" id="speak-scoreboard" ${speakOnScoreboard ? 'checked' : ''} role="switch" />
              <span class="toggle-slider"></span>
            </label>
          </div>
          <div class="toggle-row">
            <div>
              <div class="font-semibold">Read aloud when I save a round</div>
              <div class="text-sm text-muted">For when this device is the only one at the table</div>
            </div>
            <label class="toggle" aria-label="Read aloud when I save a round">
              <input type="checkbox" id="speak-save" ${speakOnSave ? 'checked' : ''} role="switch" />
              <span class="toggle-slider"></span>
            </label>
          </div>
          <div class="form-group" style="margin-bottom:0">
            <label class="form-label" for="voice-select">Voice</label>
            <div class="flex gap-2">
              <select class="form-select flex-1" id="voice-select" style="min-width:0">${this.voiceOptions()}</select>
              <button type="button" class="btn btn-secondary" id="voice-test">🔊 Test</button>
            </div>
            <span class="form-hint">No sound? Turn up the volume and check that the phone isn't on silent.</span>
          </div>
        </div>` : ''}
      </section>`;
  }

  private voiceOptions(): string {
    const { voiceURI } = loadRoundCommentSettings();
    return `<option value="">Device default</option>` + getVoices().map(v =>
      `<option value="${escHtml(v.voiceURI)}" ${v.voiceURI === voiceURI ? 'selected' : ''}>${escHtml(v.name)} (${escHtml(v.lang)})</option>`
    ).join('');
  }

  private bindSpeechSettings(): void {
    const onScoreboard = document.getElementById('speak-scoreboard') as HTMLInputElement | null;
    const onSave = document.getElementById('speak-save') as HTMLInputElement | null;
    const select = document.getElementById('voice-select') as HTMLSelectElement | null;
    if (!onScoreboard || !onSave || !select) return;

    onScoreboard.addEventListener('change', () => {
      saveRoundCommentSettings({ ...loadRoundCommentSettings(), speakOnScoreboard: onScoreboard.checked });
    });
    onSave.addEventListener('change', () => {
      saveRoundCommentSettings({ ...loadRoundCommentSettings(), speakOnSave: onSave.checked });
    });
    select.addEventListener('change', () => {
      saveRoundCommentSettings({ ...loadRoundCommentSettings(), voiceURI: select.value });
    });
    document.getElementById('voice-test')?.addEventListener('click', () => {
      speak('Bold strategy, losing every single round. Let us see if it pays off.', select.value,
        () => showToast('This device blocked the voice', 'error'));
    });
    // Browsers load voices late. Assigned, not added, so re-renders don't stack handlers.
    speechSynthesis.onvoiceschanged = () => {
      const el = document.getElementById('voice-select');
      if (el) el.innerHTML = this.voiceOptions();
    };
  }

  private audienceHint(adultsOnly: boolean): string {
    return adultsOnly
      ? 'Swearing and crude jokes allowed.'
      : 'Clean jokes only, at any snark level.';
  }

  private bindCommentsSection(): void {
    this.bindSpeechSettings();
    const range = document.getElementById('snark-level') as HTMLInputElement | null;
    range?.addEventListener('input', () => {
      const snark = Number(range.value);
      const level = SNARK_LEVELS[snark];
      saveRoundCommentSettings({ ...loadRoundCommentSettings(), snark });
      range.setAttribute('aria-valuetext', level.label);
      document.getElementById('snark-name')!.textContent = level.label;
      document.getElementById('snark-hint')!.textContent = level.hint;
    });

    const buttons = document.querySelectorAll<HTMLButtonElement>('[data-adults-only]');
    buttons.forEach(btn => btn.addEventListener('click', () => {
      const adultsOnly = btn.dataset['adultsOnly'] === 'true';
      saveRoundCommentSettings({ ...loadRoundCommentSettings(), adultsOnly });
      buttons.forEach(b => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
      });
      document.getElementById('audience-hint')!.textContent = this.audienceHint(adultsOnly);
    }));
  }

  afterRender(): void {
    window.addEventListener(SYNC_STATUS, this.onSyncStatus); // adding it twice has no effect
    void this.renderBackups();
    this.bindCommentsSection();
    document.querySelectorAll<HTMLButtonElement>('[data-settings-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset['settingsTab'] as typeof this.activeTab;
        document.querySelectorAll('[data-settings-tab]').forEach(b =>
          b.classList.toggle('active', b === btn)
        );
        document.querySelectorAll<HTMLElement>('[id^="settings-tab-"]').forEach(panel => {
          panel.style.display = panel.id === `settings-tab-${this.activeTab}` ? '' : 'none';
        });
      });
    });

    this.bindPlayerForm();
    this.bindGameForm();
    this.bindFirebaseSection();
    this.bindSyncForm();
    this.bindDataButtons();
    this.bindThemeToggle();
    this.bindColorSwatches();
    this.bindStatsFields();
  }

  private _editingCustomId: string | null = null;

  private bindStatsFields(): void {
    // Built-in toggles
    document.querySelectorAll<HTMLInputElement>('.sf-builtin-toggle').forEach(cb => {
      cb.addEventListener('change', () => {
        const key = cb.dataset['fieldKey']!;
        this.fieldConfig.builtinEnabled[key] = cb.checked;
        saveFieldConfig(this.fieldConfig);
        this._refreshStatsTab();
      });
    });

    // Reorder up
    document.querySelectorAll<HTMLButtonElement>('.sf-up').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset['fieldKey']!;
        const idx = this.fieldConfig.builtinOrder.indexOf(key);
        if (idx > 0) {
          [this.fieldConfig.builtinOrder[idx - 1], this.fieldConfig.builtinOrder[idx]] =
          [this.fieldConfig.builtinOrder[idx],     this.fieldConfig.builtinOrder[idx - 1]];
          saveFieldConfig(this.fieldConfig);
          this._refreshStatsTab();
        }
      });
    });

    // Reorder down
    document.querySelectorAll<HTMLButtonElement>('.sf-down').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset['fieldKey']!;
        const idx = this.fieldConfig.builtinOrder.indexOf(key);
        const len = this.fieldConfig.builtinOrder.length;
        if (idx < len - 1) {
          [this.fieldConfig.builtinOrder[idx], this.fieldConfig.builtinOrder[idx + 1]] =
          [this.fieldConfig.builtinOrder[idx + 1], this.fieldConfig.builtinOrder[idx]];
          saveFieldConfig(this.fieldConfig);
          this._refreshStatsTab();
        }
      });
    });

    // Delete custom field
    document.querySelectorAll<HTMLButtonElement>('.sf-del-custom').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset['customId']!;
        const field = this.fieldConfig.customFields.find(cf => cf.id === id);
        if (!field || !confirm(`Delete the custom field "${field.label}"?`)) return;
        this.fieldConfig.customFields = this.fieldConfig.customFields.filter(cf => cf.id !== id);
        saveFieldConfig(this.fieldConfig);
        this._refreshStatsTab();
      });
    });

    // Edit custom field
    document.querySelectorAll<HTMLButtonElement>('.sf-edit-custom').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset['customId']!;
        const cf = this.fieldConfig.customFields.find(c => c.id === id);
        if (!cf) return;
        this._editingCustomId = id;
        this._showCustomEditor(cf.label, cf.type, cf.expression);
      });
    });

    // Add custom field button
    document.getElementById('sf-add-custom-btn')?.addEventListener('click', () => {
      this._editingCustomId = null;
      this._showCustomEditor('', 'boolean', '');
    });

    // Editor: cancel
    document.getElementById('sf-cf-cancel')?.addEventListener('click', () => {
      this._hideCustomEditor();
    });

    // Editor: test expression
    document.getElementById('sf-cf-test')?.addEventListener('click', () => {
      const expr = (document.getElementById('sf-cf-expr') as HTMLTextAreaElement)?.value ?? '';
      const resultEl = document.getElementById('sf-cf-test-result');
      if (!resultEl) return;
      try {
        const fn = parseExpression(expr);
        const sampleRow = { playerCount: 4, matchIndexInNight: 0, dayOfWeek: 5, month: 6, year: 2025,
          quarter: 2, isWinner: true, isFirstOut: false, roundNumber: 3, value: 42,
          scoringMode: 'high', gameName: 'Catan', playerName: 'Player', nightDate: '2025-06-01',
          matchPlayerIds: [1, 2, 3, 4] };
        const result = fn(sampleRow);
        resultEl.innerHTML = `<span style="color:var(--success)">✓ Result on sample row: <strong>${escHtml(JSON.stringify(result))}</strong></span>`;
      } catch (e) {
        resultEl.innerHTML = `<span style="color:var(--danger)">✗ ${escHtml(e instanceof Error ? e.message : e)}</span>`;
      }
    });

    // Editor: save
    document.getElementById('sf-cf-save')?.addEventListener('click', () => {
      const label = (document.getElementById('sf-cf-label') as HTMLInputElement)?.value.trim() ?? '';
      const type  = (document.getElementById('sf-cf-type')  as HTMLSelectElement)?.value as 'boolean' | 'number';
      const expr  = (document.getElementById('sf-cf-expr')  as HTMLTextAreaElement)?.value.trim() ?? '';
      if (!label) { showToast('Enter a field name', 'error'); return; }
      if (!expr)  { showToast('Enter an expression', 'error'); return; }
      const problem = this.expressionProblem(expr);
      if (problem) { showToast(problem, 'error'); return; }

      const key = 'custom_' + label.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 30);

      if (this._editingCustomId) {
        const idx = this.fieldConfig.customFields.findIndex(cf => cf.id === this._editingCustomId);
        if (idx !== -1) this.fieldConfig.customFields[idx] = { id: this._editingCustomId, key, label, type, expression: expr };
      } else {
        const id = `cf-${Date.now()}`;
        this.fieldConfig.customFields.push({ id, key, label, type, expression: expr });
      }

      saveFieldConfig(this.fieldConfig);
      this._editingCustomId = null;
      this._refreshStatsTab();
    });
  }

  private expressionProblem(expression: string): string | null {
    try { parseExpression(expression); return null; }
    catch (err) { return err instanceof Error ? err.message : String(err); }
  }

  private _showCustomEditor(label: string, type: string, expr: string): void {
    const editor = document.getElementById('sf-custom-editor');
    if (!editor) return;
    editor.style.display = '';
    (document.getElementById('sf-cf-label') as HTMLInputElement).value = label;
    (document.getElementById('sf-cf-type')  as HTMLSelectElement).value = type;
    (document.getElementById('sf-cf-expr')  as HTMLTextAreaElement).value = expr;
    const title = document.getElementById('sf-editor-title');
    if (title) title.textContent = label ? `Edit: ${label}` : 'New Custom Field';
    const result = document.getElementById('sf-cf-test-result');
    if (result) result.innerHTML = '';
    editor.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  private _hideCustomEditor(): void {
    const editor = document.getElementById('sf-custom-editor');
    if (editor) editor.style.display = 'none';
    this._editingCustomId = null;
  }

  private _refreshStatsTab(): void {
    const panel = document.getElementById('settings-tab-stats');
    if (!panel) return;
    panel.innerHTML = this.renderStatsFieldsTab();
    this.bindStatsFields();
  }

  private bindFirebaseSection(): void {
    const cfg = this.roomConfig;
    const active = isFirebaseSyncActive();

    if (cfg && active) {
      // ── Connected state bindings ──────────────────────────────────────────

      document.getElementById('fb-copy-url-btn')?.addEventListener('click', () => {
        const input = document.getElementById('fb-share-url') as HTMLInputElement;
        navigator.clipboard.writeText(input.value).then(() => {
          showToast('Link copied!', 'success');
        }).catch(() => {
          input.select();
          document.execCommand('copy');
          showToast('Link copied!', 'success');
        });
      });

      document.getElementById('fb-show-qr-btn')?.addEventListener('click', async () => {
        const btn = document.getElementById('fb-show-qr-btn') as HTMLButtonElement;
        const container = document.getElementById('fb-qr-container');
        if (!container) return;
        if (container.innerHTML) { container.innerHTML = ''; btn.textContent = 'Show QR Code'; return; }
        btn.textContent = 'Generating…';
        try {
          const { default: QRCode } = await import('qrcode');
          const shareUrl = buildShareableUrl(cfg);
          const svg = await QRCode.toString(shareUrl, { type: 'svg', margin: 1, width: 220 });
          container.innerHTML = svg;
          btn.textContent = 'Hide QR Code';
        } catch (err) {
          console.error('QR generation failed:', err);
          btn.textContent = 'Show QR Code';
          showToast('QR generation failed', 'error');
        }
      });

      document.getElementById('fb-sync-btn')?.addEventListener('click', async () => {
        const btn = document.getElementById('fb-sync-btn') as HTMLButtonElement;
        btn.disabled = true; btn.textContent = 'Syncing…';
        const result = await syncNow();
        showToast(result.message, result.ok ? 'success' : 'error');
        this.refreshFirebaseSection();
      });

      document.getElementById('fb-fix-btn')?.addEventListener('click', async () => {
        const status = getSyncStatus();
        if (status.state === 'conflict') {
          const side = await askSide(status.conflicts);
          if (side) await resolveConflicts(side);
        } else {
          leaveRoom();
          if (!await askToJoinRoom(cfg.roomId)) { // back to waiting for the room
            saveRoomConfig(cfg);
            startRoomSync();
          }
          this.refreshFirebaseSection();
        }
      });

      document.getElementById('fb-move-btn')?.addEventListener('click', async () => {
        if (await askToMoveRoom()) this.refreshFirebaseSection();
      });

      document.getElementById('fb-disconnect-btn')?.addEventListener('click', () => {
        if (!confirm('Disconnect from live sync? Local data is kept, sync stops.')) return;
        leaveRoom();
        this.refreshFirebaseSection();
        showToast('Disconnected from live sync', 'info');
      });

      return;
    }

    // ── Not connected state bindings ──────────────────────────────────────────

    document.getElementById('fb-new-room-btn')?.addEventListener('click', () => {
      const input = document.getElementById('fb-room-id') as HTMLInputElement;
      if (input) input.value = generateRoomId();
    });

    const form = document.getElementById('fb-config-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const roomId = (document.getElementById('fb-room-id') as HTMLInputElement).value.trim();

      if (!roomId) {
        showToast('Room ID is required', 'error');
        return;
      }

      const btn = document.getElementById('fb-connect-btn') as HTMLButtonElement;
      btn.disabled = true; btn.textContent = 'Connecting…';
      if (await askToJoinRoom(roomId)) {
        await this.load();
        this.reRender();
      } else {
        btn.disabled = false; btn.textContent = 'Connect & Sync';
      }
    });
  }

  private reRender(): void {
    if (!this.active) return;
    const container = document.getElementById('view-container');
    if (!container) return;
    container.innerHTML = this.render();
    this.afterRender();
  }

  /** Redraw only the room section, so nothing typed elsewhere is lost. */
  private refreshFirebaseSection = (): void => {
    const section = document.getElementById('fb-section');
    if (!section) return;
    this.roomConfig = getRoomConfig();
    section.innerHTML = this.renderFirebaseSection();
    this.bindFirebaseSection();
  };

  /** Redraw the player and game lists. The forms keep what was typed. */
  private redrawLists(): void {
    const playersEl = document.getElementById('players-list');
    if (playersEl) playersEl.innerHTML = this.renderPlayersList();
    const gamesEl = document.getElementById('games-list');
    if (gamesEl) gamesEl.innerHTML = this.renderGamesList();
    this.bindPlayerList();
    this.bindGameList();
    const onRestore = (kind: string, restore: (id: number) => Promise<void>): void =>
      document.querySelectorAll<HTMLButtonElement>(`.restore-${kind}-btn`).forEach(btn =>
        btn.addEventListener('click', async () => {
          await restore(Number(btn.dataset['id']));
          await this.refresh();
        }));
    onRestore('player', id => updatePlayer(id, { archived: undefined, active: true }));
    onRestore('game', id => updateGame(id, { archived: undefined }));
  }

  async refresh(): Promise<void> {
    const [players, games] = await Promise.all([getPlayers(), getGames()]);
    if (!this.active) return;
    this.players = players;
    this.games = games;
    this.redrawLists();
  }

  teardown(): void {
    this.active = false;
    window.removeEventListener(SYNC_STATUS, this.onSyncStatus);
  }

  /** Redraw the room section while connected; without a room it is a form. */
  private onSyncStatus = (): void => {
    if (isFirebaseSyncActive()) this.refreshFirebaseSection();
  };

  private bindColorSwatches(): void {
    document.querySelectorAll<HTMLElement>('.color-swatch').forEach(swatch => {
      const activate = () => {
        const color = swatch.dataset['color'] ?? '';
        document.querySelectorAll('.color-swatch').forEach(s => {
          s.classList.remove('selected');
          s.setAttribute('aria-selected', 'false');
        });
        swatch.classList.add('selected');
        swatch.setAttribute('aria-selected', 'true');
        const hiddenInput = document.getElementById('player-color') as HTMLInputElement;
        if (hiddenInput) hiddenInput.value = color;
      };
      swatch.addEventListener('click', activate);
      swatch.addEventListener('keydown', (e) => {
        if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') {
          e.preventDefault();
          activate();
        }
      });
    });
  }

  private bindPlayerForm(): void {
    this.bindPlayerList();
    this.bindPlayerFormSubmit();
  }

  private bindPlayerList(): void {
    // Edit buttons
    document.querySelectorAll('.edit-player-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const pid = parseInt((e.currentTarget as HTMLElement).dataset['playerId'] ?? '', 10);
        this.editingPlayerId = pid;
        const player = this.players.find(p => p.id === pid);
        const container = document.getElementById('add-player-form-container');
        if (container && player) {
          const title = container.querySelector('h3');
          if (title) title.textContent = 'Edit Player';
          const formEl = container.querySelector('#player-form');
          if (formEl) formEl.outerHTML = this.renderPlayerForm(player);
          container.innerHTML = `<h3 class="card-title mb-3">Edit Player</h3>${this.renderPlayerForm(player)}`;
          this.bindColorSwatches();
          this.bindPlayerFormSubmit();
          document.getElementById('cancel-edit-player-btn')?.addEventListener('click', () => {
            this.editingPlayerId = null;
            container.innerHTML = `<h3 class="card-title mb-3">Add Player</h3>${this.renderPlayerForm()}`;
            this.bindColorSwatches();
            this.bindPlayerFormSubmit();
          });
          container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    });

    // Delete buttons
    document.querySelectorAll('.delete-player-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const pid = parseInt((e.currentTarget as HTMLElement).dataset['playerId'] ?? '', 10);
        const player = this.players.find(p => p.id === pid);
        if (!player) return;
        if (!confirm(`Delete player "${player.displayName}"? Matches they played keep their name and scores.`)) return;
        try {
          const result = await deletePlayer(pid);
          await this.refresh();
          showToast(result === 'archived' ? 'Player deleted. Old matches still show them.' : 'Player deleted', 'info');
        } catch {
          showToast('Failed to delete player', 'error');
        }
      });
    });
  }

  private bindPlayerFormSubmit(): void {
    // Clone-replace the form element to clear any previously attached submit listeners,
    // preventing duplicate submissions when this method is called more than once.
    const old = document.getElementById('player-form');
    if (!old) return;
    const form = old.cloneNode(true) as HTMLElement;
    old.replaceWith(form);
    // cloneNode does not copy event listeners — re-bind color swatches on the new node.
    this.bindColorSwatches();
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nameInput = document.getElementById('player-name') as HTMLInputElement;
      const colorInput = document.getElementById('player-color') as HTMLInputElement;
      const activeInput = document.getElementById('player-active') as HTMLInputElement;
      const editingId = (document.getElementById('player-editing-id') as HTMLInputElement)?.value;
      const nameError = document.getElementById('player-name-error');

      const name = nameInput.value.trim();
      if (!name) {
        if (nameError) nameError.textContent = 'Name is required';
        nameInput.focus();
        return;
      }
      if (nameError) nameError.textContent = '';
      const saveBtn = document.getElementById('save-player-btn') as HTMLButtonElement;
      if (saveBtn.disabled) return;
      saveBtn.disabled = true; // a second tap must not save again

      const playerData = {
        displayName: name,
        color: colorInput.value || PLAYER_COLORS[0],
        active: activeInput.checked,
        createdAt: Date.now(),
      };

      try {
        if (editingId) {
          await updatePlayer(parseInt(editingId, 10), {
            displayName: playerData.displayName,
            color: playerData.color,
            active: playerData.active,
          });
          showToast('Player updated', 'success');
        } else {
          await createPlayer(playerData);
          showToast(`${name} added!`, 'success');
        }

        this.players = await getPlayers();
        this.editingPlayerId = null;
        this.redrawLists();
        const container = document.getElementById('add-player-form-container');
        if (container) {
          container.innerHTML = `<h3 class="card-title mb-3">Add Player</h3>${this.renderPlayerForm()}`;
        }
        this.bindPlayerFormSubmit();
      } catch (err) {
        console.error(err);
        saveBtn.disabled = false;
        showToast('Failed to save player', 'error');
      }
    });
  }

  private bindGameForm(): void {
    this.bindGameList();
    this.bindGameFormSubmit();
  }

  private bindGameList(): void {
    document.querySelectorAll('.edit-game-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const gid = parseInt((e.currentTarget as HTMLElement).dataset['gameId'] ?? '', 10);
        this.editingGameId = gid;
        const game = this.games.find(g => g.id === gid);
        const container = document.getElementById('add-game-form-container');
        if (container && game) {
          container.innerHTML = `<h3 class="card-title mb-3">Edit Game</h3>${this.renderGameForm(game)}`;
          this.bindGameFormSubmit();
          document.getElementById('cancel-edit-game-btn')?.addEventListener('click', () => {
            this.editingGameId = null;
            container.innerHTML = `<h3 class="card-title mb-3">Add Game</h3>${this.renderGameForm()}`;
            this.bindGameFormSubmit();
          });
          container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    });

    document.querySelectorAll('.delete-game-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const gid = parseInt((e.currentTarget as HTMLElement).dataset['gameId'] ?? '', 10);
        const game = this.games.find(g => g.id === gid);
        if (!game) return;
        if (!confirm(`Delete game "${game.name}"? Matches of this game are kept.`)) return;
        try {
          const result = await deleteGame(gid);
          await this.refresh();
          showToast(result === 'archived' ? 'Game deleted. Old matches still show it.' : 'Game deleted', 'info');
        } catch {
          showToast('Failed to delete game', 'error');
        }
      });
    });
  }

  private bindGameFormSubmit(): void {
    const old = document.getElementById('game-form');
    if (!old) return;
    const form = old.cloneNode(true) as HTMLElement;
    old.replaceWith(form);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nameInput = document.getElementById('game-name') as HTMLInputElement;
      const modeInput = document.getElementById('game-mode') as HTMLSelectElement;
      const rulesInput = document.getElementById('game-rules') as HTMLTextAreaElement;
      const targetInput = document.getElementById('game-target') as HTMLInputElement;
      const labelsInput = document.getElementById('game-round-labels') as HTMLTextAreaElement;
      const editingId = (document.getElementById('game-editing-id') as HTMLInputElement)?.value;
      const nameError = document.getElementById('game-name-error');

      const name = nameInput.value.trim();
      if (!name) {
        if (nameError) nameError.textContent = 'Game name is required';
        nameInput.focus();
        return;
      }
      if (nameError) nameError.textContent = '';
      const saveBtn = document.getElementById('save-game-btn') as HTMLButtonElement;
      if (saveBtn.disabled) return;
      saveBtn.disabled = true; // a second tap must not save again

      const roundLabels = labelsInput.value
        .split('\n')
        .map(l => l.trim())
        .filter(l => l.length > 0);

      const gameData = {
        name,
        scoringMode: modeInput.value as Game['scoringMode'],
        rules: rulesInput.value.trim() || undefined,
        targetScore: targetInput.value ? parseInt(targetInput.value, 10) : undefined,
        roundLabels: roundLabels.length > 0 ? roundLabels : undefined,
        createdAt: Date.now(),
      };

      try {
        if (editingId) {
          await updateGame(parseInt(editingId, 10), {
            name: gameData.name,
            scoringMode: gameData.scoringMode,
            rules: gameData.rules,
            targetScore: gameData.targetScore,
            roundLabels: gameData.roundLabels,
          });
          const before = this.games.find(g => g.id === parseInt(editingId, 10));
          if (before?.scoringMode !== gameData.scoringMode) await updateGameWinners(parseInt(editingId, 10));
          showToast('Game updated', 'success');
        } else {
          await createGame(gameData);
          showToast(`${name} added!`, 'success');
        }

        this.games = await getGames();
        this.editingGameId = null;
        this.redrawLists();
        const container = document.getElementById('add-game-form-container');
        if (container) {
          container.innerHTML = `<h3 class="card-title mb-3">Add Game</h3>${this.renderGameForm()}`;
        }
        this.bindGameFormSubmit();
      } catch (err) {
        console.error(err);
        saveBtn.disabled = false;
        showToast('Failed to save game', 'error');
      }
    });
  }

  private bindSyncForm(): void {
    // Track selected provider reactively in the form (without full re-render)
    let activeProvider: SyncConfig['provider'] =
      this.syncConfig?.provider ?? 'github';

    const applyProvider = (p: SyncConfig['provider']) => {
      activeProvider = p;

      // Toggle button styles
      document.querySelectorAll<HTMLButtonElement>('.provider-btn[data-provider]').forEach(btn => {
        const isActive = btn.dataset['provider'] === p;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
      });

      // Show/hide base-URL field
      const baseUrlGroup = document.getElementById('sync-baseurl-group') as HTMLElement | null;
      if (baseUrlGroup) baseUrlGroup.style.display = p === 'gitea' ? 'block' : 'none';

      // Update PAT label & hint
      const patLabel = document.getElementById('sync-pat-label');
      const patInput = document.getElementById('sync-pat') as HTMLInputElement | null;
      const patHint  = document.getElementById('sync-pat-hint');
      if (patLabel) patLabel.textContent = p === 'gitea' ? 'API Key' : 'Personal Access Token';
      if (patInput) {
        patInput.value = '';
        patInput.placeholder = this.tokenPlaceholder(p, !!savedToken());
      }
      if (patHint)  patHint.innerHTML = TOKEN_HINT[p];
    };

    const baseUrl = (): string | undefined => activeProvider === 'gitea'
      ? (document.getElementById('sync-baseurl') as HTMLInputElement).value.trim().replace(/\/+$/, '')
      : undefined;
    /** The saved token, only while the form still points at the server it was saved for. */
    const savedToken = (): string => {
      const saved = this.syncConfig;
      return saved && saved.provider === activeProvider && (saved.baseUrl || undefined) === (baseUrl() || undefined) ? saved.pat : '';
    };
    document.getElementById('sync-baseurl')?.addEventListener('change', () => {
      const patInput = document.getElementById('sync-pat') as HTMLInputElement;
      patInput.value = '';
      patInput.placeholder = this.tokenPlaceholder(activeProvider, !!savedToken());
    });

    document.querySelectorAll<HTMLButtonElement>('.provider-btn[data-provider]').forEach(btn => {
      btn.addEventListener('click', () => {
        applyProvider(btn.dataset['provider'] as SyncConfig['provider']);
      });
    });

    const getFormConfig = (): SyncConfig => ({
      provider: activeProvider,
      baseUrl: baseUrl(),
      username: (document.getElementById('sync-username') as HTMLInputElement).value.trim(),
      repo:     (document.getElementById('sync-repo')     as HTMLInputElement).value.trim(),
      pat:      (document.getElementById('sync-pat')      as HTMLInputElement).value.trim() || savedToken(),
      filePath: (document.getElementById('sync-filepath') as HTMLInputElement).value.trim() || 'scorekeeper.json',
      branch:   (document.getElementById('sync-branch')   as HTMLInputElement).value.trim() || 'main',
      lastSync: this.syncConfig?.lastSync,
    });

    const validateConfig = (config: SyncConfig): boolean => {
      const err = validateSyncConfig(config);
      if (err) { showToast(err, 'error'); return false; }
      return true;
    };

    document.getElementById('test-connection-btn')?.addEventListener('click', async () => {
      const config = getFormConfig();
      if (!validateConfig(config)) return;
      const btn = document.getElementById('test-connection-btn') as HTMLButtonElement;
      btn.disabled = true; btn.textContent = 'Testing…';
      try {
        saveSyncConfig(config);
        this.syncConfig = config;
        const result = await testConnection(config);
        showToast(result.message, result.ok ? 'success' : 'error');
      } finally { btn.disabled = false; btn.textContent = 'Test'; }
    });

    document.getElementById('sync-to-github-btn')?.addEventListener('click', async () => {
      const config = getFormConfig();
      if (!validateConfig(config)) return;
      const btn = document.getElementById('sync-to-github-btn') as HTMLButtonElement;
      btn.disabled = true; btn.textContent = 'Pushing…';
      try {
        saveSyncConfig(config);
        this.syncConfig = config;
        const result = await syncToGitHub(config, async () =>
          await showChoice('Replace the backup there?', 'It holds a version this device has not seen, perhaps from another device. Pull it first if you want to keep it.', [
            { id: 'replace', label: 'Replace it with my data', kind: 'danger' },
          ]) === 'replace');
        showToast(result.message, result.ok ? 'success' : 'error');
        if (result.ok) {
          this.syncConfig = getSyncConfig();
          const timeEl = document.getElementById('last-sync-time');
          if (timeEl) timeEl.textContent = this.formatTimestamp(this.syncConfig?.lastSync);
        }
      } finally { btn.disabled = false; btn.textContent = '↑ Push'; }
    });

    document.getElementById('sync-from-github-btn')?.addEventListener('click', async () => {
      const config = getFormConfig();
      if (!validateConfig(config)) return;
      const btn = document.getElementById('sync-from-github-btn') as HTMLButtonElement;
      btn.disabled = true; btn.textContent = 'Pulling…';
      try {
        saveSyncConfig(config);
        this.syncConfig = config;
        const label = config.provider === 'gitea' ? 'Gitea' : 'GitHub';
        const result = await syncFromGitHub(config, async () =>
          confirm(`Local data exists. Overwrite with ${label} data${isFirebaseSyncActive() ? ', for everyone in your room' : ''}?`)
        );
        showToast(result.message, result.ok ? 'success' : 'error');
        if (result.ok) {
          this.syncConfig = getSyncConfig();
          const timeEl = document.getElementById('last-sync-time');
          if (timeEl) timeEl.textContent = this.formatTimestamp(this.syncConfig?.lastSync);
          await this.load();
          this.redrawLists();
        }
      } finally { btn.disabled = false; btn.textContent = '↓ Pull'; }
    });
  }

  /** The saved token is never written into the page. */
  private tokenPlaceholder(provider: SyncConfig['provider'], saved: boolean): string {
    if (saved) return 'Saved. Leave empty to keep it';
    return provider === 'gitea' ? 'your-api-key' : 'github_pat_…';
  }

  private async renderBackups(): Promise<void> {
    const backups = await listBackups();
    const list = document.getElementById('backups-list');
    if (!list) return;
    list.innerHTML = backups.length === 0
      ? '<p class="text-sm text-muted">No backups yet.</p>'
      : backups.map(b => `
        <div class="flex items-center gap-3" style="padding:0.5rem 0">
          <div class="flex-1">
            <div class="font-semibold text-sm">${escHtml(new Date(b.createdAt).toLocaleString())}</div>
            <div class="text-xs text-muted">${escHtml(b.reason)} · ${b.data.gameNights.length} nights, ${b.data.scoreEntries.length} scores</div>
          </div>
          <button class="btn btn-secondary btn-sm restore-backup-btn" type="button" data-backup-id="${escHtml(b.id)}">Restore</button>
        </div>`).join('');
    list.querySelectorAll<HTMLButtonElement>('.restore-backup-btn').forEach(btn => {
      btn.addEventListener('click', () => this.restoreBackup(Number(btn.dataset['backupId'])));
    });
  }

  private async restoreBackup(id: number): Promise<void> {
    const inRoom = isFirebaseSyncActive();
    const ok = confirm('Replace the data on this device with this backup? The current data is backed up first.'
      + (inRoom ? ' This device also leaves the room, so nobody else\'s data changes.' : ''));
    if (!ok) return;
    try {
      const backup = await getBackup(id);
      if (!backup) return;
      if (inRoom) leaveRoom();
      await saveBackup('Before restoring a backup', await exportAll());
      await importAll(backup.data);
      showToast('Backup restored', 'success');
      await this.load();
      this.reRender();
    } catch (err) {
      console.error(err);
      showToast('Could not restore the backup. Your data was not changed.', 'error');
    }
  }

  private bindDataButtons(): void {
    document.getElementById('export-btn')?.addEventListener('click', async () => {
      try {
        const data = await exportAll();
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `scorekeeper-export-${localDate()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Data exported!', 'success');
      } catch {
        showToast('Export failed', 'error');
      }
    });

    document.getElementById('import-btn')?.addEventListener('click', () => {
      document.getElementById('import-file-input')?.click();
    });

    document.getElementById('import-file-input')?.addEventListener('change', async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      try {
        const data = JSON.parse(await file.text()) as unknown;
        validateAppData(data); // say so before asking to replace anything
        if (!confirm(`Import will replace ALL current data${isFirebaseSyncActive() ? ', for everyone in your room' : ''}. Continue?`)) return;
        await saveBackup('Before importing a file', await exportAll());
        await importAll(data);
        showToast('Data imported successfully!', 'success');
        await this.load();
        this.reRender();
      } catch (err) {
        console.error(err);
        showToast(importErrorMessage(err), 'error');
      } finally {
        (e.target as HTMLInputElement).value = ''; // so the same file can be chosen again
      }
    });

    document.getElementById('import-external-btn')?.addEventListener('click', () => {
      document.getElementById('import-external-file-input')?.click();
    });

    document.getElementById('import-external-file-input')?.addEventListener('change', async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      try {
        const text = await file.text();
        const data = JSON.parse(text) as ExternalGameData;
        const chosen = await this.askScoring(data);
        if (chosen === null) return;
        const summary = await importExternalGame(data, chosen);

        const newMsg = summary.newPlayers.length > 0
          ? ` (${summary.newPlayers.length} new player${summary.newPlayers.length > 1 ? 's' : ''}: ${summary.newPlayers.join(', ')})`
          : '';
        showToast(`Imported ${summary.gameName} on ${summary.date}: ${summary.playerCount} players, ${summary.roundCount} rounds${newMsg}`, 'success');

        await this.load();
        this.redrawLists();
      } catch (err) {
        console.error(err);
        showToast(importErrorMessage(err), 'error');
      } finally {
        (e.target as HTMLInputElement).value = '';
      }
    });

    document.getElementById('clear-data-btn')?.addEventListener('click', async () => {
      const inRoom = isFirebaseSyncActive();
      const what = 'This deletes all players, games, nights and scores. The last copy stays under Backups on This Device, below.';
      const choice = await showChoice('Clear all data?', what + (inRoom ? '\n\nThis device is connected to a room.' : ''), inRoom ? [
        { id: 'device', label: 'This device only (leaves the room)', kind: 'primary' },
        { id: 'room', label: 'Everyone in this room', kind: 'danger' },
      ] : [{ id: 'device', label: 'Clear all data', kind: 'danger' }]);
      if (!choice) return;
      try {
        await saveBackup('Before clearing all data', await exportAll());
        if (choice === 'device') leaveRoom();
        await clearAll();
        if (choice === 'room') {
          const result = await syncNow();
          showToast(result.ok ? 'All data cleared for everyone in the room' : `Cleared here, but not in the room yet. ${result.message}`, result.ok ? 'info' : 'error');
        } else {
          showToast('All data cleared', 'info');
        }
        await this.load();
        this.reRender();
      } catch (err) {
        console.error(err);
        showToast('Failed to clear data', 'error');
      }
    });
  }

  /** The scoring mode to import with, undefined when it is clear, or null to stop. */
  private async askScoring(data: unknown): Promise<ScoringMode | undefined | null> {
    const question = await scoringQuestion(data);
    if (!question) return undefined;
    const { gameName, savedMode, fileMode } = question;
    const how = (mode: ScoringMode): string => lowWins(mode) ? 'the lowest score wins' : 'the highest score wins';
    const why = savedMode && fileMode
      ? `${gameName} is saved as a game where ${how(savedMode)}, but in this file ${how(fileMode)}. Your answer also applies to matches you already have.`
      : `The file doesn't say who wins ${gameName}.`;
    const choice = await showChoice('Which score wins?', why, [
      { id: 'high', label: 'The highest score wins', kind: 'primary' },
      { id: 'low', label: 'The lowest score wins', kind: 'primary' },
    ]);
    if (!choice) return null;
    const known = [savedMode, fileMode].find(m => m && lowWins(m) === (choice === 'low'));
    return known ?? (choice === 'low' ? 'low' : 'rounds');
  }

  private bindThemeToggle(): void {
    const toggle = document.getElementById('dark-mode-switch') as HTMLInputElement | null;
    toggle?.addEventListener('change', () => setTheme(toggle.checked ? 'dark' : 'light'));
  }
}
