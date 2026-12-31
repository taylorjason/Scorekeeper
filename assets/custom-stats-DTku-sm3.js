import{kt as e}from"./index-VlCCNpHW.js";var t=2e3,n=5e3;async function r(e,r){if(e.length===0)return[];let a=document.createElement(`iframe`);a.setAttribute(`sandbox`,`allow-scripts`),a.hidden=!0,a.src=`./sandbox.html`;let o=new Map,s=()=>{},c=e=>{if(e.source!==a.contentWindow)return;let t=e.data;t.ready?s():t.id!==void 0&&o.get(t.id)?.(t)};window.addEventListener(`message`,c);try{await i(n,new Promise(e=>{s=e,document.body.append(a)}));let c=[];for(let[n,s]of e.entries())try{let e=await i(t*2,new Promise(e=>{o.set(n,e),a.contentWindow.postMessage({id:n,code:s,rows:r,timeout:t},`*`)}));if(typeof e.json!=`string`)throw Error(String(e.error??`The code could not run`));c.push(JSON.parse(e.json))}catch(e){c.push(e instanceof Error?e:Error(String(e)))}return c}catch{return e.map(()=>Error(`Custom stats could not start. Check your connection and open this page again.`))}finally{window.removeEventListener(`message`,c),a.remove()}}function i(e,t){let n;return Promise.race([t,new Promise((t,r)=>{n=setTimeout(()=>r(Error(`The code took too long`)),e)})]).finally(()=>clearTimeout(n))}var a=`scorekeeper_custom_stats`,o=`scorekeeper_claude_api_key`;function s(){try{return JSON.parse(e.getItem(a)??`[]`)}catch{return[]}}function c(t){e.setItem(a,JSON.stringify(t))}function l(){return e.getItem(o)??``}function u(t){t?e.setItem(o,t):e.removeItem(o)}var d=`You are a JavaScript code generator for a board game scorekeeper app.
Generate the body of a JavaScript function that receives \`rows\` (StatRow[]) and returns one of:
- A number (single aggregate value)
- An array of { label: string, value: number, color?: string } objects (ranked list, already sorted descending)
- A string (narrative answer)

StatRow schema:
interface StatRow {
  entryId: number;
  playerId: number;
  playerName: string;
  playerColor: string;      // hex like "#ef4444"
  matchId: number;
  gameId: number;
  gameName: string;
  nightId: number;
  nightDate: string;        // "YYYY-MM-DD"
  roundNumber: number;
  value: number;            // round score
  note?: string;
  entryCreatedAt: number;   // timestamp ms
  isFirstOut: boolean;      // first player to go out this round
  isWinner: boolean;        // did this player win the match?
  roundDuration?: number;   // ms; may be undefined
}

Rules:
- Output ONLY the raw JavaScript function body — no function declaration, no markdown fences, no explanation.
- The last statement must be a return statement.
- Use only standard JS (no import/require/fetch/async).
- Deduplicate rows where needed (e.g. one row per matchId+playerId for win counts).`,f=[[`Player A`,1,12,!1,!0],[`Player B`,2,0,!0,!1]].map(([e,t,n,r,i])=>({entryId:100+Number(t),playerId:Number(t),playerName:String(e),playerColor:`#3b82f6`,matchId:7,gameId:3,gameName:`Example Game`,scoringMode:`high`,nightId:5,nightDate:`2026-01-31`,roundNumber:1,value:Number(n),entryCreatedAt:17698896e5,matchIndexInNight:0,playerCount:2,matchPlayerIds:[1,2],isFirstOut:!!r,isWinner:!!i,roundDuration:24e4,dayOfWeek:6,month:1,year:2026,quarter:1}));async function p(e,t){if(!t.startsWith(`sk-ant-`))throw Error(`Invalid API key format — should start with "sk-ant-"`);let n=JSON.stringify(f,null,2),r;try{r=await fetch(`https://api.anthropic.com/v1/messages`,{method:`POST`,headers:{"content-type":`application/json`,"x-api-key":t,"anthropic-version":`2023-06-01`,"anthropic-dangerous-direct-browser-access":`true`},body:JSON.stringify({model:`claude-haiku-4-5`,max_tokens:1024,system:d,messages:[{role:`user`,content:`Stat to compute: "${e}"

Invented sample rows:
${n}

Generate the JavaScript function body now.`}]})})}catch(e){let t=e instanceof Error?e.message:String(e);throw console.error(`[custom-stats] Network error calling Anthropic API:`,e),Error(`Network error: ${t}. Check your internet connection or try disabling content blockers.`)}if(!r.ok){let e=await r.text();console.error(`[custom-stats] API error`,r.status,e);let t=``;try{t=JSON.parse(e).error?.message??e}catch{t=e}throw Error(`API error ${r.status}: ${t}`)}return((await r.json()).content.find(e=>e.type===`text`)?.text??``).replace(/^```[a-z]*\n?/i,``).replace(/\n?```$/i,``).trim()}async function m(e,t){let n=await r(e.map(e=>e.code),t);return new Map(e.map((e,t)=>[e.id,function(e){if(e instanceof Error)return{type:`error`,message:e.message};if(typeof e==`number`)return{type:`number`,value:e};if(typeof e==`string`)return{type:`text`,value:e.slice(0,2e3)};if(Array.isArray(e)){let t=e.map(e=>{let t=e??{};return{label:String(t.label??``),value:Number(t.value??0),color:typeof t.color==`string`?t.color:void 0}});return t.sort((e,t)=>t.value-e.value),{type:`table`,rows:t}}return{type:`text`,value:JSON.stringify(e).slice(0,2e3)}}(n[t])]))}export{u as a,s as i,p as n,c as o,l as r,m as t};