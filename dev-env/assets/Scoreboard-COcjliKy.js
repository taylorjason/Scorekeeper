import{At as e,Ct as t,D as n,G as r,H as i,J as b,N as o,R as E,St as c,Tt as C,Y as D,a,dt as x,gt as _,i as m,kt as h,lt as g,p,st as v,wt as y}from"./index-BzcsMiKL.js";import{d,f,i as S,l,n as w,r as T,s,u}from"./round-comment-BcpH9yoW.js";var O=[`scorekeeper:datachanged`,m,a],k=class{matchId=0;match=null;game=null;night=null;players=[];entries=[];playerScores=[];currentRound=0;lastUpdated=new Date;_view=`cards`;_shownBadge=``;_pollInterval=null;_clockInterval=null;_dataChangedHandler=null;_speaker=new w(null);_unlockSound=()=>{!d()&&S().speakOnScoreboard&&(l(),this._syncSound())};async load(e){this.matchId=e,await this._fetchData(),this._speaker=new w(this.match)}async _fetchData(){if(this.match=await r(this.matchId)??null,!this.match)return;let[e,t,n,c]=await Promise.all([o.games.get(this.match.gameId),i(this.match.gameNightId),b(this.match.playerIds),D(this.matchId)]);this.game=e??E(this.match.gameId),this.night=t??null,this.entries=c,this.players=n,this._computeScores(),this.currentRound=this.entries.length>0?Math.max(...this.entries.map(e=>e.roundNumber)):0,this.lastUpdated=new Date}_computeScores(){this.match&&(this.playerScores=v(this.match,this.game??void 0,this.entries).map(e=>({...e,player:this.players.find(t=>t.id===e.playerId)})))}_roundLabel(e){return x(this.game,e)}_phaseLabel(e){return g(this.game,e)}_totalPhases(){return _(this.game?.roundLabels)}_getPhaseAttemptCount(e,t){return this.entries.filter(n=>{if(n.playerId!==e.id)return!1;try{return JSON.parse(n.note??`{}`).phase===t}catch{return!1}}).length}_currentDealerId(){if(this.match?.firstDealerIndex==null||this.players.length===0)return null;let e=(this.match.firstDealerIndex+this.currentRound)%this.players.length;return this.match.playerIds[e]??null}_currentRoundBannerText(){let e=this.game?.scoringMode===`phase10`,t=this.match?.status===`completed`;if(e)return t?`${this.currentRound} Hand${this.currentRound===1?``:`s`} Played`:`Hand ${this.currentRound+1}`;let n=t?this.currentRound:this.currentRound+1;return this._roundLabel(n)}_renderCards(){let n=this.game?.scoringMode===`phase10`,r=this.game?.scoringMode===`low`,i=this._currentDealerId(),b=new Map;if(!n&&this.currentRound>=2){let e=this.currentRound-1,t=new Map;for(let n of this.players)t.set(n.id,this.entries.filter(t=>t.playerId===n.id&&t.roundNumber<=e).reduce((e,t)=>e+t.value,0));let n=[...t.values()],i=r?Math.min(...n):Math.max(...n),o=this.playerScores[0].total;for(let e of this.playerScores){let n=e.player.id,E=(r?(t.get(n)??0)-i:i-(t.get(n)??0))-(r?e.total-o:o-e.total);E!==0&&b.set(n,E)}}return this.playerScores.map(o=>{let E=o.rank,c=E===0?`sb-rank-1`:E===1?`sb-rank-2`:E===2?`sb-rank-3`:``,C=o.player.id===i,D=E===0?`🥇`:E===1?`🥈`:E===2?`🥉`:String(E+1),a=E<3?`<span class="sb-medal">${D}</span>`:`<span class="sb-rank-num">${D}</span>`,x=E===0&&this.currentRound>0?`<div class="sb-leader-badge">${this.match?.status===`completed`?`WINNER`:`LEADER`}</div>`:`<div class="sb-leader-badge sb-leader-badge--ghost"></div>`,_;if(n){let e=o.phase??1,n=e>this._totalPhases(),r=n?0:this._getPhaseAttemptCount(o.player,e),i=r>=2?`<span class="phase-attempt-badge">${r}x</span>`:``;_=`
          <div class="sb-phase">${n?`🏆 Done`:t(this._phaseLabel(e))}${i}</div>
          <div class="sb-penalty">${t(o.total)} pts</div>
          ${x}`}else{let e=``;if(E>0&&this.playerScores.length>1){let n=r?o.total-this.playerScores[0].total:this.playerScores[0].total-o.total,i=b.get(o.player.id),E=i===void 0?``:` <span class="sb-trend ${i>0?`sb-trend--up`:`sb-trend--down`}">${i>0?`▲`:`▼`} ${Math.abs(i)}</span>`;n>0?e=`<div class="sb-gap">${r?`+`:`−`}${t(n)} behind${E}</div>`:n===0&&(e=`<div class="sb-gap sb-gap--tie">Tied, higher median</div>`)}_=`
          <div class="sb-score-area">
            <div class="sb-score">${t(o.total)}</div>
            ${e}${x}
          </div>`}return`
        <div class="sb-player ${c}" style="--pc:${e(o.player.color)}">
          <div class="sb-rank-area">${a}</div>
          <div class="sb-player-body">
            <div class="sb-name">
              ${t(o.player.displayName)}
              ${C&&this.match?.status!==`completed`?`<span class="sb-dealer-badge">🃏</span>`:``}
            </div>
            ${_}
          </div>
        </div>`}).join(``)}_footerText(){let e=p();return`Updated ${this.lastUpdated.toLocaleTimeString()}`+(e?` · ⚠️ Not synced: ${e}`:``)}_timerTexts(){let{round:e,game:t}=h(this.match,this.entries),n=e=>e===null?`–`:y(e);return{round:n(e),game:n(t)}}_updateTimers(){if(!this.match)return;let e=this._timerTexts();for(let t of[`round`,`game`]){let n=document.getElementById(`sb-${t}-timer`);n&&n.textContent!==e[t]&&(n.textContent=e[t])}}_renderTableView(){if(this.players.length===0)return`<p class="sb-error">No players</p>`;let n=this.currentRound>0?Array.from({length:this.currentRound},(e,t)=>t+1):[],r=`<tr>
      <th class="sbt-corner"></th>
      ${this.players.map(n=>`<th class="sbt-player-head" style="--pc:${e(n.color)}">
        <span class="sbt-dot" style="background:${e(n.color)}"></span>
        ${t(n.displayName)}
      </th>`).join(``)}
    </tr>`,i=c(this.match,this.entries);return`<div class="sbt-wrap"><table class="sbt">
      <thead>${r}</thead>
      <tbody>${n.map(e=>{let n=i.get(e),r=n===void 0?``:` <span class="sbt-dur">${C(n)}</span>`,b=this.players.map(n=>{let r=this.entries.find(t=>t.playerId===n.id&&t.roundNumber===e);if(r==null)return`<td class="sbt-cell">—</td>`;let i=!1;if(r.note===`first_out`)i=!0;else if(r.note)try{i=!!JSON.parse(r.note).firstOut}catch{}return`<td class="sbt-cell">${i?`⚡ `:``}${t(r.value)}</td>`}).join(``);return`<tr><td class="sbt-label">${t(this._roundLabel(e))}${r}</td>${b}</tr>`}).join(``)}<tr class="sbt-total-row"><td class="sbt-label sbt-label--total">Total</td>${this.players.map(e=>{let n=this.entries.filter(t=>t.playerId===e.id).reduce((e,t)=>e+t.value,0);return`<td class="sbt-total">${t(n)}</td>`}).join(``)}</tr></tbody>
    </table></div>`}_statusBadge(){return this.match?.status===`completed`?`<span class="sb-badge-final">Final</span>`:`<div class="sb-live"><div class="sb-live-dot"></div><span>Live</span></div>`}render(){if(!this.match||!this.game||!this.night)return`
        <div class="scoreboard">
          <p class="sb-error">Match not found</p>
          <button class="btn btn-primary" id="sb-close" style="margin:0 auto">Back to Dashboard</button>
        </div>`;let e=this.match.status===`completed`,n=this.currentRound>0?`Round ${this.currentRound}${e?` · Final`:``}`:e?`Final`:`No scores yet`,r=this._currentRoundBannerText(),i=this._timerTexts(),b=(e,t)=>`
      <div class="sb-timer">
        <div class="sb-timer-label" id="sb-${e}-timer-label">${t}</div>
        <div class="sb-timer-value" id="sb-${e}-timer" role="timer" aria-labelledby="sb-${e}-timer-label">${i[e]}</div>
      </div>`,o=this._view===`cards`,E=`
      <button class="sb-view-btn ${o?`sb-view-btn--active`:``}" id="sb-view-cards" aria-label="Card view" title="Card view">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
          <rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
        </svg>
      </button>
      <button class="sb-view-btn ${o?``:`sb-view-btn--active`}" id="sb-view-table" aria-label="Table view" title="Table view">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/>
          <line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="9" x2="9" y2="21"/>
        </svg>
      </button>`;return`
      <div class="scoreboard">
        <div class="sb-header">
          <div class="sb-header-left">
            <div class="sb-game-name">${t(this.game.name)}</div>
            <div class="sb-night-name" id="sb-night-name">${t(this.night.title)} · ${n}</div>
          </div>
          <div class="sb-header-center">
            ${b(`round`,`Round time`)}
            <div class="sb-round-inline" id="sb-round-banner">${t(r)}</div>
            ${b(`game`,`Game time`)}
          </div>
          <div class="sb-header-right">
            ${f()?`<button class="sb-view-btn" id="sb-sound"></button>`:``}
            ${E}
            <span id="sb-status" style="display:contents">${this._statusBadge()}</span>
            <button class="sb-close" id="sb-close" aria-label="Close scoreboard">✕</button>
          </div>
        </div>

        <button class="sb-sound-prompt" id="sb-sound-prompt" hidden>🔊 Click to hear the round comments</button>

        <div class="sb-comment" id="sb-comment" aria-live="polite">${t(T(this.match,this.entries))}</div>

        <div class="sb-players" id="sb-players">
          ${o?this._renderCards():this._renderTableView()}
        </div>

        <div class="sb-footer" id="sb-footer">
          ${t(this._footerText())}
        </div>
      </div>`}afterRender(){document.getElementById(`sb-close`)?.addEventListener(`click`,()=>{window.history.length>1?window.history.back():n(`dashboard`)}),document.getElementById(`sb-view-cards`)?.addEventListener(`click`,()=>{this._view!==`cards`&&(this._view=`cards`,this._patch())}),document.getElementById(`sb-view-table`)?.addEventListener(`click`,()=>{this._view!==`table`&&(this._view=`table`,this._patch())}),document.addEventListener(`click`,this._unlockSound),document.addEventListener(`keydown`,this._unlockSound),document.getElementById(`sb-sound-prompt`)?.addEventListener(`click`,()=>this._setSound(!0)),document.getElementById(`sb-sound`)?.addEventListener(`click`,()=>{this._setSound(!S().speakOnScoreboard)}),this._syncSound(),this._pollInterval=setInterval(()=>{this._fetchData().then(()=>this._patch()).catch(()=>{})},5e3),this._clockInterval=setInterval(()=>this._updateTimers(),1e3),this._dataChangedHandler=()=>{this._fetchData().then(()=>this._patch()).catch(()=>{})};for(let e of O)window.addEventListener(e,this._dataChangedHandler)}_setSound(e){s({...S(),speakOnScoreboard:e}),e?(l(),u(`Sound on.`,S().voiceURI,()=>this._syncSound())):speechSynthesis.cancel(),this._syncSound()}_syncSound(){if(!f())return;let e=S().speakOnScoreboard,t=document.getElementById(`sb-sound`);if(t){let n=e?`Mute round comments`:`Read round comments aloud`;t.textContent=e?`🔊`:`🔇`,t.title=n,t.setAttribute(`aria-label`,n)}let n=document.getElementById(`sb-sound-prompt`);n&&(n.hidden=!e||d()||this.match?.status===`completed`)}_patch(){if(!this._pollInterval)return;if(!this.match){document.getElementById(`view-container`).innerHTML=this.render(),document.getElementById(`sb-close`)?.addEventListener(`click`,()=>n(`dashboard`));return}let e=document.getElementById(`sb-status`),t=this._statusBadge();e&&this._shownBadge!==t&&(e.innerHTML=t),this._shownBadge=t,this._speaker.update(this.match,this.entries,()=>this._syncSound()),this._syncSound();let r=document.getElementById(`sb-players`);if(r){let e=document.querySelector(`.main-content`),t=e?.scrollTop??0,n=r.querySelector(`.sbt-wrap`)?.scrollLeft??0;r.innerHTML=this._view===`cards`?this._renderCards():this._renderTableView(),e&&(e.scrollTop=t);let i=r.querySelector(`.sbt-wrap`);i&&(i.scrollLeft=n)}if(document.getElementById(`sb-view-cards`)?.classList.toggle(`sb-view-btn--active`,this._view===`cards`),document.getElementById(`sb-view-table`)?.classList.toggle(`sb-view-btn--active`,this._view===`table`),this.game&&this.night){let e=this.match?.status===`completed`,t=this.currentRound>0?`Round ${this.currentRound}${e?` · Final`:``}`:e?`Final`:`No scores yet`,n=document.getElementById(`sb-night-name`);n&&(n.textContent=`${this.night.title} · ${t}`)}let i=document.getElementById(`sb-round-banner`);i&&(i.textContent=this._currentRoundBannerText()),this._updateTimers();let b=document.getElementById(`sb-comment`),o=T(this.match,this.entries);b&&b.textContent!==o&&(b.textContent=o);let E=document.getElementById(`sb-footer`);E&&(E.textContent=this._footerText())}teardown(){if(document.removeEventListener(`click`,this._unlockSound),document.removeEventListener(`keydown`,this._unlockSound),this._pollInterval&&=(clearInterval(this._pollInterval),null),this._clockInterval&&=(clearInterval(this._clockInterval),null),this._dataChangedHandler){for(let e of O)window.removeEventListener(e,this._dataChangedHandler);this._dataChangedHandler=null}}};export{k as Scoreboard};