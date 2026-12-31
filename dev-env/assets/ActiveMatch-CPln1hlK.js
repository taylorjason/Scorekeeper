import{Ct as e,D as t,Dt as n,E as r,G as i,H as a,J as o,K as s,N as c,Ot as l,R as u,St as d,Tt as f,Y as p,Z as m,_t as h,dt as g,gt as _,lt as v,pt as y,rt as b,st as x,vt as S,wt as C}from"./index-C8Kj9Ap7.js";import{i as w,n as T,r as E,t as D}from"./round-form-DViQjai1.js";import{n as O}from"./match-actions-lWTqrOHq.js";import{a as k,o as A}from"./round-comment-B2F20PhP.js";var j=class{matchId=0;match=null;game=null;night=null;players=[];entries=[];playerScores=[];currentRound=1;formRound=1;busy=!1;nightMatches=[];nightMatchGames=new Map;tableView=!1;_roundStartMs=0;_timerInterval;active=!0;roundLabel(e){return g(this.game,e)}phaseLabel(e){return v(this.game,e)}totalPhases(){return _(this.game?.roundLabels)}getPhaseAttemptCount(e,t){return this.entries.filter(n=>{if(n.playerId!==e.id)return!1;try{return JSON.parse(n.note??`{}`).phase===t}catch{return!1}}).length}async load(e){if(this.matchId=e,this.match=await i(e)??null,!this.match)return;let[t,r,l,d,f]=await Promise.all([c.games.get(this.match.gameId),a(this.match.gameNightId),o(this.match.playerIds),p(e),s(this.match.gameNightId)]);this.game=t??u(this.match.gameId),this.players=l,this.night=r??null,this.entries=d,this.nightMatches=f;let m=[...new Set(f.map(e=>e.gameId))],h=m.length>0?await c.games.where(`id`).anyOf(m).toArray():[];this.nightMatchGames=new Map(h.map(e=>[e.id,e])),this.computeScores(),this.currentRound=this.entries.length>0?Math.max(...this.entries.map(e=>e.roundNumber))+1:1,this.formRound=this.currentRound,this._roundStartMs=this.entries.length>0?Math.max(...this.entries.map(e=>e.createdAt)):n(this.match)}computeScores(){this.match&&(this.playerScores=x(this.match,this.game??void 0,this.entries).flatMap(e=>{let t=this.players.find(t=>t.id===e.playerId);return t?[{player:t,total:e.total,phase:e.phase??1,rank:e.rank}]:[]}))}getPlayerCurrentPhase(e){return this.playerScores.find(t=>t.player.id===e.id)?.phase??1}rankIcon(e){return e===0?`🥇`:e===1?`🥈`:e===2?`🥉`:``}rankClass(e){return e===0?`rank-1-card`:e===1?`rank-2-card`:e===2?`rank-3-card`:``}_currentDealerId(){if(this.match?.firstDealerIndex==null||this.match.playerIds.length===0)return null;let e=(this.match.firstDealerIndex+this.currentRound-1)%this.match.playerIds.length;return this.match.playerIds[e]??null}renderScoreTable(){if(this.players.length===0||this.entries.length===0)return`<div class="text-sm text-muted" style="padding:1rem 0; text-align:center">No scores yet — add a round to see the table.</div>`;let t=this.game?.scoringMode===`phase10`,n=[...new Set(this.entries.map(e=>e.roundNumber))].sort((e,t)=>t-e),r=this._currentDealerId(),i=this.players.map(t=>`<th style="background:${l(t.color)}22; border-bottom: 2px solid ${l(t.color)}">
        <div class="flex items-center gap-1 justify-center">
          <span class="player-dot" style="background:${l(t.color)}; flex-shrink:0"></span>
          <span>${e(t.displayName)}</span>
          ${t.id===r?`<span class="dealer-badge" title="Current dealer">🃏</span>`:``}
        </div>
      </th>`).join(``),a=this.players.map(t=>{let n=this.playerScores.find(e=>e.player.id===t.id);return`<td class="score-table-footer">${e(n?.total??0)}</td>`}).join(``),o=[...n].sort((e,t)=>e-t),s=new Map,c=new Map(this.players.map(e=>[e.id,0]));for(let e of o){let t=this.entries.filter(t=>t.roundNumber===e);for(let e of this.players){let n=t.find(t=>t.playerId===e.id)?.value??0;c.set(e.id,(c.get(e.id)??0)+n)}s.set(e,new Map(c))}let u=d(this.match,this.entries),f=``;for(let r of n){let n=this.entries.filter(e=>e.roundNumber===r),i=u.get(r),a=i===void 0?``:` <span class="score-table-dur">${C(i)}</span>`,o=this.players.map(i=>{let a=n.find(e=>e.playerId===i.id);if(!a)return`<td class="score-table-score">–</td>`;let o=`data-entry-id="${e(a.id)}" data-player-id="${e(i.id)}" data-round="${e(r)}"`;if(t)try{let t=JSON.parse(a.note??`{}`);return`<td class="score-table-score score-cell-editable" ${o}>${t.phase?e(this.phaseLabel(t.phase)):``}${t.completed?` ✓`:``}${t.firstOut?` ⚡`:``}<br><small>${e(a.value)}pts</small></td>`}catch{}return`<td class="score-table-score score-cell-editable" ${o}>${a.note===`first_out`?`⚡ `:``}${e(a.value)}</td>`}).join(``),c=this.players.map(t=>{let n=s.get(r)?.get(t.id)??0;return`<td class="score-table-total">= ${e(n)}</td>`}).join(``);f+=`<tr class="score-table-round-row">
        <td class="score-table-label">${e(this.roundLabel(r))}${a}</td>
        ${o}
      </tr>
      <tr class="score-table-total-row">
        <td class="score-table-label-total">∑</td>
        ${c}
      </tr>`}return`
      <div class="score-table-wrapper" role="region" aria-label="Score table">
        <table class="score-table" aria-label="Scores by round">
          <thead>
            <tr>
              <th class="score-table-corner">Round</th>
              ${i}
            </tr>
            <tr class="score-table-totals-row">
              <td class="score-table-label-total">Total</td>
              ${a}
            </tr>
          </thead>
          <tbody>
            ${f}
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
      `;let t=this.match.status===`completed`,n=this.game.scoringMode,r=this.nightMatches.findIndex(e=>e.id===this.matchId),i=this.nightMatches[r+1],a=this.nightMatches.every(e=>e.status===`completed`||e.id===this.matchId),o=`
      <div class="form-group" style="margin-top:0.75rem">
        <label class="form-label" for="first-out-select" style="font-size:0.8rem">Who went out first? <span class="text-muted">(optional)</span></label>
        <select class="form-select" id="first-out-select" style="min-height:38px">
          <option value="">— none / unknown —</option>
          ${this.players.map(t=>`<option value="${e(t.id)}">${e(t.displayName)}</option>`).join(``)}
        </select>
      </div>
    `,s=``;if(t){let t=this.playerScores.filter(e=>e.rank===0),n=i?`<button class="btn btn-primary btn-full mt-4" id="next-match-btn" aria-label="Go to next match">▶ Next Match</button>`:a?`<button class="btn btn-success btn-full mt-4" id="finish-night-btn" aria-label="Finish the game night">🎉 Finish Night</button>`:``;s=`
        <div class="card mt-4" style="text-align:center; padding:2rem 1rem;">
          <div style="font-size:3rem; margin-bottom:0.5rem">🏆</div>
          <div class="font-bold" style="font-size:1.25rem">${e(w(t.map(e=>e.player)))}</div>
          <div class="text-muted text-sm mt-4">Final score: ${e(t[0]?.total??0)}</div>
          ${n}
          <button class="btn btn-secondary btn-full mt-4" id="back-to-night-btn">Back to Dashboard</button>
        </div>
      `}else{if(n===`phase10`){let t=this.players.map(t=>{let n=this.getPlayerCurrentPhase(t);return n>this.totalPhases()?`
              <div class="phase10-player-row" data-player-id="${e(t.id)}" style="opacity:0.6">
                <div class="flex items-center gap-2">
                  <span class="player-dot" style="background:${l(t.color)}"></span>
                  <span class="font-semibold">${e(t.displayName)}</span>
                  <span class="phase10-badge phase10-done">All phases done 🏆</span>
                </div>
              </div>
            `:`
            <div class="phase10-player-row" data-player-id="${e(t.id)}">
              <div class="flex items-center gap-2 mb-1">
                <span class="player-dot" style="background:${l(t.color)}"></span>
                <span class="font-semibold">${e(t.displayName)}</span>
                <span class="phase10-badge">${e(this.phaseLabel(n))}</span>
              </div>
              <div class="flex items-center gap-3 flex-wrap">
                <div style="display:flex; flex-direction:column; align-items:center; gap:2px">
                  <span class="text-xs text-muted">Penalty pts</span>
                  <input class="score-input" type="number" id="score-input-${e(t.id)}" data-player-id="${e(t.id)}"
                    placeholder="0" min="0" step="5" style="max-width:80px; text-align:center"
                    aria-label="${e(t.displayName)} penalty points" />
                </div>
                <label class="flex items-center gap-2" style="cursor:pointer; padding: 4px 0">
                  <input type="checkbox" id="completed-${e(t.id)}" style="width:18px; height:18px">
                  <span class="text-sm">Completed ${e(this.phaseLabel(n))}</span>
                </label>
              </div>
            </div>
          `}).join(``);s=`
          <div class="card mt-4">
            <div class="card-header">
              <div class="card-title">${e(this.roundLabel(this.currentRound))}</div>
              <span class="round-badge">Phase 10</span>
            </div>
            <div id="player-rows-container">${t}</div>
            ${o}
            <div class="btn-group mt-3">
              <button class="btn btn-primary flex-1" id="add-round-btn" aria-label="Save round">
                ✓ Save Round
              </button>
              <button class="btn btn-secondary" id="undo-btn" ${this.entries.length===0?`disabled`:``} aria-label="Undo last round">
                ↩ Undo
              </button>
            </div>
          </div>
        `}else if(n===`rounds`){let t=this.players.map(t=>`
          <div style="display:flex; flex-direction:column; align-items:center; gap:4px;" data-player-id="${e(t.id)}">
            <div class="flex items-center gap-1">
              <span class="player-dot" style="background:${l(t.color)}"></span>
              <span class="text-xs font-semibold">${e(t.displayName)}</span>
            </div>
            <input
              class="score-input"
              type="number"
              id="score-input-${e(t.id)}"
              data-player-id="${e(t.id)}"
              placeholder="0"
              aria-label="${e(t.displayName)} score"
              step="1"
              style="max-width: 90px;"
            />
          </div>
        `).join(``);s=`
          <div class="card mt-4">
            <div class="card-header">
              <div class="card-title">${e(this.roundLabel(this.currentRound))}</div>
              <span class="round-badge">🎯 ${e(this.roundLabel(this.currentRound))}</span>
            </div>
            <div id="player-rows-container" style="display:flex; flex-wrap:wrap; gap:0.75rem; justify-content:center; margin-bottom:0.5rem;">
              ${t}
            </div>
            ${o}
            <div class="btn-group mt-2">
              <button class="btn btn-primary flex-1" id="add-round-btn" aria-label="Save round scores">
                ✓ Add Round
              </button>
              <button class="btn btn-secondary" id="undo-btn" ${this.entries.length===0?`disabled`:``} aria-label="Undo last round">
                ↩ Undo
              </button>
            </div>
          </div>
        `}else if(n===`finish-order`)s=`
          <div class="card mt-4">
            <div class="card-header">
              <div class="card-title">Final Positions</div>
            </div>
            ${this.players.map(t=>`
          <div class="flex items-center gap-3 mb-2">
            <span class="player-dot player-dot-lg" style="background:${l(t.color)}"></span>
            <span class="font-semibold flex-1">${e(t.displayName)}</span>
            <select class="form-select" style="max-width:120px; min-height:42px"
              id="score-input-${e(t.id)}" data-player-id="${e(t.id)}" aria-label="${e(t.displayName)} position">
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
        `;else{let t=this.players.map(t=>{let n=this.playerScores.find(e=>e.player.id===t.id)?.total??0;return`
            <div class="flex items-center gap-3 mb-2" data-player-id="${e(t.id)}">
              <span class="player-dot player-dot-lg" style="background:${l(t.color)}"></span>
              <span class="font-semibold flex-1">${e(t.displayName)}</span>
              <span class="text-sm text-muted" data-total-for="${e(t.id)}" style="min-width:40px; text-align:right">=${e(n)}</span>
              <input
                class="score-input"
                type="number"
                id="score-input-${e(t.id)}"
                data-player-id="${e(t.id)}"
                placeholder="+0"
                step="1"
                style="max-width: 90px; text-align:center"
                aria-label="${e(t.displayName)} score to add"
              />
            </div>
          `}).join(``);s=`
          <div class="card mt-4">
            <div class="card-header">
              <div class="card-title">${n===`low`?`Add Scores (lower is better)`:`Add Scores`}</div>
              <span class="round-badge">${e(this.roundLabel(this.currentRound))}</span>
            </div>
            <div id="player-rows-container" style="margin-bottom:0.5rem">
              ${t}
            </div>
            ${o}
            <div class="btn-group mt-2">
              <button class="btn btn-primary flex-1" id="add-round-btn" aria-label="Add scores">
                ✓ Add Scores
              </button>
              <button class="btn btn-secondary" id="undo-btn" ${this.entries.length===0?`disabled`:``} aria-label="Undo last round">
                ↩ Undo
              </button>
            </div>
          </div>
        `}s+=t?``:`
        <div class="btn-group mt-4">
          <button class="btn btn-success flex-1" id="finish-match-btn" aria-label="Finish this match">
            🏁 Finish Match
          </button>
        </div>
      `}let c=this.nightMatches.length>1?`<div class="match-switcher" role="navigation" aria-label="Switch match">
          ${this.nightMatches.map((t,n)=>{let r=t.id===this.matchId,i=t.status===`completed`,a=this.nightMatchGames.get(t.gameId)?.name??`Match ${n+1}`,o=r?`match-pill--active`:i?`match-pill--done`:`match-pill--idle`,s=i?`✓ ${a}`:a;return`<button class="match-pill ${o}" data-match-id="${e(t.id)}"
              aria-label="Go to ${e(a)}" aria-current="${r}"
              ${r?`disabled`:``}>${e(s)}</button>`}).join(``)}
        </div>`:``;return`
      <main class="view match-view" aria-label="Active Match: ${e(this.game.name)}">
        <header class="match-topbar">
          <button class="btn btn-icon btn-sm" id="back-btn" aria-label="Go back">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>
          <div class="match-header flex-1">
            <div class="match-game-name">${e(this.game.name)}</div>
            <div class="match-night-name">${e(this.night.title)}</div>
          </div>
          ${t?`<span class="badge badge-success">Done</span>`:`<span class="badge badge-primary">Live</span>`}
          ${t?``:`<button class="btn btn-icon btn-sm" id="score-input-btn" aria-label="Mobile score input" title="Mobile Score Input">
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

        ${c}

        <div class="match-body">
          <div class="match-col-left" id="match-scores">
            ${this.renderScores()}
          </div>

          <div class="match-col-right">
            <div class="alert alert-warning mt-4" id="round-notice" role="status" hidden></div>
            ${s}
          </div>
        </div>
      </main>
    `}renderScores(){let t=this.game?.scoringMode===`phase10`,n=this.match?.status===`completed`,r=this._currentDealerId(),i=this.playerScores.map(n=>{let i=n.rank,a=n.player.id===r;if(t){let t=n.phase,r=t>this.totalPhases(),o=r?0:this.getPhaseAttemptCount(n.player,t),s=o>=2?`<span class="phase-attempt-badge">${o}x</span>`:``;return`
          <div class="score-card ${this.rankClass(i)}" aria-label="${e(n.player.displayName)}: ${r?`done`:e(this.phaseLabel(t))}, ${e(n.total)} pts">
            ${i<3?`<span class="score-rank" aria-hidden="true">${this.rankIcon(i)}</span>`:``}
            ${a?`<span class="dealer-badge dealer-badge--card" title="Current dealer">🃏</span>`:``}
            <div class="player-avatar" style="background:${l(n.player.color)}">
              ${f(n.player.displayName)}
            </div>
            <div class="player-name">${e(n.player.displayName)}</div>
            <div class="score-total" style="font-size:1.1rem">${r?`🏆 Done`:e(this.phaseLabel(t))}${s}</div>
            <div class="text-xs text-muted">${e(n.total)} penalty pts</div>
          </div>
        `}return`
        <div class="score-card ${this.rankClass(i)}" aria-label="${e(n.player.displayName)}: ${e(n.total)} points">
          ${i<3?`<span class="score-rank" aria-hidden="true">${this.rankIcon(i)}</span>`:``}
          ${a?`<span class="dealer-badge dealer-badge--card" title="Current dealer">🃏</span>`:``}
          <div class="player-avatar" style="background:${l(n.player.color)}">
            ${f(n.player.displayName)}
          </div>
          <div class="player-name">${e(n.player.displayName)}</div>
          <div class="score-total" aria-label="${e(n.total)} points">${e(n.total)}</div>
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

            ${n?``:(()=>{let t=r===null?null:this.players.find(e=>e.id===r);return`<div class="current-round-banner" aria-label="Current round">
                <span class="round-banner-label">Now scoring</span>
                ${e(this.roundLabel(this.currentRound))}
                ${t?`<span class="dealer-pill">🃏 ${e(t.displayName)}</span>`:``}
                <span class="round-timer" id="round-timer-display" aria-label="Round elapsed time">⏱ ${C(Date.now()-this._roundStartMs)}</span>
              </div>`})()}

            <section aria-label="Current scores">
              ${this.tableView?this.renderScoreTable():`<div class="score-grid" id="score-grid" style="grid-template-columns:repeat(${Math.min(this.playerScores.length,3)},1fr)">${i}</div>`}
            </section>`}afterRender(){this.bindScores(),m(this.matchId).then(e=>{e&&(this._roundStartMs=e)}),document.querySelectorAll(`.match-pill[data-match-id]`).forEach(e=>{e.addEventListener(`click`,()=>{let n=e.dataset.matchId;n&&t(`match`,{id:n})})}),document.getElementById(`back-to-dashboard`)?.addEventListener(`click`,()=>t(`dashboard`)),document.getElementById(`back-btn`)?.addEventListener(`click`,()=>t(`dashboard`)),document.getElementById(`back-to-night-btn`)?.addEventListener(`click`,()=>t(`dashboard`)),document.getElementById(`score-input-btn`)?.addEventListener(`click`,()=>{let e=window.location.href.replace(/#.*$/,``);window.open(`${e}#/score-input/${this.matchId}`,`_blank`)}),document.getElementById(`round-display-btn`)?.addEventListener(`click`,()=>{let e=window.location.href.replace(/#.*$/,``);window.open(`${e}#/round-display/${this.matchId}`,`_blank`)}),document.getElementById(`scoreboard-btn`)?.addEventListener(`click`,()=>{let e=window.location.href.replace(/#.*$/,``);window.open(`${e}#/scoreboard/${this.matchId}`,`_blank`)}),document.getElementById(`add-round-btn`)?.addEventListener(`click`,()=>{this.run(async e=>await T(e)!==`kept`)}),document.getElementById(`undo-btn`)?.addEventListener(`click`,()=>{this.run(E)}),document.getElementById(`finish-match-btn`)?.addEventListener(`click`,()=>{this.run(async e=>await D(e)!==`kept`)}),document.getElementById(`next-match-btn`)?.addEventListener(`click`,()=>{let e=this.nightMatches.findIndex(e=>e.id===this.matchId),n=this.nightMatches[e+1];n?.id!==void 0&&t(`match`,{id:String(n.id)})}),document.getElementById(`finish-night-btn`)?.addEventListener(`click`,()=>{t(`dashboard`),r(`Game night completed! 🎉`,`success`)}),document.querySelectorAll(`.score-input`).forEach(e=>{e.addEventListener(`keydown`,t=>{if(t.key===`Enter`){t.preventDefault();let n=Array.from(document.querySelectorAll(`.score-input`)),r=n[n.indexOf(e)+1];r?r.focus():document.getElementById(`add-round-btn`)?.click()}})}),document.getElementById(`first-out-select`)?.addEventListener(`change`,e=>{let t=e.target.value,n=document.getElementById(`player-rows-container`);if(!n)return;if(!t){S(this.players,n);return}let r=y(this.players,n,t);r&&document.getElementById(`score-input-${r.id}`)?.focus()})}bindScores(){clearInterval(this._timerInterval);let e=document.getElementById(`round-timer-display`);e&&(this._timerInterval=setInterval(()=>{e.textContent=`⏱ ${C(Date.now()-this._roundStartMs)}`},1e3)),document.getElementById(`toggle-cards`)?.addEventListener(`click`,()=>{this.tableView=!1,this.redrawScores()}),document.getElementById(`toggle-table`)?.addEventListener(`click`,()=>{this.tableView=!0,this.redrawScores()}),document.querySelectorAll(`.score-cell-editable`).forEach(e=>{e.addEventListener(`click`,()=>{let t=parseInt(e.dataset.entryId??``,10),n=parseInt(e.dataset.playerId??``,10),r=parseInt(e.dataset.round??``,10);if(isNaN(t))return;let i=this.entries.find(e=>e.id===t),a=this.players.find(e=>e.id===n);i&&a&&this.showEditModal(t,i.value,a.displayName,this.roundLabel(r))})})}redrawScores(){let e=document.getElementById(`match-scores`);e&&(e.innerHTML=this.renderScores(),this.bindScores())}async refresh(){if(!this.active||this.busy)return;let e={match:this.match,entries:this.entries,round:this.formRound},t=()=>b([this.match,this.game,this.night,this.players,this.entries,this.nightMatches]),n=t();if(await this.load(this.matchId),!this.active||t()===n)return;b(this.entries)!==b(e.entries)&&r(`Scores updated on another screen`,`info`);let i=this.match?.status===e.match?.status&&this.currentRound===e.round;if(this.match?.status!==`active`||!i&&h()){this.reRender();return}this.formRound=e.round,this.redrawScores();for(let e of this.playerScores){let t=document.querySelector(`[data-total-for="${CSS.escape(String(e.player.id))}"]`);t&&(t.textContent=`=${e.total}`)}let a=document.getElementById(`round-notice`);a&&(a.hidden=i,a.textContent=`The scores changed on another screen. What you typed for ${this.roundLabel(this.formRound)} is still here.`)}form(){return!this.match||!this.game?null:{matchId:this.matchId,game:this.game,players:this.players,entries:this.entries,round:this.formRound}}async run(e){let t=this.form();if(!t||this.busy)return;this.busy=!0;let n=[...document.querySelectorAll(`#add-round-btn, #finish-match-btn, #undo-btn`)].filter(e=>!e.disabled);n.forEach(e=>{e.disabled=!0});let r=!1;try{(r=await e(t))&&await this.load(this.matchId)}catch(e){console.error(e)}finally{this.busy=!1,n.forEach(e=>{e.disabled=!1})}r&&this.active&&this.reRender()}showEditModal(t,n,i,a){document.getElementById(`score-edit-modal`)?.remove();let o=document.createElement(`div`);o.id=`score-edit-modal`,o.className=`modal-overlay`,o.innerHTML=`
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="edit-modal-title">
        <div class="modal-message">
          <div id="edit-modal-title" style="font-weight:600; margin-bottom:0.75rem">
            ${e(i)} — ${e(a)}
          </div>
          <input class="form-input" type="number" id="edit-score-input"
            value="${e(n)}" step="1"
            style="text-align:center; font-size:1.25rem; width:100%"
            aria-label="Score value" />
        </div>
        <div class="modal-actions">
          <button class="btn btn-secondary" id="edit-cancel-btn">Cancel</button>
          <button class="btn btn-primary" id="edit-save-btn">Save</button>
        </div>
      </div>
    `,document.body.appendChild(o);let s=o.querySelector(`#edit-score-input`);s.focus(),s.select();let c=()=>o.remove();o.addEventListener(`click`,e=>{e.target===o&&c()}),o.querySelector(`#edit-cancel-btn`)?.addEventListener(`click`,c);let l=async()=>{let e=parseFloat(s.value);if(isNaN(e))r(`Invalid score`,`error`);else{A();try{await O(t,e),c(),r(`Score updated`,`success`),await this.load(this.matchId),this.entries.find(e=>e.id===t)?.roundNumber===this.currentRound-1&&k(this.matchId),this.active&&this.redrawAfterEdit()}catch(e){console.error(`Failed to update score:`,e),r(`Failed to update score`,`error`)}}};o.querySelector(`#edit-save-btn`)?.addEventListener(`click`,l),s.addEventListener(`keydown`,e=>{e.key===`Enter`&&(e.preventDefault(),l()),e.key===`Escape`&&c()})}teardown(){this.active=!1,clearInterval(this._timerInterval)}redrawAfterEdit(){this.match?.status===`active`&&!h()?this.redrawScores():this.reRender()}reRender(){let e=document.getElementById(`view-container`);e&&(e.innerHTML=this.render(),this.afterRender())}};export{j as ActiveMatch};