import{At as e,Ct as t,D as s,Et as r,Ot as i,U as a,V as o}from"./index-DaNKU-gx.js";import{n}from"./stats-DcZdx7yy.js";var c=class{gameNights=[];leaderboard=[];activeMatch;active=!0;async load(){let[e,t,s]=await Promise.all([a(),n(),o()]);this.gameNights=e.slice(0,3),this.leaderboard=t.slice(0,5),this.activeMatch=s}formatDate(e){let t=new Date(e+`T00:00:00`),s=new Date(r()+`T00:00:00`),i=Math.round((s.getTime()-t.getTime())/864e5);return i===0?`Today`:i===1?`Yesterday`:i>1&&i<7?`${i} days ago`:t.toLocaleDateString(`en-US`,{month:`short`,day:`numeric`,year:t.getFullYear()===s.getFullYear()?void 0:`numeric`})}rankIcon(e){return e===1?`🥇`:e===2?`🥈`:e===3?`🥉`:`<span class="rank-number">${e}</span>`}render(){let e=new Date().toLocaleDateString(`en-US`,{weekday:`long`,month:`long`,day:`numeric`}),s=``;this.activeMatch&&(s=`
        <button type="button" class="card card-clickable mb-4" id="active-match-banner"
          aria-label="Resume active match" data-match-id="${t(this.activeMatch.id)}">
          <div class="flex items-center gap-3">
            <span style="font-size:1.5rem">🎮</span>
            <div>
              <div class="font-semibold">Active Match in Progress</div>
              <div class="text-sm text-muted">Tap to resume scoring</div>
            </div>
            <span style="margin-left:auto; color:var(--primary-text)">›</span>
          </div>
        </button>
      `);let r=``;r=this.gameNights.length===0?`
        <div class="empty-state" style="padding: 1.5rem 0">
          <div class="empty-state-icon">🎲</div>
          <div class="empty-state-title">No game nights yet</div>
          <p>Start your first game night!</p>
        </div>
      `:this.gameNights.map(e=>`
        <button type="button" class="card card-clickable mb-3 night-card" data-night-id="${t(e.id)}" aria-label="Open ${t(e.title)}">
          <div class="flex items-center gap-3">
            <div>
              <div class="history-date">${t(this.formatDate(e.date))}</div>
              <div class="font-semibold">${t(e.title)}</div>
            </div>
            <span style="margin-left:auto; color:var(--text-muted)">›</span>
          </div>
        </button>
      `).join(``);let a=``;return a=this.leaderboard.length===0?`<div class="text-sm text-muted" style="padding: 0.5rem 0">No stats yet — play some games!</div>`:`
        <table class="leaderboard" aria-label="Player leaderboard">
          <thead>
            <tr>
              <th>#</th>
              <th>Player</th>
              <th>Wins</th>
              <th>Win %</th>
            </tr>
          </thead>
          <tbody>
            ${this.leaderboard.map((e,s)=>`
              <tr>
                <td>${this.rankIcon(s+1)}</td>
                <td>
                  <div class="flex items-center gap-2">
                    <span class="player-dot" style="background:${i(e.player.color)}"></span>
                    ${t(e.player.displayName)}
                  </div>
                </td>
                <td><strong>${t(e.wins)}</strong></td>
                <td>${t(e.winRate)}%</td>
              </tr>
            `).join(``)}
          </tbody>
        </table>
      `,`
      <main class="view" id="dashboard-view" aria-label="Dashboard">
        <header class="page-header">
          <h1 class="page-title">🎲 Scorekeeper</h1>
          <p class="page-subtitle">${e}</p>
        </header>

        ${s}

        <section aria-labelledby="recent-nights-heading">
          <div class="flex items-center justify-between mb-3">
            <h2 class="section-title" id="recent-nights-heading">Recent Nights</h2>
            <button class="btn btn-ghost btn-sm" id="view-all-history" aria-label="View all history">View all</button>
          </div>
          ${r}
        </section>

        <section aria-labelledby="leaderboard-heading" class="mt-4">
          <div class="flex items-center justify-between mb-3">
            <h2 class="section-title" id="leaderboard-heading">Leaderboard</h2>
            <button class="btn btn-ghost btn-sm" id="view-stats" aria-label="View full stats">Stats</button>
          </div>
          <div class="card">
            ${a}
          </div>
        </section>
      </main>

      <button class="fab" id="new-night-fab" aria-label="Start new game night" title="New Game Night">+</button>
    `}afterRender(){document.getElementById(`new-night-fab`)?.addEventListener(`click`,()=>{s(`new-night`)}),document.getElementById(`view-all-history`)?.addEventListener(`click`,()=>{s(`history`)}),document.getElementById(`view-stats`)?.addEventListener(`click`,()=>{s(`stats`)}),document.getElementById(`active-match-banner`)?.addEventListener(`click`,e=>{let t=e.currentTarget.dataset.matchId;t&&s(`match`,{id:t})}),document.querySelectorAll(`.night-card`).forEach(t=>{t.addEventListener(`click`,t=>{let r=t.currentTarget.dataset.nightId;r&&(s(`history`),e.setItem(`highlight-night`,r))})})}async refresh(){let e=this.render();await this.load();let t=document.getElementById(`view-container`);this.active&&t&&this.render()!==e&&(t.innerHTML=this.render(),this.afterRender())}teardown(){this.active=!1}};export{c as Dashboard};