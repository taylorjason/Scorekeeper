import{Ct as e,D as t,G as n,J as b,N as v,Ot as a,R as o,Y as s,Z as c,_t as l,dt as u,gt as d,ht as f,lt as p,pt as m,rt as h,st as g,vt as _}from"./index-YfrT2B68.js";import{i,n as y,r,t as x}from"./round-form-CBLVXiJ-.js";var S=class{matchId=0;match=null;game=null;players=[];entries=[];currentRound=1;busy=!1;active=!0;async load(e){if(this.matchId=e,this.match=await n(e)??null,!this.match)return;let[t,a,c]=await Promise.all([v.games.get(this.match.gameId),b(this.match.playerIds),s(e)]);this.game=t??o(this.match.gameId),this.entries=c,this.players=a,this.currentRound=c.length>0?Math.max(...c.map(e=>e.roundNumber))+1:1}roundLabel(e){return u(this.game,e)}currentPhase(e){return f(this.entries,e.id,d(this.game?.roundLabels))}render(){if(!this.match||!this.game)return`
        <div class="si-screen" style="align-items:center;justify-content:center;gap:1rem">
          <p style="font-size:1.25rem;color:var(--danger)">Match not found</p>
          <button class="btn btn-primary" id="si-close">Back to Dashboard</button>
        </div>`;if(this.match.status===`completed`){let t=g(this.match,this.game,this.entries).filter(e=>e.rank===0).map(e=>this.players.find(t=>t.id===e.playerId));return`
        <div class="si-screen">
          <div class="si-header">
            <button class="si-close" id="si-close" aria-label="Close">✕</button>
            <div>
              <div class="si-game-name">${e(this.game.name)}</div>
              <div class="si-round">Match complete</div>
            </div>
          </div>
          <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;padding:1rem;text-align:center">
            <div style="font-size:5rem">🏆</div>
            <div class="si-game-name" style="white-space:normal">${e(i(t))}</div>
          </div>
        </div>`}let t=this.game.scoringMode,n=t===`phase10`,b=t===`finish-order`,v=this.players.map(t=>{if(n){let n=this.currentPhase(t);return n>d(this.game?.roundLabels)?`
          <div class="si-player" data-player-id="${e(t.id)}" style="opacity:0.45">
            <div class="si-player-bar" style="background:${a(t.color)}"></div>
            <div class="si-player-info">
              <div class="si-player-name">${e(t.displayName)}</div>
              <div class="si-player-sub">All phases done 🏆</div>
            </div>
          </div>`:`
          <div class="si-player" data-player-id="${e(t.id)}">
            <div class="si-player-bar" style="background:${a(t.color)}"></div>
            <div class="si-player-info">
              <div class="si-player-name">${e(t.displayName)}</div>
              <div class="si-player-sub">${e(p(this.game,n))}</div>
            </div>
            <div class="si-player-controls">
              <input class="si-score-input" type="number" id="score-input-${e(t.id)}"
                placeholder="0" min="0" step="5" inputmode="numeric"
                aria-label="${e(t.displayName)} penalty points" />
              <label class="si-checkbox-label">
                <input type="checkbox" id="completed-${e(t.id)}" style="width:22px;height:22px;accent-color:${a(t.color)}">
                <span>✓ Done</span>
              </label>
            </div>
          </div>`}return b?`
          <div class="si-player" data-player-id="${e(t.id)}">
            <div class="si-player-bar" style="background:${a(t.color)}"></div>
            <div class="si-player-info">
              <div class="si-player-name">${e(t.displayName)}</div>
            </div>
            <select class="si-order-select" id="score-input-${e(t.id)}" aria-label="${e(t.displayName)} position">
              <option value="">Place</option>
              ${this.players.map((e,t)=>`<option value="${t+1}">${t+1}${[`st`,`nd`,`rd`][t]??`th`}</option>`).join(``)}
            </select>
          </div>`:`
        <div class="si-player" data-player-id="${e(t.id)}">
          <div class="si-player-bar" style="background:${a(t.color)}"></div>
          <div class="si-player-info">
            <div class="si-player-name">${e(t.displayName)}</div>
          </div>
          <button type="button" class="si-sign" data-sign-for="${e(t.id)}" aria-pressed="false"
            aria-label="Make ${e(t.displayName)}'s score negative">±</button>
          <input class="si-score-input" type="number" id="score-input-${e(t.id)}"
            placeholder="0" step="1" inputmode="numeric"
            aria-label="${e(t.displayName)} score" />
        </div>`}).join(``),o=b?``:`
      <div class="si-first-out">
        <div class="si-first-out-label">⚡ Who went out first?</div>
        <select class="si-first-out-select" id="first-out-select">
          <option value="">— none / unknown —</option>
          ${this.players.map(t=>`<option value="${e(t.id)}">${e(t.displayName)}</option>`).join(``)}
        </select>
      </div>`;return`
      <div class="si-screen">
        <div class="si-header">
          <button class="si-close" id="si-close" aria-label="Close">✕</button>
          <div style="flex:1;min-width:0">
            <div class="si-game-name">${e(this.game.name)}</div>
            <div class="si-round">${e(this.roundLabel(this.currentRound))}</div>
          </div>
        </div>

        <div class="si-players" id="player-rows-container">
          ${v}
        </div>

        ${o}

        <div class="alert alert-warning" id="round-notice" role="status" style="margin:0.5rem 1rem" hidden></div>

        <div class="si-footer">
          <button class="btn btn-primary si-save-btn" id="si-save">
            ✓ Save ${e(this.roundLabel(this.currentRound))}
          </button>
          <button class="btn btn-secondary si-undo-btn" id="si-undo" ${this.entries.length===0?`disabled`:``}>
            ↩ Undo Last Round
          </button>
          <button class="btn btn-secondary si-undo-btn" id="si-finish">🏁 Finish Match</button>
        </div>
      </div>`}afterRender(){c(this.matchId),document.getElementById(`si-close`)?.addEventListener(`click`,()=>{window.history.length>1?window.history.back():t(`dashboard`)}),document.getElementById(`si-save`)?.addEventListener(`click`,()=>{this.run(async e=>await y(e)!==`kept`)}),document.getElementById(`si-undo`)?.addEventListener(`click`,()=>void this.run(r)),document.getElementById(`si-finish`)?.addEventListener(`click`,()=>{this.run(async e=>await x(e)!==`kept`)}),document.querySelectorAll(`.si-sign`).forEach(e=>{let t=document.getElementById(`score-input-${e.dataset.signFor}`),n=n=>{e.setAttribute(`aria-pressed`,String(n)),t.value===``&&(t.placeholder=n?`−`:`0`)};e.addEventListener(`click`,()=>{let b=e.getAttribute(`aria-pressed`)!==`true`;Number(t.value)&&(t.value=String(-Number(t.value))),n(b),t.focus()}),t.addEventListener(`input`,()=>{e.getAttribute(`aria-pressed`)===`true`&&Number(t.value)>0?t.value=`-${t.value}`:t.value!==``&&n(Number(t.value)<0)})}),document.getElementById(`first-out-select`)?.addEventListener(`change`,e=>{let t=e.target.value,n=document.getElementById(`player-rows-container`);if(!n)return;if(!t){_(this.players,n);return}let b=m(this.players,n,t);b&&document.getElementById(`score-input-${b.id}`)?.focus()});let e=Array.from(document.querySelectorAll(`.si-score-input`));e.forEach(e=>{e.addEventListener(`keydown`,t=>{if(t.key===`Enter`){t.preventDefault();let n=Array.from(document.querySelectorAll(`.si-score-input`)),b=n[n.indexOf(e)+1];b?b.focus():document.getElementById(`si-save`)?.click()}})}),e[0]?.focus()}async run(e){if(!this.match||!this.game||this.busy)return;this.busy=!0;let t=[...document.querySelectorAll(`#si-save, #si-undo, #si-finish`)].filter(e=>!e.disabled);t.forEach(e=>{e.disabled=!0});let n=!1;try{(n=await e({matchId:this.matchId,game:this.game,players:this.players,entries:this.entries,round:this.currentRound}))&&await this.load(this.matchId)}catch(e){console.error(e)}finally{this.busy=!1,t.forEach(e=>{e.disabled=!1})}n&&this.active&&this.reRender()}async refresh(){if(!this.active||this.busy)return;let e=()=>h([this.match?.status,this.game,this.players,this.entries]),[t,n]=[e(),this.currentRound];if(await this.load(this.matchId),!this.active||e()===t)return;if(this.match?.status!==`active`||l()){this.reRender();return}let b=document.getElementById(`round-notice`);b&&(b.hidden=!1,b.textContent=`The scores changed on another screen. What you typed for ${this.roundLabel(n)} is still here.`),this.currentRound=n}teardown(){this.active=!1}reRender(){let e=document.getElementById(`view-container`);e&&(e.innerHTML=this.render(),this.afterRender())}};export{S as ScoreInput};