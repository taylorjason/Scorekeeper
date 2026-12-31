import Dexie, { type Table } from 'dexie';
import { scopedName } from './storage';
import { validateAppData } from './validate';
import { changes, TABLES, type Records } from './merge';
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

function notifyChange(): void {
  window.dispatchEvent(new CustomEvent('scorekeeper:datachanged'));
}

// ─── Players ────────────────────────────────────────────────────────────────

export async function getPlayers(): Promise<Player[]> {
  return db.players.toArray();
}

export async function getActivePlayers(): Promise<Player[]> {
  const all = await db.players.toArray();
  return all.filter(p => p.active);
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

export async function deletePlayer(id: number): Promise<void> {
  await db.players.delete(id);
  notifyChange();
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

export async function deleteGame(id: number): Promise<void> {
  await db.games.delete(id);
  notifyChange();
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

export async function getGameNights(): Promise<GameNight[]> {
  return db.gameNights.orderBy('createdAt').reverse().toArray();
}

export async function getGameNight(id: number): Promise<GameNight | undefined> {
  return db.gameNights.get(id);
}

export async function deleteGameNight(id: number): Promise<void> {
  // Delete all associated matches and score entries
  const matches = await db.matches.where('gameNightId').equals(id).toArray();
  for (const match of matches) {
    if (match.id !== undefined) {
      await db.scoreEntries.where('matchId').equals(match.id).delete();
    }
  }
  await db.matches.where('gameNightId').equals(id).delete();
  await db.gameNights.delete(id);
  notifyChange();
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
    delete (m as Partial<Match>).winnerId;
  });
  notifyChange();
}

export async function getMatch(id: number): Promise<Match | undefined> {
  return db.matches.get(id);
}

export async function getMatchesForNight(gameNightId: number): Promise<Match[]> {
  return db.matches.where('gameNightId').equals(gameNightId).toArray();
}

export async function getActiveMatch(): Promise<Match | undefined> {
  return db.matches.where('status').equals('active').first();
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

export async function updateScoreEntry(id: number, changes: Partial<ScoreEntry>): Promise<void> {
  await db.scoreEntries.update(id, changes);
  notifyChange();
}

export async function deleteLastScoreEntry(matchId: number): Promise<boolean> {
  const entries = await db.scoreEntries
    .where('matchId')
    .equals(matchId)
    .sortBy('createdAt');
  if (entries.length === 0) return false;

  const maxRound = Math.max(...entries.map(e => e.roundNumber));

  const toDelete = entries.filter(e => e.roundNumber === maxRound);
  for (const entry of toDelete) {
    if (entry.id !== undefined) await db.scoreEntries.delete(entry.id);
  }

  notifyChange();
  return true;
}

// ─── Stats ────────────────────────────────────────────────────────────────────

export interface PlayerGameStats {
  gameId: number;
  gameName: string;
  wins: number;
  losses: number;
  avgScore: number;
  gamesPlayed: number;
}

export async function computePlayerStats(playerId: number): Promise<{
  totalWins: number;
  totalLosses: number;
  winRate: number;
  avgScore: number;
  gamesPlayed: number;
  gameBreakdown: PlayerGameStats[];
}> {
  const matches = await db.matches
    .where('status')
    .equals('completed')
    .toArray();

  // Filter matches this player participated in
  const playerMatches = matches.filter(m => m.playerIds.includes(playerId));

  if (playerMatches.length === 0) {
    return {
      totalWins: 0,
      totalLosses: 0,
      winRate: 0,
      avgScore: 0,
      gamesPlayed: 0,
      gameBreakdown: [],
    };
  }

  let totalWins = 0;
  let totalLosses = 0;
  let totalScore = 0;
  let scoreCount = 0;

  const gameMap: Map<number, PlayerGameStats> = new Map();

  for (const match of playerMatches) {
    if (match.gameId === undefined) continue;

    const isWin = match.winnerId === playerId;
    if (isWin) totalWins++;
    else totalLosses++;

    // Get entries for this match and player
    const entries = await db.scoreEntries
      .where('matchId')
      .equals(match.id!)
      .toArray();
    const playerEntries = entries.filter(e => e.playerId === playerId);
    const matchTotal = playerEntries.reduce((sum, e) => sum + e.value, 0);
    if (playerEntries.length > 0) {
      totalScore += matchTotal;
      scoreCount++;
    }

    // Per-game breakdown
    const existing = gameMap.get(match.gameId) ?? {
      gameId: match.gameId,
      gameName: '',
      wins: 0,
      losses: 0,
      avgScore: 0,
      gamesPlayed: 0,
    };
    existing.gamesPlayed++;
    if (isWin) existing.wins++;
    else existing.losses++;
    // We'll compute avgScore after
    gameMap.set(match.gameId, existing);
  }

  // Fetch game names
  const games = await db.games.toArray();
  const gameNameMap = new Map(games.map(g => [g.id!, g.name]));

  const gameBreakdown: PlayerGameStats[] = [];
  for (const [gameId, stats] of gameMap.entries()) {
    stats.gameName = gameNameMap.get(gameId) ?? 'Unknown';
    // Compute avgScore per game
    const gameMatches = playerMatches.filter(m => m.gameId === gameId);
    let gameScore = 0;
    let gameScoreCount = 0;
    for (const gm of gameMatches) {
      const entries = await db.scoreEntries
        .where('matchId')
        .equals(gm.id!)
        .toArray();
      const pe = entries.filter(e => e.playerId === playerId);
      if (pe.length > 0) {
        gameScore += pe.reduce((s, e) => s + e.value, 0);
        gameScoreCount++;
      }
    }
    stats.avgScore = gameScoreCount > 0 ? Math.round(gameScore / gameScoreCount) : 0;
    gameBreakdown.push(stats);
  }

  return {
    totalWins,
    totalLosses,
    winRate: playerMatches.length > 0
      ? Math.round((totalWins / playerMatches.length) * 100)
      : 0,
    avgScore: scoreCount > 0 ? Math.round(totalScore / scoreCount) : 0,
    gamesPlayed: playerMatches.length,
    gameBreakdown,
  };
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

  return {
    players,
    games,
    gameNights,
    matches,
    scoreEntries,
    exportedAt: Date.now(),
    version: '1.0.0',
  };
}

/** Replace all data. Throws InvalidDataError, before anything is cleared, if `input` is not a valid export. */
export async function importAll(input: unknown): Promise<void> {
  const data = validateAppData(input);
  await rewriteAll(() => data);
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
    const next = change(current);
    if (!next) return;
    const diff = changes(current, next);
    for (const [i, t] of TABLES.entries()) {
      await tables[i].bulkDelete(diff[t].remove);
      await tables[i].bulkPut(diff[t].put as never[]);
    }
  });
}
