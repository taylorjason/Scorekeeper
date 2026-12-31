import Dexie, { type Table } from 'dexie';
import { newId } from './ids';
import { scopedName } from './storage';
import { FALLBACK_COLOR, matchStart } from './utils';
import { repairRecords, validateAppData } from './validate';
import { changes, emptyRecords, TABLES, type Records } from './merge';
import type { Player, Game, GameNight, Match, ScoreEntry, StatSnapshot, AppData, RoundComment } from './types';

export class ScorekeeperDB extends Dexie {
  players!: Table<Player, number>;
  games!: Table<Game, number>;
  gameNights!: Table<GameNight, number>;
  matches!: Table<Match, number>;
  scoreEntries!: Table<ScoreEntry, number>;
  statSnapshots!: Table<StatSnapshot, number>;

  constructor() {
    super(scopedName('ScorekeeperDB'));
    // Dexie v3 multiplies declared versions by 10 internally (version 1 → IDB 10,
    // version 2 → IDB 20). Keep version 1 so existing IDB-10 browsers upgrade
    // cleanly, and add version 2 so browsers already at IDB-20 open without error.
    this.version(1).stores({
      players: '++id, displayName, active, createdAt',
      games: '++id, name, scoringMode, createdAt',
      gameNights: '++id, date, createdAt',
      matches: '++id, gameNightId, gameId, status, winnerId, createdAt',
      scoreEntries: '++id, matchId, playerId, roundNumber, createdAt',
      statSnapshots: '++id, playerId, gameId, lastPlayed',
    });
    this.version(2).stores({
      players: '++id, displayName, active, createdAt',
      games: '++id, name, scoringMode, createdAt',
      gameNights: '++id, date, createdAt',
      matches: '++id, gameNightId, gameId, status, winnerId, createdAt',
      scoreEntries: '++id, matchId, playerId, roundNumber, createdAt',
      statSnapshots: '++id, playerId, gameId, lastPlayed',
    });
  }
}

export const db = new ScorekeeperDB();

for (const name of TABLES) {
  // Instead of the next number, which another device could hand out too
  db.table<unknown, number>(name).hook('creating', id => id ?? newId());
}

export function notifyChange(): void {
  window.dispatchEvent(new CustomEvent('scorekeeper:datachanged'));
}

// ─── Players ────────────────────────────────────────────────────────────────

export async function getPlayers(): Promise<Player[]> {
  return db.players.toArray();
}

/** The players with these IDs, in that order, with a stand-in for deleted ones. */
export async function getPlayersById(ids: number[]): Promise<Player[]> {
  const found = await db.players.bulkGet(ids);
  return found.map((p, i) => p ?? deletedPlayer(ids[i]));
}

export function deletedPlayer(id: number): Player {
  return { id, displayName: 'Deleted player', color: FALLBACK_COLOR, active: false, createdAt: 0 };
}

export function deletedGame(id: number): Game {
  return { id, name: 'Deleted game', scoringMode: 'high', createdAt: 0 };
}

export async function createPlayer(data: Omit<Player, 'id'>): Promise<number> {
  const id = await db.players.add(data);
  notifyChange();
  return id;
}

export async function updatePlayer(id: number, changes: Partial<Player>): Promise<void> {
  await db.players.update(id, changes);
  notifyChange();
}

/** Remove a player. One who is in a match is only archived, so the match keeps its history. */
export async function deletePlayer(id: number): Promise<'archived' | 'deleted'> {
  const result = await db.transaction('rw', db.players, db.matches, async () => {
    if (await db.matches.filter(m => m.playerIds.includes(id)).count() > 0) {
      await db.players.update(id, { archived: true, active: false });
      return 'archived';
    }
    await db.players.delete(id);
    return 'deleted';
  });
  notifyChange();
  return result;
}

// ─── Games ──────────────────────────────────────────────────────────────────

export async function getGames(): Promise<Game[]> {
  return db.games.toArray();
}

export async function createGame(data: Omit<Game, 'id'>): Promise<number> {
  const id = await db.games.add(data);
  notifyChange();
  return id;
}

export async function updateGame(id: number, changes: Partial<Game>): Promise<void> {
  await db.games.update(id, changes);
  notifyChange();
}

/** Remove a game. One with matches is only archived, so they keep their name and rules. */
export async function deleteGame(id: number): Promise<'archived' | 'deleted'> {
  const result = await db.transaction('rw', db.games, db.matches, async () => {
    if (await db.matches.where('gameId').equals(id).count() > 0) {
      await db.games.update(id, { archived: true });
      return 'archived';
    }
    await db.games.delete(id);
    return 'deleted';
  });
  notifyChange();
  return result;
}

// ─── Game Nights ─────────────────────────────────────────────────────────────

export async function createGameNight(data: Omit<GameNight, 'id'>): Promise<number> {
  const id = await db.gameNights.add(data);
  notifyChange();
  return id;
}

export async function updateGameNight(id: number, changes: Partial<GameNight>): Promise<void> {
  await db.gameNights.update(id, changes);
  notifyChange();
}

