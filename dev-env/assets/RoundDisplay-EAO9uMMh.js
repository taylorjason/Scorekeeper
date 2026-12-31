import{Ct as e,D as t,G as n,N as r,R as s,Y as a,dt as o,i}from"./index-C8Kj9Ap7.js";var c=class{matchId=0;match=null;game=null;maxRound=0;lastUpdated=new Date;_pollInterval=null;_refresh=()=>{this._fetchData().then(()=>this._patch()).catch(()=>{})};async load(e){this.matchId=e,await this._fetchData()}async _fetchData(){if(this.match=await n(this.matchId)??null,!this.match)return;let[e,t]=await Promise.all([r.games.get(this.match.gameId),a(this.matchId)]);this.game=e??s(this.match.gameId),this.maxRound=t.length>0?Math.max(...t.map(e=>e.roundNumber)):0,this.lastUpdated=new Date}_headline(){return this.match?this.match.status===`completed`?`Game Over`:this.game?.scoringMode===`phase10`&&this.maxRound>0?`${this.maxRound} Hand${this.maxRound===1?``:`s`} Played`:o(this.game,this.maxRound+1):`Match deleted`}render(){return!this.match||!this.game?`
        <div class="rd-screen">
          <div class="rd-inner">
            <p class="rd-error">Match not found</p>
            <button class="btn btn-primary" id="rd-close">Back to Dashboard</button>
          </div>
        </div>`:`
      <div class="rd-screen">
        <button class="rd-close" id="rd-close" aria-label="Close">✕</button>
        <div class="rd-inner">
          <div class="rd-game-name">${e(this.game.name)}</div>
          <div class="rd-headline" id="rd-headline">${e(this._headline())}</div>
          <div class="rd-updated" id="rd-updated">Updated ${this.lastUpdated.toLocaleTimeString()}</div>
        </div>
      </div>`}afterRender(){document.getElementById(`rd-close`)?.addEventListener(`click`,()=>{window.history.length>1?window.history.back():t(`dashboard`)}),this._fit(),document.fonts?.ready.then(this._fit),window.addEventListener(`resize`,this._fit),this._pollInterval=setInterval(this._refresh,5e3),window.addEventListener(`scorekeeper:datachanged`,this._refresh),window.addEventListener(i,this._refresh)}_fit=()=>{let e=document.getElementById(`rd-headline`);if(!e)return;let t=window.innerHeight*.6,[n,r]=[24,560];for(;r-n>2;){let s=(n+r)/2;e.style.fontSize=`${s}px`,e.scrollWidth<=e.clientWidth&&e.offsetHeight<=t?n=s:r=s}e.style.fontSize=`${n}px`};_patch(){let e=document.getElementById(`rd-headline`);e&&e.textContent!==this._headline()&&(e.textContent=this._headline(),this._fit());let t=document.getElementById(`rd-updated`);t&&(t.textContent=`Updated ${this.lastUpdated.toLocaleTimeString()}`)}teardown(){this._pollInterval&&=(clearInterval(this._pollInterval),null),window.removeEventListener(`resize`,this._fit),window.removeEventListener(`scorekeeper:datachanged`,this._refresh),window.removeEventListener(i,this._refresh)}};export{c as RoundDisplay};