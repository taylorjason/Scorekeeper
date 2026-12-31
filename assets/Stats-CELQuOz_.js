import{Ct as e,E as t,N as n,Ot as r,v as i,wt as f}from"./index-CmEaC7v0.js";import{n as m,r as g,t as u}from"./stats-DUSpCXI4.js";import{a,c,i as d,l,n as p,o,r as h,s}from"./query-engine-1JqoEc0-.js";import{a as _,i as v,n as y,o as b,r as x,t as S}from"./custom-stats-CsXPKUru.js";var C=[{id:`first-out`,label:`⚡ First-Out Leaders`,query:{metric:`count`,field:`isFirstOut`,groupBy:`player`,conditions:[]}},{id:`fastest`,label:`⏱ Fastest Rounds`,query:{metric:`min`,field:`roundDuration`,groupBy:`game`,conditions:[]}},{id:`avg-score`,label:`📊 Avg Round Score`,query:{metric:`avg`,field:`value`,groupBy:`player`,conditions:[]}},{id:`wins`,label:`🏆 Win Leaders`,query:{metric:`count`,field:`isWin`,groupBy:`player`,conditions:[]}},{id:`monthly`,label:`📅 Last 3 Months`,query:{metric:`count`,field:`isWin`,groupBy:`month`,conditions:[{id:`qi-date`,fieldKey:`nightDate`,operator:`gte`,value:d(`3mo`)}]}}],w=class{players=[];games=[];selectedPlayerId=null;leaderboard=[];playerStats=null;activeMainTab=`overview`;factTable=[];currentQuery={...C[0].query,conditions:[]};queryResults=null;fieldConfig=s();activeFieldDefs=[];active=!0;_winsChart=null;_trendChart=null;_explorerChart=null;customStats=[];customApiKey=``;_evaluatedStats=new Map;_customGenerating=!1;async load(){let[e,t,r,i]=await Promise.all([n.players.toArray(),n.games.toArray(),m(),h()]);this.players=e.filter(e=>e.active),this.games=t,this.leaderboard=r,this.factTable=i,this.fieldConfig=s(),this.activeFieldDefs=o(this.fieldConfig),this.selectedPlayerId===null&&this.players.length>0&&(this.selectedPlayerId=this.players[0].id),this.selectedPlayerId!==null&&(this.playerStats=await g(this.selectedPlayerId)),this.customStats=v(),this.customApiKey=x(),this._evaluatedStats.clear()}render(){let e=this._renderOverview();return`
      <main class="view" aria-label="Statistics">
        <header class="page-header">
          <h1 class="page-title">Statistics</h1>
        </header>

        <div class="stats-main-tabs" role="tablist" aria-label="Stats sections">
          <button class="stats-main-tab-btn ${this.activeMainTab===`overview`?`active`:``}"
            id="stats-tab-overview" role="tab" aria-selected="${this.activeMainTab===`overview`}"
            aria-controls="stats-panel-overview">Overview</button>
          <button class="stats-main-tab-btn ${this.activeMainTab===`explorer`?`active`:``}"
            id="stats-tab-explorer" role="tab" aria-selected="${this.activeMainTab===`explorer`}"
            aria-controls="stats-panel-explorer">Explorer</button>
          <button class="stats-main-tab-btn ${this.activeMainTab===`custom`?`active`:``}"
            id="stats-tab-custom" role="tab" aria-selected="${this.activeMainTab===`custom`}"
            aria-controls="stats-panel-custom">✨ Custom</button>
        </div>

        <div id="stats-panel-overview" role="tabpanel" aria-labelledby="stats-tab-overview"
          ${this.activeMainTab===`overview`?``:`hidden`}>
          ${e}
        </div>

        <div id="stats-panel-explorer" role="tabpanel" aria-labelledby="stats-tab-explorer"
          ${this.activeMainTab===`explorer`?``:`hidden`}>
          ${this.activeMainTab===`explorer`?this._renderExplorerTab():``}
        </div>

        <div id="stats-panel-custom" role="tabpanel" aria-labelledby="stats-tab-custom"
          ${this.activeMainTab===`custom`?``:`hidden`}>
          ${this.activeMainTab===`custom`?this._renderCustomTab():``}
        </div>
      </main>
    `}_renderOverview(){let t=this.players.map(t=>`
      <button class="tab-btn ${this.selectedPlayerId===t.id?`active`:``}"
        data-player-id="${e(t.id)}" aria-selected="${this.selectedPlayerId===t.id}"
        aria-label="${e(t.displayName)}">
        <span class="player-dot" style="background:${r(t.color)}"></span>
        ${e(t.displayName)}
      </button>
    `).join(``),n=this.playerStats,i=``;if(n&&this.selectedPlayerId!==null){let t=this.players.find(e=>e.id===this.selectedPlayerId);i=`
        <section class="card mb-4" aria-labelledby="player-stats-heading">
          <div class="card-header">
            <h2 class="card-title" id="player-stats-heading">
              ${t?`<span class="player-dot" style="background:${r(t.color)}; margin-right:6px"></span>`:``}
              ${t?e(t.displayName):`Player`} Stats
            </h2>
          </div>
          <div class="stat-grid">
            <div class="stat-card">
              <div class="stat-value" style="color:var(--success)">${e(n.wins)}</div>
              <div class="stat-label">Wins</div>
            </div>
            <div class="stat-card">
              <div class="stat-value" style="color:var(--danger)">${e(n.losses)}</div>
              <div class="stat-label">Losses</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${e(n.winRate)}%</div>
              <div class="stat-label">Win Rate</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${e(n.avgScore)}</div>
              <div class="stat-label">Avg Score</div>
            </div>
          </div>
          <div class="text-sm text-muted" style="margin-top:0.25rem">${e(n.gamesPlayed)} matches played</div>
        </section>

        ${n.gameBreakdown.length>0?`
          <section class="card mb-4" aria-labelledby="wins-chart-heading">
            <h2 class="card-title mb-3" id="wins-chart-heading">Wins by Game</h2>
            <div class="chart-container">
              <canvas id="wins-bar-chart" aria-label="Bar chart of wins by game" role="img"></canvas>
            </div>
          </section>
        `:``}

        ${n.scoreTrend.length>1?`
          <section class="card mb-4" aria-labelledby="trend-chart-heading">
            <h2 class="card-title mb-3" id="trend-chart-heading">Score Trend (Last 10)</h2>
            <div class="chart-container">
              <canvas id="score-line-chart" aria-label="Line chart of score trend" role="img"></canvas>
            </div>
          </section>
        `:``}

        ${n.gameBreakdown.length>0?`
          <section class="card mb-4" aria-labelledby="breakdown-heading">
            <h2 class="card-title mb-3" id="breakdown-heading">Game Breakdown</h2>
            <table class="leaderboard" aria-label="Game breakdown for selected player">
              <thead>
                <tr><th>Game</th><th>Played</th><th>Wins</th><th>Avg Score</th></tr>
              </thead>
              <tbody>
                ${n.gameBreakdown.map(t=>`
                  <tr>
                    <td>${e(t.gameName)}</td>
                    <td>${e(t.gamesPlayed)}</td>
                    <td>${e(t.wins)}</td>
                    <td>${e(t.avgScore)}</td>
                  </tr>
                `).join(``)}
              </tbody>
            </table>
          </section>
        `:`
          <div class="empty-state" style="padding:1.5rem 0">
            <div class="empty-state-icon">📊</div>
            <div class="empty-state-title">No stats yet</div>
            <p>Play some matches to see stats!</p>
          </div>
        `}
      `}let f=this.leaderboard.length===0?`<div class="text-sm text-muted" style="padding:1rem 0">No games played yet</div>`:`
        <table class="leaderboard" aria-label="Overall leaderboard">
          <thead>
            <tr><th>#</th><th>Player</th><th>Wins</th><th>Played</th><th>Win %</th></tr>
          </thead>
          <tbody>
            ${this.leaderboard.map((t,n)=>`
              <tr class="${this.selectedPlayerId===t.player.id?`highlighted-row`:``}">
                <td>${n===0?`🥇`:n===1?`🥈`:n===2?`🥉`:n+1}</td>
                <td>
                  <div class="flex items-center gap-2">
                    <span class="player-dot" style="background:${r(t.player.color)}"></span>
                    <button class="btn btn-ghost btn-sm" style="padding:0; min-height:auto; font-size:0.9rem"
                      data-player-id="${e(t.player.id)}">${e(t.player.displayName)}</button>
                  </div>
                </td>
                <td><strong>${e(t.wins)}</strong></td>
                <td>${e(t.gamesPlayed)}</td>
                <td>${e(t.winRate)}%</td>
              </tr>
            `).join(``)}
          </tbody>
        </table>
      `,m=this.games.filter(e=>!e.archived),g=m.length>0?`
      <section class="card mb-4" aria-labelledby="game-stats-heading">
        <h2 class="card-title mb-3" id="game-stats-heading">Game Overview</h2>
        <div id="game-stats-list">
          ${m.map(t=>`
            <div class="flex items-center gap-3 mb-2" style="padding: 0.5rem 0; border-bottom: 1px solid var(--border)">
              <div class="flex-1">
                <div class="font-semibold text-sm">${e(t.name)}</div>
                <div class="text-xs text-muted">${e(t.scoringMode)} scoring</div>
              </div>
              <span id="game-match-count-${e(t.id)}" class="badge badge-muted text-xs">Loading...</span>
            </div>
          `).join(``)}
        </div>
      </section>
    `:``;return`
      <section class="mb-4" aria-label="Player tabs">
        <div class="section-title mb-2">Select Player</div>
        <div class="tabs" role="tablist" aria-label="Player selection">
          ${t}
        </div>
      </section>

      <div id="player-stats-section">${i}</div>

      <section class="card mb-4" aria-labelledby="leaderboard-heading">
        <h2 class="card-title mb-3" id="leaderboard-heading">Overall Leaderboard</h2>
        ${f}
      </section>

      ${g}
    `}_renderExplorerTab(){let t=this.currentQuery,n=C.map(t=>`<button class="quick-insight-btn" data-insight="${e(t.id)}">${t.label}</button>`).join(``),r=t.conditions.map(e=>this._renderConditionRow(e)).join(``),i=[{value:`value`,label:`Round Score`},{value:`roundDuration`,label:`Round Duration`},{value:`isFirstOut`,label:`First-Out Events`},{value:`isWin`,label:`Wins`}].map(e=>`<option value="${e.value}" ${t.field===e.value?`selected`:``}>${e.label}</option>`).join(``),f=[{value:`count`,label:`Count`},{value:`avg`,label:`Average`},{value:`sum`,label:`Total`},{value:`min`,label:`Minimum`},{value:`max`,label:`Maximum`}].map(e=>`<option value="${e.value}" ${t.metric===e.value?`selected`:``}>${e.label}</option>`).join(``),m=[{value:`none`,label:`None (single value)`},{value:`player`,label:`By Player`},{value:`game`,label:`By Game`},{value:`month`,label:`By Month`},{value:`dayOfWeek`,label:`By Day of Week`}].map(e=>`<option value="${e.value}" ${t.groupBy===e.value?`selected`:``}>${e.label}</option>`).join(``),g=this.activeFieldDefs.length===0;return`
      <div class="explorer-wrap">
        <section class="mb-4" aria-label="Quick insights">
          <div class="section-title mb-2">Quick Insights</div>
          <div class="quick-insights-row" role="group" aria-label="Quick insight shortcuts">
            ${n}
          </div>
        </section>

        <section class="query-builder card mb-4" aria-label="Query builder">
          <div class="card-header">
            <h2 class="card-title">Build a Query</h2>
          </div>

          <div class="qb-section-label">Filters</div>
          <div id="conditions-list">
            ${r}
          </div>
          <button class="btn btn-secondary btn-sm mt-2" id="add-condition-btn" ${g?`disabled`:``}>
            + Add Condition
          </button>
          ${g?`<p class="text-sm text-muted mt-1">Enable filter fields in Settings → Stats Fields.</p>`:``}

          <div class="qb-divider"></div>

          <div class="qb-section-label">Measure</div>
          <div class="qb-row">
            <select class="form-select qb-select" id="qb-metric">${f}</select>
            <span class="qb-of">of</span>
            <select class="form-select qb-select" id="qb-field">${i}</select>
          </div>

          <div class="qb-section-label" style="margin-top:0.75rem">Group by</div>
          <div class="qb-row">
            <select class="form-select qb-select" id="qb-groupby" style="max-width:220px">${m}</select>
          </div>

          <button class="btn btn-primary mt-3 btn-full" id="qb-run-btn">▶ Run Query</button>
        </section>

        <div id="explorer-results">${this._renderQueryResults()}</div>
      </div>
    `}_renderConditionRow(t){let n=this.activeFieldDefs,r=n.find(e=>e.key===t.fieldKey)??n[0];if(!r)return``;let i=`<select class="cond-field form-select" data-cid="${e(t.id)}" aria-label="Filter field">
      ${n.map(n=>`<option value="${e(n.key)}" ${n.key===t.fieldKey?`selected`:``}>${e(n.label)}</option>`).join(``)}
    </select>`,f=`<select class="cond-op form-select" data-cid="${e(t.id)}" aria-label="Operator">
      ${r.operators.map(e=>`<option value="${e}" ${e===t.operator?`selected`:``}>${p[e]}</option>`).join(``)}
    </select>`,m=this._renderValuePicker(t,r);return`<div class="condition-row" data-cid="${e(t.id)}">
      ${i}${f}${m}
      <button class="cond-remove btn btn-icon btn-sm" data-cid="${e(t.id)}" aria-label="Remove condition" title="Remove">×</button>
    </div>`}_renderValuePicker(t,n){let r=String(t.value??``),i=`data-cid="${e(t.id)}"`;return n.type===`boolean`?`<select class="cond-val form-select" ${i} aria-label="Value">
        <option value="true"  ${r===`true`?`selected`:``}>Yes</option>
        <option value="false" ${r===`false`?`selected`:``}>No</option>
      </select>`:n.type===`player-set`?`<select class="cond-val form-select" ${i} aria-label="Player">
        ${this.players.map(t=>`<option value="${e(t.id)}" ${r===String(t.id)?`selected`:``}>${e(t.displayName)}</option>`).join(``)}
      </select>`:n.key===`gameId`||n.type===`enum`&&!n.options?`<select class="cond-val form-select" ${i} aria-label="Game">
        ${this.games.map(t=>`<option value="${e(t.id)}" ${r===String(t.id)?`selected`:``}>${e(t.name)}</option>`).join(``)}
      </select>`:n.key===`playerId`?`<select class="cond-val form-select" ${i} aria-label="Player">
        ${this.players.map(t=>`<option value="${e(t.id)}" ${r===String(t.id)?`selected`:``}>${e(t.displayName)}</option>`).join(``)}
      </select>`:n.type===`enum`&&n.options?`<select class="cond-val form-select" ${i} aria-label="Value">
        ${n.options.map(t=>`<option value="${t.value}" ${r===String(t.value)?`selected`:``}>${e(t.label)}</option>`).join(``)}
      </select>`:n.type===`date`?`<input type="date" class="cond-val form-input cond-val-date" ${i} value="${e(r)}" aria-label="Date">`:`<input type="number" class="cond-val form-input cond-val-num" ${i} value="${e(r)}" aria-label="Value">`}_renderQueryResults(){if(this.queryResults===null)return`<div class="explorer-empty">Pick an insight above or configure a query and click Run.</div>`;if(this.queryResults.length===0)return`<div class="explorer-empty">No data for these filters — try broadening the date range or removing filters.</div>`;let t=this.currentQuery,n=t.field===`roundDuration`,i=a(t.field,t.metric),m=e=>n?f(e):String(e);if(t.groupBy===`none`){let t=this.queryResults[0];return`
        <section class="card" aria-label="Query result">
          <div class="card-header"><h2 class="card-title">${e(i)}</h2></div>
          <div class="stat-big-number">${m(t.value)}</div>
          <div class="text-sm text-muted" style="text-align:center">${e(t.sampleSize)} data point${t.sampleSize===1?``:`s`}</div>
        </section>
      `}let g=this.queryResults.map((t,n)=>`
      <tr>
        <td class="result-table-rank">${n+1}</td>
        <td>
          ${t.color?`<span class="player-dot" style="background:${r(t.color)}"></span> `:``}
          ${e(t.label)}
        </td>
        <td class="result-table-val"><strong>${m(t.value)}</strong></td>
        <td class="result-table-n text-muted">${e(t.sampleSize)}</td>
      </tr>
    `).join(``),u=Math.max(180,this.queryResults.length*36+48),c=t.groupBy===`player`?`Player`:t.groupBy===`game`?`Game`:t.groupBy===`month`?`Month`:`Day`;return`
      <section class="card" aria-label="Query results">
        <div class="card-header"><h2 class="card-title">${e(i)}</h2></div>
        <div class="chart-container" style="height:${u}px">
          <canvas id="explorer-chart" aria-label="${e(i)} chart" role="img"></canvas>
        </div>
        <table class="result-table" aria-label="${e(i)} data table">
          <thead>
            <tr><th>#</th><th>${c}</th><th>Value</th><th title="Sample size">n</th></tr>
          </thead>
          <tbody>${g}</tbody>
        </table>
      </section>
    `}async afterRender(){if(document.getElementById(`stats-tab-overview`)?.addEventListener(`click`,()=>{this.activeMainTab!==`overview`&&(this.activeMainTab=`overview`,this.reRender())}),document.getElementById(`stats-tab-explorer`)?.addEventListener(`click`,()=>{this.activeMainTab!==`explorer`&&(this.activeMainTab=`explorer`,this.reRender())}),document.getElementById(`stats-tab-custom`)?.addEventListener(`click`,()=>{this.activeMainTab!==`custom`&&(this.activeMainTab=`custom`,this.reRender())}),this.activeMainTab===`overview`){this.playerStats?.gameBreakdown.length&&await this.renderWinsChart(),this.playerStats&&this.playerStats.scoreTrend.length>1&&await this.renderTrendChart();for(let e of this.games)this.loadGameStats(e);document.querySelectorAll(`[data-player-id]`).forEach(e=>{e.addEventListener(`click`,async()=>{let t=parseInt(e.dataset.playerId??``,10);isNaN(t)||(this.selectedPlayerId=t,this.playerStats=await g(t),this.reRender())})})}else this.activeMainTab===`explorer`?(this.activeFieldDefs=o(this.fieldConfig),this._bindExplorer(),this.queryResults?.length&&this.currentQuery.groupBy!==`none`&&await this.renderExplorerChart()):this.activeMainTab===`custom`&&(this._bindCustomTab(),await this._evaluate(this.customStats.filter(e=>!this._evaluatedStats.has(e.id))))}_bindExplorer(){document.querySelectorAll(`.quick-insight-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=C.find(t=>t.id===e.dataset.insight);t&&(this.currentQuery={...t.query,conditions:t.query.conditions.map(e=>({...e}))},this.queryResults=l(this.factTable,this.currentQuery,this.activeFieldDefs),this.reRender())})}),document.getElementById(`add-condition-btn`)?.addEventListener(`click`,()=>{let e=this.activeFieldDefs[0];e&&(this.currentQuery.conditions.push({id:c(),fieldKey:e.key,operator:e.operators[0],value:e.type===`boolean`?`true`:e.options?String(e.options[0]?.value??``):e.type===`player-set`?String(this.players[0]?.id??``):``}),this._reRenderExplorer())}),document.querySelectorAll(`.cond-field`).forEach(e=>{e.addEventListener(`change`,()=>{let t=e.dataset.cid,n=this.currentQuery.conditions.find(e=>e.id===t);if(!n)return;let r=this.activeFieldDefs.find(t=>t.key===e.value);r&&(n.fieldKey=e.value,n.operator=r.operators[0],n.value=r.type===`boolean`?`true`:r.options?String(r.options[0]?.value??``):r.type===`player-set`?String(this.players[0]?.id??``):``,this._reRenderExplorer())})}),document.querySelectorAll(`.cond-op`).forEach(e=>{e.addEventListener(`change`,()=>{let t=e.dataset.cid,n=this.currentQuery.conditions.find(e=>e.id===t);n&&(n.operator=e.value,this._reRenderExplorer())})}),document.querySelectorAll(`.cond-val`).forEach(e=>{e.addEventListener(`change`,()=>{let t=e.dataset.cid,n=this.currentQuery.conditions.find(e=>e.id===t);n&&(n.value=e.value)})}),document.querySelectorAll(`.cond-remove`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.cid;this.currentQuery.conditions=this.currentQuery.conditions.filter(e=>e.id!==t),this._reRenderExplorer()})}),document.getElementById(`qb-run-btn`)?.addEventListener(`click`,()=>{this._readFormAndRun()})}_readFormAndRun(){document.querySelectorAll(`.cond-val`).forEach(e=>{let t=e.dataset.cid,n=this.currentQuery.conditions.find(e=>e.id===t);n&&(n.value=e.value)}),this.currentQuery.metric=document.getElementById(`qb-metric`)?.value??`count`,this.currentQuery.field=document.getElementById(`qb-field`)?.value??`value`,this.currentQuery.groupBy=document.getElementById(`qb-groupby`)?.value??`none`,this.queryResults=l(this.factTable,this.currentQuery,this.activeFieldDefs),this.reRender()}async _reRenderExplorer(){let e=document.getElementById(`stats-panel-explorer`);e&&(e.innerHTML=this._renderExplorerTab(),this._bindExplorer(),this.queryResults?.length&&this.currentQuery.groupBy!==`none`&&await this.renderExplorerChart())}async renderExplorerChart(){let e=document.getElementById(`explorer-chart`);if(e&&this.queryResults?.length){this._explorerChart?.destroy(),this._explorerChart=null;try{let{Chart:t,registerables:n}=await i(async()=>{let{Chart:e,registerables:t}=await import(`./chart-C0adGEom.js`);return{Chart:e,registerables:t}},[],import.meta.url);if(t.register(...n),!e.isConnected)return;let r=this.currentQuery,m=r.field===`roundDuration`,g=document.documentElement.getAttribute(`data-theme`)!==`light`,u=g?`#94a3b8`:`#64748b`,c=g?`rgba(255,255,255,0.05)`:`rgba(0,0,0,0.05)`,d=this.queryResults.map(e=>e.label),l=this.queryResults.map(e=>e.value),p=this.queryResults.map(e=>e.color??`#6366f1`),o=m?{callback:e=>f(Number(e))}:{};this._explorerChart=r.groupBy===`month`?new t(e,{type:`line`,data:{labels:d,datasets:[{label:a(r.field,r.metric),data:l,borderColor:`#6366f1`,backgroundColor:`rgba(99,102,241,0.15)`,borderWidth:2,pointRadius:4,fill:!0,tension:.3}]},options:{responsive:!0,maintainAspectRatio:!1,plugins:{legend:{display:!1}},scales:{x:{ticks:{color:u},grid:{color:c}},y:{ticks:{color:u,...o},grid:{color:c}}}}}):new t(e,{type:`bar`,data:{labels:d,datasets:[{label:a(r.field,r.metric),data:l,backgroundColor:p.map(e=>e+`cc`),borderColor:p,borderWidth:1,borderRadius:4}]},options:{indexAxis:`y`,responsive:!0,maintainAspectRatio:!1,plugins:{legend:{display:!1}},scales:{x:{ticks:{color:u,...o},grid:{color:c}},y:{ticks:{color:u},grid:{color:c}}}}})}catch(e){console.warn(`Chart.js failed to load:`,e)}}}async refresh(){let e=this.render();await this.load(),this.active&&this.activeMainTab===`overview`&&this.render()!==e&&this.reRender()}teardown(){this.active=!1,this.destroyCharts()}destroyCharts(){this._winsChart?.destroy(),this._winsChart=null,this._trendChart?.destroy(),this._trendChart=null,this._explorerChart?.destroy(),this._explorerChart=null}async loadGameStats(t){try{let n=await u(t.id),r=document.getElementById(`game-match-count-${t.id}`);r&&(r.textContent=`${e(n.totalMatches)} match${n.totalMatches===1?``:`es`}`)}catch{}}async renderWinsChart(){let e=document.getElementById(`wins-bar-chart`);if(e&&this.playerStats){this._winsChart?.destroy(),this._winsChart=null;try{let{Chart:t,registerables:n}=await i(async()=>{let{Chart:e,registerables:t}=await import(`./chart-C0adGEom.js`);return{Chart:e,registerables:t}},[],import.meta.url);if(t.register(...n),!e.isConnected)return;let r=document.documentElement.getAttribute(`data-theme`)!==`light`,f=r?`#94a3b8`:`#64748b`,m=r?`rgba(255,255,255,0.05)`:`rgba(0,0,0,0.05)`;this._winsChart=new t(e,{type:`bar`,data:{labels:this.playerStats.gameBreakdown.map(e=>e.gameName),datasets:[{label:`Wins`,data:this.playerStats.gameBreakdown.map(e=>e.wins),backgroundColor:`rgba(16,185,129,0.8)`,borderColor:`#10b981`,borderWidth:1,borderRadius:4},{label:`Losses`,data:this.playerStats.gameBreakdown.map(e=>e.losses),backgroundColor:`rgba(239,68,68,0.8)`,borderColor:`#ef4444`,borderWidth:1,borderRadius:4}]},options:{responsive:!0,maintainAspectRatio:!1,plugins:{legend:{labels:{color:f,font:{size:12}}}},scales:{x:{ticks:{color:f},grid:{color:m}},y:{ticks:{color:f,stepSize:1},grid:{color:m},beginAtZero:!0}}}})}catch(e){console.warn(`Chart.js failed to load:`,e)}}}async renderTrendChart(){let e=document.getElementById(`score-line-chart`);if(e&&this.playerStats){this._trendChart?.destroy(),this._trendChart=null;try{let{Chart:t,registerables:n}=await i(async()=>{let{Chart:e,registerables:t}=await import(`./chart-C0adGEom.js`);return{Chart:e,registerables:t}},[],import.meta.url);if(t.register(...n),!e.isConnected)return;let r=document.documentElement.getAttribute(`data-theme`)!==`light`,f=r?`#94a3b8`:`#64748b`,m=r?`rgba(255,255,255,0.05)`:`rgba(0,0,0,0.05)`;this._trendChart=new t(e,{type:`line`,data:{labels:this.playerStats.scoreTrend.map((e,t)=>`Match ${t+1}`),datasets:[{label:`Score`,data:this.playerStats.scoreTrend.map(e=>e.total),borderColor:`#6366f1`,backgroundColor:`rgba(99, 102, 241, 0.15)`,borderWidth:2,pointBackgroundColor:`#6366f1`,pointRadius:4,fill:!0,tension:.3}]},options:{responsive:!0,maintainAspectRatio:!1,plugins:{legend:{display:!1}},scales:{x:{ticks:{color:f},grid:{color:m}},y:{ticks:{color:f},grid:{color:m}}}}})}catch(e){console.warn(`Chart.js failed to load:`,e)}}}_renderCustomTab(){let e=!!this.customApiKey;return`
      <section class="card mb-4" aria-label="Claude API Key">
        <div class="card-header">
          <h2 class="card-title">Claude API Key</h2>
          ${e?`<span class="badge badge-success" style="margin-left:auto">Configured</span>`:``}
        </div>
        <p class="text-sm text-muted mb-3">
          Used for custom stats and for the snarky comments Claude posts on the scoreboard after each round.
          Round comments need the key on the device where you enter scores.
          Your key is stored only on this device.
        </p>
        <div class="flex gap-2">
          <input type="password" id="custom-stat-api-key" class="form-input flex-1"
            placeholder="${e?`●●●●●●●●●●●●●●●●`:`sk-ant-...`}"
            value="" autocomplete="off" />
          <button class="btn btn-secondary" id="custom-stat-save-key">Save</button>
          ${e?`<button class="btn btn-ghost btn-sm" id="custom-stat-clear-key" style="color:var(--danger)">Clear</button>`:``}
        </div>
      </section>
    
      <section class="card mb-4" aria-label="Add custom stat">
        <div class="card-header">
          <h2 class="card-title">Describe a stat</h2>
        </div>
        <textarea id="custom-stat-desc" class="form-input custom-stat-textarea"
          placeholder="e.g. who has the most come-from-behind wins in Phase 10"
          rows="3" ${e?``:`disabled`}></textarea>
        <button class="btn btn-primary mt-3 btn-full" id="custom-stat-generate"
          ${!e||this._customGenerating?`disabled`:``}>
          ${this._customGenerating?`⏳ Generating…`:`✨ Generate Stat`}
        </button>
        ${e?``:`<p class="text-sm text-muted mt-2" style="text-align:center">Add your Claude API key above to generate stats.</p>`}
      </section>
    ${this.customStats.length===0?`<div class="explorer-empty">No custom stats yet. Describe one above and click Generate.</div>`:this.customStats.map(e=>this._renderCustomStatCard(e,this._evaluatedStats.get(e.id))).join(``)}`}async _evaluate(e){if(e.length!==0){for(let[t,n]of await S(e,this.factTable)){this._evaluatedStats.set(t,n);let e=this.customStats.find(e=>e.id===t),r=document.getElementById(`custom-stat-${t}`);e&&r&&(r.outerHTML=this._renderCustomStatCard(e,n))}this._bindStatCards()}}_renderCustomStatCard(t,n){let i=``;return n?n.type===`error`?i=`
        <div class="custom-stat-error">⚠ ${e(n.message)}</div>
        <button class="btn btn-secondary btn-sm mt-2 custom-stat-regenerate" data-stat-id="${e(t.id)}"
          ${this.customApiKey&&!this._customGenerating?``:`disabled`}>↻ Generate again</button>
        ${this.customApiKey?``:`<p class="text-xs text-muted mt-2">Add your Claude API key above first.</p>`}`:n.type===`number`?i=`<div class="stat-big-number">${e(n.value)}</div>`:n.type===`text`?i=`<div class="custom-stat-text-result">${e(n.value)}</div>`:n.type===`table`&&(i=`
        <table class="result-table" style="margin-top:0.75rem">
          <tbody>${n.rows.slice(0,10).map((t,n)=>`
        <tr>
          <td class="result-table-rank">${n+1}</td>
          <td>
            ${t.color?`<span class="player-dot" style="background:${r(t.color)}"></span> `:``}
            ${e(t.label)}
          </td>
          <td class="result-table-val"><strong>${e(t.value)}</strong></td>
        </tr>
      `).join(``)}</tbody>
        </table>
      `):i=`<div class="text-sm text-muted">Working it out…</div>`,`
      <section class="card mb-3" id="custom-stat-${e(t.id)}" aria-label="${e(t.name)}">
        <div class="card-header">
          <div style="flex:1;min-width:0">
            <h3 class="card-title" style="font-size:0.95rem;margin-bottom:0.15rem">${e(t.name)}</h3>
          </div>
          <button class="btn btn-ghost btn-sm custom-stat-delete" data-stat-id="${e(t.id)}"
            aria-label="Delete stat" style="color:var(--danger);flex-shrink:0">🗑</button>
        </div>
        <div class="custom-stat-result">${i}</div>
      </section>
    `}_bindCustomTab(){document.getElementById(`custom-stat-save-key`)?.addEventListener(`click`,()=>{let e=document.getElementById(`custom-stat-api-key`)?.value.trim()??``;e&&(_(e),this.customApiKey=e,this.reRender())}),document.getElementById(`custom-stat-clear-key`)?.addEventListener(`click`,()=>{_(``),this.customApiKey=``,this.reRender()}),document.getElementById(`custom-stat-generate`)?.addEventListener(`click`,async()=>{let e=document.getElementById(`custom-stat-desc`)?.value.trim()??``;if(!e){t(`Describe a stat first`,`error`);return}if(!this.customApiKey){t(`Add your Claude API key first`,`error`);return}this._customGenerating=!0,this.reRender();let n=!1;try{let n=await y(e,this.customApiKey),r={id:Date.now().toString(),name:e.length>60?e.slice(0,57)+`…`:e,description:e,code:n,createdAt:Date.now()};this.customStats=[r,...this.customStats],b(this.customStats),t(`Stat added!`,`success`)}catch(e){n=!0,t(e instanceof Error?e.message:`Failed to generate stat`,`error`)}finally{this._customGenerating=!1,this.reRender();let t=document.getElementById(`custom-stat-desc`);n&&t&&(t.value=e)}}),this._bindStatCards()}_bindStatCards(){document.querySelectorAll(`.custom-stat-regenerate`).forEach(e=>{e.onclick=async()=>{let n=this.customStats.find(t=>t.id===e.dataset.statId);if(n){e.disabled=!0,e.textContent=`⏳ Generating…`;try{n.code=await y(n.description,this.customApiKey),b(this.customStats),await this._evaluate([n])}catch(n){t(n instanceof Error?n.message:`Failed to generate stat`,`error`),e.disabled=!1,e.textContent=`↻ Generate again`}}}}),document.querySelectorAll(`.custom-stat-delete`).forEach(e=>{e.onclick=()=>{let t=e.dataset.statId,n=this.customStats.find(e=>e.id===t);t&&n&&confirm(`Delete the stat "${n.name}"?`)&&(this.customStats=this.customStats.filter(e=>e.id!==t),this._evaluatedStats.delete(t),b(this.customStats),this.reRender())}})}reRender(){if(!this.active)return;this.destroyCharts();let e=document.getElementById(`view-container`);e&&(e.innerHTML=this.render(),this.afterRender())}};export{w as Stats};