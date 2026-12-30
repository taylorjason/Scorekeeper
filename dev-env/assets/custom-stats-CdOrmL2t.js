var e=`scorekeeper_custom_stats`,t=`scorekeeper_claude_api_key`;function n(){try{return JSON.parse(localStorage.getItem(e)??`[]`)}catch{return[]}}function r(t){localStorage.setItem(e,JSON.stringify(t))}function i(){return localStorage.getItem(t)??``}function a(e){e?localStorage.setItem(t,e):localStorage.removeItem(t)}var o=`You are a JavaScript code generator for a board game scorekeeper app.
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
- Deduplicate rows where needed (e.g. one row per matchId+playerId for win counts).`;async function s(e,t,n){if(!t.startsWith(`sk-ant-`))throw Error(`Invalid API key format — should start with "sk-ant-"`);let r=JSON.stringify(n.slice(0,5),null,2),i;try{i=await fetch(`https://api.anthropic.com/v1/messages`,{method:`POST`,headers:{"content-type":`application/json`,"x-api-key":t,"anthropic-version":`2023-06-01`,"anthropic-dangerous-direct-browser-access":`true`},body:JSON.stringify({model:`claude-haiku-4-5`,max_tokens:1024,system:o,messages:[{role:`user`,content:`Stat to compute: "${e}"\n\nSample data (first 5 rows):\n${r}\n\nGenerate the JavaScript function body now.`}]})})}catch(e){let t=e instanceof Error?e.message:String(e);throw console.error(`[custom-stats] Network error calling Anthropic API:`,e),Error(`Network error: ${t}. Check your internet connection or try disabling content blockers.`)}if(!i.ok){let e=await i.text();console.error(`[custom-stats] API error`,i.status,e);let t=``;try{t=JSON.parse(e).error?.message??e}catch{t=e}throw Error(`API error ${i.status}: ${t}`)}return((await i.json()).content.find(e=>e.type===`text`)?.text??``).replace(/^```[a-z]*\n?/i,``).replace(/\n?```$/i,``).trim()}function c(e,t){try{let n=Function(`rows`,e)(t);if(typeof n==`number`)return{type:`number`,value:n};if(typeof n==`string`)return{type:`text`,value:n};if(Array.isArray(n)){let e=n.map(e=>{let t=e;return{label:String(t.label??``),value:Number(t.value??0),color:typeof t.color==`string`?t.color:void 0}});return e.sort((e,t)=>t.value-e.value),{type:`table`,rows:e}}return{type:`text`,value:JSON.stringify(n)}}catch(e){return{type:`error`,message:e instanceof Error?e.message:String(e)}}}export{a,n as i,s as n,r as o,i as r,c as t};