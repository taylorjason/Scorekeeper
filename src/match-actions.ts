// Changes to a match that must be all or nothing. Each reads the stored scores
// again inside its transaction, because a screen may be out of date.
import { db, notifyChange } from './db';
import { computeWinnerIds, DEFAULT_RULES, winnerFields } from './ranking';
import type { RoundEntryDraft } from './round-entry';
import type { Match, ScoreEntry } from './types';

/** The match moved on (another tab or device) since the screen was drawn. */
export class MatchChangedError extends Error {
  override name = 'MatchChangedError';
  constructor(readonly status: Match['status'], readonly latestRound: number) {
    super('The match changed in the meantime');
  }
}

const latest = (entries: ScoreEntry[]): number => entries.reduce((max, e) => Math.max(max, e.roundNumber), 0);

async function read(matchId: number) {
  const match = await db.matches.get(matchId);
  if (!match) throw new Error('This match was deleted');
  const [game, entries] = [
    await db.games.get(match.gameId),
    await db.scoreEntries.where('matchId').equals(matchId).toArray(),
  ];
  return { match, game: game ?? DEFAULT_RULES, entries };
}

function inTransaction<T>(fn: () => Promise<T>): Promise<T> {
  return db.transaction('rw', db.matches, db.games, db.scoreEntries, fn);
}

/** Save all scores of a round. Finishes the match after its last named round. */
export async function saveRound(matchId: number, round: number, drafts: RoundEntryDraft[]): Promise<{ finished: boolean }> {
  const finished = await inTransaction(async () => {
    const { match, game, entries } = await read(matchId);
    if (match.status !== 'active' || latest(entries) !== round - 1) throw new MatchChangedError(match.status, latest(entries));
    const createdAt = Date.now();
    const added: ScoreEntry[] = drafts.map(d => ({ matchId, roundNumber: round, createdAt, ...d }));
    await db.scoreEntries.bulkAdd(added);

    const isLast = game.scoringMode !== 'phase10' && !!game.roundLabels?.length && round >= game.roundLabels.length;
    if (isLast) await complete(match, game, [...entries, ...added]);
    return isLast;
  });
  notifyChange();
  return { finished };
}

async function complete(match: Match, game: Parameters<typeof computeWinnerIds>[0], entries: ScoreEntry[]): Promise<number[]> {
  const winners = computeWinnerIds(game, match.playerIds, entries);
  await db.matches.update(match.id!, { status: 'completed', ...winnerFields(winners) });
  return winners;
}

/** Finish with the stored scores. Returns the winners, or null if there are no scores yet. */
export async function finishMatch(matchId: number): Promise<number[] | null> {
  const winners = await inTransaction(async () => {
    const { match, game, entries } = await read(matchId);
    return entries.length > 0 ? complete(match, game, entries) : null;
  });
  if (winners) notifyChange();
  return winners;
}

/** Remove a round, only if it still is the latest one. */
export async function undoRound(matchId: number, round: number): Promise<void> {
  await inTransaction(async () => {
    const { match, entries } = await read(matchId);
    if (match.status !== 'active' || latest(entries) !== round) throw new MatchChangedError(match.status, latest(entries));
    await db.scoreEntries.bulkDelete(entries.filter(e => e.roundNumber === round).map(e => e.id!));
  });
  notifyChange();
}

/** Change one score. A completed match gets its winners worked out again. */
export async function editScore(entryId: number, value: number): Promise<void> {
  await inTransaction(async () => {
    const entry = await db.scoreEntries.get(entryId);
    if (!entry) throw new Error('This score was deleted');
    await db.scoreEntries.update(entryId, { value });
    await updateWinners(entry.matchId);
  });
  notifyChange();
}

async function updateWinners(matchId: number): Promise<void> {
  const { match, game, entries } = await read(matchId);
  if (match.status === 'completed' && entries.length > 0) await complete(match, game, entries);
}

/** Work out the winners of a game's completed matches again, after its scoring mode changed. */
export async function updateGameWinners(gameId: number): Promise<void> {
  await inTransaction(async () => {
    for (const match of await db.matches.where('gameId').equals(gameId).toArray()) await updateWinners(match.id!);
  });
  notifyChange();
}
