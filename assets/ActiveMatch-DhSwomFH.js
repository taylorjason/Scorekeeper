import{At as e,Ct as t,D as n,E as r,Et as i,G as a,H as o,J as s,K as c,N as l,Ot as u,R as d,St as f,Tt as p,Y as m,Z as h,_t as g,dt as _,gt as v,lt as y,pt as b,rt as x,st as S,vt as C}from"./index-BekxDhCt.js";import{i as w,n as T,r as E,t as D}from"./round-form-tht0kHp3.js";import{n as O}from"./match-actions-BkiKurAN.js";import{a as k,o as A}from"./round-comment-DVzPgTk_.js";var j=class{matchId=0;match=null;game=null;night=null;players=[];entries=[];playerScores=[];currentRound=1;formRound=1;busy=!1;nightMatches=[];nightMatchGames=new Map;tableView=!1;_roundStartMs=0;_timerInterval;active=!0;roundLabel(e){return _(this.game,e)}phaseLabel(e){return y(this.game,e)}totalPhases(){return v(this.game?.roundLabels)}getPhaseAttemptCount(e,t){return this.entries.filter(n=>{if(n.playerId!==e.id)return!1;try{return JSON.parse(n.note??`{}`).phase===t}catch{return!1}}).length}async load(e){if(this.matchId=e,this.match=await a(e)??null,!this.match)return;let[t,n,r,i,f]=await Promise.all([l.games.get(this.match.gameId),o(this.match.gameNightId),s(this.match.playerIds),m(e),c(this.match.gameNightId)]);this.game=t??d(this.match.gameId),this.players=r,this.night=n??null,this.entries=i,this.nightMatches=f;let p=[...new Set(f.map(e=>e.gameId))],h=p.length>0?await l.games.where(`id`).anyOf(p).toArray():[];this.nightMatchGames=new Map(h.map(e=>[e.id,e])),this.computeScores(),this.currentRound=this.entries.length>0?Math.max(...this.entries.map(e=>e.roundNumber))+1:1,this.formRound=this.currentRound,this._roundStartMs=this.entries.length>0?Math.max(...this.entries.map(e=>e.createdAt)):u(this.match)}computeScores(){this.match&&(this.playerScores=S(this.match,this.game??void 0,this.entries).flatMap(e=>{let t=this.players.find(t=>t.id===e.playerId);return t?[{player:t,total:e.total,phase:e.phase??1,rank:e.rank}]:[]}))}getPlayerCurrentPhase(e){return this.playerScores.find(t=>t.player.id===e.id)?.phase??1}rankIcon(e){return e===0?`🥇`:e===1?`🥈`:e===2?`🥉`:``}rankClass(e){return e===0?`rank-1-card`:e===1?`rank-2-card`:e===2?`rank-3-card`:``}_currentDealerId(){if(this.match?.firstDealerIndex==null||this.match.playerIds.length===0)return null;let e=(this.match.firstDealerIndex+this.currentRound-1)%this.match.playerIds.length;return this.match.playerIds[e]??null}renderScoreTable(){if(this.players.length===0||this.entries.length===0)return`<div class="text-sm text-muted" style="padding:1rem 0; text-align:center">No scores yet — add a round to see the table.</div>`;let n=this.game?.scoringMode===`phase10`,r=[...new Set(this.entries.map(e=>e.roundNumber))].sort((e,t)=>t-e),i=this._currentDealerId(),a=this.players.map(n=>`<th style="background:${e(n.color)}22; border-bottom: 2px solid ${e(n.color)}">
        <div class="flex items-center gap-1 justify-center">
          <span class="player-dot" style="background:${e(n.color)}; flex-shrink:0"></span>
          <span>${t(n.displayName)}</span>
          ${n.id===i?`<span class="dealer-badge" title="Current dealer">🃏</span>`:``}
        </div>
      </th>`).join(``),o=this.players.map(e=>{let n=this.playerScores.find(t=>t.player.id===e.id);return`<td class="score-table-footer">${t(n?.total??0)}</td>`}).join(``),s=[...r].sort((e,t)=>e-t),c=new Map,l=new Map(this.players.map(e=>[e.id,0]));for(let e of s){let t=this.entries.filter(t=>t.roundNumber===e);for(let e of this.players){let n=t.find(t=>t.playerId===e.id)?.value??0;l.set(e.id,(l.get(e.id)??0)+n)}c.set(e,new Map(l))}let u=f(this.match,this.entries),d=``;for(let e of r){let r=this.entries.filter(t=>t.roundNumber===e),i=u.get(e),a=i===void 0?``:` <span class="score-table-dur">${p(i)}</span>`,o=this.players.map(i=>{let a=r.find(e=>e.playerId===i.id);if(!a)return`<td class="score-table-score">–</td>`;let o=`data-entry-id="${t(a.id)}" data-player-id="${t(i.id)}" data-round="${t(e)}"`;if(n)try{let e=JSON.parse(a.note??`{}`);return`<td class="score-table-score score-cell-editable" ${o}>${e.phase?t(this.phaseLabel(e.phase)):``}${e.completed?` ✓`:``}${e.firstOut?` ⚡`:``}<br><small>${t(a.value)}pts</small></td>`}catch{}return`<td class="score-table-score score-cell-editable" ${o}>${a.note===`first_out`?`⚡ `:``}${t(a.value)}</td>`}).join(``),s=this.players.map(n=>{let r=c.get(e)?.get(n.id)??0;return`<td class="score-table-total">= ${t(r)}</td>`}).join(``);d+=`<tr class="score-table-round-row">
        <td class="score-table-label">${t(this.roundLabel(e))}${a}</td>
        ${o}
      </tr>
      <tr class="score-table-total-row">
        <td class="score-table-label-total">∑</td>
        ${s}
      </tr>`}return`
      <div class="score-table-wrapper" role="region" aria-label="Score table">
        <table class="score-table" aria-label="Scores by round">
          <thead>
            <tr>
              <th class="score-table-corner">Round</th>
              ${a}
            </tr>
            <tr class="score-table-totals-row">
              <td class="score-table-label-total">Total</td>
              ${o}
            </tr>
          </thead>
          <tbody>
            ${d}
          </tbody>
        </table>
      </div>
    `}render(){if(!this.match||!this.game||!this.night)return`
        <main class="view" aria-label="Match not found">
          <div class="empty-state">
            <div class="empty-state-icon">🔍</div>
            <div class="empty-state-title">Match not found</div>
            <p>This match may have been deleted.</p>
            <button class="btn btn-primary mt-4" id="back-to-dashboard">Back to Dashboard</button>
          </div>
        </main>
      `;let n=this.match.status===`completed`,r=this.game.scoringMode,i=this.nightMatches.findIndex(e=>e.id===this.matchId),a=this.nightMatches[i+1],o=this.nightMatches.every(e=>e.status===`completed`||e.id===this.matchId),s=`
      <div class="form-group" style="margin-top:0.75rem">
        <label class="form-label" for="first-out-select" style="font-size:0.8rem">Who went out first? <span class="text-muted">(optional)</span></label>
        <select class="form-select" id="first-out-select" style="min-height:38px">
          <option value="">— none / unknown —</option>
          ${this.players.map(e=>`<option value="${t(e.id)}">${t(e.displayName)}</option>`).join(``)}
        </select>
      </div>
    `,c=``;if(n){let e=this.playerScores.filter(e=>e.rank===0),n=a?`<button class="btn btn-primary btn-full mt-4" id="next-match-btn" aria-label="Go to next match">▶ Next Match</button>`:o?`<button class="btn btn-success btn-full mt-4" id="finish-night-btn" aria-label="Finish the game night">🎉 Finish Night</button>`:``;c=`
        <div class="card mt-4" style="text-align:center; padding:2rem 1rem;">
          <div style="font-size:3rem; margin-bottom:0.5rem">🏆</div>
          <div class="font-bold" style="font-size:1.25rem">${t(w(e.map(e=>e.player)))}</div>
          <div class="text-muted text-sm mt-4">Final score: ${t(e[0]?.total??0)}</div>
          ${n}
          <button class="btn btn-secondary btn-full mt-4" id="back-to-night-btn">Back to Dashboard</button>
        </div>
      `}else{if(r===`phase10`){let n=this.players.map(n=>{let r=this.getPlayerCurrentPhase(n);return r>this.totalPhases()?`
              <div class="phase10-player-row" data-player-id="${t(n.id)}" style="opacity:0.6">
                <div class="flex items-center gap-2">
                  <span class="player-dot" style="background:${e(n.color)}"></span>
                  <span class="font-semibold">${t(n.displayName)}</span>
                  <span class="phase10-badge phase10-done">All phases done 🏆</span>
                </div>
              </div>
            `:`
            <div class="phase10-player-row" data-player-id="${t(n.id)}">
              <div class="flex items-center gap-2 mb-1">
                <span class="player-dot" style="background:${e(n.color)}"></span>
                <span class="font-semibold">${t(n.displayName)}</span>
                <span class="phase10-badge">${t(this.phaseLabel(r))}</span>
              </div>
              <div class="flex items-center gap-3 flex-wrap">
                <div style="display:flex; flex-direction:column; align-items:center; gap:2px">
                  <span class="text-xs text-muted">Penalty pts</span>
                  <input class="score-input" type="number" id="score-input-${t(n.id)}" data-player-id="${t(n.id)}"
                    placeholder="0" min="0" step="5" style="max-width:80px; text-align:center"
                    aria-label="${t(n.displayName)} penalty points" />
                </div>
                <label class="flex items-center gap-2" style="cursor:pointer; padding: 4px 0">
                  <input type="checkbox" id="completed-${t(n.id)}" style="width:18px; height:18px">
                  <span class="text-sm">Completed ${t(this.phaseLabel(r))}</span>
                </label>
              </div>
            </div>
          `}).join(``);c=`
          <div class="card mt-4">
            <div class="card-header">
              <div class="card-title">${t(this.roundLabel(this.currentRound))}</div>
              <span class="round-badge">Phase 10</span>
            </div>
            <div id="player-rows-container">${n}</div>
            ${s}
            <div class="btn-group mt-3">
              <button class="btn btn-primary flex-1" id="add-round-btn" aria-label="Save round">
                ✓ Save Round
              </button>
              <button class="btn btn-secondary" id="undo-btn" ${this.entries.length===0?`disabled`:``} aria-label="Undo last round">
                ↩ Undo
              </button>
            </div>
          </div>
        `}else if(r===`rounds`){let n=this.players.map(n=>`
          <div style="display:flex; flex-direction:column; align-items:center; gap:4px;" data-player-id="${t(n.id)}">
            <div class="flex items-center gap-1">
              <span class="player-dot" style="background:${e(n.color)}"></span>
              <span class="text-xs font-semibold">${t(n.displayName)}</span>
            </div>
            <input
              class="score-input"
              type="number"
              id="score-input-${t(n.id)}"
              data-player-id="${t(n.id)}"
              placeholder="0"
              aria-label="${t(n.displayName)} score"
              step="1"
              style="max-width: 90px;"
            />
          </div>
        `).join(``);c=`
          <div class="card mt-4">
            <div class="card-header">
              <div class="card-title">${t(this.roundLabel(this.currentRound))}</div>
              <span class="round-badge">🎯 ${t(this.roundLabel(this.currentRound))}</span>
            </div>
            <div id="player-rows-container" style="display:flex; flex-wrap:wrap; gap:0.75rem; justify-content:center; margin-bottom:0.5rem;">
              ${n}
            </div>
            ${s}
            <div class="btn-group mt-2">
              <button class="btn btn-primary flex-1" id="add-round-btn" aria-label="Save round scores">
                ✓ Add Round
              </button>
              <button class="btn btn-secondary" id="undo-btn" ${this.entries.length===0?`disabled`:``} aria-label="Undo last round">
                ↩ Undo
              </button>
            </div>
          </div>
        `}else if(r===`finish-order`)c=`
          <div class="card mt-4">
            <div class="card-header">
              <div class="card-title">Final Positions</div>
            </div>
            ${this.players.map(n=>`
          <div class="flex items-center gap-3 mb-2">
            <span class="player-dot player-dot-lg" style="background:${e(n.color)}"></span>
            <span class="font-semibold flex-1">${t(n.displayName)}</span>
            <select class="form-select" style="max-width:120px; min-height:42px"
              id="score-input-${t(n.id)}" data-player-id="${t(n.id)}" aria-label="${t(n.displayName)} position">
              <option value="">Place</option>
              ${this.players.map((e,t)=>`<option value="${t+1}">${t+1}${[`st`,`nd`,`rd`][t]||`th`}</option>`).join(``)}
            </select>
          </div>
        `).join(``)}
            <div class="btn-group mt-4">
              <button class="btn btn-primary flex-1" id="add-round-btn" aria-label="Save finish order">
                ✓ Save Positions
              </button>
              <button class="btn btn-secondary" id="undo-btn" ${this.entries.length===0?`disabled`:``} aria-label="Undo">
                ↩ Undo
              </button>
            </div>
          </div>
        `;else{let n=this.players.map(n=>{let r=this.playerScores.find(e=>e.player.id===n.id)?.total??0;return`
            <div class="flex items-center gap-3 mb-2" data-player-id="${t(n.id)}">
              <span class="player-dot player-dot-lg" style="background:${e(n.color)}"></span>
              <span class="font-semibold flex-1">${t(n.displayName)}</span>
              <span class="text-sm text-muted" data-total-for="${t(n.id)}" style="min-width:40px; text-align:right">=${t(r)}</span>
              <input
                class="score-input"
                type="number"
                id="score-input-${t(n.id)}"
                data-player-id="${t(n.id)}"
                placeholder="+0"
                step="1"
                style="max-width: 90px; text-align:center"
                aria-label="${t(n.displayName)} score to add"
              />
            </div>
          `}).join(``);c=`
          <div class="card mt-4">
            <div class="card-header">
              <div class="card-title">${r===`low`?`Add Scores (lower is better)`:`Add Scores`}</div>
              <span class="round-badge">${t(this.roundLabel(this.currentRound))}</span>
            </div>
            <div id="player-rows-container" style="margin-bottom:0.5rem">
              ${n}
            </div>
            ${s}
            <div class="btn-group mt-2">
              <button class="btn btn-primary flex-1" id="add-round-btn" aria-label="Add scores">
                ✓ Add Scores
              </button>
              <button class="btn btn-secondary" id="undo-btn" ${this.entries.length===0?`disabled`:``} aria-label="Undo last round">
                ↩ Undo
              </button>
            </div>
          </div>
        `}c+=n?``:`
        <div class="btn-group mt-4">
          <button class="btn btn-success flex-1" id="finish-match-btn" aria-label="Finish this match">
            🏁 Finish Match
          </button>
        </div>
      `}let l=this.nightMatches.length>1?`<div class="match-switcher" role="navigation" aria-label="Switch match">
          ${this.nightMatches.map((e,n)=>{let r=e.id===this.matchId,i=e.status===`completed`,a=this.nightMatchGames.get(e.gameId)?.name??`Match ${n+1}`,o=r?`match-pill--active`:i?`match-pill--done`:`match-pill--idle`,s=i?`✓ ${a}`:a;return`<button class="match-pill ${o}" data-match-id="${t(e.id)}"
              aria-label="Go to ${t(a)}" aria-current="${r}"
              ${r?`disabled`:``}>${t(s)}</button>`}).join(``)}
        </div>`:``;return`
      <main class="view match-view" aria-label="Active Match: ${t(this.game.name)}">
        <header class="match-topbar">
          <button class="btn btn-icon btn-sm" id="back-btn" aria-label="Go back">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>
          <div class="match-header flex-1">
            <div class="match-game-name">${t(this.game.name)}</div>
            <div class="match-night-name">${t(this.night.title)}</div>
          </div>
          ${n?`<span class="badge badge-success">Done</span>`:`<span class="badge badge-primary">Live</span>`}
          ${n?``:`<button class="btn btn-icon btn-sm" id="score-input-btn" aria-label="Mobile score input" title="Mobile Score Input">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="5" y="2" width="14" height="20" rx="2"/><circle cx="12" cy="18" r="1" fill="currentColor" stroke="none"/>
            </svg>
          </button>`}
          <button class="btn btn-icon btn-sm" id="round-display-btn" aria-label="Show current round" title="Round Display">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
            </svg>
          </button>
          <button class="btn btn-icon btn-sm" id="scoreboard-btn" aria-label="Open scoreboard" title="Open Scoreboard">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>
            </svg>
          </button>
        </header>

        ${l}

        <div class="match-body">
          <div class="match-col-left" id="match-scores">
            ${this.renderScores()}
          </div>

          <div class="match-col-right">
            <div class="alert alert-warning mt-4" id="round-notice" role="status" hidden></div>
            ${c}
          </div>
        </div>
      </main>
    `}renderScores(){let n=this.game?.scoringMode===`phase10`,r=this.match?.status===`completed`,a=this._currentDealerId(),o=this.playerScores.map(r=>{let o=r.rank,s=r.player.id===a;if(n){let n=r.phase,a=n>this.totalPhases(),c=a?0:this.getPhaseAttemptCount(r.player,n),l=c>=2?`<span class="phase-attempt-badge">${c}x</span>`:``;return`
          <div class="score-card ${this.rankClass(o)}" aria-label="${t(r.player.displayName)}: ${a?`done`:t(this.phaseLabel(n))}, ${t(r.total)} pts">
            ${o<3?`<span class="score-rank" aria-hidden="true">${this.rankIcon(o)}</span>`:``}
            ${s?`<span class="dealer-badge dealer-badge--card" title="Current dealer">🃏</span>`:``}
            <div class="player-avatar" style="background:${e(r.player.color)}">
              ${i(r.player.displayName)}
            </div>
            <div class="player-name">${t(r.player.displayName)}</div>
            <div class="score-total" style="font-size:1.1rem">${a?`🏆 Done`:t(this.phaseLabel(n))}${l}</div>
            <div class="text-xs text-muted">${t(r.total)} penalty pts</div>
          </div>
        `}return`
        <div class="score-card ${this.rankClass(o)}" aria-label="${t(r.player.displayName)}: ${t(r.total)} points">
          ${o<3?`<span class="score-rank" aria-hidden="true">${this.rankIcon(o)}</span>`:``}
          ${s?`<span class="dealer-badge dealer-badge--card" title="Current dealer">🃏</span>`:``}
          <div class="player-avatar" style="background:${e(r.player.color)}">
            ${i(r.player.displayName)}
          </div>
          <div class="player-name">${t(r.player.displayName)}</div>
          <div class="score-total" aria-label="${t(r.total)} points">${t(r.total)}</div>
        </div>
      `}).join(``);return`
            <div class="view-toggle-bar">
              <button class="view-toggle-btn ${this.tableView?``:`active`}" id="toggle-cards" aria-pressed="${!this.tableView}" aria-label="Card view">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
                Cards
              </button>
              <button class="view-toggle-btn ${this.tableView?`active`:``}" id="toggle-table" aria-pressed="${this.tableView}" aria-label="Table view">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 3h18v18H3z"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>
                Table
              </button>
            </div>

            ${r?``:(()=>{let e=a===null?null:this.players.find(e=>e.id===a);return`<div class="current-round-banner" aria-label="Current round">
                <span class="round-banner-label">Now scoring</span>
                ${t(this.roundLabel(this.currentRound))}
                ${e?`<span class="dealer-pill">🃏 ${t(e.displayName)}</span>`:``}
                <span class="round-timer" id="round-timer-display" aria-label="Round elapsed time">⏱ ${p(Date.now()-this._roundStartMs)}</span>
              </div>`})()}

            <section aria-label="Current scores">
              ${this.tableView?this.renderScoreTable():`<div class="score-grid" id="score-grid" style="grid-template-columns:repeat(${Math.min(this.playerScores.length,3)},1fr)">${o}</div>`}
            </section>`}afterRender(){this.bindScores(),h(this.matchId).then(e=>{e&&(this._roundStartMs=e)}),document.querySelectorAll(`.match-pill[data-match-id]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.matchId;t&&n(`match`,{id:t})})}),document.getElementById(`back-to-dashboard`)?.addEventListener(`click`,()=>n(`dashboard`)),document.getElementById(`back-btn`)?.addEventListener(`click`,()=>n(`dashboard`)),document.getElementById(`back-to-night-btn`)?.addEventListener(`click`,()=>n(`dashboard`)),document.getElementById(`score-input-btn`)?.addEventListener(`click`,()=>{let e=window.location.href.replace(/#.*$/,``);window.open(`${e}#/score-input/${this.matchId}`,`_blank`)}),document.getElementById(`round-display-btn`)?.addEventListener(`click`,()=>{let e=window.location.href.replace(/#.*$/,``);window.open(`${e}#/round-display/${this.matchId}`,`_blank`)}),document.getElementById(`scoreboard-btn`)?.addEventListener(`click`,()=>{let e=window.location.href.replace(/#.*$/,``);window.open(`${e}#/scoreboard/${this.matchId}`,`_blank`)}),document.getElementById(`add-round-btn`)?.addEventListener(`click`,()=>{this.run(async e=>await T(e)!==`kept`)}),document.getElementById(`undo-btn`)?.addEventListener(`click`,()=>{this.run(E)}),document.getElementById(`finish-match-btn`)?.addEventListener(`click`,()=>{this.run(async e=>await D(e)!==`kept`)}),document.getElementById(`next-match-btn`)?.addEventListener(`click`,()=>{let e=this.nightMatches.findIndex(e=>e.id===this.matchId),t=this.nightMatches[e+1];t?.id!==void 0&&n(`match`,{id:String(t.id)})}),document.getElementById(`finish-night-btn`)?.addEventListener(`click`,()=>{n(`dashboard`),r(`Game night completed! 🎉`,`success`)}),document.querySelectorAll(`.score-input`).forEach(e=>{e.addEventListener(`keydown`,t=>{if(t.key===`Enter`){t.preventDefault();let n=Array.from(document.querySelectorAll(`.score-input`)),r=n[n.indexOf(e)+1];r?r.focus():document.getElementById(`add-round-btn`)?.click()}})}),document.getElementById(`first-out-select`)?.addEventListener(`change`,e=>{let t=e.target.value,n=document.getElementById(`player-rows-container`);if(!n)return;if(!t){C(this.players,n);return}let r=b(this.players,n,t);r&&document.getElementById(`score-input-${r.id}`)?.focus()})}bindScores(){clearInterval(this._timerInterval);let e=document.getElementById(`round-timer-display`);e&&(this._timerInterval=setInterval(()=>{e.textContent=`⏱ ${p(Date.now()-this._roundStartMs)}`},1e3)),document.getElementById(`toggle-cards`)?.addEventListener(`click`,()=>{this.tableView=!1,this.redrawScores()}),document.getElementById(`toggle-table`)?.addEventListener(`click`,()=>{this.tableView=!0,this.redrawScores()}),document.querySelectorAll(`.score-cell-editable`).forEach(e=>{e.addEventListener(`click`,()=>{let t=parseInt(e.dataset.entryId??``,10),n=parseInt(e.dataset.playerId??``,10),r=parseInt(e.dataset.round??``,10);if(isNaN(t))return;let i=this.entries.find(e=>e.id===t),a=this.players.find(e=>e.id===n);i&&a&&this.showEditModal(t,i.value,a.displayName,this.roundLabel(r))})})}redrawScores(){let e=document.getElementById(`match-scores`);e&&(e.innerHTML=this.renderScores(),this.bindScores())}async refresh(){if(!this.active||this.busy)return;let e={match:this.match,entries:this.entries,round:this.formRound},t=()=>x([this.match,this.game,this.night,this.players,this.entries,this.nightMatches]),n=t();if(await this.load(this.matchId),!this.active||t()===n)return;x(this.entries)!==x(e.entries)&&r(`Scores updated on another screen`,`info`);let i=this.match?.status===e.match?.status&&this.currentRound===e.round;if(this.match?.status!==`active`||!i&&g()){this.reRender();return}this.formRound=e.round,this.redrawScores();for(let e of this.playerScores){let t=document.querySelector(`[data-total-for="${CSS.escape(String(e.player.id))}"]`);t&&(t.textContent=`=${e.total}`)}let a=document.getElementById(`round-notice`);a&&(a.hidden=i,a.textContent=`The scores changed on another screen. What you typed for ${this.roundLabel(this.formRound)} is still here.`)}form(){return!this.match||!this.game?null:{matchId:this.matchId,game:this.game,players:this.players,entries:this.entries,round:this.formRound}}async run(e){let t=this.form();if(!t||this.busy)return;this.busy=!0;let n=[...document.querySelectorAll(`#add-round-btn, #finish-match-btn, #undo-btn`)].filter(e=>!e.disabled);n.forEach(e=>{e.disabled=!0});let r=!1;try{(r=await e(t))&&await this.load(this.matchId)}catch(e){console.error(e)}finally{this.busy=!1,n.forEach(e=>{e.disabled=!1})}r&&this.active&&this.reRender()}showEditModal(e,n,i,a){document.getElementById(`score-edit-modal`)?.remove();let o=document.createElement(`div`);o.id=`score-edit-modal`,o.className=`modal-overlay`,o.innerHTML=`
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="edit-modal-title">
        <div class="modal-message">
          <div id="edit-modal-title" style="font-weight:600; margin-bottom:0.75rem">
            ${t(i)} — ${t(a)}
          </div>
          <input class="form-input" type="number" id="edit-score-input"
            value="${t(n)}" step="1"
            style="text-align:center; font-size:1.25rem; width:100%"
            aria-label="Score value" />
        </div>
        <div class="modal-actions">
          <button class="btn btn-secondary" id="edit-cancel-btn">Cancel</button>
          <button class="btn btn-primary" id="edit-save-btn">Save</button>
        </div>
      </div>
    `,document.body.appendChild(o);let s=o.querySelector(`#edit-score-input`);s.focus(),s.select();let c=()=>o.remove();o.addEventListener(`click`,e=>{e.target===o&&c()}),o.querySelector(`#edit-cancel-btn`)?.addEventListener(`click`,c);let l=async()=>{let t=parseFloat(s.value);if(isNaN(t))r(`Invalid score`,`error`);else{A();try{await O(e,t),c(),r(`Score updated`,`success`),await this.load(this.matchId),this.entries.find(t=>t.id===e)?.roundNumber===this.currentRound-1&&k(this.matchId),this.active&&this.redrawAfterEdit()}catch(e){console.error(`Failed to update score:`,e),r(`Failed to update score`,`error`)}}};o.querySelector(`#edit-save-btn`)?.addEventListener(`click`,l),s.addEventListener(`keydown`,e=>{e.key===`Enter`&&(e.preventDefault(),l()),e.key===`Escape`&&c()})}teardown(){this.active=!1,clearInterval(this._timerInterval)}redrawAfterEdit(){this.match?.status===`active`&&!g()?this.redrawScores():this.reRender()}reRender(){let e=document.getElementById(`view-container`);e&&(e.innerHTML=this.render(),this.afterRender())}};export{j as ActiveMatch};