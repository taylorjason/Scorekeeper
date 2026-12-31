import{Ct as e,Ot as t}from"./index-DXyHOLs5.js";var n=class{listEl;players;playerIds;firstDealerIndex=0;constructor(e,t,n){this.listEl=e,this.players=t,this.playerIds=[...n],this.refresh()}refresh(){this.listEl.innerHTML=this.render(),this.bind(`.configure-dealer-btn`,e=>{this.firstDealerIndex=e,this.refresh()}),this.bind(`.move-up-btn`,e=>this.move(e,-1)),this.bind(`.move-down-btn`,e=>this.move(e,1))}bind(e,t){this.listEl.querySelectorAll(e).forEach(e=>{e.addEventListener(`click`,()=>t(parseInt(e.dataset.index??`0`,10)))})}move(e,t){let n=this.playerIds,r=e+t;r<0||r>=n.length||([n[e],n[r]]=[n[r],n[e]],this.firstDealerIndex===e?this.firstDealerIndex=r:this.firstDealerIndex===r&&(this.firstDealerIndex=e),this.refresh())}render(){return this.playerIds.map((n,r)=>{let i=this.players.find(e=>e.id===n);if(!i)return``;let a=r===this.firstDealerIndex,o=r===0,s=r===this.playerIds.length-1;return`
        <div class="configure-player-row">
          <div class="configure-player-info">
            <span class="player-dot" style="background:${t(i.color)}; flex-shrink:0"></span>
            <span class="configure-player-name">${e(i.displayName)}</span>
          </div>
          <div class="configure-player-actions">
            <button type="button" class="btn btn-icon btn-sm configure-dealer-btn ${a?`dealer-selected`:``}"
              data-index="${r}" aria-label="Set as first dealer" title="First dealer" aria-pressed="${a}">
              🃏
            </button>
            <button type="button" class="btn btn-icon btn-sm move-up-btn" data-index="${r}"
              ${o?`disabled`:``} aria-label="Move up">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="18 15 12 9 6 15"/></svg>
            </button>
            <button type="button" class="btn btn-icon btn-sm move-down-btn" data-index="${r}"
              ${s?`disabled`:``} aria-label="Move down">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
          </div>
        </div>
      `}).join(``)}};export{n as t};