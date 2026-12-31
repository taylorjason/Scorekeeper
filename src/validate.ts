// Checks data that comes from outside this browser (files, backups, rooms)
// before any of it is stored. Values the screens rely on must have the right
// shape; fields this version doesn't know are kept as they are, so data written
// by a newer version still round-trips.
//
// Older versions saved some fields in other forms, or without a check. Such a
// field is repaired or left out, because one of them must never keep people from
// their scores. Only a record that can't be understood at all is refused.
import { FALLBACK_COLOR, localDate } from './utils';
import type { AppData, Match, ScoringMode } from './types';

/** The message says what is wrong in words that can be shown to a person. */
export class InvalidDataError extends Error {
  override name = 'InvalidDataError';
}

type Rec = Record<string, unknown>;

const MODES: Record<ScoringMode, true> = {
  high: true, low: true, rounds: true, 'finish-order': true, custom: true, phase10: true,
};
const STATUSES: Record<Match['status'], true> = { active: true, completed: true };

const MAX_NAME = 200;
const MAX_TEXT = 10_000;
const MAX_KEY = 50_000; // RoundComment.key lists every score of a round

export function isRecord(v: unknown): v is Rec {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

const isId = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) > 0;
const isRound = (v: unknown): boolean => v === 0 || isId(v); // imports could start at 0
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isText = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;
const isColor = (v: unknown): boolean => typeof v === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v);

export function isIsoDate(v: unknown): v is string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

const optional = (check: (v: unknown) => boolean) => (v: unknown): boolean => v === undefined || v === null || check(v);
const listOf = (check: (v: unknown) => boolean) => (v: unknown): boolean => Array.isArray(v) && v.every(check);
const name = (v: unknown) => isText(v, MAX_NAME);
const text = (v: unknown) => isText(v, MAX_TEXT);

type Checks = Record<string, (v: unknown) => boolean>;

const TABLES: Record<string, { label: string; checks: Checks }> = {
  players: {
    label: 'Player',
    checks: { displayName: name, color: isColor, active: v => typeof v === 'boolean', archived: optional(v => typeof v === 'boolean'), createdAt: isNumber },
  },
  games: {
    label: 'Game',
    checks: {
      name, createdAt: isNumber,
      scoringMode: v => typeof v === 'string' && Object.hasOwn(MODES, v),
      rules: optional(text), targetScore: optional(isNumber), roundLabels: optional(listOf(name)),
      archived: optional(v => typeof v === 'boolean'),
    },
  },
  gameNights: {
    label: 'Game night',
    checks: { title: name, date: isIsoDate, notes: optional(text), createdAt: isNumber },
  },
  matches: {
    label: 'Match',
    checks: {
      // Players, games and nights that no longer exist are fine: old backups refer to deleted ones.
      gameNightId: isId, gameId: isId, playerIds: listOf(isId), createdAt: isNumber,
      status: v => typeof v === 'string' && Object.hasOwn(STATUSES, v),
      startedAt: optional(isNumber),
      winnerId: optional(isId),
      winnerIds: optional(listOf(isId)),
      firstDealerIndex: optional(v => Number.isSafeInteger(v) && (v as number) >= 0),
      roundComment: optional(v => isRecord(v) && isText(v['key'], MAX_KEY) && text(v['text']) && isNumber(v['createdAt'])),
    },
  },
  scoreEntries: {
    label: 'Score',
    checks: { matchId: isId, playerId: isId, roundNumber: isRound, value: isNumber, note: optional(text), createdAt: isNumber },
  },
};

const cutTo = (max: number) => (v: unknown): unknown => (typeof v === 'string' ? v.slice(0, max) : v);
const since = (v: unknown): number => (isNumber(v) ? v : 0);

function repairDate(v: unknown, { createdAt }: Rec): string {
  const day = String(v ?? '').slice(0, 10); // from a full timestamp
  if (isIsoDate(day)) return day;
  const parsed = new Date(String(v ?? ''));
  const result = localDate(Number.isNaN(parsed.getTime()) ? new Date(since(createdAt)) : parsed);
  return isIsoDate(result) ? result : '1970-01-01';
}

/** What to use for a required field that doesn't pass its check. Any other such
 *  field is left out if it is optional, and otherwise makes the record unusable. */
