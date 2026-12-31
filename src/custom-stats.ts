import { storage } from './storage';
import { runSandboxed } from './sandbox';
import type { StatRow } from './query-engine';

export interface CustomStat {
  id: string;
  name: string;
  description: string;
  code: string;         // JS function body; receives `rows: StatRow[]`. Only run it with evalCustomStats()
  createdAt: number;
}

export type CustomStatResult =
  | { type: 'number';  value: number }
  | { type: 'table';   rows: { label: string; value: number; color?: string }[] }
  | { type: 'text';    value: string }
  | { type: 'error';   message: string };

const LS_STATS_KEY = 'scorekeeper_custom_stats';
const LS_API_KEY   = 'scorekeeper_claude_api_key';

export function loadCustomStats(): CustomStat[] {
  try { return JSON.parse(storage.getItem(LS_STATS_KEY) ?? '[]') as CustomStat[]; }
  catch { return []; }
}

export function saveCustomStats(stats: CustomStat[]): void {
  storage.setItem(LS_STATS_KEY, JSON.stringify(stats));
}

export function loadApiKey(): string  { return storage.getItem(LS_API_KEY) ?? ''; }
export function saveApiKey(key: string): void {
  if (key) storage.setItem(LS_API_KEY, key);
  else storage.removeItem(LS_API_KEY);
}

// ─── Code generation ───────────────────────────────────────────────────────────

const SCHEMA_DESC = `interface StatRow {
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
}`;

const SYSTEM_PROMPT = `You are a JavaScript code generator for a board game scorekeeper app.
Generate the body of a JavaScript function that receives \`rows\` (StatRow[]) and returns one of:
- A number (single aggregate value)
- An array of { label: string, value: number, color?: string } objects (ranked list, already sorted descending)
- A string (narrative answer)

StatRow schema:
${SCHEMA_DESC}

Rules:
- Output ONLY the raw JavaScript function body — no function declaration, no markdown fences, no explanation.
- The last statement must be a return statement.
- Use only standard JS (no import/require/fetch/async).
- Deduplicate rows where needed (e.g. one row per matchId+playerId for win counts).`;

// Invented, so nobody's name, notes or scores leave this device
const SAMPLE_ROWS: StatRow[] = [
  ['Player A', 1, 12, false, true], ['Player B', 2, 0, true, false],
].map(([playerName, playerId, value, isFirstOut, isWinner]) => ({
  entryId: 100 + Number(playerId), playerId: Number(playerId), playerName: String(playerName), playerColor: '#3b82f6',
  matchId: 7, gameId: 3, gameName: 'Example Game', scoringMode: 'high', nightId: 5, nightDate: '2026-01-31',
  roundNumber: 1, value: Number(value), entryCreatedAt: 1769889600000, matchIndexInNight: 0, playerCount: 2,
  matchPlayerIds: [1, 2], isFirstOut: !!isFirstOut, isWinner: !!isWinner, roundDuration: 240000,
  dayOfWeek: 6, month: 1, year: 2026, quarter: 1,
}));

export async function generateStatCode(
  description: string,
  apiKey: string,
): Promise<string> {
  if (!apiKey.startsWith('sk-ant-')) {
    throw new Error('Invalid API key format — should start with "sk-ant-"');
  }

  const sample = JSON.stringify(SAMPLE_ROWS, null, 2);

  let resp: Response;
  try {
    resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5',
        max_tokens: 1024,
        system: SYSTEM_PROMPT,
        messages: [{
          role: 'user',
          content: `Stat to compute: "${description}"\n\nInvented sample rows:\n${sample}\n\nGenerate the JavaScript function body now.`,
        }],
      }),
    });
  } catch (networkErr) {
    // Network-level failure (CORS, no internet, DNS, content blocker)
    const msg = networkErr instanceof Error ? networkErr.message : String(networkErr);
    console.error('[custom-stats] Network error calling Anthropic API:', networkErr);
    throw new Error(`Network error: ${msg}. Check your internet connection or try disabling content blockers.`);
  }

  if (!resp.ok) {
    const body = await resp.text();
    console.error('[custom-stats] API error', resp.status, body);
    let detail = '';
    try { detail = (JSON.parse(body) as { error?: { message?: string } }).error?.message ?? body; }
    catch { detail = body; }
    throw new Error(`API error ${resp.status}: ${detail}`);
  }

  const data = await resp.json() as { content: Array<{ type: string; text: string }> };
  const text = data.content.find(c => c.type === 'text')?.text ?? '';
  return text.replace(/^```[a-z]*\n?/i, '').replace(/\n?```$/i, '').trim();
}

// ─── Evaluation ────────────────────────────────────────────────────────────────

/** Work out saved stats. The code runs in a sandbox, see src/sandbox.ts. */
export async function evalCustomStats(stats: CustomStat[], rows: StatRow[]): Promise<Map<string, CustomStatResult>> {
  const values = await runSandboxed(stats.map(s => s.code), rows);
  return new Map(stats.map((s, i) => [s.id, toResult(values[i])]));
}

function toResult(value: unknown): CustomStatResult {
  if (value instanceof Error) return { type: 'error', message: value.message };
  if (typeof value === 'number') return { type: 'number', value };
  if (typeof value === 'string') return { type: 'text', value: value.slice(0, 2000) };
  if (Array.isArray(value)) {
    const rows = value.map(r => {
      const o = (r ?? {}) as Record<string, unknown>;
      return {
        label: String(o['label'] ?? ''),
        value: Number(o['value'] ?? 0),
        color: typeof o['color'] === 'string' ? o['color'] : undefined,
      };
    });
    rows.sort((a, b) => b.value - a.value);
    return { type: 'table', rows };
  }
  return { type: 'text', value: JSON.stringify(value).slice(0, 2000) };
}
