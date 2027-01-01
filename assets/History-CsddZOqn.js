import{$ as e,At as t,Ct as n,D as r,E as i,F as a,I as o,K as s,Mt as c,N as l,Ot as u,R as d,S,St as p,Tt as m,U as h,Y as g,ct as _,dt as v,gt as y,j as b,lt as x,rt as f,st as C,z as w}from"./index-DC0LPIhN.js";import{i as T}from"./query-engine-BwVC4-4C.js";import{t as E}from"./player-order-HSGVlCJu.js";var D=class{nights=[];allPlayers=[];allGames=[];filterPlayerId=null;filterGameId=null;filterDateFrom=``;filterDateTo=``;sortOrder=`desc`;openNights=new Set;active=!0;async load(){let[e,t,n]=await Promise.all([h(),l.players.toArray(),l.games.toArray()]);this.allPlayers=t,this.allGames=n,this.nights=await Promise.all(e.map(async e=>{let r=await s(e.id);return{night:e,matches:await Promise.all(r.map(async e=>{let r=n.find(t=>t.id===e.gameId)??d(e.gameId),i=e.playerIds.map(e=>t.find(t=>t.id===e)??w(e)),a=await g(e.id),o=_(e,r,a);return{match:e,game:r,players:i,entries:a,winners:i.filter(e=>o.includes(e.id)),playerTotals:C(e,r,a).map(({playerId:e,total:t,phase:n})=>({player:i.find(t=>t.id===e),total:t,phase:n}))}}))}}))}formatDate(e){return new Date(e+`T00:00:00`).toLocaleDateString(`en-US`,{weekday:`short`,month:`short`,day:`numeric`,year:`numeric`})}getFilteredNights(){let e=this.nights;if(this.filterPlayerId!==null){let t=this.filterPlayerId;e=e.filter(e=>e.matches.some(e=>e.match.playerIds.includes(t)))}if(this.filterGameId!==null){let t=this.filterGameId;e=e.filter(e=>e.matches.some(e=>e.match.gameId===t))}return this.filterDateFrom&&(e=e.filter(e=>e.night.date>=this.filterDateFrom)),this.filterDateTo&&(e=e.filter(e=>e.night.date<=this.filterDateTo)),this.sortOrder===`asc`&&(e=[...e].reverse()),e}render(){let e=this.getFilteredNights(),r=[`<button class="tab-btn ${this.filterPlayerId===null?`active`:``}" data-player-filter="null">All Players</button>`,...this.allPlayers.map(e=>`<button class="tab-btn ${this.filterPlayerId===e.id?`active`:``}" data-player-filter="${n(e.id)}">
          <span class="player-dot" style="background:${t(e.color)}"></span>
          ${n(e.displayName)}
        </button>`)].join(``),i=this.allGames.map(e=>`<option value="${n(e.id)}" ${this.filterGameId===e.id?`selected`:``}>${n(e.name)}</option>`).join(``),a=[[``,`All`],[`30d`,`30d`],[`3mo`,`3mo`],[`6mo`,`6mo`],[`1yr`,`1yr`]],o=a.find(([e])=>this.filterDateFrom===T(e)&&!this.filterDateTo)?.[0]??null,s=``;return s=e.length===0?`
        <div class="empty-state">
          <div class="empty-state-icon">📅</div>
          <div class="empty-state-title">No game nights found</div>
          <p>${this.nights.length===0?`Start your first game night!`:`No results for current filter.`}</p>
          ${this.nights.length===0?`<button class="btn btn-primary mt-4" id="go-new-night">Start a Night</button>`:``}
        </div>
      `:e.map(e=>this.renderNightItem(e)).join(``),`
      <main class="view" aria-label="History">
        <header class="page-header">
          <h1 class="page-title">History</h1>
          <p class="page-subtitle">${this.nights.length} game night${this.nights.length===1?``:`s`} recorded</p>
        </header>

        <section class="mb-4" aria-label="Filters">
          <div class="section-title mb-2">Filter by Player</div>
          <div class="filter-bar" role="group" aria-label="Player filter">${r}</div>

          <div class="history-filter-row">
            <div class="history-filter-group" style="flex:0 0 auto;min-width:130px;max-width:180px">
              <div class="section-title mb-1">Game</div>
              <select id="game-filter-select" class="form-input" style="min-width:0;width:100%">
                <option value="">All Games</option>
                ${i}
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
                ${a.map(([e,t])=>`<button class="tab-btn ${o===e?`active`:``}" data-date-preset="${e}" style="padding:4px 10px;font-size:0.8rem">${t}</button>`).join(``)}
              </div>
            </div>

            <div style="display:flex;flex-direction:column;justify-content:flex-end;flex-shrink:0">
              <button class="btn btn-secondary btn-sm" id="sort-toggle" style="white-space:nowrap">
                ${this.sortOrder===`desc`?`↓ Newest`:`↑ Oldest`}
              </button>
            </div>
          </div>
        </section>

        <section aria-label="Game nights list" id="nights-list">
          ${s}
        </section>
      </main>
    `}renderNightItem(e){let{night:t,matches:r}=e,i=c.getItem(`highlight-night`),a=String(t.id)===i;a&&(c.removeItem(`highlight-night`),this.openNights.add(t.id));let o=this.openNights.has(t.id),s=r.filter(e=>e.match.status===`completed`),l=e=>Math.max(u(e.match),...e.entries.map(e=>e.createdAt)),d=r.filter(e=>e.match.status===`active`).sort((e,t)=>l(t)-l(e)),S=[`${r.length} match${r.length===1?``:`es`}`,s.length>0?`${s.length} completed`:``,d.length>0?`${d.length} active`:``].filter(Boolean).join(` · `),p=r.map(e=>this.renderMatchDetail(e)).join(``);return`
      <div class="history-item ${a?`highlighted`:``}" id="night-${n(t.id)}" data-night-id="${n(t.id)}">
        <div class="history-header" role="button" aria-expanded="${o}" aria-controls="night-body-${n(t.id)}" tabindex="0" aria-label="Toggle ${n(t.title)}">
          <div>
            <div class="history-date">${n(this.formatDate(t.date))}</div>
            <div class="history-title">${n(t.title)}</div>
            <div class="history-meta">${S}</div>
          </div>
          <svg class="expand-icon" width="20" height="20" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
            style="flex-shrink:0; transition: transform 0.2s; color:var(--text-muted)${o?`; transform:rotate(180deg)`:``}">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </div>
        <div class="history-body ${o?`open`:``}" id="night-body-${n(t.id)}">
          ${t.notes?`<p class="text-sm text-muted" style="padding: 0.5rem 0; font-style:italic">${n(t.notes)}</p>`:``}
          ${p}
          <div style="padding-top:0.75rem; display:flex; justify-content:flex-end; gap:0.5rem; border-top: 1px solid var(--border); margin-top: 0.5rem">
            ${d.length>0?`<button class="btn btn-primary btn-sm resume-btn" data-match-id="${n(d[0].match.id)}">Resume Match</button>`:``}
            <button class="btn btn-secondary btn-sm add-match-btn" data-night-id="${n(t.id)}" aria-label="Add match to ${n(t.title)}">
              + Add Match
            </button>
            <button class="btn btn-danger btn-sm delete-night-btn" data-night-id="${n(t.id)}" aria-label="Delete ${n(t.title)}">
              Delete Night
            </button>
          </div>
        </div>
      </div>
    `}scoreText(e,{total:t,phase:r}){if(r===void 0)return n(t);let i=r>y(e.roundLabels)?`All phases`:x(e,r);return`${n(i)} · ${n(t)} pts`}renderMatchDetail(e){let r=e.match.status===`completed`?`<span class="badge badge-success" style="font-size:0.7rem">Done</span>`:`<span class="badge badge-primary" style="font-size:0.7rem">Active</span>`,i=e.playerTotals.map(r=>`
      <div class="flex items-center gap-2" style="padding: 3px 0">
        ${e.winners.includes(r.player)?`🏆`:``}
        <span class="player-dot" style="background:${t(r.player.color)}"></span>
        <span class="text-sm">${n(r.player.displayName)}</span>
        <span class="text-sm font-semibold" style="margin-left:auto">${this.scoreText(e.game,r)}</span>
      </div>
    `).join(``),a=e.entries.length>0,o=a?Math.max(...e.entries.map(e=>e.roundNumber)):0,s=e.match.status===`completed`;return`
      <div class="match-result">
        <div class="match-result-title">
          ${n(e.game.name)}
          ${r}
          ${e.winners.length>0?`<span class="winner-label">🏆 ${n(e.winners.map(e=>e.displayName).join(` & `))}</span>`:``}
          <span style="margin-left:auto;display:flex;gap:0.35rem;align-items:center">
            ${a?`<button class="btn btn-sm btn-secondary view-scores-btn" data-match-id="${n(e.match.id)}" style="font-size:0.7rem;padding:2px 8px">📊 ${o} round${o===1?``:`s`}</button>`:``}
            ${s?`<button class="btn btn-sm btn-secondary reopen-match-btn" data-match-id="${n(e.match.id)}" style="font-size:0.7rem;padding:2px 8px">↩ Re-open</button>`:``}
            <button class="btn btn-sm btn-secondary delete-match-btn" data-match-id="${n(e.match.id)}" style="font-size:0.7rem;padding:2px 8px" aria-label="Delete this ${n(e.game.name)} match">🗑</button>
          </span>
        </div>
        <div style="padding-left: 0.25rem">
          ${i}
        </div>
      </div>
    `}showScoreTableModal(e){let r=this.nights.flatMap(e=>e.matches).find(t=>t.match.id===e);if(!r)return;let i=r.game.scoringMode===`phase10`,a=[...new Set(r.entries.map(e=>e.roundNumber))].sort((e,t)=>e-t),o=e=>{if(e===`first_out`)return!0;if(e)try{return!!JSON.parse(e).firstOut}catch{}return!1},s=p(r.match,r.entries),c=r.players.map(e=>`<th style="background:${t(e.color)}22; border-bottom:2px solid ${t(e.color)}">
        <div class="flex items-center gap-1 justify-center">
          <span class="player-dot" style="background:${t(e.color)}; flex-shrink:0"></span>
          <span>${n(e.displayName)}</span>
          ${r.winners.includes(e)?` 🏆`:``}
        </div>
      </th>`).join(``),l=r.players.map(e=>{let t=r.playerTotals.find(t=>t.player.id===e.id);return`<td class="score-table-footer">${n(t?.total??0)}</td>`}).join(``),u=new Map(r.players.map(e=>[e.id,0])),d=new Map;for(let e of a){let t=r.entries.filter(t=>t.roundNumber===e);for(let e of r.players){let n=t.find(t=>t.playerId===e.id)?.value??0;u.set(e.id,(u.get(e.id)??0)+n)}d.set(e,new Map(u))}let S=``;for(let e of[...a].reverse()){let t=r.entries.filter(t=>t.roundNumber===e),a=s.get(e),c=a===void 0?``:` <span class="score-table-dur">${m(a)}</span>`,l=r.players.map(e=>{let r=t.find(t=>t.playerId===e.id);if(!r)return`<td class="score-table-score">–</td>`;if(i)try{let e=JSON.parse(r.note??`{}`);return`<td class="score-table-score">${e.phase?`Ph.${n(e.phase)}`:``}${e.completed?` ✓`:``}${e.firstOut?` ⚡`:``}<br><small>${n(r.value)}pts</small></td>`}catch{}return`<td class="score-table-score">${o(r.note)?`⚡ `:``}${n(r.value)}</td>`}).join(``),u=r.players.map(t=>{let r=d.get(e)?.get(t.id)??0;return`<td class="score-table-total">= ${n(r)}</td>`}).join(``);S+=`
        <tr class="score-table-round-row">
          <td class="score-table-label">${n(v(r.game,e))}${c}</td>
          ${l}
        </tr>
        <tr class="score-table-total-row">
          <td class="score-table-label-total">∑</td>
          ${u}
        </tr>`}let h=document.createElement(`div`);h.id=`score-table-modal`,h.className=`modal-host`,h.setAttribute(`role`,`dialog`),h.setAttribute(`aria-modal`,`true`),h.setAttribute(`aria-label`,`Score Table`),h.innerHTML=`
      <div class="modal-backdrop"></div>
      <div class="modal-sheet">
        <div class="modal-header">
          <h2 class="modal-title">${n(r.game.name)}</h2>
          <button class="icon-btn modal-close-btn" aria-label="Close">✕</button>
        </div>
        <div class="score-table-wrapper" style="overflow:auto;flex:1">
          <table class="score-table" aria-label="Scores by round">
            <thead>
              <tr>
                <th class="score-table-corner">Round</th>
                ${c}
              </tr>
              <tr class="score-table-totals-row">
                <td class="score-table-label-total">Total</td>
                ${l}
              </tr>
            </thead>
            <tbody>${S}</tbody>
          </table>
        </div>
      </div>
    `,document.body.appendChild(h),h.querySelectorAll(`.modal-close-btn, .modal-backdrop`).forEach(e=>{e.addEventListener(`click`,()=>h.remove())})}showAddMatchModal(e){let a=document.getElementById(`add-match-modal`);a&&a.remove();let o=this.allGames.filter(e=>!e.archived).map(e=>`<option value="${n(e.id)}">${n(e.name)}</option>`).join(``),s=this.allPlayers.filter(e=>e.active).map(e=>`
      <label class="flex items-center gap-2" style="padding:0.25rem 0; cursor:pointer">
        <input type="checkbox" name="player" value="${n(e.id)}" style="accent-color:${t(e.color)}">
        <span class="player-dot" style="background:${t(e.color)}"></span>
        <span>${n(e.displayName)}</span>
      </label>
    `).join(``),c=document.createElement(`div`);c.id=`add-match-modal`,c.className=`modal-host`,c.setAttribute(`role`,`dialog`),c.setAttribute(`aria-modal`,`true`),c.setAttribute(`aria-label`,`Add Match`),c.innerHTML=`
      <div class="modal-backdrop"></div>
      <div class="modal-sheet">
        <div class="modal-header">
          <h2 class="modal-title">Add Match</h2>
          <button class="icon-btn modal-close-btn" aria-label="Close">✕</button>
        </div>
        <form id="add-match-form" data-night-id="${e}">
          <div class="form-group">
            <label class="form-label" for="add-match-game">Game</label>
            <select id="add-match-game" class="form-input" required>
              <option value="">— select a game —</option>
              ${o}
            </select>
          </div>
          <div class="form-group">
            <div class="form-label">Players</div>
            <div style="max-height:200px;overflow-y:auto;padding:0.25rem 0">
              ${s}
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
    `,document.body.appendChild(c),c.querySelectorAll(`.modal-close-btn, .modal-backdrop`).forEach(e=>{e.addEventListener(`click`,()=>c.remove())});let l=c.querySelector(`#add-match-form`),u=c.querySelector(`#add-match-order`),d=c.querySelector(`#add-match-order-list`),S=c.querySelector(`#add-match-start-btn`),p=null;l.addEventListener(`submit`,e=>{e.preventDefault();let t=Array.from(l.querySelectorAll(`input[name="player"]:checked`)).map(e=>parseInt(e.value,10));t.length===0?i(`Select at least one player`,`error`):(p!==null&&p.playerIds.length===t.length&&t.every(e=>p.playerIds.includes(e))||(p=new E(d,this.allPlayers,t)),l.style.display=`none`,u.style.display=`block`)}),c.querySelector(`#add-match-back-btn`)?.addEventListener(`click`,()=>{u.style.display=`none`,l.style.display=``}),S.addEventListener(`click`,async()=>{let t=parseInt(l.querySelector(`#add-match-game`).value,10);if(t&&p){S.disabled=!0;try{let n=await b({gameNightId:e,gameId:t,playerIds:p.playerIds,status:`active`,firstDealerIndex:p.firstDealerIndex,createdAt:Date.now()});c.remove(),r(`match`,{id:String(n)})}catch(e){console.error(e),i(`Failed to create match`,`error`),S.disabled=!1}}})}afterRender(){document.getElementById(`go-new-night`)?.addEventListener(`click`,()=>{r(`new-night`)}),document.querySelectorAll(`[data-player-filter]`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.playerFilter;this.filterPlayerId=t===`null`?null:parseInt(t??``,10),this.refreshList()})}),document.getElementById(`game-filter-select`)?.addEventListener(`change`,e=>{let t=e.target.value;this.filterGameId=t?parseInt(t,10):null,this.refreshList()}),document.querySelectorAll(`[data-date-preset]`).forEach(e=>{e.addEventListener(`click`,()=>{this.filterDateFrom=T(e.dataset.datePreset??``),this.filterDateTo=``;let t=document.getElementById(`date-to`);t&&(t.value=``),this.refreshList()})}),document.getElementById(`date-from`)?.addEventListener(`change`,e=>{this.filterDateFrom=e.target.value,this.refreshList()}),document.getElementById(`date-to`)?.addEventListener(`change`,e=>{this.filterDateTo=e.target.value,this.refreshList()}),document.getElementById(`sort-toggle`)?.addEventListener(`click`,()=>{this.sortOrder=this.sortOrder===`desc`?`asc`:`desc`,this.refreshList()}),this.bindList(),document.querySelector(`.history-item.highlighted`)?.scrollIntoView({block:`center`})}bindList(){document.querySelectorAll(`.history-header`).forEach(e=>{let t=()=>{let t=e.closest(`.history-item`)?.dataset.nightId,n=document.getElementById(`night-body-${t}`),r=e.querySelector(`.expand-icon`);if(!n)return;let i=n.classList.contains(`open`);n.classList.toggle(`open`,!i),i?this.openNights.delete(Number(t)):this.openNights.add(Number(t)),r&&(r.style.transform=i?``:`rotate(180deg)`),e.setAttribute(`aria-expanded`,String(!i))};e.addEventListener(`click`,t),e.addEventListener(`keydown`,e=>{(e.key===`Enter`||e.key===` `)&&(e.preventDefault(),t())})}),document.querySelectorAll(`.delete-night-btn`).forEach(e=>{e.addEventListener(`click`,async e=>{e.stopPropagation();let t=parseInt(e.currentTarget.dataset.nightId??``,10),n=this.nights.find(e=>e.night.id===t);if(n&&confirm(`Delete "${n.night.title}" and all its matches? This cannot be undone.`))try{await a(t),this.nights=this.nights.filter(e=>e.night.id!==t),this.refreshList(),i(`Game night deleted`,`info`)}catch(e){console.error(e),i(`Failed to delete game night`,`error`)}})}),document.querySelectorAll(`.delete-match-btn`).forEach(e=>{e.addEventListener(`click`,async()=>{let t=Number(e.dataset.matchId),n=this.nights.flatMap(e=>e.matches).find(e=>e.match.id===t);if(n&&confirm(`Delete this ${n.game.name} match and its scores? This cannot be undone.`))try{await o(t),await this.load(),this.active&&this.refreshList(),i(`Match deleted`,`info`)}catch(e){console.error(e),i(`Failed to delete match`,`error`)}})}),document.querySelectorAll(`.add-match-btn`).forEach(e=>{e.addEventListener(`click`,e=>{e.stopPropagation();let t=parseInt(e.currentTarget.dataset.nightId??``,10);this.showAddMatchModal(t)})}),document.querySelectorAll(`.view-scores-btn`).forEach(e=>{e.addEventListener(`click`,e=>{e.stopPropagation();let t=parseInt(e.currentTarget.dataset.matchId??``,10);document.getElementById(`score-table-modal`)?.remove(),this.showScoreTableModal(t)})}),document.querySelectorAll(`.resume-btn`).forEach(e=>{e.addEventListener(`click`,e=>{e.stopPropagation();let t=e.currentTarget.dataset.matchId;t&&r(`match`,{id:t})})}),document.querySelectorAll(`.reopen-match-btn`).forEach(t=>{t.addEventListener(`click`,async t=>{t.stopPropagation();let n=parseInt(t.currentTarget.dataset.matchId??``,10);if(!isNaN(n))try{await e(n),r(`match`,{id:String(n)})}catch(e){console.error(e),i(`Failed to re-open match`,`error`)}})})}async refresh(){if(S())return;let e=()=>f([this.nights,this.allPlayers,this.allGames]),t=e();await this.load();let n=document.getElementById(`view-container`);this.active&&n&&!S()&&e()!==t&&(n.innerHTML=this.render(),this.afterRender())}teardown(){this.active=!1}refreshList(){let e=document.getElementById(`nights-list`);if(!e)return;let t=this.getFilteredNights();t.length===0?e.innerHTML=`
        <div class="empty-state">
          <div class="empty-state-icon">📅</div>
          <div class="empty-state-title">No results</div>
          <p>Try removing a filter.</p>
        </div>
      `:(e.innerHTML=t.map(e=>this.renderNightItem(e)).join(``),this.bindList()),document.querySelectorAll(`[data-player-filter]`).forEach(e=>{let t=e.dataset.playerFilter;e.classList.toggle(`active`,t===`null`?this.filterPlayerId===null:parseInt(t??``,10)===this.filterPlayerId)});let n=document.getElementById(`game-filter-select`);n&&(n.value=this.filterGameId===null?``:String(this.filterGameId));let r=[``,`30d`,`3mo`,`6mo`,`1yr`].find(e=>this.filterDateFrom===T(e)&&!this.filterDateTo)??null;document.querySelectorAll(`[data-date-preset]`).forEach(e=>{e.classList.toggle(`active`,e.dataset.datePreset===r)});let i=document.getElementById(`date-from`);i&&(i.value=this.filterDateFrom);let a=document.getElementById(`date-to`);a&&(a.value=this.filterDateTo);let o=document.getElementById(`sort-toggle`);o&&(o.textContent=this.sortOrder===`desc`?`↓ Newest`:`↑ Oldest`)}};export{D as History};