import type { Match, ScoreEntry } from './types';

/** Escape any value for use in HTML text or a quoted attribute. */
export function escHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export const FALLBACK_COLOR = '#64748b';

/** A color that is safe inside a style attribute, always as #rrggbb. */
export function safeColor(color: unknown): string {
  const hex = typeof color === 'string' ? color : '';
  if (/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  if (/^#[0-9a-f]{3}$/i.test(hex)) return '#' + [...hex.slice(1)].map(c => c + c).join('');
  return FALLBACK_COLOR;
}

/** The first letter of a name, escaped, for avatars. */
export function initial(name: unknown): string {
  return escHtml([...String(name ?? '').trim()][0]?.toUpperCase() ?? '?');
}

export function formatDuration(ms: number): string {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  if (m > 0) return `${m}m ${String(sec).padStart(2, '0')}s`;
  return `${sec}s`;
}

/** A running clock: 4:05, or 1:04:05 from an hour. */
export function formatClock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const two = (n: number): string => String(n).padStart(2, '0');
  const [h, m] = [Math.floor(s / 3600), Math.floor((s % 3600) / 60)];
  return h > 0 ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}

/** Today, or `date`, as YYYY-MM-DD on this device's calendar. */
export function localDate(date = new Date()): string {
  const two = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export function matchStart(match: Match): number {
  return match.startedAt ?? match.createdAt;
}

/** How long each round took. Leaves out rounds saved in one go, such as imported ones. */
export function computeRoundDurations(match: Match, entries: ScoreEntry[]): Map<number, number> {
  const roundEnds = new Map<number, number>();
  for (const e of entries) {
    const cur = roundEnds.get(e.roundNumber) ?? 0;
    if (e.createdAt > cur) roundEnds.set(e.roundNumber, e.createdAt);
  }
  const roundNums = [...roundEnds.keys()].sort((a, b) => a - b);
  const result = new Map<number, number>();
  let prevEnd = matchStart(match);
  for (const rn of roundNums) {
    const end = roundEnds.get(rn)!;
    if (end > prevEnd) result.set(rn, end - prevEnd);
    prevEnd = end;
  }
  return result;
}

/** Time spent on the round being played and on the whole match, in ms. Worked out
 *  from synced times only, so every device shows the same. A completed match stops at
 *  its last score; null means its times are unknown, as in imported matches. */
export function matchTimers(match: Match, entries: ScoreEntry[], now = Date.now()): { round: number | null; game: number | null } {
  const lastScore = entries.reduce((max, e) => Math.max(max, e.createdAt), 0);
  const start = matchStart(match);
  if (match.status === 'completed') {
    const lastRound = entries.reduce((max, e) => Math.max(max, e.roundNumber), 0);
    const known = (ms: number | undefined): number | null => (ms !== undefined && ms >= 1000 ? ms : null);
    return { round: known(computeRoundDurations(match, entries).get(lastRound)), game: known(lastScore - start) };
  }
  // Created ahead of time and not opened for scoring yet
  if (match.startedAt === undefined && entries.length === 0) return { round: 0, game: 0 };
  // Another device's clock may be ahead of this one
  return { round: Math.max(0, now - Math.max(start, lastScore)), game: Math.max(0, now - start) };
}
