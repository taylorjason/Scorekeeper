import{At as e,Ct as t,E as n,N as r,Tt as i,v}from"./index-BzcsMiKL.js";import{n as m,r as g,t as u}from"./stats-CM9MPWAR.js";import{a,c,i as d,l,n as p,o,r as h,s}from"./query-engine-BDUYH0EO.js";import{a as _,i as f,n as y,o as b,r as x,t as S}from"./custom-stats-Dz4BW61B.js";var C=[{id:`first-out`,label:`⚡ First-Out Leaders`,query:{metric:`count`,field:`isFirstOut`,groupBy:`player`,conditions:[]}},{id:`fastest`,label:`⏱ Fastest Rounds`,query:{metric:`min`,field:`roundDuration`,groupBy:`game`,conditions:[]}},{id:`avg-score`,label:`📊 Avg Round Score`,query:{metric:`avg`,field:`value`,groupBy:`player`,conditions:[]}},{id:`wins`,label:`🏆 Win Leaders`,query:{metric:`count`,field:`isWin`,groupBy:`player`,conditions:[]}},{id:`monthly`,label:`📅 Last 3 Months`,query:{metric:`count`,field:`isWin`,groupBy:`month`,conditions:[{id:`qi-date`,fieldKey:`nightDate`,operator:`gte`,value:d(`3mo`)}]}}],w=class{players=[];games=[];selectedPlayerId=null;leaderboard=[];playerStats=null;activeMainTab=`overview`;factTable=[];currentQuery={...C[0].query,conditions:[]};queryResults=null;fieldConfig=s();activeFieldDefs=[];active=!0;_winsChart=null;_trendChart=null;_explorerChart=null;customStats=[];customApiKey=``;_evaluatedStats=new Map;_customGenerating=!1;async load(){let[e,t,n,i]=await Promise.all([r.players.toArray(),r.games.toArray(),m(),h()]);this.players=e.filter(e=>e.active),this.games=t,this.leaderboard=n,this.factTable=i,this.fieldConfig=s(),this.activeFieldDefs=o(this.fieldConfig),this.selectedPlayerId===null&&this.players.length>0&&(this.selectedPlayerId=this.players[0].id),this.selectedPlayerId!==null&&(this.playerStats=await g(this.selectedPlayerId)),this.customStats=f(),this.customApiKey=x(),this._evaluatedStats.clear()}render(){let e=this._renderOverview();return`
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
    `}_renderOverview(){let n=this.players.map(n=>`
      <button class="tab-btn ${this.selectedPlayerId===n.id?`active`:``}"
        data-player-id="${t(n.id)}" aria-selected="${this.selectedPlayerId===n.id}"
        aria-label="${t(n.displayName)}">
        <span class="player-dot" style="background:${e(n.color)}"></span>
        ${t(n.displayName)}
      </button>
    `).join(``),r=this.playerStats,i=``;if(r&&this.selectedPlayerId!==null){let n=this.players.find(e=>e.id===this.selectedPlayerId);i=`
        <section class="card mb-4" aria-labelledby="player-stats-heading">
          <div class="card-header">
            <h2 class="card-title" id="player-stats-heading">
              ${n?`<span class="player-dot" style="background:${e(n.color)}; margin-right:6px"></span>`:``}
              ${n?t(n.displayName):`Player`} Stats
            </h2>
          </div>
          <div class="stat-grid">
            <div class="stat-card">
              <div class="stat-value" style="color:var(--success)">${t(r.wins)}</div>
              <div class="stat-label">Wins</div>
            </div>
            <div class="stat-card">
              <div class="stat-value" style="color:var(--danger)">${t(r.losses)}</div>
              <div class="stat-label">Losses</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${t(r.winRate)}%</div>
              <div class="stat-label">Win Rate</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${t(r.avgScore)}</div>
              <div class="stat-label">Avg Score</div>
            </div>
          </div>
          <div class="text-sm text-muted" style="margin-top:0.25rem">${t(r.gamesPlayed)} matches played</div>
        </section>

        ${r.gameBreakdown.length>0?`
          <section class="card mb-4" aria-labelledby="wins-chart-heading">
            <h2 class="card-title mb-3" id="wins-chart-heading">Wins by Game</h2>
            <div class="chart-container">
              <canvas id="wins-bar-chart" aria-label="Bar chart of wins by game" role="img"></canvas>
            </div>
          </section>
        `:``}

        ${r.scoreTrend.length>1?`
          <section class="card mb-4" aria-labelledby="trend-chart-heading">
            <h2 class="card-title mb-3" id="trend-chart-heading">Score Trend (Last 10)</h2>
            <div class="chart-container">
              <canvas id="score-line-chart" aria-label="Line chart of score trend" role="img"></canvas>
            </div>
          </section>
        `:``}

        ${r.gameBreakdown.length>0?`
          <section class="card mb-4" aria-labelledby="breakdown-heading">
            <h2 class="card-title mb-3" id="breakdown-heading">Game Breakdown</h2>
            <table class="leaderboard" aria-label="Game breakdown for selected player">
              <thead>
                <tr><th>Game</th><th>Played</th><th>Wins</th><th>Avg Score</th></tr>
              </thead>
              <tbody>
                ${r.gameBreakdown.map(e=>`
                  <tr>
                    <td>${t(e.gameName)}</td>
                    <td>${t(e.gamesPlayed)}</td>
                    <td>${t(e.wins)}</td>
                    <td>${t(e.avgScore)}</td>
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
      `}let v=this.leaderboard.length===0?`<div class="text-sm text-muted" style="padding:1rem 0">No games played yet</div>`:`
        <table class="leaderboard" aria-label="Overall leaderboard">
          <thead>
            <tr><th>#</th><th>Player</th><th>Wins</th><th>Played</th><th>Win %</th></tr>
          </thead>
          <tbody>
            ${this.leaderboard.map((n,r)=>`
              <tr class="${this.selectedPlayerId===n.player.id?`highlighted-row`:``}">
                <td>${r===0?`🥇`:r===1?`🥈`:r===2?`🥉`:r+1}</td>
                <td>
                  <div class="flex items-center gap-2">
                    <span class="player-dot" style="background:${e(n.player.color)}"></span>
                    <button class="btn btn-ghost btn-sm" style="padding:0; min-height:auto; font-size:0.9rem"
                      data-player-id="${t(n.player.id)}">${t(n.player.displayName)}</button>
                  </div>
                </td>
                <td><strong>${t(n.wins)}</strong></td>
                <td>${t(n.gamesPlayed)}</td>
                <td>${t(n.winRate)}%</td>
              </tr>
            `).join(``)}
          </tbody>
        </table>
      `,m=this.games.filter(e=>!e.archived),g=m.length>0?`
      <section class="card mb-4" aria-labelledby="game-stats-heading">
        <h2 class="card-title mb-3" id="game-stats-heading">Game Overview</h2>
        <div id="game-stats-list">
          ${m.map(e=>`
            <div class="flex items-center gap-3 mb-2" style="padding: 0.5rem 0; border-bottom: 1px solid var(--border)">
              <div class="flex-1">
                <div class="font-semibold text-sm">${t(e.name)}</div>
                <div class="text-xs text-muted">${t(e.scoringMode)} scoring</div>
              </div>
              <span id="game-match-count-${t(e.id)}" class="badge badge-muted text-xs">Loading...</span>
            </div>
          `).join(``)}
        </div>
      </section>
    `:``;return`
      <section class="mb-4" aria-label="Player tabs">
        <div class="section-title mb-2">Select Player</div>
        <div class="tabs" role="tablist" aria-label="Player selection">
          ${n}
        </div>
      </section>

      <div id="player-stats-section">${i}</div>

      <section class="card mb-4" aria-labelledby="leaderboard-heading">
        <h2 class="card-title mb-3" id="leaderboard-heading">Overall Leaderboard</h2>
        ${v}
      </section>

      ${g}
    `}_renderExplorerTab(){let e=this.currentQuery,n=C.map(e=>`<button class="quick-insight-btn" data-insight="${t(e.id)}">${e.label}</button>`).join(``),r=e.conditions.map(e=>this._renderConditionRow(e)).join(``),i=[{value:`value`,label:`Round Score`},{value:`roundDuration`,label:`Round Duration`},{value:`isFirstOut`,label:`First-Out Events`},{value:`isWin`,label:`Wins`}].map(t=>`<option value="${t.value}" ${e.field===t.value?`selected`:``}>${t.label}</option>`).join(``),v=[{value:`count`,label:`Count`},{value:`avg`,label:`Average`},{value:`sum`,label:`Total`},{value:`min`,label:`Minimum`},{value:`max`,label:`Maximum`}].map(t=>`<option value="${t.value}" ${e.metric===t.value?`selected`:``}>${t.label}</option>`).join(``),m=[{value:`none`,label:`None (single value)`},{value:`player`,label:`By Player`},{value:`game`,label:`By Game`},{value:`month`,label:`By Month`},{value:`dayOfWeek`,label:`By Day of Week`}].map(t=>`<option value="${t.value}" ${e.groupBy===t.value?`selected`:``}>${t.label}</option>`).join(``),g=this.activeFieldDefs.length===0;return`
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
            <select class="form-select qb-select" id="qb-metric">${v}</select>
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
    `}_renderConditionRow(e){let n=this.activeFieldDefs,r=n.find(t=>t.key===e.fieldKey)??n[0];if(!r)return``;let i=`<select class="cond-field form-select" data-cid="${t(e.id)}" aria-label="Filter field">
      ${n.map(n=>`<option value="${t(n.key)}" ${n.key===e.fieldKey?`selected`:``}>${t(n.label)}</option>`).join(``)}
    </select>`,v=`<select class="cond-op form-select" data-cid="${t(e.id)}" aria-label="Operator">
      ${r.operators.map(t=>`<option value="${t}" ${t===e.operator?`selected`:``}>${p[t]}</option>`).join(``)}
    </select>`,m=this._renderValuePicker(e,r);return`<div class="condition-row" data-cid="${t(e.id)}">
      ${i}${v}${m}
      <button class="cond-remove btn btn-icon btn-sm" data-cid="${t(e.id)}" aria-label="Remove condition" title="Remove">×</button>
    </div>`}_renderValuePicker(e,n){let r=String(e.value??``),i=`data-cid="${t(e.id)}"`;return n.type===`boolean`?`<select class="cond-val form-select" ${i} aria-label="Value">
        <option value="true"  ${r===`true`?`selected`:``}>Yes</option>
        <option value="false" ${r===`false`?`selected`:``}>No</option>
      </select>`:n.type===`player-set`?`<select class="cond-val form-select" ${i} aria-label="Player">
        ${this.players.map(e=>`<option value="${t(e.id)}" ${r===String(e.id)?`selected`:``}>${t(e.displayName)}</option>`).join(``)}
      </select>`:n.key===`gameId`||n.type===`enum`&&!n.options?`<select class="cond-val form-select" ${i} aria-label="Game">
        ${this.games.map(e=>`<option value="${t(e.id)}" ${r===String(e.id)?`selected`:``}>${t(e.name)}</option>`).join(``)}
      </select>`:n.key===`playerId`?`<select class="cond-val form-select" ${i} aria-label="Player">
        ${this.players.map(e=>`<option value="${t(e.id)}" ${r===String(e.id)?`selected`:``}>${t(e.displayName)}</option>`).join(``)}
      </select>`:n.type===`enum`&&n.options?`<select class="cond-val form-select" ${i} aria-label="Value">
        ${n.options.map(e=>`<option value="${e.value}" ${r===String(e.value)?`selected`:``}>${t(e.label)}</option>`).join(``)}
      </select>`:n.type===`date`?`<input type="date" class="cond-val form-input cond-val-date" ${i} value="${t(r)}" aria-label="Date">`:`<input type="number" class="cond-val form-input cond-val-num" ${i} value="${t(r)}" aria-label="Value">`}_renderQueryResults(){if(this.queryResults===null)return`<div class="explorer-empty">Pick an insight above or configure a query and click Run.</div>`;if(this.queryResults.length===0)return`<div class="explorer-empty">No data for these filters — try broadening the date range or removing filters.</div>`;let n=this.currentQuery,r=n.field===`roundDuration`,v=a(n.field,n.metric),m=e=>r?i(e):String(e);if(n.groupBy===`none`){let e=this.queryResults[0];return`
        <section class="card" aria-label="Query result">
          <div class="card-header"><h2 class="card-title">${t(v)}</h2></div>
          <div class="stat-big-number">${m(e.value)}</div>
          <div class="text-sm text-muted" style="text-align:center">${t(e.sampleSize)} data point${e.sampleSize===1?``:`s`}</div>
        </section>
      `}let g=this.queryResults.map((n,r)=>`
      <tr>
        <td class="result-table-rank">${r+1}</td>
        <td>
          ${n.color?`<span class="player-dot" style="background:${e(n.color)}"></span> `:``}
          ${t(n.label)}
        </td>
        <td class="result-table-val"><strong>${m(n.value)}</strong></td>
        <td class="result-table-n text-muted">${t(n.sampleSize)}</td>
      </tr>
    `).join(``),u=Math.max(180,this.queryResults.length*36+48),c=n.groupBy===`player`?`Player`:n.groupBy===`game`?`Game`:n.groupBy===`month`?`Month`:`Day`;return`
      <section class="card" aria-label="Query results">
        <div class="card-header"><h2 class="card-title">${t(v)}</h2></div>
        <div class="chart-container" style="height:${u}px">
          <canvas id="explorer-chart" aria-label="${t(v)} chart" role="img"></canvas>
        </div>
        <table class="result-table" aria-label="${t(v)} data table">
          <thead>
            <tr><th>#</th><th>${c}</th><th>Value</th><th title="Sample size">n</th></tr>
          </thead>
          <tbody>${g}</tbody>
        </table>
      </section>
    `}async afterRender(){if(document.getElementById(`stats-tab-overview`)?.addEventListener(`click`,()=>{this.activeMainTab!==`overview`&&(this.activeMainTab=`overview`,this.reRender())}),document.getElementById(`stats-tab-explorer`)?.addEventListener(`click`,()=>{this.activeMainTab!==`explorer`&&(this.activeMainTab=`explorer`,this.reRender())}),document.getElementById(`stats-tab-custom`)?.addEventListener(`click`,()=>{this.activeMainTab!==`custom`&&(this.activeMainTab=`custom`,this.reRender())}),this.activeMainTab===`overview`){this.playerStats?.gameBreakdown.length&&await this.renderWinsChart(),this.playerStats&&this.playerStats.scoreTrend.length>1&&await this.renderTrendChart();for(let e of this.games)this.loadGameStats(e);document.querySelectorAll(`[data-player-id]`).forEach(e=>{e.addEventListener(`click`,async()=>{let t=parseInt(e.dataset.playerId??``,10);isNaN(t)||(this.selectedPlayerId=t,this.playerStats=await g(t),this.reRender())})})}else this.activeMainTab===`explorer`?(this.activeFieldDefs=o(this.fieldConfig),this._bindExplorer(),this.queryResults?.length&&this.currentQuery.groupBy!==`none`&&await this.renderExplorerChart()):this.activeMainTab===`custom`&&(this._bindCustomTab(),await this._evaluate(this.customStats.filter(e=>!this._evaluatedStats.has(e.id))))}_bindExplorer(){document.querySelectorAll(`.quick-insight-btn`).forEach(e=>{e.addEventListener(`click`,()=>{let t=C.find(t=>t.id===e.dataset.insight);t&&(this.currentQuery={...t.query,conditions:t.query.conditions.map(e=>({...e}))},this.queryResults=l(this.factTable,this.currentQuery,this.activeFieldDefs),this.reRender())})}),document.getElementById(`add-condition-btn`)?.addEventListener(`click`,()=>{let e=this.activeFieldDefs[0];e&&(this.currentQuery.conditions.push({id:c(),fieldKey:e.key,operator:e.operators[0],value:e.type===`boolean`?`true`:e.options?String(e.options[0]?.value??``):e.type===`player-set`?String(this.players[0]?.id??``):``}),this._reRenderExplorer())}),document.querySelectorAll(`.cond-field`).forEach(e=>{e.addEventListener(`change`,()=>{let t=e.dataset.cid,n=this.currentQuery.conditions.find(e=>e.id===t);if(!n)return;let r=this.activeFieldDefs.find(t=>t.key===e.value);r&&(n.fieldKey=e.value,n.operator=r.operators[0],n.value=r.type===`boolean`?`true`:r.options?String(r.options[0]?.value??``):r.type===`player-set`?String(this.players[0]?.id??``):``,this._reRenderExplorer())})}),document.querySelectorAll(`.cond-op`).forEach(e=>{e.addEventListener(`change`,()=>{let t=e.dataset.cid,n=this.currentQuery.conditions.find(e=>e.id===t);n&&(n.operator=e.value,this._reRenderExplorer())})}),document.querySelectorAll(`.cond-val`).forEach(e=>{e.addEventListener(`change`,()=>{let t=e.dataset.cid,n=this.currentQuery.conditions.find(e=>e.id===t);n&&(n.value=e.value)})}),document.querySelectorAll(`.cond-remove`).forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.cid;this.currentQuery.conditions=this.currentQuery.conditions.filter(e=>e.id!==t),this._reRenderExplorer()})}),document.getElementById(`qb-run-btn`)?.addEventListener(`click`,()=>{this._readFormAndRun()})}_readFormAndRun(){document.querySelectorAll(`.cond-val`).forEach(e=>{let t=e.dataset.cid,n=this.currentQuery.conditions.find(e=>e.id===t);n&&(n.value=e.value)}),this.currentQuery.metric=document.getElementById(`qb-metric`)?.value??`count`,this.currentQuery.field=document.getElementById(`qb-field`)?.value??`value`,this.currentQuery.groupBy=document.getElementById(`qb-groupby`)?.value??`none`,this.queryResults=l(this.factTable,this.currentQuery,this.activeFieldDefs),this.reRender()}async _reRenderExplorer(){let e=document.getElementById(`stats-panel-explorer`);e&&(e.innerHTML=this._renderExplorerTab(),this._bindExplorer(),this.queryResults?.length&&this.currentQuery.groupBy!==`none`&&await this.renderExplorerChart())}async renderExplorerChart(){let e=document.getElementById(`explorer-chart`);if(e&&this.queryResults?.length){this._explorerChart?.destroy(),this._explorerChart=null;try{let{Chart:t,registerables:n}=await v(async()=>{let{Chart:e,registerables:t}=await import(`./chart-C0adGEom.js`);return{Chart:e,registerables:t}},[],import.meta.url);if(t.register(...n),!e.isConnected)return;let r=this.currentQuery,m=r.field===`roundDuration`,g=document.documentElement.getAttribute(`data-theme`)!==`light`,u=g?`#94a3b8`:`#64748b`,c=g?`rgba(255,255,255,0.05)`:`rgba(0,0,0,0.05)`,d=this.queryResults.map(e=>e.label),l=this.queryResults.map(e=>e.value),p=this.queryResults.map(e=>e.color??`#6366f1`),o=m?{callback:e=>i(Number(e))}:{};this._explorerChart=r.groupBy===`month`?new t(e,{type:`line`,data:{labels:d,datasets:[{label:a(r.field,r.metric),data:l,borderColor:`#6366f1`,backgroundColor:`rgba(99,102,241,0.15)`,borderWidth:2,pointRadius:4,fill:!0,tension:.3}]},options:{responsive:!0,maintainAspectRatio:!1,plugins:{legend:{display:!1}},scales:{x:{ticks:{color:u},grid:{color:c}},y:{ticks:{color:u,...o},grid:{color:c}}}}}):new t(e,{type:`bar`,data:{labels:d,datasets:[{label:a(r.field,r.metric),data:l,backgroundColor:p.map(e=>e+`cc`),borderColor:p,borderWidth:1,borderRadius:4}]},options:{indexAxis:`y`,responsive:!0,maintainAspectRatio:!1,plugins:{legend:{display:!1}},scales:{x:{ticks:{color:u,...o},grid:{color:c}},y:{ticks:{color:u},grid:{color:c}}}}})}catch(e){console.warn(`Chart.js failed to load:`,e)}}}async refresh(){let e=this.render();await this.load(),this.active&&this.activeMainTab===`overview`&&this.render()!==e&&this.reRender()}teardown(){this.active=!1,this.destroyCharts()}destroyCharts(){this._winsChart?.destroy(),this._winsChart=null,this._trendChart?.destroy(),this._trendChart=null,this._explorerChart?.destroy(),this._explorerChart=null}async loadGameStats(e){try{let n=await u(e.id),r=document.getElementById(`game-match-count-${e.id}`);r&&(r.textContent=`${t(n.totalMatches)} match${n.totalMatches===1?``:`es`}`)}catch{}}async renderWinsChart(){let e=document.getElementById(`wins-bar-chart`);if(e&&this.playerStats){this._winsChart?.destroy(),this._winsChart=null;try{let{Chart:t,registerables:n}=await v(async()=>{let{Chart:e,registerables:t}=await import(`./chart-C0adGEom.js`);return{Chart:e,registerables:t}},[],import.meta.url);if(t.register(...n),!e.isConnected)return;let r=document.documentElement.getAttribute(`data-theme`)!==`light`,i=r?`#94a3b8`:`#64748b`,m=r?`rgba(255,255,255,0.05)`:`rgba(0,0,0,0.05)`;this._winsChart=new t(e,{type:`bar`,data:{labels:this.playerStats.gameBreakdown.map(e=>e.gameName),datasets:[{label:`Wins`,data:this.playerStats.gameBreakdown.map(e=>e.wins),backgroundColor:`rgba(16,185,129,0.8)`,borderColor:`#10b981`,borderWidth:1,borderRadius:4},{label:`Losses`,data:this.playerStats.gameBreakdown.map(e=>e.losses),backgroundColor:`rgba(239,68,68,0.8)`,borderColor:`#ef4444`,borderWidth:1,borderRadius:4}]},options:{responsive:!0,maintainAspectRatio:!1,plugins:{legend:{labels:{color:i,font:{size:12}}}},scales:{x:{ticks:{color:i},grid:{color:m}},y:{ticks:{color:i,stepSize:1},grid:{color:m},beginAtZero:!0}}}})}catch(e){console.warn(`Chart.js failed to load:`,e)}}}async renderTrendChart(){let e=document.getElementById(`score-line-chart`);if(e&&this.playerStats){this._trendChart?.destroy(),this._trendChart=null;try{let{Chart:t,registerables:n}=await v(async()=>{let{Chart:e,registerables:t}=await import(`./chart-C0adGEom.js`);return{Chart:e,registerables:t}},[],import.meta.url);if(t.register(...n),!e.isConnected)return;let r=document.documentElement.getAttribute(`data-theme`)!==`light`,i=r?`#94a3b8`:`#64748b`,m=r?`rgba(255,255,255,0.05)`:`rgba(0,0,0,0.05)`;this._trendChart=new t(e,{type:`line`,data:{labels:this.playerStats.scoreTrend.map((e,t)=>`Match ${t+1}`),datasets:[{label:`Score`,data:this.playerStats.scoreTrend.map(e=>e.total),borderColor:`#6366f1`,backgroundColor:`rgba(99, 102, 241, 0.15)`,borderWidth:2,pointBackgroundColor:`#6366f1`,pointRadius:4,fill:!0,tension:.3}]},options:{responsive:!0,maintainAspectRatio:!1,plugins:{legend:{display:!1}},scales:{x:{ticks:{color:i},grid:{color:m}},y:{ticks:{color:i},grid:{color:m}}}}})}catch(e){console.warn(`Chart.js failed to load:`,e)}}}_renderCustomTab(){let e=!!this.customApiKey;return`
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
    ${this.customStats.length===0?`<div class="explorer-empty">No custom stats yet. Describe one above and click Generate.</div>`:this.customStats.map(e=>this._renderCustomStatCard(e,this._evaluatedStats.get(e.id))).join(``)}`}async _evaluate(e){if(e.length!==0){for(let[t,n]of await S(e,this.factTable)){this._evaluatedStats.set(t,n);let e=this.customStats.find(e=>e.id===t),r=document.getElementById(`custom-stat-${t}`);e&&r&&(r.outerHTML=this._renderCustomStatCard(e,n))}this._bindStatCards()}}_renderCustomStatCard(n,r){let i=``;return r?r.type===`error`?i=`
        <div class="custom-stat-error">⚠ ${t(r.message)}</div>
        <button class="btn btn-secondary btn-sm mt-2 custom-stat-regenerate" data-stat-id="${t(n.id)}"
          ${this.customApiKey&&!this._customGenerating?``:`disabled`}>↻ Generate again</button>
        ${this.customApiKey?``:`<p class="text-xs text-muted mt-2">Add your Claude API key above first.</p>`}`:r.type===`number`?i=`<div class="stat-big-number">${t(r.value)}</div>`:r.type===`text`?i=`<div class="custom-stat-text-result">${t(r.value)}</div>`:r.type===`table`&&(i=`
        <table class="result-table" style="margin-top:0.75rem">
          <tbody>${r.rows.slice(0,10).map((n,r)=>`
        <tr>
          <td class="result-table-rank">${r+1}</td>
          <td>
            ${n.color?`<span class="player-dot" style="background:${e(n.color)}"></span> `:``}
            ${t(n.label)}
          </td>
          <td class="result-table-val"><strong>${t(n.value)}</strong></td>
        </tr>
      `).join(``)}</tbody>
        </table>
      `):i=`<div class="text-sm text-muted">Working it out…</div>`,`
      <section class="card mb-3" id="custom-stat-${t(n.id)}" aria-label="${t(n.name)}">
        <div class="card-header">
          <div style="flex:1;min-width:0">
            <h3 class="card-title" style="font-size:0.95rem;margin-bottom:0.15rem">${t(n.name)}</h3>
          </div>
          <button class="btn btn-ghost btn-sm custom-stat-delete" data-stat-id="${t(n.id)}"
            aria-label="Delete stat" style="color:var(--danger);flex-shrink:0">🗑</button>
        </div>
        <div class="custom-stat-result">${i}</div>
      </section>
    `}_bindCustomTab(){document.getElementById(`custom-stat-save-key`)?.addEventListener(`click`,()=>{let e=document.getElementById(`custom-stat-api-key`)?.value.trim()??``;e&&(_(e),this.customApiKey=e,this.reRender())}),document.getElementById(`custom-stat-clear-key`)?.addEventListener(`click`,()=>{_(``),this.customApiKey=``,this.reRender()}),document.getElementById(`custom-stat-generate`)?.addEventListener(`click`,async()=>{let e=document.getElementById(`custom-stat-desc`)?.value.trim()??``;if(!e){n(`Describe a stat first`,`error`);return}if(!this.customApiKey){n(`Add your Claude API key first`,`error`);return}this._customGenerating=!0,this.reRender();let t=!1;try{let t=await y(e,this.customApiKey),r={id:Date.now().toString(),name:e.length>60?e.slice(0,57)+`…`:e,description:e,code:t,createdAt:Date.now()};this.customStats=[r,...this.customStats],b(this.customStats),n(`Stat added!`,`success`)}catch(e){t=!0,n(e instanceof Error?e.message:`Failed to generate stat`,`error`)}finally{this._customGenerating=!1,this.reRender();let n=document.getElementById(`custom-stat-desc`);t&&n&&(n.value=e)}}),this._bindStatCards()}_bindStatCards(){document.querySelectorAll(`.custom-stat-regenerate`).forEach(e=>{e.onclick=async()=>{let t=this.customStats.find(t=>t.id===e.dataset.statId);if(t){e.disabled=!0,e.textContent=`⏳ Generating…`;try{t.code=await y(t.description,this.customApiKey),b(this.customStats),await this._evaluate([t])}catch(t){n(t instanceof Error?t.message:`Failed to generate stat`,`error`),e.disabled=!1,e.textContent=`↻ Generate again`}}}}),document.querySelectorAll(`.custom-stat-delete`).forEach(e=>{e.onclick=()=>{let t=e.dataset.statId,n=this.customStats.find(e=>e.id===t);t&&n&&confirm(`Delete the stat "${n.name}"?`)&&(this.customStats=this.customStats.filter(e=>e.id!==t),this._evaluatedStats.delete(t),b(this.customStats),this.reRender())}})}reRender(){if(!this.active)return;this.destroyCharts();let e=document.getElementById(`view-container`);e&&(e.innerHTML=this.render(),this.afterRender())}};export{w as Stats};