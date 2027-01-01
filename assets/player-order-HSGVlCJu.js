import{At as e,Ct as t}from"./index-DC0LPIhN.js";var n=96,r=12,i=`
  <span class="drag-handle" aria-hidden="true" title="Drag to reorder">
    <svg width="16" height="20" viewBox="0 0 16 20" fill="currentColor">
      <circle cx="5" cy="4" r="1.75"/><circle cx="11" cy="4" r="1.75"/>
      <circle cx="5" cy="10" r="1.75"/><circle cx="11" cy="10" r="1.75"/>
      <circle cx="5" cy="16" r="1.75"/><circle cx="11" cy="16" r="1.75"/>
    </svg>
  </span>`,a=class{listEl;players;playerIds;firstDealerIndex=0;constructor(e,t,n){this.listEl=e,this.players=t,this.playerIds=[...n],this.refresh()}refresh(){this.listEl.innerHTML=this.render(),this.bind(`.configure-dealer-btn`,e=>{this.firstDealerIndex=e,this.refresh()}),this.bind(`.move-up-btn`,e=>this.move(e,e-1)),this.bind(`.move-down-btn`,e=>this.move(e,e+1)),function(e,t){let i=[...e.children];i.forEach((a,o)=>{let s=a.querySelector(`.drag-handle`);s?.addEventListener(`pointerdown`,a=>{a.button!==0||i.length<2||e.classList.contains(`reordering`)||(a.preventDefault(),function(e,t,i,a,o,s){let c=i[a],l=i[1].offsetTop-i[0].offsetTop,u=-a*l,d=(i.length-1-a)*l,f=function(e){for(let t=e.parentElement;t&&t!==document.body;t=t.parentElement)if(/auto|scroll/.test(getComputedStyle(t).overflowY)&&t.scrollHeight>t.clientHeight+1)return t;return document.scrollingElement??document.documentElement}(t),p=f.scrollTop,m=new AbortController,h=e.clientY,g=0,_=a,v=0,y=()=>{let t=h-e.clientY+f.scrollTop-p;g=Math.min(d,Math.max(u,t)),_=a+Math.round(g/l),i.forEach((e,t)=>{let n=t>a&&t<=_?-l:t<a&&t>=_?l:0;e.style.transform=t===a?`translateY(${g}px)`:n?`translateY(${n}px)`:``})},b=e=>{cancelAnimationFrame(v),m.abort(),t.classList.remove(`reordering`),c.classList.remove(`dragging`),i.forEach(e=>{e.style.transform=``}),e&&_!==a&&c.isConnected&&s(a,_)},x=()=>{if(!c.isConnected)return b(!1);let t=f===document.scrollingElement,i=f.getBoundingClientRect(),a=(t?0:i.top)+n,o=(t?window.innerHeight:i.bottom)-n,s=h-e.clientY,l=s<0&&g>u?Math.min(0,h-a):s>0&&g<d?Math.max(0,h-o):0;if(l){let e=Math.sign(l)*Math.min(r,Math.ceil(Math.abs(l)/6));f.scrollBy({top:e,behavior:`instant`}),y()}v=requestAnimationFrame(x)},S=(t,n)=>o.addEventListener(t,t=>{t.pointerId===e.pointerId&&n(t)},{signal:m.signal});S(`pointermove`,e=>{h=e.clientY,y()}),S(`pointerup`,e=>{h=e.clientY,y(),b(!0)}),S(`pointercancel`,()=>b(!1)),S(`lostpointercapture`,()=>b(!1)),o.setPointerCapture(e.pointerId),t.classList.add(`reordering`),c.classList.add(`dragging`),v=requestAnimationFrame(x)}(a,e,i,o,s,t))})})}(this.listEl,(e,t)=>this.move(e,t))}bind(e,t){this.listEl.querySelectorAll(e).forEach(e=>{e.addEventListener(`click`,()=>t(parseInt(e.dataset.index??`0`,10)))})}move(e,t){let n=this.playerIds;if(t<0||t>=n.length)return;let r=n[this.firstDealerIndex];n.splice(t,0,...n.splice(e,1)),this.firstDealerIndex=n.indexOf(r),this.refresh()}render(){return this.playerIds.map((n,r)=>{let a=this.players.find(e=>e.id===n);if(!a)return``;let o=r===this.firstDealerIndex,s=r===0,c=r===this.playerIds.length-1;return`
        <div class="configure-player-row">
          ${this.playerIds.length>1?i:``}
          <div class="configure-player-info">
            <span class="player-dot" style="background:${e(a.color)}; flex-shrink:0"></span>
            <span class="configure-player-name">${t(a.displayName)}</span>
          </div>
          <div class="configure-player-actions">
            <button type="button" class="btn btn-icon btn-sm configure-dealer-btn ${o?`dealer-selected`:``}"
              data-index="${r}" aria-label="Set as first dealer" title="First dealer" aria-pressed="${o}">
              🃏
            </button>
            <button type="button" class="btn btn-icon btn-sm move-up-btn" data-index="${r}"
              ${s?`disabled`:``} aria-label="Move up">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="18 15 12 9 6 15"/></svg>
            </button>
            <button type="button" class="btn btn-icon btn-sm move-down-btn" data-index="${r}"
              ${c?`disabled`:``} aria-label="Move down">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
          </div>
        </div>
      `}).join(``)}};export{a as t};