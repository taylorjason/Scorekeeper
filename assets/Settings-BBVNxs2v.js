const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./browser-D8FyNgC2.js","./rolldown-runtime-Dl_DZoUm.js"])))=>i.map(i=>d[i]);
import{n as nr}from"./rolldown-runtime-Dl_DZoUm.js";import{B as t,C as n,Ct as r,E as i,Et as a,L as o,M,N as c,O,Ot as A,P,Q,T,Tt as m,W,X,_,a as v,at,b,bt as y,c as N,d as te,f,ft as ne,g as re,h as ie,k as ae,kt as C,l,m as oe,n as p,nt as E,o as D,ot as w,p as se,q,r as ce,s,t as le,tt as j,u,v as ue,w as de,x,xt as et,y as tt,yt as nt}from"./index-VlCCNpHW.js";import{o as rt}from"./match-actions-4afScId9.js";import{c as it,f as ee,i as L,s as F,t as I,u as ot}from"./round-comment-DrKOoSRw.js";import{r as st}from"./custom-stats-DTku-sm3.js";import{d,s as R,t as ct,u as z}from"./query-engine-BPBgQ_7a.js";var B=[`#ef4444`,`#f97316`,`#f59e0b`,`#eab308`,`#10b981`,`#14b8a6`,`#3b82f6`,`#6366f1`,`#8b5cf6`,`#ec4899`,`#64748b`,`#d97706`];function V(e){if(e.players.some(e=>e.round_scores.some(e=>e.phase!=null)))return{mode:`phase10`,certain:!0};let t=e.players.map(H),[n,r]=[Math.max(...t),Math.min(...t)],i=e.players.filter(e=>e.is_winner).map(H);return i.length===0||n===r?{mode:`rounds`,certain:!1}:i.every(e=>e===r)?{mode:`low`,certain:!0}:{mode:`rounds`,certain:i.every(e=>e===n)}}var H=e=>e.round_scores.reduce((e,t)=>e+t.round_score,0);async function lt(e){et(e);let{mode:t,certain:n}=V(e),r=await ut(e.game_name);return(r?!n||w(r.scoringMode)===w(t):n)?null:{gameName:e.game_name.trim(),savedMode:r?.scoringMode,fileMode:n?t:void 0}}async function ut(e){let t=e.trim().toLowerCase();return(await c.games.toArray()).find(e=>e.name.trim().toLowerCase()===t)}async function dt(e,t){et(e);let n=t??V(e).mode,r=null,i=function(e){let t=new Map;for(let n of e.players)for(let e of n.round_scores)t.has(e.round_number)||t.set(e.round_number,String(e.round_name??e.round_number));let n=[...t.entries()].sort((e,t)=>e[0]-t[0]);if(!n.every(([e,t])=>t===String(e)))return n.map(([,e])=>e)}(e),a=Date.now(),o;return await c.transaction(`rw`,[c.players,c.games,c.gameNights,c.matches,c.scoreEntries],async()=>{let M=[],O=await c.players.toArray(),A=new Map(O.map(e=>[e.displayName.trim().toLowerCase(),e.id])),P=new Map;for(let t of e.players){let e=t.name.trim().toLowerCase();if(A.has(e))P.set(e,A.get(e));else{let n=(O.length+M.length)%B.length,r=await c.players.add({displayName:t.name.trim(),color:B[n],active:!0,createdAt:a});P.set(e,r),M.push(t.name.trim())}}let Q=await c.games.toArray(),T=e.game_name.trim().toLowerCase(),m=Q.find(e=>e.name.trim().toLowerCase()===T),W;if(m)W=m.id,t&&w(t)!==w(m.scoringMode)?(await c.games.update(W,{scoringMode:t}),r=W):n=m.scoringMode;else{let t={name:e.game_name.trim(),scoringMode:n,createdAt:a};i&&(t.roundLabels=i),W=await c.games.add(t)}let X=await c.gameNights.add({title:e.game_name.trim(),date:e.date_played,createdAt:a}),_=e.players.map(e=>P.get(e.name.trim().toLowerCase())),v=await c.matches.add({gameNightId:X,gameId:W,playerIds:_,status:e.is_complete?`completed`:`active`,createdAt:a}),b=[];for(let t of e.players){let e=P.get(t.name.trim().toLowerCase());for(let n of t.round_scores){let t={matchId:v,playerId:e,roundNumber:n.round_number,value:n.round_score,createdAt:a};n.phase!=null&&(t.note=JSON.stringify({phase:n.phase,completed:!!n.phase_completed})),b.push(t)}}if(await c.scoreEntries.bulkAdd(b),e.is_complete){let t=at({scoringMode:n,roundLabels:m?.roundLabels??i},_,b);await c.matches.update(v,ne(function(e,t,n){let r=e.players.filter(e=>e.is_winner).map(e=>t.get(e.name.trim().toLowerCase()));if(r.length===0)return n;let i=r.filter(e=>n.includes(e));return i.length>0?i:r}(e,P,t)))}let y=Math.max(0,...e.players.flatMap(e=>e.round_scores.map(e=>e.round_number)));o={gameName:e.game_name.trim(),date:e.date_played,playerCount:e.players.length,newPlayers:M,roundCount:y}}),r!==null&&await rt(r),Q(),o}var U=`scorekeeper_sync_config`;function h(){try{let e=C.getItem(U);if(!e)return null;let t=JSON.parse(e);return t.provider||=`github`,t}catch{return null}}function G(e){C.setItem(U,JSON.stringify(e))}var K=encodeURIComponent,k=e=>e.split(`/`).filter(Boolean).map(K).join(`/`);function J(e){return`${e.provider===`gitea`?`${(e.baseUrl??``).replace(/\/+$/,``)}/api/v1`:`https://api.github.com`}/repos/${K(e.username)}/${K(e.repo)}`}function Y(e){return`${J(e)}/contents/${k(e.filePath)}`}function en(e){let t={Authorization:`token ${e.pat}`,"Content-Type":`application/json`};return e.provider===`github`&&(t.Accept=`application/vnd.github.v3+json`),t}function g(e,t,n={}){return fetch(t,{headers:{...en(e),...n},cache:`no-store`})}function tn(e){let t=new TextEncoder().encode(e),n=``;for(let e=0;e<t.length;e+=32768)n+=String.fromCharCode(...t.subarray(e,e+32768));return btoa(n)}var Z=class extends Error{status;constructor(e){super(`HTTP ${e}`),this.status=e}};function nn(e){return g(e,`${Y(e)}?ref=${K(e.branch)}`,e.provider===`github`?{Accept:`application/vnd.github.object+json`}:{})}async function rn(e,t){if(t.content)return function(e){return new TextDecoder().decode(Uint8Array.from(atob(e.replace(/\s/g,``)),e=>e.charCodeAt(0)))}(t.content);let n=e.provider===`gitea`?await g(e,`${J(e)}/raw/${k(e.filePath)}?ref=${K(e.branch)}`):await g(e,`${J(e)}/git/blobs/${K(t.sha)}`,{Accept:`application/vnd.github.raw+json`});if(!n.ok)throw new Z(n.status);return n.text()}var S=`scorekeeper_backup_seen`,an=e=>[e.provider,e.baseUrl??``,e.username,e.repo,e.branch,e.filePath].join(`
`);function on(e){try{let t=JSON.parse(C.getItem(S)??`null`);return t?.target===an(e)?t.sha??null:null}catch{return null}}function sn(e,t){t?C.setItem(S,JSON.stringify({target:an(e),sha:t})):C.removeItem(S)}function $(e){return e.provider===`gitea`?`Gitea`:`GitHub`}function cn(e,t){let n=t===`gitea`?`Gitea`:`GitHub`;switch(e){case 401:return`Unauthorized – check your ${t===`gitea`?`API key`:`Personal Access Token`}`;case 403:return`Forbidden – token may lack repo write permissions`;case 404:return`Not Found – check username, repo name, and file path`;case 409:return`Conflict – file was modified remotely; try again`;case 422:return`Unprocessable – invalid request data`;case 429:return`Rate Limited – too many requests, try again in a minute`;default:return`${n} API error (HTTP ${e})`}}async function ln(e){try{let t=await g(e,J(e));if(t.ok){let n=await t.json();return{ok:!0,message:`Connected to ${n.full_name??`${e.username}/${n.name??e.repo}`} on ${$(e)}`}}return{ok:!1,message:cn(t.status,e.provider)}}catch(e){return{ok:!1,message:`Network error: ${e instanceof Error?e.message:String(e)}`}}}async function un(e,n){try{let r=Y(e),i,a=await nn(e);if(a.ok){if((i=(await a.json()).sha)!==on(e)&&!await n())return{ok:!1,message:`Nothing was pushed`}}else if(a.status!==404)throw new Z(a.status);let o=await fetch(r,{method:e.provider===`gitea`&&!i?`POST`:`PUT`,headers:en(e),body:JSON.stringify({message:`Scorekeeper sync ${new Date().toISOString()}`,content:tn(JSON.stringify(await t())),branch:e.branch,...i?{sha:i}:{}})});if(!o.ok)throw new Z(o.status);return sn(e,(await o.json().catch(()=>null))?.content?.sha),G({...e,lastSync:Date.now()}),{ok:!0,message:`Synced to ${$(e)} successfully`}}catch(t){return{ok:!1,message:dn(e,t)}}}function dn(e,t){return t instanceof Z?cn(t.status,e.provider):`Sync error: ${t instanceof Error?t.message:String(t)}`}async function er(e,n){try{let r=await nn(e);if(!r.ok)throw new Z(r.status);let i=await r.json(),a=y(JSON.parse(await rn(e,i))),o=await t();return(o.players.length>0||o.gameNights.length>0||o.matches.length>0)&&!await n()?{ok:!1,message:`Sync cancelled`}:(await x(`Before restoring from ${$(e)}`,o),await X(a),sn(e,i.sha),G({...e,lastSync:Date.now()}),{ok:!0,message:`Synced from ${$(e)} successfully`})}catch(t){return{ok:!1,message:dn(e,t)}}}var tr={github:`Use a fine-grained token for this one repository, with <strong>Contents: Read and write</strong> and nothing else`,gitea:`Settings → Applications → Generate Token (needs repository read/write)`},e=class{players=[];games=[];syncConfig=null;roomConfig=null;editingPlayerId=null;editingGameId=null;activeTab=`players`;fieldConfig=R();active=!0;async load(){let[e,t]=await Promise.all([q(),W()]);this.players=e,this.games=t,this.syncConfig=h(),this.roomConfig=N(),this.fieldConfig=R()}formatTimestamp(e){return e?new Date(e).toLocaleString():`Never`}render(){let e=de()===`dark`,t=this.activeTab,n=e=>e===t?``:`style="display:none"`;return`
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
                    value="${this.syncConfig?.baseUrl?r(this.syncConfig.baseUrl):``}" />
                  <span class="form-hint">Your Gitea instance URL, no trailing slash</span>
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label" for="sync-username">Username</label>
                    <input class="form-input" type="text" id="sync-username" placeholder="octocat" autocomplete="off"
                      value="${this.syncConfig?r(this.syncConfig.username):``}" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="sync-repo">Repository</label>
                    <input class="form-input" type="text" id="sync-repo" placeholder="my-scores" autocomplete="off"
                      value="${this.syncConfig?r(this.syncConfig.repo):``}" />
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label" for="sync-pat" id="sync-pat-label">
                    ${this.syncConfig?.provider===`gitea`?`API Key`:`Personal Access Token`}
                  </label>
                  <input class="form-input" type="password" id="sync-pat"
                    placeholder="${this.tokenPlaceholder(this.syncConfig?.provider??`github`,!!this.syncConfig?.pat)}"
                    autocomplete="off" />
                  <span class="form-hint" id="sync-pat-hint">
                    ${tr[this.syncConfig?.provider??`github`]}
                  </span>
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label" for="sync-filepath">File Path</label>
                    <input class="form-input" type="text" id="sync-filepath" placeholder="scorekeeper.json"
                      value="${this.syncConfig?r(this.syncConfig.filePath):`scorekeeper.json`}" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="sync-branch">Branch</label>
                    <input class="form-input" type="text" id="sync-branch" placeholder="main"
                      value="${this.syncConfig?r(this.syncConfig.branch):`main`}" />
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
                  <input type="checkbox" id="dark-mode-switch" ${e?`checked`:``} role="switch" aria-checked="${e}" />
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
                  <span class="font-semibold">v1.1.0</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-muted">Build</span>
                  <span class="font-semibold">78</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-muted">Built</span>
                  <span class="font-semibold">${new Date(`2026-12-31T21:03:31.566Z`).toLocaleString()}</span>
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
    `}renderStatsFieldsTab(){let e=this.fieldConfig,t=e.builtinOrder.map((t,n)=>{let i=ct.find(e=>e.key===t);if(!i)return``;let a=e.builtinEnabled[t]!==!1;return`
        <div class="sf-row" data-field-key="${r(t)}">
          <label class="toggle sf-toggle" aria-label="Enable ${r(i.label)}">
            <input type="checkbox" class="sf-builtin-toggle" data-field-key="${r(t)}" ${a?`checked`:``} role="switch">
            <span class="toggle-slider"></span>
          </label>
          <span class="sf-label ${a?``:`text-muted`}">${r(i.label)}</span>
          <span class="sf-type-pill">${i.type}</span>
          <div class="sf-reorder">
            <button class="btn btn-icon btn-sm sf-up" data-field-key="${r(t)}" ${n===0?`disabled`:``} aria-label="Move up">↑</button>
            <button class="btn btn-icon btn-sm sf-down" data-field-key="${r(t)}" ${n===e.builtinOrder.length-1?`disabled`:``} aria-label="Move down">↓</button>
          </div>
        </div>`}).join(``),n=e.customFields.map(e=>`
      <div class="sf-row sf-custom-row">
        <span class="sf-label">${r(e.label)}</span>
        <span class="sf-type-pill">${r(e.type)}</span>
        <code class="sf-expr text-muted">${r(e.expression)}</code>
        ${this.expressionProblem(e.expression)?`<span class="text-xs" style="color:var(--danger)">Doesn't work any more, please edit it: ${r(this.expressionProblem(e.expression))}</span>`:``}
        <div class="sf-reorder">
          <button class="btn btn-sm btn-secondary sf-edit-custom" data-custom-id="${r(e.id)}" style="font-size:0.75rem;padding:2px 8px">Edit</button>
          <button class="btn btn-sm btn-danger sf-del-custom" data-custom-id="${r(e.id)}" style="font-size:0.75rem;padding:2px 8px">✕</button>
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
        <p class="text-sm text-muted mb-2">Write an expression using <code>row</code> to create a derived field.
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
    `}renderFirebaseSection(){let e=this.roomConfig,t=u();if(e&&t){let t=D(e);return`
        <div class="card">
          <div class="toggle-row mb-3">
            <div>
              <div class="font-semibold">Room ID</div>
              <div class="text-sm text-muted font-mono" style="overflow-wrap:anywhere">${r(e.roomId)}</div>
            </div>
            ${this.renderSyncBadge()}
          </div>
          ${this.renderSyncProblem()}
          ${te(e.roomId)?``:`
          <div class="alert alert-warning mb-3">
            <span>🔑</span>
            <div>
              <div>This room has a short ID, which others could guess. A new room keeps all your data.</div>
              <button class="btn btn-secondary btn-sm mt-2" id="fb-move-btn" type="button">Move to a new room…</button>
            </div>
          </div>`}

          <div class="text-sm text-muted mb-3">
            Last sync: <strong id="fb-last-sync">${this.formatTimestamp(e.lastSync)}</strong>
          </div>

          <div class="form-group">
            <label class="form-label">Share with friends</label>
            <div class="input-group">
              <input class="form-input" type="text" id="fb-share-url"
                readonly value="${r(t)}" aria-label="Shareable room link" />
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
      `}let n=e?.roomId??s();return`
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
                value="${r(n)}" autocomplete="off"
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
    `}renderSyncBadge(){switch(l().state){case`synced`:return`<span class="badge badge-success">● Live</span>`;case`connecting`:return`<span class="badge badge-muted">Connecting…</span>`;case`pending`:return`<span class="badge badge-muted">Syncing…</span>`;default:return`<span class="badge badge-warning">Not synced</span>`}}renderSyncProblem(){let e=se();if(!e)return``;let{state:t}=l(),n=t===`conflict`?`Choose…`:t===`missing`?`Create the room again…`:``;return`
      <div class="alert alert-warning mb-3">
        <span>⚠️</span>
        <div>
          <div>${r(e)} Changes made here are kept on this device.</div>
          ${n?`<button class="btn btn-secondary btn-sm mt-2" id="fb-fix-btn" type="button">${n}</button>`:``}
        </div>
      </div>`}renderPlayersList(){let e=this.players.filter(e=>!e.archived);return e.length===0?this.emptyList(`players`)+this.renderArchived(`player`):e.map(e=>`
      <div class="player-list-item" data-player-id="${r(e.id)}">
        <div class="player-avatar player-avatar-sm" style="background:${A(e.color)}">
          ${m(e.displayName)}
        </div>
        <div class="flex-1">
          <div class="font-semibold text-sm">${r(e.displayName)}</div>
          <div class="text-xs text-muted">${e.active?`Active`:`Inactive`}</div>
        </div>
        <div class="actions">
          <button class="btn btn-icon btn-sm edit-player-btn" data-player-id="${r(e.id)}" aria-label="Edit ${r(e.displayName)}">
            ✏️
          </button>
          <button class="btn btn-icon btn-sm delete-player-btn" data-player-id="${r(e.id)}" aria-label="Delete ${r(e.displayName)}">
            🗑️
          </button>
        </div>
      </div>
    `).join(``)+this.renderArchived(`player`)}emptyList(e){return`<p class="text-sm text-muted">No ${e} yet. Add one below.</p>`}renderArchived(e){let t=e===`player`?this.players.filter(e=>e.archived).map(e=>({id:e.id,name:e.displayName})):this.games.filter(e=>e.archived).map(e=>({id:e.id,name:e.name}));return t.length===0?``:`
      <details class="mt-2">
        <summary class="text-sm text-muted" style="cursor:pointer">Deleted, still shown in old matches (${t.length})</summary>
        ${t.map(t=>`
          <div class="flex items-center gap-2" style="padding:0.4rem 0">
            <span class="text-sm flex-1">${r(t.name)}</span>
            <button type="button" class="btn btn-secondary btn-sm restore-${e}-btn" data-id="${r(t.id)}"
              aria-label="Restore ${r(t.name)}">Restore</button>
          </div>`).join(``)}
      </details>`}renderPlayerForm(e){let t=e?.displayName??``,n=e?.color??B[0],i=e?.active??!0,a=B.map(e=>`
      <div class="color-swatch ${e===n?`selected`:``}"
        style="background:${e}" data-color="${e}" role="option" aria-label="Color ${e}"
        aria-selected="${e===n}" tabindex="0"></div>
    `).join(``);return`
      <form id="player-form" novalidate>
        <input type="hidden" id="player-editing-id" value="${r(e?.id??``)}" />
        <div class="form-group">
          <label class="form-label" for="player-name">Name <span aria-hidden="true">*</span></label>
          <input class="form-input" type="text" id="player-name" placeholder="e.g. Alice"
            value="${r(t)}" required maxlength="30" autocomplete="off" />
          <span class="form-error" id="player-name-error" role="alert" aria-live="polite"></span>
        </div>
        <div class="form-group">
          <label class="form-label">Color</label>
          <input type="hidden" id="player-color" value="${A(n)}" />
          <div class="color-options" role="listbox" aria-label="Player color">
            ${a}
          </div>
        </div>
        <div class="form-group">
          <label class="checkbox-item" for="player-active">
            <input type="checkbox" id="player-active" ${i?`checked`:``} />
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
    `}renderGamesList(){let e=this.games.filter(e=>!e.archived);return e.length===0?this.emptyList(`games`)+this.renderArchived(`game`):e.map(e=>`
      <div class="game-list-item" data-game-id="${r(e.id)}">
        <span style="font-size:1.25rem">🎯</span>
        <div class="flex-1">
          <div class="font-semibold text-sm">${r(e.name)}</div>
          <div class="text-xs text-muted">${r(e.scoringMode)} scoring${e.roundLabels?.length?` · ${e.roundLabels.length} round labels`:``}${e.rules?` · `+r(e.rules.substring(0,40)):``}</div>
        </div>
        <div class="actions">
          <button class="btn btn-icon btn-sm edit-game-btn" data-game-id="${r(e.id)}" aria-label="Edit ${r(e.name)}">
            ✏️
          </button>
          <button class="btn btn-icon btn-sm delete-game-btn" data-game-id="${r(e.id)}" aria-label="Delete ${r(e.name)}">
            🗑️
          </button>
        </div>
      </div>
    `).join(``)+this.renderArchived(`game`)}renderGameForm(e){let t=e?.name??``,n=e?.scoringMode??`high`,i=e?.rules??``,a=e?.targetScore??``,o=(e?.roundLabels??[]).join(`
`);return`
      <form id="game-form" novalidate>
        <input type="hidden" id="game-editing-id" value="${r(e?.id??``)}" />
        <div class="form-group">
          <label class="form-label" for="game-name">Game Name <span aria-hidden="true">*</span></label>
          <input class="form-input" type="text" id="game-name" placeholder="e.g. Five Crowns"
            value="${r(t)}" required maxlength="50" autocomplete="off" />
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
            rows="4">${r(o)}</textarea>
          <span class="form-hint">Names each round — great for Phase 10, Five Crowns, etc. Leave blank to use "Round 1, Round 2…"</span>
        </div>
        <div class="form-group">
          <label class="form-label" for="game-rules">Rules / Notes (optional)</label>
          <textarea class="form-textarea" id="game-rules" placeholder="Any rule notes..."
            maxlength="200" rows="2">${r(i)}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label" for="game-target">Target Score (optional)</label>
          <input class="form-input" type="number" id="game-target"
            placeholder="e.g. 10" value="${r(a)}" min="1" />
          <span class="form-hint">Win condition score, if applicable</span>
        </div>
        <div class="btn-group">
          <button type="submit" class="btn btn-primary flex-1" id="save-game-btn">
            ${e?`Update Game`:`Add Game`}
          </button>
          ${e?`<button type="button" class="btn btn-secondary" id="cancel-edit-game-btn">Cancel</button>`:``}
        </div>
      </form>
    `}renderCommentsSection(){let{snark:e,adultsOnly:t,speakOnScoreboard:n,speakOnSave:r}=L();return`
      <section class="settings-section" aria-labelledby="comments-heading">
        <h2 class="settings-section-title" id="comments-heading">
          <span>🎤</span> Round Comments
        </h2>
        <p class="text-sm text-muted mb-3">
          Claude posts a comment on the scoreboard after each round. These settings apply to rounds saved on this device.
        </p>
        ${st()?``:`
        <div class="alert alert-warning mb-3">
          <span>⚠️</span>
          <span>No Claude API key on this device, so rounds saved here get no comment. Add one in Stats → ✨ Custom.</span>
        </div>`}
        <div class="card">
          <div class="form-group">
            <div class="snark-label">
              <label class="form-label" for="snark-level">Snark level</label>
              <strong id="snark-name">${I[e].label}</strong>
            </div>
            <input type="range" id="snark-level" class="snark-range" min="0" max="${I.length-1}" step="1"
              value="${e}" aria-valuetext="${I[e].label}" aria-describedby="snark-hint" />
            <div class="snark-ends text-xs text-muted" aria-hidden="true"><span>Fun quips</span><span>Full roast</span></div>
            <span class="form-hint" id="snark-hint">${I[e].hint}</span>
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
        ${ee()?`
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
      </section>`}voiceOptions(){let{voiceURI:e}=L();return`<option value="">Device default</option>`+it().map(t=>`<option value="${r(t.voiceURI)}" ${t.voiceURI===e?`selected`:``}>${r(t.name)} (${r(t.lang)})</option>`).join(``)}bindSpeechSettings(){let e=document.getElementById(`speak-scoreboard`),t=document.getElementById(`speak-save`),n=document.getElementById(`voice-select`);e&&t&&n&&(e.addEventListener(`change`,()=>{F({...L(),speakOnScoreboard:e.checked})}),t.addEventListener(`change`,()=>{F({...L(),speakOnSave:t.checked})}),n.addEventListener(`change`,()=>{F({...L(),voiceURI:n.value})}),document.getElementById(`voice-test`)?.addEventListener(`click`,()=>{ot(`Bold strategy, losing every single round. Let us see if it pays off.`,n.value,()=>i(`This device blocked the voice`,`error`))}),speechSynthesis.onvoiceschanged=()=>{let e=document.getElementById(`voice-select`);e&&(e.innerHTML=this.voiceOptions())})}audienceHint(e){return e?`Swearing and crude jokes allowed.`:`Clean jokes only, at any snark level.`}bindCommentsSection(){this.bindSpeechSettings();let e=document.getElementById(`snark-level`);e?.addEventListener(`input`,()=>{let t=Number(e.value),n=I[t];F({...L(),snark:t}),e.setAttribute(`aria-valuetext`,n.label),document.getElementById(`snark-name`).textContent=n.label,document.getElementById(`snark-hint`).textContent=n.hint});let t=document.querySelectorAll(`[data-adults-only]`);t.forEach(e=>e.addEventListener(`click`,()=>{let n=e.dataset.adultsOnly===`true`;F({...L(),adultsOnly:n}),t.forEach(t=>{t.classList.toggle(`active`,t===e),t.setAttribute(`aria-pressed`,String(t===e))}),document.getElementById(`audience-hint`).textContent=this.audienceHint(n)}))}afterRender(){window.addEventListener(v,this.onSyncStatus),this.renderBackups(),this.bindCommentsSection(),document.querySelectorAll(`[data-settings-tab]`).forEach(e=>{e.addEventListener(`click`,()=>{this.activeTab=e.dataset.settingsTab,document.querySelectorAll(`[data-settings-tab]`).forEach(t=>t.classList.toggle(`active`,t===e)),document.querySelectorAll(`[id^="settings-tab-"]`).forEach(e=>{e.style.display=e.id===`settings-tab-${this.activeTab}`?``:`none`})})}),this.bindPlayerForm(),this.bindGameForm(),this.bindFirebaseSection(),this.bindSyncForm(),this.bindDataButtons(),this.bindThemeToggle(),this.bindColorSwatches(),this.bindStatsFields()}_editingCustomId=null;bindStatsFields(){document.querySelectorAll(`.sf-builtin-toggle`).forEach(e=>{e.addEventListener(`change`,()=>{let t=e.dataset.fieldKey;this.fieldConfig.builtinEnabled[t]=e.checked,z(this.fieldConfig),this._refreshStatsTab()})}),document.querySelectorAll(`.sf-up`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.fieldKey,n=this.fieldConfig.builtinOrder.indexOf(t);n>0&&([this.fieldConfig.builtinOrder[n-1],this.fieldConfig.builtinOrder[n]]=[this.fieldConfig.builtinOrder[n],this.fieldConfig.builtinOrder[n-1]],z(this.fieldConfig),this._refreshStatsTab())})}),document.querySelectorAll(`.sf-down`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.fieldKey,n=this.fieldConfig.builtinOrder.indexOf(t);n<this.fieldConfig.builtinOrder.length-1&&([this.fieldConfig.builtinOrder[n],this.fieldConfig.builtinOrder[n+1]]=[this.fieldConfig.builtinOrder[n+1],this.fieldConfig.builtinOrder[n]],z(this.fieldConfig),this._refreshStatsTab())})}),document.querySelectorAll(`.sf-del-custom`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.customId,n=this.fieldConfig.customFields.find(e=>e.id===t);n&&confirm(`Delete the custom field "${n.label}"?`)&&(this.fieldConfig.customFields=this.fieldConfig.customFields.filter(e=>e.id!==t),z(this.fieldConfig),this._refreshStatsTab())})}),document.querySelectorAll(`.sf-edit-custom`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.customId,n=this.fieldConfig.customFields.find(e=>e.id===t);n&&(this._editingCustomId=t,this._showCustomEditor(n.label,n.type,n.expression))})}),document.getElementById(`sf-add-custom-btn`)?.addEventListener(`click`,()=>{this._editingCustomId=null,this._showCustomEditor(``,`boolean`,``)}),document.getElementById(`sf-cf-cancel`)?.addEventListener(`click`,()=>{this._hideCustomEditor()}),document.getElementById(`sf-cf-test`)?.addEventListener(`click`,()=>{let e=document.getElementById(`sf-cf-expr`)?.value??``,t=document.getElementById(`sf-cf-test-result`);if(t)try{let n=d(e)({playerCount:4,matchIndexInNight:0,dayOfWeek:5,month:6,year:2025,quarter:2,isWinner:!0,isFirstOut:!1,roundNumber:3,value:42,scoringMode:`high`,gameName:`Catan`,playerName:`Player`,nightDate:`2025-06-01`,matchPlayerIds:[1,2,3,4]});t.innerHTML=`<span style="color:var(--success)">✓ Result on sample row: <strong>${r(JSON.stringify(n))}</strong></span>`}catch(e){t.innerHTML=`<span style="color:var(--danger)">✗ ${r(e instanceof Error?e.message:e)}</span>`}}),document.getElementById(`sf-cf-save`)?.addEventListener(`click`,()=>{let e=document.getElementById(`sf-cf-label`)?.value.trim()??``,t=document.getElementById(`sf-cf-type`)?.value,n=document.getElementById(`sf-cf-expr`)?.value.trim()??``;if(!e){i(`Enter a field name`,`error`);return}if(!n){i(`Enter an expression`,`error`);return}let r=this.expressionProblem(n);if(r){i(r,`error`);return}let a=`custom_`+e.toLowerCase().replace(/[^a-z0-9]+/g,`_`).slice(0,30);if(this._editingCustomId){let r=this.fieldConfig.customFields.findIndex(e=>e.id===this._editingCustomId);r!==-1&&(this.fieldConfig.customFields[r]={id:this._editingCustomId,key:a,label:e,type:t,expression:n})}else{let r=`cf-${Date.now()}`;this.fieldConfig.customFields.push({id:r,key:a,label:e,type:t,expression:n})}z(this.fieldConfig),this._editingCustomId=null,this._refreshStatsTab()})}expressionProblem(e){try{return d(e),null}catch(e){return e instanceof Error?e.message:String(e)}}_showCustomEditor(e,t,n){let r=document.getElementById(`sf-custom-editor`);if(!r)return;r.style.display=``,document.getElementById(`sf-cf-label`).value=e,document.getElementById(`sf-cf-type`).value=t,document.getElementById(`sf-cf-expr`).value=n;let i=document.getElementById(`sf-editor-title`);i&&(i.textContent=e?`Edit: ${e}`:`New Custom Field`);let a=document.getElementById(`sf-cf-test-result`);a&&(a.innerHTML=``),r.scrollIntoView({behavior:`smooth`,block:`nearest`})}_hideCustomEditor(){let e=document.getElementById(`sf-custom-editor`);e&&(e.style.display=`none`),this._editingCustomId=null}_refreshStatsTab(){let e=document.getElementById(`settings-tab-stats`);e&&(e.innerHTML=this.renderStatsFieldsTab(),this.bindStatsFields())}bindFirebaseSection(){let e=this.roomConfig,t=u();if(e&&t){document.getElementById(`fb-copy-url-btn`)?.addEventListener(`click`,()=>{let e=document.getElementById(`fb-share-url`);navigator.clipboard.writeText(e.value).then(()=>{i(`Link copied!`,`success`)}).catch(()=>{e.select(),document.execCommand(`copy`),i(`Link copied!`,`success`)})}),document.getElementById(`fb-show-qr-btn`)?.addEventListener(`click`,async()=>{let t=document.getElementById(`fb-show-qr-btn`),n=document.getElementById(`fb-qr-container`);if(n){if(n.innerHTML)n.innerHTML=``,t.textContent=`Show QR Code`;else{t.textContent=`Generating…`;try{let{default:r}=await ue(async()=>{let{default:e}=await import(`./browser-D8FyNgC2.js`).then(e=>nr(e.default,1));return{default:e}},__vite__mapDeps([0,1]),import.meta.url),i=D(e);n.innerHTML=await r.toString(i,{type:`svg`,margin:1,width:220}),t.textContent=`Hide QR Code`}catch(e){console.error(`QR generation failed:`,e),t.textContent=`Show QR Code`,i(`QR generation failed`,`error`)}}}}),document.getElementById(`fb-sync-btn`)?.addEventListener(`click`,async()=>{let e=document.getElementById(`fb-sync-btn`);e.disabled=!0,e.textContent=`Syncing…`;let t=await _();i(t.message,t.ok?`success`:`error`),this.refreshFirebaseSection()}),document.getElementById(`fb-fix-btn`)?.addEventListener(`click`,async()=>{let t=l();if(t.state===`conflict`){let e=await le(t.conflicts);e&&await oe(e)}else f(),await p(e.roomId)||(ie(e),re()),this.refreshFirebaseSection()}),document.getElementById(`fb-move-btn`)?.addEventListener(`click`,async()=>{await ce()&&this.refreshFirebaseSection()}),document.getElementById(`fb-disconnect-btn`)?.addEventListener(`click`,()=>{confirm(`Disconnect from live sync? Local data is kept, sync stops.`)&&(f(),this.refreshFirebaseSection(),i(`Disconnected from live sync`,`info`))});return}document.getElementById(`fb-new-room-btn`)?.addEventListener(`click`,()=>{let e=document.getElementById(`fb-room-id`);e&&(e.value=s())});let n=document.getElementById(`fb-config-form`);n&&n.addEventListener(`submit`,async e=>{e.preventDefault();let t=document.getElementById(`fb-room-id`).value.trim();if(!t){i(`Room ID is required`,`error`);return}let n=document.getElementById(`fb-connect-btn`);n.disabled=!0,n.textContent=`Connecting…`,await p(t)?(await this.load(),this.reRender()):(n.disabled=!1,n.textContent=`Connect & Sync`)})}reRender(){if(!this.active)return;let e=document.getElementById(`view-container`);e&&(e.innerHTML=this.render(),this.afterRender())}refreshFirebaseSection=()=>{let e=document.getElementById(`fb-section`);e&&(this.roomConfig=N(),e.innerHTML=this.renderFirebaseSection(),this.bindFirebaseSection())};redrawLists(){let e=document.getElementById(`players-list`);e&&(e.innerHTML=this.renderPlayersList());let t=document.getElementById(`games-list`);t&&(t.innerHTML=this.renderGamesList()),this.bindPlayerList(),this.bindGameList();let n=(e,t)=>document.querySelectorAll(`.restore-${e}-btn`).forEach(e=>e.addEventListener(`click`,async()=>{await t(Number(e.dataset.id)),await this.refresh()}));n(`player`,e=>E(e,{archived:void 0,active:!0})),n(`game`,e=>j(e,{archived:void 0}))}async refresh(){let[e,t]=await Promise.all([q(),W()]);this.active&&(this.players=e,this.games=t,this.redrawLists())}teardown(){this.active=!1,window.removeEventListener(v,this.onSyncStatus)}onSyncStatus=()=>{u()&&this.refreshFirebaseSection()};bindColorSwatches(){document.querySelectorAll(`.color-swatch`).forEach(e=>{let t=()=>{let t=e.dataset.color??``;document.querySelectorAll(`.color-swatch`).forEach(e=>{e.classList.remove(`selected`),e.setAttribute(`aria-selected`,`false`)}),e.classList.add(`selected`),e.setAttribute(`aria-selected`,`true`);let n=document.getElementById(`player-color`);n&&(n.value=t)};e.addEventListener(`click`,t),e.addEventListener(`keydown`,e=>{(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),t())})})}bindPlayerForm(){this.bindPlayerList(),this.bindPlayerFormSubmit()}bindPlayerList(){document.querySelectorAll(`.edit-player-btn`).forEach(e=>{e.addEventListener(`click`,e=>{let t=parseInt(e.currentTarget.dataset.playerId??``,10);this.editingPlayerId=t;let n=this.players.find(e=>e.id===t),r=document.getElementById(`add-player-form-container`);if(r&&n){let e=r.querySelector(`h3`);e&&(e.textContent=`Edit Player`);let t=r.querySelector(`#player-form`);t&&(t.outerHTML=this.renderPlayerForm(n)),r.innerHTML=`<h3 class="card-title mb-3">Edit Player</h3>${this.renderPlayerForm(n)}`,this.bindColorSwatches(),this.bindPlayerFormSubmit(),document.getElementById(`cancel-edit-player-btn`)?.addEventListener(`click`,()=>{this.editingPlayerId=null,r.innerHTML=`<h3 class="card-title mb-3">Add Player</h3>${this.renderPlayerForm()}`,this.bindColorSwatches(),this.bindPlayerFormSubmit()}),r.scrollIntoView({behavior:`smooth`,block:`nearest`})}})}),document.querySelectorAll(`.delete-player-btn`).forEach(e=>{e.addEventListener(`click`,async e=>{let t=parseInt(e.currentTarget.dataset.playerId??``,10),n=this.players.find(e=>e.id===t);if(n&&confirm(`Delete player "${n.displayName}"? Matches they played keep their name and scores.`))try{let e=await o(t);await this.refresh(),i(e===`archived`?`Player deleted. Old matches still show them.`:`Player deleted`,`info`)}catch{i(`Failed to delete player`,`error`)}})})}bindPlayerFormSubmit(){let e=document.getElementById(`player-form`);if(!e)return;let t=e.cloneNode(!0);e.replaceWith(t),this.bindColorSwatches(),t.addEventListener(`submit`,async e=>{e.preventDefault();let t=document.getElementById(`player-name`),n=document.getElementById(`player-color`),r=document.getElementById(`player-active`),a=document.getElementById(`player-editing-id`)?.value,o=document.getElementById(`player-name-error`),c=t.value.trim();if(!c){o&&(o.textContent=`Name is required`),t.focus();return}o&&(o.textContent=``);let O=document.getElementById(`save-player-btn`);if(O.disabled)return;O.disabled=!0;let A={displayName:c,color:n.value||B[0],active:r.checked,createdAt:Date.now()};try{a?(await E(parseInt(a,10),{displayName:A.displayName,color:A.color,active:A.active}),i(`Player updated`,`success`)):(await M(A),i(`${c} added!`,`success`)),this.players=await q(),this.editingPlayerId=null,this.redrawLists();let e=document.getElementById(`add-player-form-container`);e&&(e.innerHTML=`<h3 class="card-title mb-3">Add Player</h3>${this.renderPlayerForm()}`),this.bindPlayerFormSubmit()}catch(e){console.error(e),O.disabled=!1,i(`Failed to save player`,`error`)}})}bindGameForm(){this.bindGameList(),this.bindGameFormSubmit()}bindGameList(){document.querySelectorAll(`.edit-game-btn`).forEach(e=>{e.addEventListener(`click`,e=>{let t=parseInt(e.currentTarget.dataset.gameId??``,10);this.editingGameId=t;let n=this.games.find(e=>e.id===t),r=document.getElementById(`add-game-form-container`);r&&n&&(r.innerHTML=`<h3 class="card-title mb-3">Edit Game</h3>${this.renderGameForm(n)}`,this.bindGameFormSubmit(),document.getElementById(`cancel-edit-game-btn`)?.addEventListener(`click`,()=>{this.editingGameId=null,r.innerHTML=`<h3 class="card-title mb-3">Add Game</h3>${this.renderGameForm()}`,this.bindGameFormSubmit()}),r.scrollIntoView({behavior:`smooth`,block:`nearest`}))})}),document.querySelectorAll(`.delete-game-btn`).forEach(e=>{e.addEventListener(`click`,async e=>{let t=parseInt(e.currentTarget.dataset.gameId??``,10),n=this.games.find(e=>e.id===t);if(n&&confirm(`Delete game "${n.name}"? Matches of this game are kept.`))try{let e=await P(t);await this.refresh(),i(e===`archived`?`Game deleted. Old matches still show it.`:`Game deleted`,`info`)}catch{i(`Failed to delete game`,`error`)}})})}bindGameFormSubmit(){let e=document.getElementById(`game-form`);if(!e)return;let t=e.cloneNode(!0);e.replaceWith(t),t.addEventListener(`submit`,async e=>{e.preventDefault();let t=document.getElementById(`game-name`),n=document.getElementById(`game-mode`),r=document.getElementById(`game-rules`),a=document.getElementById(`game-target`),o=document.getElementById(`game-round-labels`),M=document.getElementById(`game-editing-id`)?.value,c=document.getElementById(`game-name-error`),O=t.value.trim();if(!O){c&&(c.textContent=`Game name is required`),t.focus();return}c&&(c.textContent=``);let A=document.getElementById(`save-game-btn`);if(A.disabled)return;A.disabled=!0;let P=o.value.split(`
`).map(e=>e.trim()).filter(e=>e.length>0),Q={name:O,scoringMode:n.value,rules:r.value.trim()||void 0,targetScore:a.value?parseInt(a.value,10):void 0,roundLabels:P.length>0?P:void 0,createdAt:Date.now()};try{M?(await j(parseInt(M,10),{name:Q.name,scoringMode:Q.scoringMode,rules:Q.rules,targetScore:Q.targetScore,roundLabels:Q.roundLabels}),this.games.find(e=>e.id===parseInt(M,10))?.scoringMode!==Q.scoringMode&&await rt(parseInt(M,10)),i(`Game updated`,`success`)):(await ae(Q),i(`${O} added!`,`success`)),this.games=await W(),this.editingGameId=null,this.redrawLists();let e=document.getElementById(`add-game-form-container`);e&&(e.innerHTML=`<h3 class="card-title mb-3">Add Game</h3>${this.renderGameForm()}`),this.bindGameFormSubmit()}catch(e){console.error(e),A.disabled=!1,i(`Failed to save game`,`error`)}})}bindSyncForm(){let e=this.syncConfig?.provider??`github`,t=t=>{e=t,document.querySelectorAll(`.provider-btn[data-provider]`).forEach(e=>{let n=e.dataset.provider===t;e.classList.toggle(`active`,n),e.setAttribute(`aria-pressed`,String(n))});let n=document.getElementById(`sync-baseurl-group`);n&&(n.style.display=t===`gitea`?`block`:`none`);let r=document.getElementById(`sync-pat-label`),i=document.getElementById(`sync-pat`),o=document.getElementById(`sync-pat-hint`);r&&(r.textContent=t===`gitea`?`API Key`:`Personal Access Token`),i&&(i.value=``,i.placeholder=this.tokenPlaceholder(t,!!a())),o&&(o.innerHTML=tr[t])},r=()=>e===`gitea`?document.getElementById(`sync-baseurl`).value.trim().replace(/\/+$/,``):void 0,a=()=>{let t=this.syncConfig;return t&&t.provider===e&&(t.baseUrl||void 0)===(r()||void 0)?t.pat:``};document.getElementById(`sync-baseurl`)?.addEventListener(`change`,()=>{let t=document.getElementById(`sync-pat`);t.value=``,t.placeholder=this.tokenPlaceholder(e,!!a())}),document.querySelectorAll(`.provider-btn[data-provider]`).forEach(e=>{e.addEventListener(`click`,()=>{t(e.dataset.provider)})});let o=()=>({provider:e,baseUrl:r(),username:document.getElementById(`sync-username`).value.trim(),repo:document.getElementById(`sync-repo`).value.trim(),pat:document.getElementById(`sync-pat`).value.trim()||a(),filePath:document.getElementById(`sync-filepath`).value.trim()||`scorekeeper.json`,branch:document.getElementById(`sync-branch`).value.trim()||`main`,lastSync:this.syncConfig?.lastSync}),M=e=>{let t=function(e){if(!e.username)return`Username is required`;if(!e.repo)return`Repository name is required`;if(!e.pat)return e.provider===`gitea`?`API key is required`:`Personal Access Token is required`;if(e.provider===`gitea`){if(!e.baseUrl)return`Base URL is required for Gitea`;let t;try{t=new URL(e.baseUrl)}catch{return`The Gitea base URL is not a web address`}let n=[`localhost`,`127.0.0.1`,`[::1]`].includes(t.hostname);if(t.protocol!==`https:`&&!(t.protocol===`http:`&&n))return`The Gitea base URL must start with https://, so your API key is not sent unprotected`}return null}(e);return!t||(i(t,`error`),!1)};document.getElementById(`test-connection-btn`)?.addEventListener(`click`,async()=>{let e=o();if(!M(e))return;let t=document.getElementById(`test-connection-btn`);t.disabled=!0,t.textContent=`Testing…`;try{G(e),this.syncConfig=e;let t=await ln(e);i(t.message,t.ok?`success`:`error`)}finally{t.disabled=!1,t.textContent=`Test`}}),document.getElementById(`sync-to-github-btn`)?.addEventListener(`click`,async()=>{let e=o();if(!M(e))return;let t=document.getElementById(`sync-to-github-btn`);t.disabled=!0,t.textContent=`Pushing…`;try{G(e),this.syncConfig=e;let t=await un(e,async()=>await n(`Replace the backup there?`,`It holds a version this device has not seen, perhaps from another device. Pull it first if you want to keep it.`,[{id:`replace`,label:`Replace it with my data`,kind:`danger`}])===`replace`);if(i(t.message,t.ok?`success`:`error`),t.ok){this.syncConfig=h();let e=document.getElementById(`last-sync-time`);e&&(e.textContent=this.formatTimestamp(this.syncConfig?.lastSync))}}finally{t.disabled=!1,t.textContent=`↑ Push`}}),document.getElementById(`sync-from-github-btn`)?.addEventListener(`click`,async()=>{let e=o();if(!M(e))return;let t=document.getElementById(`sync-from-github-btn`);t.disabled=!0,t.textContent=`Pulling…`;try{G(e),this.syncConfig=e;let t=e.provider===`gitea`?`Gitea`:`GitHub`,n=await er(e,async()=>confirm(`Local data exists. Overwrite with ${t} data${u()?`, for everyone in your room`:``}?`));if(i(n.message,n.ok?`success`:`error`),n.ok){this.syncConfig=h();let e=document.getElementById(`last-sync-time`);e&&(e.textContent=this.formatTimestamp(this.syncConfig?.lastSync)),await this.load(),this.redrawLists()}}finally{t.disabled=!1,t.textContent=`↓ Pull`}})}tokenPlaceholder(e,t){return t?`Saved. Leave empty to keep it`:e===`gitea`?`your-api-key`:`github_pat_…`}async renderBackups(){let e=await b(),t=document.getElementById(`backups-list`);t&&(t.innerHTML=e.length===0?`<p class="text-sm text-muted">No backups yet.</p>`:e.map(e=>`
        <div class="flex items-center gap-3" style="padding:0.5rem 0">
          <div class="flex-1">
            <div class="font-semibold text-sm">${r(new Date(e.createdAt).toLocaleString())}</div>
            <div class="text-xs text-muted">${r(e.reason)} · ${e.data.gameNights.length} nights, ${e.data.scoreEntries.length} scores</div>
          </div>
          <button class="btn btn-secondary btn-sm restore-backup-btn" type="button" data-backup-id="${r(e.id)}">Restore</button>
        </div>`).join(``),t.querySelectorAll(`.restore-backup-btn`).forEach(e=>{e.addEventListener(`click`,()=>this.restoreBackup(Number(e.dataset.backupId)))}))}async restoreBackup(e){let n=u();if(confirm(`Replace the data on this device with this backup? The current data is backed up first.`+(n?` This device also leaves the room, so nobody else's data changes.`:``)))try{let r=await tt(e);if(!r)return;n&&f(),await x(`Before restoring a backup`,await t()),await X(r.data),i(`Backup restored`,`success`),await this.load(),this.reRender()}catch(e){console.error(e),i(`Could not restore the backup. Your data was not changed.`,`error`)}}bindDataButtons(){document.getElementById(`export-btn`)?.addEventListener(`click`,async()=>{try{let e=await t(),n=JSON.stringify(e,null,2),r=new Blob([n],{type:`application/json`}),o=URL.createObjectURL(r),M=document.createElement(`a`);M.href=o,M.download=`scorekeeper-export-${a()}.json`,M.click(),URL.revokeObjectURL(o),i(`Data exported!`,`success`)}catch{i(`Export failed`,`error`)}}),document.getElementById(`import-btn`)?.addEventListener(`click`,()=>{document.getElementById(`import-file-input`)?.click()}),document.getElementById(`import-file-input`)?.addEventListener(`change`,async e=>{let n=e.target.files?.[0];if(n)try{let e=JSON.parse(await n.text());if(y(e),!confirm(`Import will replace ALL current data${u()?`, for everyone in your room`:``}. Continue?`))return;await x(`Before importing a file`,await t()),await X(e),i(`Data imported successfully!`,`success`),await this.load(),this.reRender()}catch(e){console.error(e),i(nt(e),`error`)}finally{e.target.value=``}}),document.getElementById(`import-external-btn`)?.addEventListener(`click`,()=>{document.getElementById(`import-external-file-input`)?.click()}),document.getElementById(`import-external-file-input`)?.addEventListener(`change`,async e=>{let t=e.target.files?.[0];if(t)try{let e=await t.text(),n=JSON.parse(e),r=await this.askScoring(n);if(r===null)return;let a=await dt(n,r),o=a.newPlayers.length>0?` (${a.newPlayers.length} new player${a.newPlayers.length>1?`s`:``}: ${a.newPlayers.join(`, `)})`:``;i(`Imported ${a.gameName} on ${a.date}: ${a.playerCount} players, ${a.roundCount} rounds${o}`,`success`),await this.load(),this.redrawLists()}catch(e){console.error(e),i(nt(e),`error`)}finally{e.target.value=``}}),document.getElementById(`clear-data-btn`)?.addEventListener(`click`,async()=>{let e=u(),r=await n(`Clear all data?`,`This deletes all players, games, nights and scores. The last copy stays under Backups on This Device, below.`+(e?`

This device is connected to a room.`:``),e?[{id:`device`,label:`This device only (leaves the room)`,kind:`primary`},{id:`room`,label:`Everyone in this room`,kind:`danger`}]:[{id:`device`,label:`Clear all data`,kind:`danger`}]);if(r)try{if(await x(`Before clearing all data`,await t()),r===`device`&&f(),await O(),r===`room`){let e=await _();i(e.ok?`All data cleared for everyone in the room`:`Cleared here, but not in the room yet. ${e.message}`,e.ok?`info`:`error`)}else i(`All data cleared`,`info`);await this.load(),this.reRender()}catch(e){console.error(e),i(`Failed to clear data`,`error`)}})}async askScoring(e){let t=await lt(e);if(!t)return;let{gameName:r,savedMode:i,fileMode:a}=t,o=e=>w(e)?`the lowest score wins`:`the highest score wins`,M=i&&a?`${r} is saved as a game where ${o(i)}, but in this file ${o(a)}. Your answer also applies to matches you already have.`:`The file doesn't say who wins ${r}.`,c=await n(`Which score wins?`,M,[{id:`high`,label:`The highest score wins`,kind:`primary`},{id:`low`,label:`The lowest score wins`,kind:`primary`}]);return c?[i,a].find(e=>e&&w(e)===(c===`low`))??(c===`low`?`low`:`rounds`):null}bindThemeToggle(){let e=document.getElementById(`dark-mode-switch`);e?.addEventListener(`change`,()=>T(e.checked?`dark`:`light`))}};export{e as Settings};