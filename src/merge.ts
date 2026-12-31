// Three-way merge of the whole data set: what this device has, what the room
// has, and the last copy both agreed on (the base). Pure functions, no storage.
import { newId } from './ids';
import { computeWinnerIds, DEFAULT_RULES, winnerFields } from './ranking';
import type { AppData, Game, Match, Player, ScoreEntry } from './types';

export const TABLES = ['players', 'games', 'gameNights', 'matches', 'scoreEntries'] as const;
export type TableName = typeof TABLES[number];
export type Records = Pick<AppData, TableName>;
export type Side = 'local' | 'remote';

type Row = { id?: number; createdAt: number };
type Fields = Record<string, unknown>;

export interface Conflict {
  /** Identifies the conflict and both versions of it. */
  key: string;
  /** What clashed, for people. */
  label: string;
}

export interface MergeResult {
  data: Records;
  /** Unresolved when `prefer` was not given. `data` is then not usable. */
  conflicts: Conflict[];
  /** Matches of this device that got a new ID, old → new. */
  movedMatches: Map<number, number>;
  /** Matches deleted on one side but kept, because the other side changed them. */
  restored: string[];
}

export function emptyRecords(): Records {
  return { players: [], games: [], gameNights: [], matches: [], scoreEntries: [] };
}

