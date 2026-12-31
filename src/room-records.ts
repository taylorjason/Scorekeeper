// How a room is stored: one document per player, game and game night, and one
// per match together with its scores. Pure functions, no storage.
import { canonical, emptyRecords, type Records } from './merge';
import type { ScoreEntry } from './types';
import { InvalidDataError, isRecord, validateAppData } from './validate';

const KINDS = ['players', 'games', 'gameNights', 'matches'] as const;

export interface RoomRecord {
  kind: typeof KINDS[number];
  /** The record. Missing for scores whose match no longer exists. */
  data?: object;
  /** Matches only. */
  scores?: Omit<ScoreEntry, 'matchId'>[];
}

/** By document name, such as `matches-12`. */
export type RoomRecords = Map<string, RoomRecord>;

export function splitRecords(data: Records): RoomRecords {
  const result: RoomRecords = new Map();
  for (const kind of KINDS) {
    for (const row of data[kind]) result.set(`${kind}-${row.id}`, { kind, data: row, ...(kind === 'matches' ? { scores: [] } : {}) });
  }
  for (const { matchId, ...score } of [...data.scoreEntries].sort((a, b) => a.id! - b.id!)) {
    const key = `matches-${matchId}`;
    if (!result.has(key)) result.set(key, { kind: 'matches', scores: [] });
    result.get(key)!.scores!.push(score);
  }
  return result;
}

/** Throws InvalidDataError when a document is not what it should be. */
export function joinRecords(records: RoomRecords): Records {
  const data = emptyRecords();
  for (const [name, { kind, data: row, scores }] of records) {
    const id = Number(name.slice(String(kind).length + 1));
    if (!KINDS.includes(kind) || name !== `${kind}-${id}` || (row !== undefined && (!isRecord(row) || row['id'] !== id))) {
      throw new InvalidDataError('The room has a record that is not readable.');
    }
    if (row) (data[kind] as object[]).push(row);
    if (kind !== 'matches') continue;
    if (!Array.isArray(scores) || !scores.every(isRecord)) throw new InvalidDataError('The room has scores that are not readable.');
    data.scoreEntries.push(...scores.map(s => ({ ...s, matchId: id }) as ScoreEntry));
  }
  const { players, games, gameNights, matches, scoreEntries } = validateAppData({ ...data, exportedAt: 0, version: '' });
  return { players, games, gameNights, matches, scoreEntries };
}

/** Documents to write to turn `from` into `to`. Null means deleted. */
export function changedRecords(from: Records, to: Records): Map<string, RoomRecord | null> {
  const old = splitRecords(from), next = splitRecords(to);
  const result = new Map<string, RoomRecord | null>();
  for (const [name, record] of next) {
    if (canonical(record) !== canonical(old.get(name) ?? null)) result.set(name, record);
  }
  for (const name of old.keys()) if (!next.has(name)) result.set(name, null);
  return result;
}
