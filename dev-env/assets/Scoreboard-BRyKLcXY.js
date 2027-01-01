import{Ct as e,D as t,Dt as n,G as r,H as m,J as a,N as o,Ot as T,R as c,St as S,Y as E,a as y,dt as b,gt as g,i,lt as h,p,st as _,wt as v}from"./index-cFJDuFhI.js";import{d,f,i as x,l,n as C,r as w,s,u}from"./round-comment-C94PbvpZ.js";var D=[`scorekeeper:datachanged`,i,y],O=class{matchId=0;match=null;game=null;night=null;players=[];entries=[];playerScores=[];currentRound=0;lastUpdated=new Date;_view=`cards`;_shownBadge=``;_pollInterval=null;_dataChangedHandler=null;_speaker=new C(null);_unlockSound=()=>{!d()&&x().speakOnScoreboard&&(l(),this._syncSound())};async load(e){this.matchId=e,await this._fetchData(),this._speaker=new C(this.match)}async _fetchData(){if(this.match=await r(this.matchId)??null,!this.match)return;let[e,t,n,T]=await Promise.all([o.games.get(this.match.gameId),m(this.match.gameNightId),a(this.match.playerIds),E(this.matchId)]);this.game=e??c(this.match.gameId),this.night=t??null,this.entries=T,this.players=n,this._computeScores(),this.currentRound=this.entries.length>0?Math.max(...this.entries.map(e=>e.roundNumber)):0,this.lastUpdated=new Date}_computeScores(){this.match&&(this.playerScores=_(this.match,this.game??void 0,this.entries).map(e=>({...e,player:this.players.find(t=>t.id===e.playerId)})))}_roundLabel(e){return b(this.game,e)}_phaseLabel(e){return h(this.game,e)}_totalPhases(){return g(this.game?.roundLabels)}_getPhaseAttemptCount(e,t){return this.entries.filter(n=>{if(n.playerId!==e.id)return!1;try{return JSON.parse(n.note??`{}`).phase===t}catch{return!1}}).length}_currentDealerId(){if(this.match?.firstDealerIndex==null||this.players.length===0)return null;let e=(this.match.firstDealerIndex+this.currentRound)%this.players.length;return this.match.playerIds[e]??null}_currentRoundBannerText(){let e=this.game?.scoringMode===`phase10`,t=this.match?.status===`completed`;if(e)return t?`${this.currentRound} Hand${this.currentRound===1?``:`s`} Played`:`Hand ${this.currentRound+1}`;let n=t?this.currentRound:this.currentRound+1;return this._roundLabel(n)}_renderCards(){let t=this.game?.scoringMode===`phase10`,n=this.game?.scoringMode===`low`,r=this._currentDealerId(),m=new Map;if(!t&&this.currentRound>=2){let e=this.currentRound-1,t=new Map;for(let n of this.players)t.set(n.id,this.entries.filter(t=>t.playerId===n.id&&t.roundNumber<=e).reduce((e,t)=>e+t.value,0));let r=[...t.values()],a=n?Math.min(...r):Math.max(...r),o=this.playerScores[0].total;for(let e of this.playerScores){let r=e.player.id,T=(n?(t.get(r)??0)-a:a-(t.get(r)??0))-(n?e.total-o:o-e.total);T!==0&&m.set(r,T)}}return this.playerScores.map(a=>{let o=a.rank,c=o===0?`sb-rank-1`:o===1?`sb-rank-2`:o===2?`sb-rank-3`:``,S=a.player.id===r,E=o===0?`🥇`:o===1?`🥈`:o===2?`🥉`:String(o+1),y=o<3?`<span class="sb-medal">${E}</span>`:`<span class="sb-rank-num">${E}</span>`,b=o===0&&this.currentRound>0?`<div class="sb-leader-badge">${this.match?.status===`completed`?`WINNER`:`LEADER`}</div>`:`<div class="sb-leader-badge sb-leader-badge--ghost"></div>`,g;if(t){let t=a.phase??1,n=t>this._totalPhases(),r=n?0:this._getPhaseAttemptCount(a.player,t),m=r>=2?`<span class="phase-attempt-badge">${r}x</span>`:``;g=`
          <div class="sb-phase">${n?`🏆 Done`:e(this._phaseLabel(t))}${m}</div>
          <div class="sb-penalty">${e(a.total)} pts</div>
          ${b}`}else{let t=``;if(o>0&&this.playerScores.length>1){let r=n?a.total-this.playerScores[0].total:this.playerScores[0].total-a.total,o=m.get(a.player.id),T=o===void 0?``:` <span class="sb-trend ${o>0?`sb-trend--up`:`sb-trend--down`}">${o>0?`▲`:`▼`} ${Math.abs(o)}</span>`;r>0?t=`<div class="sb-gap">${n?`+`:`−`}${e(r)} behind${T}</div>`:r===0&&(t=`<div class="sb-gap sb-gap--tie">Tied, higher median</div>`)}g=`
          <div class="sb-score-area">
            <div class="sb-score">${e(a.total)}</div>
            ${t}${b}
          </div>`}return`
        <div class="sb-player ${c}" style="--pc:${T(a.player.color)}">
          <div class="sb-rank-area">${y}</div>
          <div class="sb-player-body">
            <div class="sb-name">
              ${e(a.player.displayName)}
              ${S&&this.match?.status!==`completed`?`<span class="sb-dealer-badge">🃏</span>`:``}
            </div>
            ${g}
          </div>
        </div>`}).join(``)}_footerText(){let e=p(),t=this._totalDuration();return`Updated ${this.lastUpdated.toLocaleTimeString()}`+(t>0?` · ${v(t)} total`:``)+(e?` · ⚠️ Not synced: ${e}`:``)}_totalDuration(){return this.match?(this.match.status===`completed`?Math.max(0,...this.entries.map(e=>e.createdAt)):Date.now())-n(this.match):0}_renderTableView(){if(this.players.length===0)return`<p class="sb-error">No players</p>`;let t=this.currentRound>0?Array.from({length:this.currentRound},(e,t)=>t+1):[],n=`<tr>
      <th class="sbt-corner"></th>
      ${this.players.map(t=>`<th class="sbt-player-head" style="--pc:${T(t.color)}">
        <span class="sbt-dot" style="background:${T(t.color)}"></span>
        ${e(t.displayName)}
      </th>`).join(``)}
    </tr>`,r=S(this.match,this.entries);return`<div class="sbt-wrap"><table class="sbt">
      <thead>${n}</thead>
      <tbody>${t.map(t=>{let n=r.get(t),m=n===void 0?``:` <span class="sbt-dur">${v(n)}</span>`,a=this.players.map(n=>{let r=this.entries.find(e=>e.playerId===n.id&&e.roundNumber===t);if(r==null)return`<td class="sbt-cell">—</td>`;let m=!1;if(r.note===`first_out`)m=!0;else if(r.note)try{m=!!JSON.parse(r.note).firstOut}catch{}return`<td class="sbt-cell">${m?`⚡ `:``}${e(r.value)}</td>`}).join(``);return`<tr><td class="sbt-label">${e(this._roundLabel(t))}${m}</td>${a}</tr>`}).join(``)}<tr class="sbt-total-row"><td class="sbt-label sbt-label--total">Total</td>${this.players.map(t=>{let n=this.entries.filter(e=>e.playerId===t.id).reduce((e,t)=>e+t.value,0);return`<td class="sbt-total">${e(n)}</td>`}).join(``)}</tr></tbody>
    </table></div>`}_statusBadge(){return this.match?.status===`completed`?`<span class="sb-badge-final">Final</span>`:`<div class="sb-live"><div class="sb-live-dot"></div><span>Live</span></div>`}render(){if(!this.match||!this.game||!this.night)return`
        <div class="scoreboard">
          <p class="sb-error">Match not found</p>
          <button class="btn btn-primary" id="sb-close" style="margin:0 auto">Back to Dashboard</button>
        </div>`;let t=this.match.status===`completed`,n=this.currentRound>0?`Round ${this.currentRound}${t?` · Final`:``}`:t?`Final`:`No scores yet`,r=this._currentRoundBannerText(),m=this._view===`cards`,a=`
      <button class="sb-view-btn ${m?`sb-view-btn--active`:``}" id="sb-view-cards" aria-label="Card view" title="Card view">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
          <rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
        </svg>
      </button>
      <button class="sb-view-btn ${m?``:`sb-view-btn--active`}" id="sb-view-table" aria-label="Table view" title="Table view">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/>
          <line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="9" x2="9" y2="21"/>
        </svg>
      </button>`;return`
      <div class="scoreboard">
        <div class="sb-header">
          <div class="sb-header-left">
            <div class="sb-game-name">${e(this.game.name)}</div>
            <div class="sb-night-name" id="sb-night-name">${e(this.night.title)} · ${n}</div>
          </div>
          ${r?`<div class="sb-header-center"><div class="sb-round-inline" id="sb-round-banner">${e(r)}</div></div>`:``}
          <div class="sb-header-right">
            ${f()?`<button class="sb-view-btn" id="sb-sound"></button>`:``}
            ${a}
            <span id="sb-status" style="display:contents">${this._statusBadge()}</span>
            <button class="sb-close" id="sb-close" aria-label="Close scoreboard">✕</button>
          </div>
        </div>

        <button class="sb-sound-prompt" id="sb-sound-prompt" hidden>🔊 Click to hear the round comments</button>

        <div class="sb-comment" id="sb-comment" aria-live="polite">${e(w(this.match,this.entries))}</div>

        <div class="sb-players" id="sb-players">
          ${m?this._renderCards():this._renderTableView()}
        </div>

        <div class="sb-footer" id="sb-footer">
          ${e(this._footerText())}
        </div>
      </div>`}afterRender(){document.getElementById(`sb-close`)?.addEventListener(`click`,()=>{window.history.length>1?window.history.back():t(`dashboard`)}),document.getElementById(`sb-view-cards`)?.addEventListener(`click`,()=>{this._view!==`cards`&&(this._view=`cards`,this._patch())}),document.getElementById(`sb-view-table`)?.addEventListener(`click`,()=>{this._view!==`table`&&(this._view=`table`,this._patch())}),document.addEventListener(`click`,this._unlockSound),document.addEventListener(`keydown`,this._unlockSound),document.getElementById(`sb-sound-prompt`)?.addEventListener(`click`,()=>this._setSound(!0)),document.getElementById(`sb-sound`)?.addEventListener(`click`,()=>{this._setSound(!x().speakOnScoreboard)}),this._syncSound(),this._pollInterval=setInterval(()=>{this._fetchData().then(()=>this._patch()).catch(()=>{})},5e3),this._dataChangedHandler=()=>{this._fetchData().then(()=>this._patch()).catch(()=>{})};for(let e of D)window.addEventListener(e,this._dataChangedHandler)}_setSound(e){s({...x(),speakOnScoreboard:e}),e?(l(),u(`Sound on.`,x().voiceURI,()=>this._syncSound())):speechSynthesis.cancel(),this._syncSound()}_syncSound(){if(!f())return;let e=x().speakOnScoreboard,t=document.getElementById(`sb-sound`);if(t){let n=e?`Mute round comments`:`Read round comments aloud`;t.textContent=e?`🔊`:`🔇`,t.title=n,t.setAttribute(`aria-label`,n)}let n=document.getElementById(`sb-sound-prompt`);n&&(n.hidden=!e||d()||this.match?.status===`completed`)}_patch(){if(!this._pollInterval)return;if(!this.match){document.getElementById(`view-container`).innerHTML=this.render(),document.getElementById(`sb-close`)?.addEventListener(`click`,()=>t(`dashboard`));return}let e=document.getElementById(`sb-status`),n=this._statusBadge();e&&this._shownBadge!==n&&(e.innerHTML=n),this._shownBadge=n,this._speaker.update(this.match,this.entries,()=>this._syncSound()),this._syncSound();let r=document.getElementById(`sb-players`);if(r){let e=document.querySelector(`.main-content`),t=e?.scrollTop??0,n=r.querySelector(`.sbt-wrap`)?.scrollLeft??0;r.innerHTML=this._view===`cards`?this._renderCards():this._renderTableView(),e&&(e.scrollTop=t);let m=r.querySelector(`.sbt-wrap`);m&&(m.scrollLeft=n)}if(document.getElementById(`sb-view-cards`)?.classList.toggle(`sb-view-btn--active`,this._view===`cards`),document.getElementById(`sb-view-table`)?.classList.toggle(`sb-view-btn--active`,this._view===`table`),this.game&&this.night){let e=this.match?.status===`completed`,t=this.currentRound>0?`Round ${this.currentRound}${e?` · Final`:``}`:e?`Final`:`No scores yet`,n=document.getElementById(`sb-night-name`);n&&(n.textContent=`${this.night.title} · ${t}`)}let m=document.getElementById(`sb-round-banner`);m&&(m.textContent=this._currentRoundBannerText());let a=document.getElementById(`sb-comment`),o=w(this.match,this.entries);a&&a.textContent!==o&&(a.textContent=o);let T=document.getElementById(`sb-footer`);T&&(T.textContent=this._footerText())}teardown(){if(document.removeEventListener(`click`,this._unlockSound),document.removeEventListener(`keydown`,this._unlockSound),this._pollInterval&&=(clearInterval(this._pollInterval),null),this._dataChangedHandler){for(let e of D)window.removeEventListener(e,this._dataChangedHandler);this._dataChangedHandler=null}}};export{O as Scoreboard};