/** JSON with sorted keys, so records compare equal whatever their key order. */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (typeof value === 'object' && value !== null) {
    const o = value as Fields;
    return `{${Object.keys(o).filter(k => o[k] !== undefined).sort()
      .map(k => `${JSON.stringify(k)}:${canonical(o[k])}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

const same = (a: unknown, b: unknown): boolean => canonical(a) === canonical(b);
const byId = <T extends Row>(rows: readonly T[]): Map<number, T> => new Map(rows.map(r => [r.id!, r]));

export interface TableChanges { put: Row[]; remove: number[] }

/** What has to be written and removed to turn `from` into `to`. */
export function changes(from: Records, to: Records): Record<TableName, TableChanges> {
  return Object.fromEntries(TABLES.map(t => {
    const old = byId(from[t] as Row[]);
    const next = byId(to[t] as Row[]);
    return [t, {
      put: [...next.values()].filter(r => !old.has(r.id!) || !same(old.get(r.id!), r)),
      remove: [...old.keys()].filter(id => !next.has(id)),
    }];
  })) as Record<TableName, TableChanges>;
}

export function sameRecords(a: Records, b: Records): boolean {
  return Object.values(changes(a, b)).every(c => c.put.length === 0 && c.remove.length === 0);
}

// ─── IDs ──────────────────────────────────────────────────────────────────────

/** Two records with the same ID that were made separately on two devices are different things. */
function sameThing(table: TableName, a: Row, b: Row): boolean {
  if (a.createdAt !== b.createdAt) return false;
  if (table !== 'scoreEntries') return true;
  const x = a as ScoreEntry, y = b as ScoreEntry;
  return x.matchId === y.matchId && x.playerId === y.playerId && x.roundNumber === y.roundNumber;
}

const nameKey = (s: string): string => s.trim().toLowerCase();

/** Give records added on this device a new ID where the room already uses theirs.
 *  A player or game that both sides added under the same name becomes one. */
function separateIds(base: Records, local: Records, remote: Records) {
  const moved = Object.fromEntries(TABLES.map(t => [t, new Map<number, number>()])) as Record<TableName, Map<number, number>>;
  const absorbed = { players: new Set<number>(), games: new Set<number>() };

  for (const t of TABLES) {
    const b = byId(base[t] as Row[]), l = byId(local[t] as Row[]), r = byId(remote[t] as Row[]);
    const isShared = (id: number) => b.has(id) || (l.has(id) && r.has(id) && sameThing(t, l.get(id)!, r.get(id)!));

    for (const [id, row] of l) {
      if (isShared(id)) continue;
      if (t === 'players' || t === 'games') {
        const twin = [...r.values()].find(x => !isShared(x.id!) && ![...moved[t].values()].includes(x.id!) && (t === 'players'
          ? nameKey((x as Player).displayName) === nameKey((row as Player).displayName)
          : nameKey((x as Game).name) === nameKey((row as Game).name) && (x as Game).scoringMode === (row as Game).scoringMode));
        if (twin) {
          moved[t].set(id, twin.id!);
          absorbed[t].add(id);
          continue;
        }
      }
      if (r.has(id)) moved[t].set(id, newId());
    }
  }

  const to = (t: TableName, id: number): number => moved[t].get(id) ?? id;
  const player = (id: number): number => to('players', id);
  const result: Records = {
    players: local.players.filter(p => !absorbed.players.has(p.id!)).map(p => ({ ...p, id: player(p.id!) })),
    games: local.games.filter(g => !absorbed.games.has(g.id!)).map(g => ({ ...g, id: to('games', g.id!) })),
    gameNights: local.gameNights.map(n => ({ ...n, id: to('gameNights', n.id!) })),
    matches: local.matches.map(m => ({
      ...m,
      id: to('matches', m.id!),
      gameNightId: to('gameNights', m.gameNightId),
      gameId: to('games', m.gameId),
      playerIds: m.playerIds.map(player),
      ...(m.winnerId != null ? { winnerId: player(m.winnerId) } : {}),
      ...(m.winnerIds ? { winnerIds: m.winnerIds.map(player) } : {}),
    })),
    scoreEntries: local.scoreEntries.map(e => ({
      ...e, id: to('scoreEntries', e.id!), matchId: to('matches', e.matchId), playerId: player(e.playerId),
    })),
  };
  // A twin is now the room's record on both sides
  for (const t of ['players', 'games'] as const) {
    const twins = new Set([...absorbed[t]].map(id => moved[t].get(id)));
    (result[t] as Row[]).push(...(remote[t] as Row[]).filter(x => twins.has(x.id!)));
  }
  return { local: result, movedMatches: moved.matches };
}

// ─── Records ──────────────────────────────────────────────────────────────────

// Fields that only make sense together, so they are taken from one side.
const FIELD_GROUPS: Partial<Record<TableName, string[][]>> = {
  matches: [['status', 'winnerId', 'winnerIds'], ['playerIds', 'firstDealerIndex']],
  scoreEntries: [['value', 'note']],
};

/** Merge two changed versions field by field. `clash` is called for fields both sides changed. */
function mergeRow(table: TableName, base: Row | undefined, local: Row, remote: Row, clash: () => Side): Row {
  const b = (base ?? {}) as Fields, l = local as unknown as Fields, r = remote as unknown as Fields;
  const groups = FIELD_GROUPS[table] ?? [];
  const singles = new Set([...Object.keys(b), ...Object.keys(l), ...Object.keys(r)].filter(k => !groups.flat().includes(k)));
  const result: Fields = {};
  for (const group of [...groups, ...[...singles].map(k => [k])]) {
    const pick = (o: Fields) => group.map(k => o[k]);
    let from = r;
    if (same(pick(l), pick(r)) || same(pick(l), pick(b))) from = r;
    else if (same(pick(r), pick(b))) from = l;
    else if (group[0] === 'roundComment') from = commentTime(l) > commentTime(r) ? l : r; // the newest one is showing
    else if (group[0] === 'startedAt') from = Number(l['startedAt'] ?? Infinity) < Number(r['startedAt'] ?? Infinity) ? l : r;
    else from = clash() === 'local' ? l : r;
    for (const k of group) if (from[k] !== undefined) result[k] = from[k];
  }
  return result as unknown as Row;
}

const commentTime = (m: Fields): number => (m['roundComment'] as Match['roundComment'])?.createdAt ?? 0;

// ─── Merge ────────────────────────────────────────────────────────────────────

export function mergeData(base: Records | null, localIn: Records, remote: Records, prefer?: Side): MergeResult {
  const b = base ?? emptyRecords();
  const { local, movedMatches } = separateIds(b, localIn, remote);
  const conflicts: Conflict[] = [];
  const clash = (label: string, l: unknown, r: unknown): Side => {
    conflicts.push({ key: canonical([label, l ?? null, r ?? null]), label });
    return prefer ?? 'remote';
  };

  const all = [remote, local, b];
  const find = <T extends TableName>(t: T, id: number): Records[T][number] | undefined => {
    for (const d of all) {
      const row = (d[t] as Row[]).find(x => x.id === id);
      if (row) return row as Records[T][number];
    }
    return undefined;
  };
  const matchLabel = (id: number): string => {
    const m = find('matches', id);
    const game = m && find('games', m.gameId)?.name;
    const night = m && find('gameNights', m.gameNightId)?.title;
    return [game ?? 'a match', night].filter(Boolean).join(', ');
  };
  const rowLabel = (t: TableName, row: Row): string => {
    switch (t) {
      case 'players': return `Player ${(row as Player).displayName}`;
      case 'games': return `Game ${(row as Game).name}`;
      case 'gameNights': return `Night ${(row as Records['gameNights'][number]).title}`;
      case 'matches': return matchLabel(row.id!);
      case 'scoreEntries': {
        const e = row as ScoreEntry;
        return `Round ${e.roundNumber} of ${matchLabel(e.matchId)}`;
      }
    }
  };

  // A match deleted on one side stays deleted, with its scores, unless the other
  // side scored or changed it: then all of it is kept.
  const restored: string[] = [];
  const wholeMatch = new Map<number, Side>();
  const unit = (d: Records, id: number) => {
    const m = d.matches.find(x => x.id === id);
    return m && [{ ...m, roundComment: undefined, startedAt: undefined }, d.scoreEntries.filter(e => e.matchId === id).sort((x, y) => x.id! - y.id!)];
  };
  const localMatches = byId(local.matches), remoteMatches = byId(remote.matches);
  for (const m of b.matches) {
    const onLocal = localMatches.has(m.id!), onRemote = remoteMatches.has(m.id!);
    if (onLocal === onRemote) continue;
    const kept = onLocal ? local : remote;
    const deleted = same(unit(kept, m.id!), unit(b, m.id!));
    wholeMatch.set(m.id!, onLocal === deleted ? 'remote' : 'local');
    if (!deleted) restored.push(matchLabel(m.id!));
  }

  const data = emptyRecords();
  for (const t of TABLES) {
    const bt = byId(b[t] as Row[]), lt = byId(local[t] as Row[]), rt = byId(remote[t] as Row[]);
    const out: Row[] = [];
    for (const id of new Set([...bt.keys(), ...lt.keys(), ...rt.keys()])) {
      const [x, l, r] = [bt.get(id), lt.get(id), rt.get(id)];
      const matchId = t === 'matches' ? id : t === 'scoreEntries' ? ((l ?? r ?? x) as ScoreEntry).matchId : undefined;
      const side = matchId !== undefined ? wholeMatch.get(matchId) : undefined;
      let row: Row | undefined;
      if (side) row = side === 'local' ? l : r;
      else if (l && r) {
        row = same(l, r) ? r : mergeRow(t, x, l, r, () => clash(rowLabel(t, r), l, r));
      } else if (!x) row = l ?? r; // added on one side
      else if (!l && !r) row = undefined;
      else {
        const kept = (l ?? r)!;
        if (same(kept, x)) row = undefined; // deleted on one side, untouched on the other
        else if (t === 'scoreEntries') row = clash(rowLabel(t, kept), l, r) === 'local' ? l : r;
        else row = kept; // deleted on one side, edited on the other: the edit survives
      }
      if (row) out.push(row);
    }
    (data[t] as Row[]) = out.sort((p, q) => p.id! - q.id!);
  }

  resolveDoubleRounds(data, b, local, remote, (matchId, round, l, r) => clash(`Round ${round} of ${matchLabel(matchId)}`, l, r));

  // A match someone added or changed keeps the records it needs, even if they were deleted elsewhere
  const baseMatches = byId(b.matches);
  for (const m of data.matches) {
    const need: [TableName, number][] = [['gameNights', m.gameNightId]];
    if (!same(m, baseMatches.get(m.id!)) || wholeMatch.has(m.id!)) need.push(['games', m.gameId], ...m.playerIds.map(id => ['players', id] as [TableName, number]));
    for (const [t, id] of need) {
      const rows = data[t] as Row[];
      if (rows.some(x => x.id === id)) continue;
      const row = find(t, id);
      if (row) rows.push(row);
    }
  }

  // Scores from one side can change a result the other side stored
  if (!same(data.scoreEntries, local.scoreEntries) && !same(data.scoreEntries, remote.scoreEntries)) {
    data.matches = data.matches.map(m => {
      if (m.status !== 'completed') return m;
      const scores = (d: Records) => d.scoreEntries.filter(e => e.matchId === m.id).sort((p, q) => p.id! - q.id!);
      const now = scores(data);
      if (same(now, scores(local)) || same(now, scores(remote))) return m;
      return { ...m, ...winnerFields(computeWinnerIds(data.games.find(g => g.id === m.gameId) ?? DEFAULT_RULES, m.playerIds, now)) };
    });
  }

  // One entry can report several clashing fields
  const unique = [...new Map(conflicts.map(c => [c.key, c])).values()];
  return { data, conflicts: prefer ? [] : unique, movedMatches, restored };
}

/** Two devices saving the same round of a match each add their own entries for it. */
function resolveDoubleRounds(
  data: Records, base: Records, local: Records, remote: Records,
  ask: (matchId: number, round: number, l: ScoreEntry[], r: ScoreEntry[]) => Side,
): void {
  const inBase = byId(base.scoreEntries), inLocal = byId(local.scoreEntries), inRemote = byId(remote.scoreEntries);
  const added = new Map<string, { local: ScoreEntry[]; remote: ScoreEntry[] }>();
  for (const e of data.scoreEntries) {
    const l = inLocal.has(e.id!), r = inRemote.has(e.id!);
    if (inBase.has(e.id!) || l === r) continue;
    const key = `${e.matchId}:${e.roundNumber}`;
    const both = added.get(key) ?? { local: [], remote: [] };
    (l ? both.local : both.remote).push(e);
    added.set(key, both);
  }
  const drop = new Set<number>();
  for (const { local: l, remote: r } of added.values()) {
    const overlap = l.filter(e => r.some(x => x.playerId === e.playerId));
    if (overlap.length === 0) continue;
    const scores = (rows: ScoreEntry[]) => rows.map(e => [e.playerId, e.value, e.note ?? '']).sort((p, q) => Number(p[0]) - Number(q[0]));
    const loser = same(scores(l), scores(r)) ? l
      : ask(l[0].matchId, l[0].roundNumber, l, r) === 'local' ? r : l;
    loser.forEach(e => drop.add(e.id!));
  }
  data.scoreEntries = data.scoreEntries.filter(e => !drop.has(e.id!));
}

/** For a device that synced before the base copy existed: work out what it has
 *  changed since `lastSync`. New records count as unsynced; anything else that
 *  differs is treated as older than the room. */
export function guessBase(local: Records, remote: Records, lastSync: number): Records {
  const base = emptyRecords();
  for (const t of TABLES) {
    const r = byId(remote[t] as Row[]);
    (base[t] as Row[]) = (local[t] as Row[]).filter(row => {
      const other = r.get(row.id!);
      return other ? sameThing(t, row, other) : row.createdAt <= lastSync;
    });
  }
  return base;
}