const REPAIRS: Record<string, Record<string, (v: unknown, row: Rec) => unknown>> = {
  players: { displayName: cutTo(MAX_NAME), color: () => FALLBACK_COLOR, active: () => true, createdAt: since },
  games: { name: cutTo(MAX_NAME), rules: cutTo(MAX_TEXT), createdAt: since },
  gameNights: { title: cutTo(MAX_NAME), notes: cutTo(MAX_TEXT), date: repairDate, createdAt: since },
  matches: {
    createdAt: since,
    // The first round comments were saved without a time
    roundComment: v => (isRecord(v) ? { ...v, createdAt: since(v['createdAt']) } : undefined),
  },
  scoreEntries: {
    createdAt: since,
    value: v => (typeof v === 'string' && isNumber(parseFloat(v)) ? parseFloat(v) : 0), // it counted as 0 before
  },
};

function repairRow(table: string, row: unknown): unknown {
  if (!isRecord(row)) return row;
  let result = row;
  for (const [field, ok] of Object.entries(TABLES[table].checks)) {
    if (ok(row[field])) continue;
    const { [field]: _, ...rest } = result;
    const value = REPAIRS[table][field]?.(row[field], row);
    if (ok(value)) result = value === undefined ? rest : { ...rest, [field]: value };
    else if (ok(undefined)) result = rest;
  }
  return result;
}

/** Bring fields from older versions into today's form. Never throws, and leaves the rest as it is. */
export function repairRecords<T extends object>(data: T): T {
  return { ...data, ...Object.fromEntries(Object.keys(TABLES)
    .filter(t => Array.isArray((data as Rec)[t]))
    .map(t => [t, ((data as Rec)[t] as unknown[]).map(row => repairRow(t, row))])) };
}

/** Returns the data with older fields repaired, or throws InvalidDataError. */
export function validateAppData(input: unknown): AppData {
  const data = isRecord(input) ? repairRecords(input) : input;
  if (isRecord(data) && 'game_name' in data) {
    throw new InvalidDataError('This file holds a single game. Use “Import External Game” for it.');
  }
  if (!isRecord(data) || !Object.keys(TABLES).every(t => Array.isArray(data[t]))) {
    throw new InvalidDataError('This is not a Scorekeeper export.');
  }
  for (const [table, { label, checks }] of Object.entries(TABLES)) {
    const ids = new Set<number>();
    (data[table] as unknown[]).forEach((record, i) => {
      if (!isRecord(record)) throw new InvalidDataError(`${label} number ${i + 1} in the list is not readable.`);
      const id = record['id'];
      if (!isId(id)) throw new InvalidDataError(`${label} number ${i + 1} in the list has no valid ID.`);
      if (ids.has(id)) throw new InvalidDataError(`${label} ${id} appears twice.`);
      ids.add(id);
      for (const [field, ok] of Object.entries(checks)) {
        if (!ok(record[field])) throw new InvalidDataError(`${label} ${id} has an invalid “${field}”.`);
      }
    });
  }
  return data as unknown as AppData;
}

/** Text to show for an error from an import. */
export function importErrorMessage(err: unknown): string {
  if (err instanceof InvalidDataError) return `Nothing was imported. ${err.message}`;
  if (err instanceof SyntaxError) return 'Nothing was imported. The file is not valid JSON.';
  return 'Import failed. Your data was not changed.';
}

// ─── Single games from other apps ─────────────────────────────────────────────

/** Throws InvalidDataError unless `data` has the external game format. */
export function validateExternalGame(data: unknown): void {
  if (isRecord(data) && Array.isArray(data['scoreEntries'])) {
    throw new InvalidDataError('This is a full Scorekeeper export. Use “Import Data (JSON)” for it.');
  }
  if (!isRecord(data) || !name(data['game_name']) || !String(data['game_name']).trim()
    || !Array.isArray(data['players']) || data['players'].length === 0) {
    throw new InvalidDataError('The file needs a game_name, a date_played and players.');
  }
  if (!isIsoDate(data['date_played'])) {
    throw new InvalidDataError('The date_played must be a date like 2026-01-31.');
  }
  const names = new Set<string>();
  for (const p of data['players'] as unknown[]) {
    if (!isRecord(p) || !name(p['name']) || !String(p['name']).trim()) throw new InvalidDataError('Every player needs a name.');
    const who = String(p['name']).trim();
    if (names.has(who.toLowerCase())) throw new InvalidDataError(`${who} is listed twice.`);
    names.add(who.toLowerCase());
    if (!Array.isArray(p['round_scores'])) throw new InvalidDataError(`${who} has no round_scores.`);
    const seen = new Set<number>();
    for (const r of p['round_scores'] as unknown[]) {
      if (!isRecord(r) || !isId(r['round_number']) || !isNumber(r['round_score']) || seen.has(r['round_number'])
        || !optional(name)(r['round_name']) || !optional(isId)(r['phase'])) {
        throw new InvalidDataError(`${who} has a round that is not readable.`);
      }
      seen.add(r['round_number']);
    }
  }
}
