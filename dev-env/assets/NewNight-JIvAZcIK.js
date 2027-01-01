import{A as e,Ct as t,D as n,E as r,Et as i,Ot as a,W as o,j as s,q as c}from"./index-cFJDuFhI.js";import{t as l}from"./player-order-BmADN0W1.js";var u=class{players=[];games=[];matches=[];pending=null;active=!0;async load(){let[e,t]=await Promise.all([c(),o()]);this.players=e.filter(e=>e.active),this.games=t.filter(e=>!e.archived)}render(){let e=i(),n=this.games.length===0?`<option value="">No games — add in Settings</option>`:this.games.map(e=>`<option value="${t(e.id)}">${t(e.name)}</option>`).join(``),r=this.players.length===0?`<p class="text-sm text-muted">No players — add in Settings</p>`:this.players.map(e=>`
          <label class="checkbox-item" for="player-check-${t(e.id)}">
            <input type="checkbox" id="player-check-${t(e.id)}" value="${t(e.id)}" class="match-player-check" aria-label="${t(e.displayName)}">
            <span class="player-dot" style="background:${a(e.color)}"></span>
            <span>${t(e.displayName)}</span>
          </label>
        `).join(``),o=this.renderMatchList();return`
      <main class="view" aria-label="New Game Night">
        <header class="page-header flex items-center gap-3">
          <button class="btn btn-icon" id="back-btn" aria-label="Go back">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>
          <h1 class="page-title" style="font-size:1.375rem">New Game Night</h1>
        </header>

        <form id="new-night-form" novalidate>
          <section class="settings-section">
            <h2 class="settings-section-title">Night Details</h2>

            <div class="form-group">
              <label class="form-label" for="night-title">Title <span aria-hidden="true">*</span></label>
              <input class="form-input" type="text" id="night-title" name="title"
                placeholder="e.g. Friday Night Games" required maxlength="80"
                aria-required="true" autocomplete="off" />
              <span class="form-error" id="title-error" role="alert" aria-live="polite"></span>
            </div>

            <div class="form-group">
              <label class="form-label" for="night-date">Date</label>
              <input class="form-input" type="date" id="night-date" name="date" value="${e}" />
            </div>

            <div class="form-group">
              <label class="form-label" for="night-notes">Notes (optional)</label>
              <textarea class="form-textarea" id="night-notes" name="notes"
                placeholder="Any notes about tonight..." rows="2" maxlength="300"></textarea>
            </div>
          </section>

          <section class="settings-section">
            <h2 class="settings-section-title">Add Match</h2>

            <div id="match-selector">
              <div class="form-group">
                <label class="form-label" for="match-game">Game</label>
                <select class="form-select" id="match-game" ${this.games.length===0?`disabled`:``}>
                  <option value="">— Select a game —</option>
                  ${n}
                </select>
              </div>

              <div class="form-group">
                <label class="form-label">Players</label>
                <div id="player-checkboxes" role="group" aria-label="Select players">
                  ${r}
                </div>
              </div>

              <button type="button" class="btn btn-secondary btn-full" id="add-match-btn"
                ${this.games.length===0||this.players.length===0?`disabled`:``}>
                + Add Match to List
              </button>
            </div>

            <div id="configure-panel" style="display:none">
              <div class="configure-panel-header">
                <span class="configure-panel-title">Player Order &amp; First Dealer</span>
                <span class="configure-panel-hint">Drag the dots to reorder. Tap 🃏 to set the first dealer.</span>
              </div>
              <div id="configure-player-list"></div>
              <div class="btn-group mt-3">
                <button type="button" class="btn btn-primary flex-1" id="confirm-add-btn">+ Add to List</button>
                <button type="button" class="btn btn-secondary" id="cancel-config-btn">Cancel</button>
              </div>
            </div>
          </section>

          <section class="settings-section">
            <div class="flex items-center justify-between mb-3">
              <h2 class="settings-section-title" style="margin-bottom:0">Matches to Play</h2>
              <span class="badge badge-primary" id="match-count">${this.matches.length}</span>
            </div>
            <div id="match-list">
              ${o}
            </div>
          </section>

          <div style="padding-bottom: 1rem">
            <button type="submit" class="btn btn-primary btn-full" id="start-night-btn"
              ${this.matches.length===0?`disabled`:``}>
              🎮 Start Game Night
            </button>
          </div>
        </form>
      </main>
    `}renderMatchList(){return this.matches.length===0?`<p class="text-sm text-muted" id="no-matches-msg">No matches added yet. Add at least one above.</p>`:this.matches.map((e,n)=>{let r=e.playerNames[e.firstDealerIndex]??``;return`
        <div class="player-list-item" data-match-index="${n}">
          <span style="font-size:1.25rem">🎯</span>
          <div style="flex:1; min-width:0">
            <div class="font-semibold text-sm">${t(e.gameName)}</div>
            <div class="text-xs text-muted">${e.playerNames.map(e=>t(e)).join(` → `)}</div>
            ${r?`<div class="text-xs text-muted">🃏 First dealer: ${t(r)}</div>`:``}
          </div>
          <div class="actions">
            <button type="button" class="btn btn-icon btn-sm remove-match-btn" data-index="${n}" aria-label="Remove match ${n+1}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6l-1 14H6L5 6"></path>
                <path d="M10 11v6M14 11v6"></path>
              </svg>
            </button>
          </div>
        </div>
      `}).join(``)}afterRender(){document.getElementById(`back-btn`)?.addEventListener(`click`,()=>n(`dashboard`)),document.getElementById(`add-match-btn`)?.addEventListener(`click`,()=>{this.handleAddMatch()}),document.getElementById(`new-night-form`)?.addEventListener(`submit`,e=>{e.preventDefault(),this.handleSubmit()}),document.getElementById(`confirm-add-btn`)?.addEventListener(`click`,()=>this.handleConfirmAdd()),document.getElementById(`cancel-config-btn`)?.addEventListener(`click`,()=>this.hideConfigurePanel()),this.bindRemoveButtons()}async refresh(){if(!this.isUntouched())return;let e=this.render();await this.load();let t=document.getElementById(`view-container`);this.active&&t&&this.isUntouched()&&this.render()!==e&&(t.innerHTML=this.render(),this.afterRender())}isUntouched(){let e=document.getElementById(`new-night-form`);return this.matches.length===0&&!this.pending&&!e?.contains(document.activeElement)&&[...document.querySelectorAll(`#night-title, #night-notes, #match-game`)].every(e=>e.value===``)&&!document.querySelector(`.match-player-check:checked`)}teardown(){this.active=!1}bindRemoveButtons(){document.querySelectorAll(`.remove-match-btn`).forEach(e=>{e.addEventListener(`click`,e=>{let t=parseInt(e.currentTarget.dataset.index??`0`,10);this.matches.splice(t,1),this.refreshMatchList()})})}showConfigurePanel(){document.getElementById(`match-selector`).style.display=`none`;let e=document.getElementById(`configure-panel`);e.style.display=`block`}hideConfigurePanel(){this.pending=null,document.getElementById(`configure-panel`).style.display=`none`,document.getElementById(`match-selector`).style.display=`block`}handleAddMatch(){let e=document.getElementById(`match-game`),t=parseInt(e.value,10);if(!t){r(`Please select a game`,`error`);return}let n=document.querySelectorAll(`.match-player-check:checked`),i=Array.from(n).map(e=>parseInt(e.value,10));if(i.length<1){r(`Select at least one player`,`error`);return}let a=this.games.find(e=>e.id===t);if(!a)return;let o=document.getElementById(`configure-player-list`);this.pending={gameId:t,gameName:a.name,order:new l(o,this.players,i)},this.showConfigurePanel()}handleConfirmAdd(){if(!this.pending)return;let e=this.pending.order.playerIds.map(e=>this.players.find(t=>t.id===e)?.displayName??`Player ${e}`);this.matches.push({gameId:this.pending.gameId,gameName:this.pending.gameName,playerIds:[...this.pending.order.playerIds],playerNames:e,firstDealerIndex:this.pending.order.firstDealerIndex});let t=document.getElementById(`match-game`);t&&(t.value=``),document.querySelectorAll(`.match-player-check`).forEach(e=>{e.checked=!1}),r(`Added ${this.pending.gameName} to the list`,`success`),this.hideConfigurePanel(),this.refreshMatchList()}refreshMatchList(){let e=document.getElementById(`match-list`);e&&(e.innerHTML=this.renderMatchList(),this.bindRemoveButtons());let t=document.getElementById(`match-count`);t&&(t.textContent=String(this.matches.length));let n=document.getElementById(`start-night-btn`);n&&(n.disabled=this.matches.length===0)}async handleSubmit(){let t=document.getElementById(`night-title`),a=document.getElementById(`night-date`),o=document.getElementById(`night-notes`),c=document.getElementById(`title-error`),l=t.value.trim();if(!l){t.classList.add(`error`),c&&(c.textContent=`Title is required`),t.focus();return}if(c&&(c.textContent=``),t.classList.remove(`error`),this.matches.length===0){r(`Add at least one match to the night`,`error`);return}let u=document.getElementById(`start-night-btn`);u.disabled=!0,u.textContent=`Creating...`;try{let t=await e({title:l,date:a.value||i(),notes:o.value.trim()||void 0,createdAt:Date.now()}),c=[];for(let e of this.matches){let n=await s({gameNightId:t,gameId:e.gameId,playerIds:e.playerIds,status:`active`,firstDealerIndex:e.firstDealerIndex,createdAt:Date.now()});c.push(n)}r(`Game night created!`,`success`),this.active&&n(`match`,{id:String(c[0])})}catch(e){console.error(`Failed to create game night:`,e),r(`Failed to create game night`,`error`),u.disabled=!1,u.textContent=`🎮 Start Game Night`}}};export{u as NewNight};