/** All game nights, the newest date first. */
export async function getGameNights(): Promise<GameNight[]> {
  const nights = await db.gameNights.toArray();
  return nights.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

export async function getGameNight(id: number): Promise<GameNight | undefined> {
  return db.gameNights.get(id);
}

export async function deleteGameNight(id: number): Promise<void> {
  await db.transaction('rw', db.gameNights, db.matches, db.scoreEntries, async () => {
    const matchIds = await db.matches.where('gameNightId').equals(id).primaryKeys();
    await removeMatches(matchIds);
    await db.gameNights.delete(id);
  });
  notifyChange();
}

async function removeMatches(ids: number[]): Promise<void> {
  await db.scoreEntries.where('matchId').anyOf(ids).delete();
  await db.matches.bulkDelete(ids);
}

// ─── Matches ─────────────────────────────────────────────────────────────────

export async function createMatch(data: Omit<Match, 'id'>): Promise<number> {
  const id = await db.matches.add(data);
  notifyChange();
  return id;
}

export async function updateMatch(id: number, changes: Partial<Match>): Promise<void> {
  await db.matches.update(id, changes);
  notifyChange();
}

export async function setRoundComment(id: number, roundComment: RoundComment): Promise<void> {
  await updateMatch(id, { roundComment });
}

export async function reopenMatch(id: number): Promise<void> {
  await db.matches.where('id').equals(id).modify((m: Match) => {
    m.status = 'active';
    delete m.winnerId;
    delete m.winnerIds;
  });
  notifyChange();
}

export async function getMatch(id: number): Promise<Match | undefined> {
  return db.matches.get(id);
}

export async function getMatchesForNight(gameNightId: number): Promise<Match[]> {
  return db.matches.where('gameNightId').equals(gameNightId).toArray();
}

export async function deleteMatch(id: number): Promise<void> {
  await db.transaction('rw', db.matches, db.scoreEntries, () => removeMatches([id]));
  notifyChange();
}

/** Note when a match is first opened for scoring, so a later match of the night
 *  doesn't count the earlier ones as part of its first round. */
export async function markStarted(id: number): Promise<number | null> {
  const startedAt = Date.now();
  const marked = await db.transaction('rw', db.matches, db.scoreEntries, async () => {
    const match = await db.matches.get(id);
    if (match?.status !== 'active' || match.startedAt !== undefined) return false;
    if (await db.scoreEntries.where('matchId').equals(id).count() > 0) return false;
    await db.matches.update(id, { startedAt });
    return true;
  });
  if (marked) notifyChange();
  return marked ? startedAt : null;
}

/** The active match used last. */
export async function getActiveMatch(): Promise<Match | undefined> {
  const matches = await db.matches.where('status').equals('active').toArray();
  const last = new Map(matches.map(m => [m.id!, matchStart(m)]));
  await db.scoreEntries.where('matchId').anyOf([...last.keys()])
    .each(e => { last.set(e.matchId, Math.max(last.get(e.matchId)!, e.createdAt)); });
  return matches.sort((a, b) => last.get(b.id!)! - last.get(a.id!)!)[0];
}

// ─── Score Entries ────────────────────────────────────────────────────────────

export async function addScoreEntry(data: Omit<ScoreEntry, 'id'>): Promise<number> {
  const id = await db.scoreEntries.add(data);
  notifyChange();
  return id;
}

export async function getScoreEntriesForMatch(matchId: number): Promise<ScoreEntry[]> {
  return db.scoreEntries.where('matchId').equals(matchId).sortBy('createdAt');
}

// ─── Export / Import ──────────────────────────────────────────────────────────

export async function exportAll(): Promise<AppData> {
  const [players, games, gameNights, matches, scoreEntries] = await Promise.all([
    db.players.toArray(),
    db.games.toArray(),
    db.gameNights.toArray(),
    db.matches.toArray(),
    db.scoreEntries.toArray(),
  ]);

  return repairRecords({
    players,
    games,
    gameNights,
    matches,
    scoreEntries,
    exportedAt: Date.now(),
    version: '1.0.0',
  });
}

/** Replace all data. Throws InvalidDataError, before anything is cleared, if `input` is not a valid export. */
export async function importAll(input: unknown): Promise<void> {
  const data = validateAppData(input);
  await rewriteAll(() => data);
  notifyChange();
}

export async function clearAll(): Promise<void> {
  await rewriteAll(emptyRecords);
  notifyChange();
}

/** Read everything, let `change` decide what it should be, and write only the
 *  records that differ, all in one transaction. Return null to change nothing.
 *  Does not announce the change. */
export async function rewriteAll(change: (current: Records) => Records | null): Promise<void> {
  const tables = TABLES.map(t => db[t] as Table<never, number>);
  await db.transaction('rw', tables, async () => {
    const current = Object.fromEntries(await Promise.all(
      TABLES.map(async (t, i) => [t, await tables[i].toArray()] as const),
    )) as unknown as Records;
    const next = change(repairRecords(current));
    if (!next) return;
    const diff = changes(current, next);
    for (const [i, t] of TABLES.entries()) {
      await tables[i].bulkDelete(diff[t].remove);
      await tables[i].bulkPut(diff[t].put as never[]);
    }
  });
}
