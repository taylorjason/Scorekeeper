const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./browser-DwQPklD2.js","./chunk-Bh1tDfsg.js"])))=>i.map(i=>d[i]);
import{n as e}from"./chunk-Bh1tDfsg.js";import{C as t,I as n,N as r,O as i,R as a,a as o,b as s,c,d as l,f as u,h as d,i as f,j as p,l as m,n as h,o as g,r as _,s as v,t as y,u as b,v as x,w as S,y as C}from"./index-DshMLe0b.js";import{n as w}from"./utils-BZltm_RL.js";import{c as T,f as E,i as D,s as O,t as k,u as A}from"./round-comment-Do6O5KMz.js";import{r as j}from"./custom-stats-CdOrmL2t.js";import{s as M,t as N,u as P}from"./query-engine-_V3VNInv.js";var F=[`#ef4444`,`#f97316`,`#f59e0b`,`#eab308`,`#10b981`,`#14b8a6`,`#3b82f6`,`#6366f1`,`#8b5cf6`,`#ec4899`,`#64748b`,`#d97706`];function I(e){return e.players.some(e=>e.round_scores.some(e=>e.phase!==void 0))?`phase10`:`rounds`}function L(e){let t=new Map;for(let n of e.players)for(let e of n.round_scores)t.has(e.round_number)||t.set(e.round_number,e.round_name);let n=[...t.entries()].sort((e,t)=>e[0]-t[0]);if(!n.every(([e,t])=>t===String(e)))return n.map(([,e])=>e)}function R(e,t,n){let r=e.players.filter(e=>e.is_winner);if(r.length===0)return;if(r.length===1)return t.get(r[0].name.trim().toLowerCase());let i=n===`phase10`||n===`low`?r.reduce((e,t)=>e.final_score<t.final_score?e:t):r.reduce((e,t)=>e.final_score>t.final_score?e:t);return t.get(i.name.trim().toLowerCase())}async function z(e){if(!e.game_name||!e.date_played||!Array.isArray(e.players)||e.players.length===0)throw Error(`Invalid format: missing game_name, date_played, or players`);let t=I(e),n=L(e),r=Date.now(),i;return await C.transaction(`rw`,[C.players,C.games,C.gameNights,C.matches,C.scoreEntries],async()=>{let a=[],o=await C.players.toArray(),s=new Map(o.map(e=>[e.displayName.trim().toLowerCase(),e.id])),c=new Map;for(let t of e.players){let e=t.name.trim().toLowerCase();if(s.has(e))c.set(e,s.get(e));else{let n=(o.length+a.length)%F.length,i=await C.players.add({displayName:t.name.trim(),color:F[n],active:!0,createdAt:r});c.set(e,i),a.push(t.name.trim())}}let l=await C.games.toArray(),u=e.game_name.trim().toLowerCase(),d=l.find(e=>e.name.trim().toLowerCase()===u),f;if(d)f=d.id;else{let i={name:e.game_name.trim(),scoringMode:t,createdAt:r};n&&(i.roundLabels=n),f=await C.games.add(i)}let p=await C.gameNights.add({title:e.game_name.trim(),date:e.date_played,createdAt:r}),m=e.players.map(e=>c.get(e.name.trim().toLowerCase())),h=R(e,c,t),g=await C.matches.add({gameNightId:p,gameId:f,playerIds:m,status:e.is_complete?`completed`:`active`,winnerId:h,createdAt:r}),_=[];for(let n of e.players){let e=c.get(n.name.trim().toLowerCase());for(let i of n.round_scores){let n={matchId:g,playerId:e,roundNumber:i.round_number,value:i.round_score,createdAt:r};t===`phase10`&&i.phase!==void 0&&(n.note=JSON.stringify({phase:i.phase,completed:!!i.phase_completed})),_.push(n)}}await C.scoreEntries.bulkAdd(_);let v=Math.max(...e.players.flatMap(e=>e.round_scores.map(e=>e.round_number)));i={gameName:e.game_name.trim(),date:e.date_played,playerCount:e.players.length,newPlayers:a,roundCount:v}}),window.dispatchEvent(new CustomEvent(`scorekeeper:datachanged`)),i}var B=`scorekeeper_sync_config`;function V(){try{let e=localStorage.getItem(B);if(!e)return null;let t=JSON.parse(e);return t.provider||=`github`,t}catch{return null}}function H(e){localStorage.setItem(B,JSON.stringify(e))}function U(e){return(e.baseUrl??``).replace(/\/+$/,``)}function W(e){return e.provider===`gitea`?`${U(e)}/api/v1/repos/${e.username}/${e.repo}/contents/${e.filePath}`:`https://api.github.com/repos/${e.username}/${e.repo}/contents/${e.filePath}`}function G(e){return e.provider===`gitea`?`${U(e)}/api/v1/repos/${e.username}/${e.repo}`:`https://api.github.com/repos/${e.username}/${e.repo}`}function K(e){let t={Authorization:`token ${e.pat}`,"Content-Type":`application/json`};return e.provider===`github`&&(t.Accept=`application/vnd.github.v3+json`),t}function q(e){return e.provider===`gitea`?`Gitea`:`GitHub`}function J(e,t){let n=t===`gitea`?`Gitea`:`GitHub`;switch(e){case 401:return`Unauthorized – check your ${t===`gitea`?`API key`:`Personal Access Token`}`;case 403:return`Forbidden – token may lack repo write permissions`;case 404:return`Not Found – check username, repo name, and file path`;case 409:return`Conflict – file was modified remotely; try syncing from ${n} first`;case 422:return`Unprocessable – invalid request data`;case 429:return`Rate Limited – too many requests, try again in a minute`;default:return`${n} API error (HTTP ${e})`}}function Y(e){return e.username?e.repo?e.pat?e.provider===`gitea`&&!e.baseUrl?`Base URL is required for Gitea`:null:e.provider===`gitea`?`API key is required`:`Personal Access Token is required`:`Repository name is required`:`Username is required`}async function X(e){try{let t=await fetch(G(e),{headers:K(e)});if(t.ok){let n=await t.json();return{ok:!0,message:`Connected to ${n.full_name??`${e.username}/${n.name??e.repo}`} on ${q(e)}`}}return{ok:!1,message:J(t.status,e.provider)}}catch(e){return{ok:!1,message:`Network error: ${e instanceof Error?e.message:String(e)}`}}}async function Z(e){try{let t=await S(),n=JSON.stringify(t,null,2),r=btoa(unescape(encodeURIComponent(n))),i=W(e),a=K(e),o,s=await fetch(`${i}?ref=${encodeURIComponent(e.branch)}`,{headers:a});if(s.ok)o=(await s.json()).sha;else if(s.status!==404)return{ok:!1,message:J(s.status,e.provider)};let c={message:`Scorekeeper sync ${new Date().toISOString()}`,content:r,branch:e.branch};o&&(c.sha=o);let l=await fetch(i,{method:`PUT`,headers:a,body:JSON.stringify(c)});return l.ok?(H({...e,lastSync:Date.now()}),{ok:!0,message:`Synced to ${q(e)} successfully`}):{ok:!1,message:J(l.status,e.provider)}}catch(e){return{ok:!1,message:`Sync error: ${e instanceof Error?e.message:String(e)}`}}}async function Q(e,t){try{let n=`${W(e)}?ref=${encodeURIComponent(e.branch)}`,i=await fetch(n,{headers:K(e)});if(!i.ok)return{ok:!1,message:J(i.status,e.provider)};let a=await i.json(),o=decodeURIComponent(escape(atob(a.content.replace(/\n/g,``)))),s=JSON.parse(o),c=await S();return(c.players.length>0||c.gameNights.length>0||c.matches.length>0)&&!await t()?{ok:!1,message:`Sync cancelled`}:(await r(s),H({...e,lastSync:Date.now()}),{ok:!0,message:`Synced from ${q(e)} successfully`})}catch(e){return{ok:!1,message:`Sync error: ${e instanceof Error?e.message:String(e)}`}}}var $=class{players=[];games=[];syncConfig=null;roomConfig=null;editingPlayerId=null;editingGameId=null;activeTab=`players`;fieldConfig=M();async load(){let[e,t]=await Promise.all([p(),i()]);this.players=e,this.games=t,this.syncConfig=V(),this.roomConfig=f(),this.fieldConfig=M()}formatTimestamp(e){return e?new Date(e).toLocaleString():`Never`}render(){let e=(document.documentElement.getAttribute(`data-theme`)??`dark`)!==`light`,t=this.activeTab,n=e=>e===t?``:`style="display:none"`;return`
      <main class="view" aria-label="Settings">
        <header class="page-header">
          <h1 class="page-title">Settings</h1>
        </header>

        <div class="stats-main-tabs" role="tablist" aria-label="Settings sections">
          <button class="stats-main-tab-btn ${t===`players`?`active`:``}" data-settings-tab="players" role="tab">Players</button>
          <button class="stats-main-tab-btn ${t===`games`?`active`:``}" data-settings-tab="games"   role="tab">Games</button>
          <button class="stats-main-tab-btn ${t===`comments`?`active`:``}" data-settings-tab="comments" role="tab">Comments</button>
          <button class="stats-main-tab-btn ${t===`sync`?`active`:``}" data-settings-tab="sync"    role="tab">Sync</button>
          <button class="stats-main-tab-btn ${t===`data`?`active`:``}" data-settings-tab="data"    role="tab">Data</button>
          <button class="stats-main-tab-btn ${t===`stats`?`active`:``}" data-settings-tab="stats"   role="tab">Stats Fields</button>
        </div>

        <!-- Players tab -->
        <div id="settings-tab-players" role="tabpanel" ${n(`players`)}>
          <div id="players-list">${this.renderPlayersList()}</div>
          <div class="card mt-4" id="add-player-form-container">
            <h3 class="card-title mb-3">${this.editingPlayerId===null?`Add Player`:`Edit Player`}</h3>
            ${this.renderPlayerForm()}
          </div>
        </div>

        <!-- Games tab -->
        <div id="settings-tab-games" role="tabpanel" ${n(`games`)}>
          <div id="games-list">${this.renderGamesList()}</div>
          <div class="card mt-4" id="add-game-form-container">
            <h3 class="card-title mb-3">${this.editingGameId===null?`Add Game`:`Edit Game`}</h3>
            ${this.renderGameForm()}
          </div>
        </div>

        <!-- Comments tab -->
        <div id="settings-tab-comments" role="tabpanel" ${n(`comments`)}>
          ${this.renderCommentsSection()}
        </div>

        <!-- Sync tab -->
        <div id="settings-tab-sync" role="tabpanel" ${n(`sync`)}>
          <section class="settings-section" aria-labelledby="live-sync-heading">
            <h2 class="settings-section-title" id="live-sync-heading">
              <span>⚡</span> Live Sync
              ${g()?`<span class="sync-live-badge">● Live</span>`:``}
            </h2>
            ${this.renderFirebaseSection()}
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
                    <button type="button" class="provider-btn ${(this.syncConfig?.provider??`github`)===`github`?`active`:``}"
                      id="provider-github" data-provider="github" aria-pressed="${(this.syncConfig?.provider??`github`)===`github`}">GitHub</button>
                    <button type="button" class="provider-btn ${this.syncConfig?.provider===`gitea`?`active`:``}"
                      id="provider-gitea" data-provider="gitea" aria-pressed="${this.syncConfig?.provider===`gitea`}">Gitea</button>
                  </div>
                </div>
                <div class="form-group" id="sync-baseurl-group" style="display:${this.syncConfig?.provider===`gitea`?`block`:`none`}">
                  <label class="form-label" for="sync-baseurl">Gitea Base URL</label>
                  <input class="form-input" type="url" id="sync-baseurl"
                    placeholder="https://gitea.example.com" autocomplete="off"
                    value="${this.syncConfig?.baseUrl?w(this.syncConfig.baseUrl):``}" />
                  <span class="form-hint">Your Gitea instance URL, no trailing slash</span>
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label" for="sync-username">Username</label>
                    <input class="form-input" type="text" id="sync-username" placeholder="octocat" autocomplete="off"
                      value="${this.syncConfig?w(this.syncConfig.username):``}" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="sync-repo">Repository</label>
                    <input class="form-input" type="text" id="sync-repo" placeholder="my-scores" autocomplete="off"
                      value="${this.syncConfig?w(this.syncConfig.repo):``}" />
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label" for="sync-pat" id="sync-pat-label">
                    ${this.syncConfig?.provider===`gitea`?`API Key`:`Personal Access Token`}
                  </label>
                  <input class="form-input" type="password" id="sync-pat"
                    placeholder="${this.syncConfig?.provider===`gitea`?`your-api-key`:`ghp_xxxxxxxxxxxxxxxxxxxx`}"
                    autocomplete="off" value="${this.syncConfig?w(this.syncConfig.pat):``}" />
                  <span class="form-hint" id="sync-pat-hint">
                    ${this.syncConfig?.provider===`gitea`?`Settings → Applications → Generate Token (needs repository read/write)`:`Needs <code>repo</code> scope`}
                  </span>
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label" for="sync-filepath">File Path</label>
                    <input class="form-input" type="text" id="sync-filepath" placeholder="scorekeeper.json"
                      value="${this.syncConfig?w(this.syncConfig.filePath):`scorekeeper.json`}" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="sync-branch">Branch</label>
                    <input class="form-input" type="text" id="sync-branch" placeholder="main"
                      value="${this.syncConfig?w(this.syncConfig.branch):`main`}" />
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
        <div id="settings-tab-data" role="tabpanel" ${n(`data`)}>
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

          <section class="settings-section" aria-labelledby="appearance-heading">
            <h2 class="settings-section-title" id="appearance-heading"><span>🎨</span> Appearance</h2>
            <div class="card">
              <div class="toggle-row">
                <div>
                  <div class="font-semibold">Dark Mode</div>
                  <div class="text-sm text-muted">Use dark theme</div>
                </div>
                <label class="toggle" aria-label="Toggle dark mode">
                  <input type="checkbox" id="theme-toggle" ${e?`checked`:``} role="switch" aria-checked="${e}" />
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
                  <span class="font-semibold">v1.0.0</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-muted">Build</span>
                  <span class="font-semibold">75</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-muted">Built</span>
                  <span class="font-semibold">${new Date(`2026-12-31T02:26:50.282Z`).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- Stats Fields tab -->
        <div id="settings-tab-stats" role="tabpanel" ${n(`stats`)}>
          ${this.renderStatsFieldsTab()}
        </div>

        <div style="height:1rem"></div>
      </main>
    `}renderStatsFieldsTab(){let e=this.fieldConfig,t=e.builtinOrder.map((t,n)=>{let r=N.find(e=>e.key===t);if(!r)return``;let i=e.builtinEnabled[t]!==!1;return`
        <div class="sf-row" data-field-key="${w(t)}">
          <label class="toggle sf-toggle" aria-label="Enable ${w(r.label)}">
            <input type="checkbox" class="sf-builtin-toggle" data-field-key="${w(t)}" ${i?`checked`:``} role="switch">
            <span class="toggle-slider"></span>
          </label>
          <span class="sf-label ${i?``:`text-muted`}">${w(r.label)}</span>
          <span class="sf-type-pill">${r.type}</span>
          <div class="sf-reorder">
            <button class="btn btn-icon btn-sm sf-up" data-field-key="${w(t)}" ${n===0?`disabled`:``} aria-label="Move up">↑</button>
            <button class="btn btn-icon btn-sm sf-down" data-field-key="${w(t)}" ${n===e.builtinOrder.length-1?`disabled`:``} aria-label="Move down">↓</button>
          </div>
        </div>`}).join(``),n=e.customFields.map(e=>`
      <div class="sf-row sf-custom-row">
        <span class="sf-label">${w(e.label)}</span>
        <span class="sf-type-pill">${e.type}</span>
        <code class="sf-expr text-muted">${w(e.expression)}</code>
        <div class="sf-reorder">
          <button class="btn btn-sm btn-secondary sf-edit-custom" data-custom-id="${w(e.id)}" style="font-size:0.75rem;padding:2px 8px">Edit</button>
          <button class="btn btn-sm btn-danger sf-del-custom" data-custom-id="${w(e.id)}" style="font-size:0.75rem;padding:2px 8px">✕</button>
        </div>
      </div>`).join(``);return`
      <section class="settings-section" aria-labelledby="sf-builtin-heading">
        <h2 class="settings-section-title" id="sf-builtin-heading"><span>🔧</span> Built-in Filter Fields</h2>
        <p class="text-sm text-muted mb-2">Enable or disable fields that appear in the Stats Explorer condition builder. Use the arrows to reorder.</p>
        <div class="card sf-list" id="sf-builtin-list">
          ${t||`<p class="text-sm text-muted" style="padding:0.5rem">No built-in fields found.</p>`}
        </div>
      </section>

      <section class="settings-section" aria-labelledby="sf-custom-heading">
        <h2 class="settings-section-title" id="sf-custom-heading"><span>✨</span> Custom Fields</h2>
        <p class="text-sm text-muted mb-2">Write a JavaScript expression using the <code>row</code> variable to create any derived field.
          E.g. <code>row.playerCount > 3</code> (boolean) or <code>row.matchIndexInNight + 1</code> (number).</p>
        <div class="card sf-list mb-2" id="sf-custom-list">
          ${n||`<p class="text-sm text-muted" style="padding:0.5rem 0">No custom fields yet.</p>`}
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
              <label class="form-label" for="sf-cf-expr">Expression <span class="text-muted">(JS, variable: <code>row</code>)</span></label>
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
    `}renderFirebaseSection(){let e=this.roomConfig,t=g();if(e&&t){let t=y(e);return`
        <div class="card">
          <div class="toggle-row mb-3">
            <div>
              <div class="font-semibold">Room ID</div>
              <div class="text-sm text-muted font-mono">${w(e.roomId)}</div>
            </div>
            <span class="badge badge-success">Connected</span>
          </div>

          <div class="text-sm text-muted mb-3">
            Last sync: <strong id="fb-last-sync">${this.formatTimestamp(e.lastSync)}</strong>
          </div>

          <div class="form-group">
            <label class="form-label">Share with friends</label>
            <div class="input-group">
              <input class="form-input" type="text" id="fb-share-url"
                readonly value="${w(t)}" aria-label="Shareable room link" />
              <button class="btn btn-secondary" id="fb-copy-url-btn" type="button">Copy</button>
            </div>
            <span class="form-hint">Anyone who opens this link joins your room automatically.</span>
          </div>

          <div id="fb-qr-container" class="mb-3" style="text-align:center"></div>
          <button class="btn btn-secondary btn-full mb-2" id="fb-show-qr-btn" type="button">
            Show QR Code
          </button>

          <div class="btn-group mb-2">
            <button class="btn btn-primary flex-1" id="fb-push-btn" type="button">↑ Push Now</button>
            <button class="btn btn-secondary flex-1" id="fb-pull-btn" type="button">↓ Pull Now</button>
          </div>
          <button class="btn btn-danger btn-full" id="fb-disconnect-btn" type="button">
            Disconnect
          </button>
        </div>
      `}return`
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
                value="${w(e?.roomId??_())}" autocomplete="off"
                placeholder="Enter a room ID or generate one" />
              <button class="btn btn-secondary" type="button" id="fb-new-room-btn">New</button>
            </div>
            <span class="form-hint">Share this ID with friends so you all sync to the same room.</span>
          </div>
          <button class="btn btn-primary btn-full" type="submit" id="fb-connect-btn">
            Connect &amp; Sync
          </button>
        </form>
      </div>
    `}renderPlayersList(){return this.players.length===0?`<p class="text-sm text-muted">No players yet. Add one below.</p>`:this.players.map(e=>`
      <div class="player-list-item" data-player-id="${e.id}">
        <div class="player-avatar player-avatar-sm" style="background:${e.color}">
          ${e.displayName.charAt(0).toUpperCase()}
        </div>
        <div class="flex-1">
          <div class="font-semibold text-sm">${w(e.displayName)}</div>
          <div class="text-xs text-muted">${e.active?`Active`:`Inactive`}</div>
        </div>
        <div class="actions">
          <button class="btn btn-icon btn-sm edit-player-btn" data-player-id="${e.id}" aria-label="Edit ${w(e.displayName)}">
            ✏️
          </button>
          <button class="btn btn-icon btn-sm delete-player-btn" data-player-id="${e.id}" aria-label="Delete ${w(e.displayName)}">
            🗑️
          </button>
        </div>
      </div>
    `).join(``)}renderPlayerForm(e){let t=e?.displayName??``,n=e?.color??F[0],r=e?.active??!0,i=F.map(e=>`
      <div class="color-swatch ${e===n?`selected`:``}"
        style="background:${e}" data-color="${e}" role="option" aria-label="Color ${e}"
        aria-selected="${e===n}" tabindex="0"></div>
    `).join(``);return`
      <form id="player-form" novalidate>
        <input type="hidden" id="player-editing-id" value="${e?.id??``}" />
        <div class="form-group">
          <label class="form-label" for="player-name">Name <span aria-hidden="true">*</span></label>
          <input class="form-input" type="text" id="player-name" placeholder="e.g. Alice"
            value="${w(t)}" required maxlength="30" autocomplete="off" />
          <span class="form-error" id="player-name-error" role="alert" aria-live="polite"></span>
        </div>
        <div class="form-group">
          <label class="form-label">Color</label>
          <input type="hidden" id="player-color" value="${n}" />
          <div class="color-options" role="listbox" aria-label="Player color">
            ${i}
          </div>
        </div>
        <div class="form-group">
          <label class="checkbox-item" for="player-active">
            <input type="checkbox" id="player-active" ${r?`checked`:``} />
            <span>Active player</span>
          </label>
        </div>
        <div class="btn-group">
          <button type="submit" class="btn btn-primary flex-1" id="save-player-btn">
            ${e?`Update Player`:`Add Player`}
          </button>
          ${e?`<button type="button" class="btn btn-secondary" id="cancel-edit-player-btn">Cancel</button>`:``}
        </div>
      </form>
    `}renderGamesList(){return this.games.length===0?`<p class="text-sm text-muted">No games yet. Add one below.</p>`:this.games.map(e=>`
      <div class="game-list-item" data-game-id="${e.id}">
        <span style="font-size:1.25rem">🎯</span>
        <div class="flex-1">
          <div class="font-semibold text-sm">${w(e.name)}</div>
          <div class="text-xs text-muted">${e.scoringMode} scoring${e.roundLabels?.length?` · ${e.roundLabels.length} round labels`:``}${e.rules?` · `+w(e.rules.substring(0,40)):``}</div>
        </div>
        <div class="actions">
          <button class="btn btn-icon btn-sm edit-game-btn" data-game-id="${e.id}" aria-label="Edit ${w(e.name)}">
            ✏️
          </button>
          <button class="btn btn-icon btn-sm delete-game-btn" data-game-id="${e.id}" aria-label="Delete ${w(e.name)}">
            🗑️
          </button>
        </div>
      </div>
    `).join(``)}renderGameForm(e){let t=e?.name??``,n=e?.scoringMode??`high`,r=e?.rules??``,i=e?.targetScore??``,a=(e?.roundLabels??[]).join(`
`);return`
      <form id="game-form" novalidate>
        <input type="hidden" id="game-editing-id" value="${e?.id??``}" />
        <div class="form-group">
          <label class="form-label" for="game-name">Game Name <span aria-hidden="true">*</span></label>
          <input class="form-input" type="text" id="game-name" placeholder="e.g. Five Crowns"
            value="${w(t)}" required maxlength="50" autocomplete="off" />
          <span class="form-error" id="game-name-error" role="alert" aria-live="polite"></span>
        </div>
        <div class="form-group">
          <label class="form-label" for="game-mode">Scoring Mode</label>
          <select class="form-select" id="game-mode">
            <option value="high" ${n===`high`?`selected`:``}>High score wins</option>
            <option value="low" ${n===`low`?`selected`:``}>Low score wins</option>
            <option value="rounds" ${n===`rounds`?`selected`:``}>Rounds (per-round input)</option>
            <option value="finish-order" ${n===`finish-order`?`selected`:``}>Finish order (1st, 2nd...)</option>
            <option value="custom" ${n===`custom`?`selected`:``}>Custom</option>
            <option value="phase10" ${n===`phase10`?`selected`:``}>Phase 10 (track phases + penalty points)</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="game-round-labels">Round Labels (optional)</label>
          <textarea class="form-textarea" id="game-round-labels"
            placeholder="One label per line, e.g.&#10;Phase 1&#10;Phase 2&#10;Phase 3"
            rows="4">${w(a)}</textarea>
          <span class="form-hint">Names each round — great for Phase 10, Five Crowns, etc. Leave blank to use "Round 1, Round 2…"</span>
        </div>
        <div class="form-group">
          <label class="form-label" for="game-rules">Rules / Notes (optional)</label>
          <textarea class="form-textarea" id="game-rules" placeholder="Any rule notes..."
            maxlength="200" rows="2">${w(r)}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label" for="game-target">Target Score (optional)</label>
          <input class="form-input" type="number" id="game-target"
            placeholder="e.g. 10" value="${i}" min="1" />
          <span class="form-hint">Win condition score, if applicable</span>
        </div>
        <div class="btn-group">
          <button type="submit" class="btn btn-primary flex-1" id="save-game-btn">
            ${e?`Update Game`:`Add Game`}
          </button>
          ${e?`<button type="button" class="btn btn-secondary" id="cancel-edit-game-btn">Cancel</button>`:``}
        </div>
      </form>
    `}renderCommentsSection(){let{snark:e,adultsOnly:t,speakOnScoreboard:n,speakOnSave:r}=D();return`
      <section class="settings-section" aria-labelledby="comments-heading">
        <h2 class="settings-section-title" id="comments-heading">
          <span>🎤</span> Round Comments
        </h2>
        <p class="text-sm text-muted mb-3">
          Claude posts a comment on the scoreboard after each round. These settings apply to rounds saved on this device.
        </p>
        ${j()?``:`
        <div class="alert alert-warning mb-3">
          <span>⚠️</span>
          <span>No Claude API key on this device, so rounds saved here get no comment. Add one in Stats → ✨ Custom.</span>
        </div>`}
        <div class="card">
          <div class="form-group">
            <div class="snark-label">
              <label class="form-label" for="snark-level">Snark level</label>
              <strong id="snark-name">${k[e].label}</strong>
            </div>
            <input type="range" id="snark-level" class="snark-range" min="0" max="${k.length-1}" step="1"
              value="${e}" aria-valuetext="${k[e].label}" aria-describedby="snark-hint" />
            <div class="snark-ends text-xs text-muted" aria-hidden="true"><span>Fun quips</span><span>Full roast</span></div>
            <span class="form-hint" id="snark-hint">${k[e].hint}</span>
          </div>
          <div class="form-group" style="margin-bottom:0">
            <span class="form-label" id="audience-label">Audience</span>
            <div class="provider-toggle" role="group" aria-labelledby="audience-label">
              <button type="button" class="provider-btn ${t?``:`active`}" data-adults-only="false" aria-pressed="${!t}">🧸 Kid safe</button>
              <button type="button" class="provider-btn ${t?`active`:``}" data-adults-only="true" aria-pressed="${t}">🔞 Adults only</button>
            </div>
            <span class="form-hint" id="audience-hint">${this.audienceHint(t)}</span>
          </div>
        </div>
        ${E()?`
        <div class="card mt-4">
          <div class="toggle-row" style="padding-top:0">
            <div>
              <div class="font-semibold">Read aloud on the scoreboard</div>
              <div class="text-sm text-muted">When the scoreboard is open on this device, it speaks each new comment</div>
            </div>
            <label class="toggle" aria-label="Read aloud on the scoreboard">
              <input type="checkbox" id="speak-scoreboard" ${n?`checked`:``} role="switch" />
              <span class="toggle-slider"></span>
            </label>
          </div>
          <div class="toggle-row">
            <div>
              <div class="font-semibold">Read aloud when I save a round</div>
              <div class="text-sm text-muted">For when this device is the only one at the table</div>
            </div>
            <label class="toggle" aria-label="Read aloud when I save a round">
              <input type="checkbox" id="speak-save" ${r?`checked`:``} role="switch" />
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
        </div>`:``}
      </section>`}voiceOptions(){let{voiceURI:e}=D();return`<option value="">Device default</option>`+T().map(t=>`<option value="${w(t.voiceURI)}" ${t.voiceURI===e?`selected`:``}>${w(t.name)} (${w(t.lang)})</option>`).join(``)}bindSpeechSettings(){let e=document.getElementById(`speak-scoreboard`),t=document.getElementById(`speak-save`),n=document.getElementById(`voice-select`);!e||!t||!n||(e.addEventListener(`change`,()=>{O({...D(),speakOnScoreboard:e.checked})}),t.addEventListener(`change`,()=>{O({...D(),speakOnSave:t.checked})}),n.addEventListener(`change`,()=>{O({...D(),voiceURI:n.value})}),document.getElementById(`voice-test`)?.addEventListener(`click`,()=>{A(`Bold strategy, losing every single round. Let us see if it pays off.`,n.value,()=>u(`This device blocked the voice`,`error`))}),speechSynthesis.onvoiceschanged=()=>{let e=document.getElementById(`voice-select`);e&&(e.innerHTML=this.voiceOptions())})}audienceHint(e){return e?`Swearing and crude jokes allowed.`:`Clean jokes only, at any snark level.`}bindCommentsSection(){this.bindSpeechSettings();let e=document.getElementById(`snark-level`);e?.addEventListener(`input`,()=>{let t=Number(e.value),n=k[t];O({...D(),snark:t}),e.setAttribute(`aria-valuetext`,n.label),document.getElementById(`snark-name`).textContent=n.label,document.getElementById(`snark-hint`).textContent=n.hint});let t=document.querySelectorAll(`[data-adults-only]`);t.forEach(e=>e.addEventListener(`click`,()=>{let n=e.dataset.adultsOnly===`true`;O({...D(),adultsOnly:n}),t.forEach(t=>{t.classList.toggle(`active`,t===e),t.setAttribute(`aria-pressed`,String(t===e))}),document.getElementById(`audience-hint`).textContent=this.audienceHint(n)}))}afterRender(){this.bindCommentsSection(),document.querySelectorAll(`[data-settings-tab]`).forEach(e=>{e.addEventListener(`click`,()=>{this.activeTab=e.dataset.settingsTab,document.querySelectorAll(`[data-settings-tab]`).forEach(t=>t.classList.toggle(`active`,t===e)),document.querySelectorAll(`[id^="settings-tab-"]`).forEach(e=>{e.style.display=e.id===`settings-tab-${this.activeTab}`?``:`none`})})}),this.bindPlayerForm(),this.bindGameForm(),this.bindFirebaseSection(),this.bindSyncForm(),this.bindDataButtons(),this.bindThemeToggle(),this.bindColorSwatches(),this.bindStatsFields()}_editingCustomId=null;bindStatsFields(){document.querySelectorAll(`.sf-builtin-toggle`).forEach(e=>{e.addEventListener(`change`,()=>{let t=e.dataset.fieldKey;this.fieldConfig.builtinEnabled[t]=e.checked,P(this.fieldConfig),this._refreshStatsTab()})}),document.querySelectorAll(`.sf-up`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.fieldKey,n=this.fieldConfig.builtinOrder.indexOf(t);n>0&&([this.fieldConfig.builtinOrder[n-1],this.fieldConfig.builtinOrder[n]]=[this.fieldConfig.builtinOrder[n],this.fieldConfig.builtinOrder[n-1]],P(this.fieldConfig),this._refreshStatsTab())})}),document.querySelectorAll(`.sf-down`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.fieldKey,n=this.fieldConfig.builtinOrder.indexOf(t);n<this.fieldConfig.builtinOrder.length-1&&([this.fieldConfig.builtinOrder[n],this.fieldConfig.builtinOrder[n+1]]=[this.fieldConfig.builtinOrder[n+1],this.fieldConfig.builtinOrder[n]],P(this.fieldConfig),this._refreshStatsTab())})}),document.querySelectorAll(`.sf-del-custom`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.customId;this.fieldConfig.customFields=this.fieldConfig.customFields.filter(e=>e.id!==t),P(this.fieldConfig),this._refreshStatsTab()})}),document.querySelectorAll(`.sf-edit-custom`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.customId,n=this.fieldConfig.customFields.find(e=>e.id===t);n&&(this._editingCustomId=t,this._showCustomEditor(n.label,n.type,n.expression))})}),document.getElementById(`sf-add-custom-btn`)?.addEventListener(`click`,()=>{this._editingCustomId=null,this._showCustomEditor(``,`boolean`,``)}),document.getElementById(`sf-cf-cancel`)?.addEventListener(`click`,()=>{this._hideCustomEditor()}),document.getElementById(`sf-cf-test`)?.addEventListener(`click`,()=>{let e=document.getElementById(`sf-cf-expr`)?.value??``,t=document.getElementById(`sf-cf-test-result`);if(t)try{let n=Function(`row`,`"use strict"; return (${e});`)({playerCount:4,matchIndexInNight:0,dayOfWeek:5,month:6,year:2025,quarter:2,isWinner:!0,isFirstOut:!1,roundNumber:3,value:42,scoringMode:`high`,gameName:`Catan`,playerName:`Player`,nightDate:`2025-06-01`,matchPlayerIds:[1,2,3,4]});t.innerHTML=`<span style="color:var(--success)">✓ Result on sample row: <strong>${JSON.stringify(n)}</strong></span>`}catch(e){t.innerHTML=`<span style="color:var(--danger)">✗ Error: ${w(String(e))}</span>`}}),document.getElementById(`sf-cf-save`)?.addEventListener(`click`,()=>{let e=document.getElementById(`sf-cf-label`)?.value.trim()??``,t=document.getElementById(`sf-cf-type`)?.value,n=document.getElementById(`sf-cf-expr`)?.value.trim()??``;if(!e){u(`Enter a field name`,`error`);return}if(!n){u(`Enter an expression`,`error`);return}let r=`custom_`+e.toLowerCase().replace(/[^a-z0-9]+/g,`_`).slice(0,30);if(this._editingCustomId){let i=this.fieldConfig.customFields.findIndex(e=>e.id===this._editingCustomId);i!==-1&&(this.fieldConfig.customFields[i]={id:this._editingCustomId,key:r,label:e,type:t,expression:n})}else{let i=`cf-${Date.now()}`;this.fieldConfig.customFields.push({id:i,key:r,label:e,type:t,expression:n})}P(this.fieldConfig),this._editingCustomId=null,this._refreshStatsTab()})}_showCustomEditor(e,t,n){let r=document.getElementById(`sf-custom-editor`);if(!r)return;r.style.display=``,document.getElementById(`sf-cf-label`).value=e,document.getElementById(`sf-cf-type`).value=t,document.getElementById(`sf-cf-expr`).value=n;let i=document.getElementById(`sf-editor-title`);i&&(i.textContent=e?`Edit: ${e}`:`New Custom Field`);let a=document.getElementById(`sf-cf-test-result`);a&&(a.innerHTML=``),r.scrollIntoView({behavior:`smooth`,block:`nearest`})}_hideCustomEditor(){let e=document.getElementById(`sf-custom-editor`);e&&(e.style.display=`none`),this._editingCustomId=null}_refreshStatsTab(){let e=document.getElementById(`settings-tab-stats`);e&&(e.innerHTML=this.renderStatsFieldsTab(),this.bindStatsFields())}bindFirebaseSection(){let t=this.roomConfig,n=g();if(t&&n){document.getElementById(`fb-copy-url-btn`)?.addEventListener(`click`,()=>{let e=document.getElementById(`fb-share-url`);navigator.clipboard.writeText(e.value).then(()=>{u(`Link copied!`,`success`)}).catch(()=>{e.select(),document.execCommand(`copy`),u(`Link copied!`,`success`)})}),document.getElementById(`fb-show-qr-btn`)?.addEventListener(`click`,async()=>{let n=document.getElementById(`fb-show-qr-btn`),r=document.getElementById(`fb-qr-container`);if(r){if(r.innerHTML){r.innerHTML=``,n.textContent=`Show QR Code`;return}n.textContent=`Generating…`;try{let{default:i}=await l(async()=>{let{default:t}=await import(`./browser-DwQPklD2.js`).then(t=>e(t.default,1));return{default:t}},__vite__mapDeps([0,1]),import.meta.url),a=y(t);r.innerHTML=await i.toString(a,{type:`svg`,margin:1,width:220}),n.textContent=`Hide QR Code`}catch(e){console.error(`QR generation failed:`,e),n.textContent=`Show QR Code`,u(`QR generation failed`,`error`)}}}),document.getElementById(`fb-push-btn`)?.addEventListener(`click`,async()=>{let e=document.getElementById(`fb-push-btn`);e.disabled=!0,e.textContent=`Pushing…`;try{let e=await c();if(u(e.message,e.ok?`success`:`error`),e.ok){this.roomConfig=f();let e=document.getElementById(`fb-last-sync`);e&&(e.textContent=this.formatTimestamp(this.roomConfig?.lastSync))}}finally{e.disabled=!1,e.textContent=`↑ Push Now`}}),document.getElementById(`fb-pull-btn`)?.addEventListener(`click`,async()=>{let e=document.getElementById(`fb-pull-btn`);e.disabled=!0,e.textContent=`Pulling…`;try{let e=await v();if(u(e.message,e.ok?`success`:`error`),e.ok){this.roomConfig=f();let e=document.getElementById(`fb-last-sync`);e&&(e.textContent=this.formatTimestamp(this.roomConfig?.lastSync))}}finally{e.disabled=!1,e.textContent=`↓ Pull Now`}}),document.getElementById(`fb-disconnect-btn`)?.addEventListener(`click`,()=>{if(!confirm(`Disconnect from live sync? Local data is kept, sync stops.`))return;b(),h(),this.roomConfig=null;let e=document.getElementById(`view-container`);e&&(e.innerHTML=this.render(),this.afterRender()),u(`Disconnected from live sync`,`info`)});return}document.getElementById(`fb-new-room-btn`)?.addEventListener(`click`,()=>{let e=document.getElementById(`fb-room-id`);e&&(e.value=_())});let r=document.getElementById(`fb-config-form`);r&&r.addEventListener(`submit`,async e=>{e.preventDefault();let t=document.getElementById(`fb-room-id`).value.trim();if(!t){u(`Room ID is required`,`error`);return}let n={roomId:t};m(n),this.roomConfig=n;let r=document.getElementById(`fb-connect-btn`);r.disabled=!0,r.textContent=`Connecting…`;try{let e=await o(n,()=>{let e=document.getElementById(`view-container`);e&&(e.innerHTML=this.render(),this.afterRender())});if(e.ok){u(e.message,`success`),this.roomConfig=f();let t=document.getElementById(`view-container`);t&&(t.innerHTML=this.render(),this.afterRender())}else u(e.message,`error`),r.disabled=!1,r.textContent=`Connect & Sync`}catch(e){u(`Connection error: ${e instanceof Error?e.message:String(e)}`,`error`),r.disabled=!1,r.textContent=`Connect & Sync`}})}bindColorSwatches(){document.querySelectorAll(`.color-swatch`).forEach(e=>{let t=()=>{let t=e.dataset.color??``;document.querySelectorAll(`.color-swatch`).forEach(e=>{e.classList.remove(`selected`),e.setAttribute(`aria-selected`,`false`)}),e.classList.add(`selected`),e.setAttribute(`aria-selected`,`true`);let n=document.getElementById(`player-color`);n&&(n.value=t)};e.addEventListener(`click`,t),e.addEventListener(`keydown`,e=>{(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),t())})})}bindPlayerForm(){document.querySelectorAll(`.edit-player-btn`).forEach(e=>{e.addEventListener(`click`,e=>{let t=parseInt(e.currentTarget.dataset.playerId??``,10);this.editingPlayerId=t;let n=this.players.find(e=>e.id===t),r=document.getElementById(`add-player-form-container`);if(r&&n){let e=r.querySelector(`h3`);e&&(e.textContent=`Edit Player`);let t=r.querySelector(`#player-form`);t&&(t.outerHTML=this.renderPlayerForm(n)),r.innerHTML=`<h3 class="card-title mb-3">Edit Player</h3>${this.renderPlayerForm(n)}`,this.bindColorSwatches(),this.bindPlayerFormSubmit(),document.getElementById(`cancel-edit-player-btn`)?.addEventListener(`click`,()=>{this.editingPlayerId=null,r.innerHTML=`<h3 class="card-title mb-3">Add Player</h3>${this.renderPlayerForm()}`,this.bindColorSwatches(),this.bindPlayerFormSubmit()}),r.scrollIntoView({behavior:`smooth`,block:`nearest`})}})}),document.querySelectorAll(`.delete-player-btn`).forEach(e=>{e.addEventListener(`click`,async e=>{let n=parseInt(e.currentTarget.dataset.playerId??``,10),r=this.players.find(e=>e.id===n);if(r&&confirm(`Delete player "${r.displayName}"? This will not affect existing match records.`))try{await t(n),this.players=this.players.filter(e=>e.id!==n);let e=document.getElementById(`players-list`);e&&(e.innerHTML=this.renderPlayersList()),this.bindPlayerForm(),u(`Player deleted`,`info`)}catch{u(`Failed to delete player`,`error`)}})}),this.bindPlayerFormSubmit()}bindPlayerFormSubmit(){let e=document.getElementById(`player-form`);if(!e)return;let t=e.cloneNode(!0);e.replaceWith(t),this.bindColorSwatches(),t.addEventListener(`submit`,async e=>{e.preventDefault();let t=document.getElementById(`player-name`),n=document.getElementById(`player-color`),r=document.getElementById(`player-active`),i=document.getElementById(`player-editing-id`)?.value,o=document.getElementById(`player-name-error`),s=t.value.trim();if(!s){o&&(o.textContent=`Name is required`),t.focus();return}o&&(o.textContent=``);let c={displayName:s,color:n.value||F[0],active:r.checked,createdAt:Date.now()};try{i?(await a(parseInt(i,10),{displayName:c.displayName,color:c.color,active:c.active}),u(`Player updated`,`success`)):(await x(c),u(`${s} added!`,`success`)),this.players=await p(),this.editingPlayerId=null;let e=document.getElementById(`players-list`);e&&(e.innerHTML=this.renderPlayersList());let t=document.getElementById(`add-player-form-container`);t&&(t.innerHTML=`<h3 class="card-title mb-3">Add Player</h3>${this.renderPlayerForm()}`),this.bindColorSwatches(),this.bindPlayerFormSubmit(),this.bindPlayerForm()}catch(e){console.error(e),u(`Failed to save player`,`error`)}})}bindGameForm(){document.querySelectorAll(`.edit-game-btn`).forEach(e=>{e.addEventListener(`click`,e=>{let t=parseInt(e.currentTarget.dataset.gameId??``,10);this.editingGameId=t;let n=this.games.find(e=>e.id===t),r=document.getElementById(`add-game-form-container`);r&&n&&(r.innerHTML=`<h3 class="card-title mb-3">Edit Game</h3>${this.renderGameForm(n)}`,this.bindGameFormSubmit(),document.getElementById(`cancel-edit-game-btn`)?.addEventListener(`click`,()=>{this.editingGameId=null,r.innerHTML=`<h3 class="card-title mb-3">Add Game</h3>${this.renderGameForm()}`,this.bindGameFormSubmit()}),r.scrollIntoView({behavior:`smooth`,block:`nearest`}))})}),document.querySelectorAll(`.delete-game-btn`).forEach(e=>{e.addEventListener(`click`,async e=>{let t=parseInt(e.currentTarget.dataset.gameId??``,10),n=this.games.find(e=>e.id===t);if(n&&confirm(`Delete game "${n.name}"? This will not affect existing match records.`))try{await s(t),this.games=this.games.filter(e=>e.id!==t);let e=document.getElementById(`games-list`);e&&(e.innerHTML=this.renderGamesList()),this.bindGameForm(),u(`Game deleted`,`info`)}catch{u(`Failed to delete game`,`error`)}})}),this.bindGameFormSubmit()}bindGameFormSubmit(){let e=document.getElementById(`game-form`);if(!e)return;let t=e.cloneNode(!0);e.replaceWith(t),t.addEventListener(`submit`,async e=>{e.preventDefault();let t=document.getElementById(`game-name`),r=document.getElementById(`game-mode`),a=document.getElementById(`game-rules`),o=document.getElementById(`game-target`),s=document.getElementById(`game-round-labels`),c=document.getElementById(`game-editing-id`)?.value,l=document.getElementById(`game-name-error`),f=t.value.trim();if(!f){l&&(l.textContent=`Game name is required`),t.focus();return}l&&(l.textContent=``);let p=s.value.split(`
`).map(e=>e.trim()).filter(e=>e.length>0),m={name:f,scoringMode:r.value,rules:a.value.trim()||void 0,targetScore:o.value?parseInt(o.value,10):void 0,roundLabels:p.length>0?p:void 0,createdAt:Date.now()};try{c?(await n(parseInt(c,10),{name:m.name,scoringMode:m.scoringMode,rules:m.rules,targetScore:m.targetScore,roundLabels:m.roundLabels}),u(`Game updated`,`success`)):(await d(m),u(`${f} added!`,`success`)),this.games=await i(),this.editingGameId=null;let e=document.getElementById(`games-list`);e&&(e.innerHTML=this.renderGamesList());let t=document.getElementById(`add-game-form-container`);t&&(t.innerHTML=`<h3 class="card-title mb-3">Add Game</h3>${this.renderGameForm()}`),this.bindGameFormSubmit(),this.bindGameForm()}catch(e){console.error(e),u(`Failed to save game`,`error`)}})}bindSyncForm(){let e=this.syncConfig?.provider??`github`,t=t=>{e=t,document.querySelectorAll(`.provider-btn[data-provider]`).forEach(e=>{let n=e.dataset.provider===t;e.classList.toggle(`active`,n),e.setAttribute(`aria-pressed`,String(n))});let n=document.getElementById(`sync-baseurl-group`);n&&(n.style.display=t===`gitea`?`block`:`none`);let r=document.getElementById(`sync-pat-label`),i=document.getElementById(`sync-pat`),a=document.getElementById(`sync-pat-hint`);r&&(r.textContent=t===`gitea`?`API Key`:`Personal Access Token`),i&&(i.placeholder=t===`gitea`?`your-api-key`:`ghp_xxxxxxxxxxxxxxxxxxxx`),a&&(a.innerHTML=t===`gitea`?`Settings → Applications → Generate Token (needs repository read/write)`:`Needs <code>repo</code> scope`)};document.querySelectorAll(`.provider-btn[data-provider]`).forEach(e=>{e.addEventListener(`click`,()=>{t(e.dataset.provider)})});let n=()=>({provider:e,baseUrl:e===`gitea`?document.getElementById(`sync-baseurl`).value.trim().replace(/\/+$/,``):void 0,username:document.getElementById(`sync-username`).value.trim(),repo:document.getElementById(`sync-repo`).value.trim(),pat:document.getElementById(`sync-pat`).value.trim(),filePath:document.getElementById(`sync-filepath`).value.trim()||`scorekeeper.json`,branch:document.getElementById(`sync-branch`).value.trim()||`main`,lastSync:this.syncConfig?.lastSync}),r=e=>{let t=Y(e);return t?(u(t,`error`),!1):!0};document.getElementById(`test-connection-btn`)?.addEventListener(`click`,async()=>{let e=n();if(!r(e))return;let t=document.getElementById(`test-connection-btn`);t.disabled=!0,t.textContent=`Testing…`;try{H(e),this.syncConfig=e;let t=await X(e);u(t.message,t.ok?`success`:`error`)}finally{t.disabled=!1,t.textContent=`Test`}}),document.getElementById(`sync-to-github-btn`)?.addEventListener(`click`,async()=>{let e=n();if(!r(e))return;let t=document.getElementById(`sync-to-github-btn`);t.disabled=!0,t.textContent=`Pushing…`;try{H(e),this.syncConfig=e;let t=await Z(e);if(u(t.message,t.ok?`success`:`error`),t.ok){this.syncConfig=V();let e=document.getElementById(`last-sync-time`);e&&(e.textContent=this.formatTimestamp(this.syncConfig?.lastSync))}}finally{t.disabled=!1,t.textContent=`↑ Push`}}),document.getElementById(`sync-from-github-btn`)?.addEventListener(`click`,async()=>{let e=n();if(!r(e))return;let t=document.getElementById(`sync-from-github-btn`);t.disabled=!0,t.textContent=`Pulling…`;try{H(e),this.syncConfig=e;let t=e.provider===`gitea`?`Gitea`:`GitHub`,n=await Q(e,async()=>confirm(`Local data exists. Overwrite with ${t} data? This cannot be undone.`));if(u(n.message,n.ok?`success`:`error`),n.ok){this.syncConfig=V();let e=document.getElementById(`last-sync-time`);e&&(e.textContent=this.formatTimestamp(this.syncConfig?.lastSync)),await this.load();let t=document.getElementById(`players-list`);t&&(t.innerHTML=this.renderPlayersList());let n=document.getElementById(`games-list`);n&&(n.innerHTML=this.renderGamesList()),this.bindPlayerForm(),this.bindGameForm()}}finally{t.disabled=!1,t.textContent=`↓ Pull`}})}bindDataButtons(){document.getElementById(`export-btn`)?.addEventListener(`click`,async()=>{try{let e=await S(),t=JSON.stringify(e,null,2),n=new Blob([t],{type:`application/json`}),r=URL.createObjectURL(n),i=document.createElement(`a`);i.href=r,i.download=`scorekeeper-export-${new Date().toISOString().split(`T`)[0]}.json`,i.click(),URL.revokeObjectURL(r),u(`Data exported!`,`success`)}catch{u(`Export failed`,`error`)}}),document.getElementById(`import-btn`)?.addEventListener(`click`,()=>{document.getElementById(`import-file-input`)?.click()}),document.getElementById(`import-file-input`)?.addEventListener(`change`,async e=>{let t=e.target.files?.[0];if(t&&confirm(`Import will replace ALL current data. Continue?`))try{let e=await t.text();await r(JSON.parse(e)),u(`Data imported successfully!`,`success`),await this.load();let n=document.getElementById(`view-container`);n&&(n.innerHTML=this.render(),this.afterRender())}catch(e){console.error(e),u(`Import failed — invalid JSON`,`error`)}}),document.getElementById(`import-external-btn`)?.addEventListener(`click`,()=>{document.getElementById(`import-external-file-input`)?.click()}),document.getElementById(`import-external-file-input`)?.addEventListener(`change`,async e=>{let t=e.target.files?.[0];if(t)try{let e=await t.text(),n=await z(JSON.parse(e)),r=n.newPlayers.length>0?` (${n.newPlayers.length} new player${n.newPlayers.length>1?`s`:``}: ${n.newPlayers.join(`, `)})`:``;u(`Imported ${n.gameName} on ${n.date}: ${n.playerCount} players, ${n.roundCount} rounds${r}`,`success`),await this.load();let i=document.getElementById(`players-list`);i&&(i.innerHTML=this.renderPlayersList());let a=document.getElementById(`games-list`);a&&(a.innerHTML=this.renderGamesList()),this.bindPlayerForm(),this.bindGameForm()}catch(e){console.error(e),u(`Import failed — check the file format`,`error`)}finally{e.target.value=``}}),document.getElementById(`clear-data-btn`)?.addEventListener(`click`,async()=>{if(confirm(`Clear ALL data? This permanently deletes all players, games, nights, and scores. This CANNOT be undone.`)&&confirm(`Are you absolutely sure? All data will be lost forever.`))try{await C.transaction(`rw`,[C.players,C.games,C.gameNights,C.matches,C.scoreEntries],async()=>{await C.players.clear(),await C.games.clear(),await C.gameNights.clear(),await C.matches.clear(),await C.scoreEntries.clear()}),u(`All data cleared`,`info`),window.location.reload()}catch{u(`Failed to clear data`,`error`)}})}bindThemeToggle(){let e=document.getElementById(`theme-toggle`);e?.addEventListener(`change`,()=>{let t=e.checked,n=t?`dark`:`light`;document.documentElement.setAttribute(`data-theme`,n),localStorage.setItem(`theme`,n),e.setAttribute(`aria-checked`,String(t))})}};export{$ as Settings};