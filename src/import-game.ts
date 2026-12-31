import { db, notifyChange } from './db';
import { updateGameWinners } from './match-actions';
import { computeWinnerIds, lowWins, winnerFields } from './ranking';
import { PLAYER_COLORS } from './constants';
import { validateExternalGame } from './validate';
import type { Game, ScoreEntry, ScoringMode } from './types';

// ─── External format ──────────────────────────────────────────────────────────

interface ExternalRoundScore {
  round_number: number;
  round_name: string;
  round_score: number;
  phase?: number;
  phase_completed?: boolean | null;
  running_total?: number;
}

interface ExternalPlayer {
  name: string;
  final_score: number;
  is_winner: boolean;
  round_scores: ExternalRoundScore[];
}

export interface ExternalGameData {
  game_name: string;
  date_played: string; // YYYY-MM-DD
  is_complete: boolean;
  players: ExternalPlayer[];
}

export interface ImportSummary {
  gameName: string;
  date: string;
  playerCount: number;
  newPlayers: string[];
  roundCount: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** What the file says about how the game is won. `certain` is false when the
 *  marked winner fits neither the highest nor the lowest score. */
function detectScoringMode(data: ExternalGameData): { mode: ScoringMode; certain: boolean } {
  if (data.players.some(p => p.round_scores.some(r => r.phase != null))) return { mode: 'phase10', certain: true };
  const totals = data.players.map(totalOf);
  const [high, low] = [Math.max(...totals), Math.min(...totals)];
  const winners = data.players.filter(p => p.is_winner).map(totalOf);
  if (winners.length === 0 || high === low) return { mode: 'rounds', certain: false };
  if (winners.every(t => t === low)) return { mode: 'low', certain: true };
  return { mode: 'rounds', certain: winners.every(t => t === high) };
}

const totalOf = (p: ExternalPlayer): number => p.round_scores.reduce((sum, r) => sum + r.round_score, 0);

export interface ScoringQuestion {
  gameName: string;
  /** How the saved game with this name is set up, if there is one. */
  savedMode?: ScoringMode;
  /** What the file suggests. Undefined when it is unclear. */
  fileMode?: ScoringMode;
}

/** What to ask before importing, or null when the scoring is clear. */
export async function scoringQuestion(input: unknown): Promise<ScoringQuestion | null> {
  validateExternalGame(input);
  const data = input as ExternalGameData;
  const { mode, certain } = detectScoringMode(data);
  const saved = await findGame(data.game_name);
  if (saved ? !certain || lowWins(saved.scoringMode) === lowWins(mode) : certain) return null; // a saved game settles an unclear file
  return { gameName: data.game_name.trim(), savedMode: saved?.scoringMode, fileMode: certain ? mode : undefined };
}

async function findGame(name: string): Promise<Game | undefined> {
  const key = name.trim().toLowerCase();
  return (await db.games.toArray()).find(g => g.name.trim().toLowerCase() === key);
}

function extractRoundLabels(data: ExternalGameData): string[] | undefined {
  const roundMap = new Map<number, string>();
  for (const player of data.players) {
    for (const r of player.round_scores) {
      if (!roundMap.has(r.round_number)) {
        roundMap.set(r.round_number, String(r.round_name ?? r.round_number));
      }
    }
  }

  const sorted = [...roundMap.entries()].sort((a, b) => a[0] - b[0]);
  const allSequential = sorted.every(([num, name]) => name === String(num));
  if (allSequential) return undefined;

  return sorted.map(([, name]) => name);
}

/** The winners marked in the file. If it marks several, the scores decide between them. */
function resolveWinners(data: ExternalGameData, playerIdMap: Map<string, number>, byScore: number[]): number[] {
  const marked = data.players.filter(p => p.is_winner).map(p => playerIdMap.get(p.name.trim().toLowerCase())!);
  if (marked.length === 0) return byScore;
  const both = marked.filter(id => byScore.includes(id));
  return both.length > 0 ? both : marked;
}

// ─── Main import ──────────────────────────────────────────────────────────────

/** `chosenMode` is the answer to scoringQuestion(). It also corrects a saved game. */
export async function importExternalGame(data: ExternalGameData, chosenMode?: ScoringMode): Promise<ImportSummary> {
  validateExternalGame(data);

  let scoringMode = chosenMode ?? detectScoringMode(data).mode;
  let correctedGameId: number | null = null;
  const roundLabels = extractRoundLabels(data);
  const now = Date.now();

  let summary!: ImportSummary;

  await db.transaction('rw', [db.players, db.games, db.gameNights, db.matches, db.scoreEntries], async () => {
    const newPlayerNames: string[] = [];

    // ── Resolve players ──────────────────────────────────────────────────────
    const existingPlayers = await db.players.toArray();
    const playerLookup = new Map(
      existingPlayers.map(p => [p.displayName.trim().toLowerCase(), p.id!])
    );
    const playerIdMap = new Map<string, number>();

    for (const ep of data.players) {
      const key = ep.name.trim().toLowerCase();
      if (playerLookup.has(key)) {
        playerIdMap.set(key, playerLookup.get(key)!);
      } else {
        const colorIndex = (existingPlayers.length + newPlayerNames.length) % PLAYER_COLORS.length;
        const id = await db.players.add({
          displayName: ep.name.trim(),
          color: PLAYER_COLORS[colorIndex],
          active: true,
          createdAt: now,
        });
        playerIdMap.set(key, id as number);
        newPlayerNames.push(ep.name.trim());
      }
    }

    // ── Resolve game ─────────────────────────────────────────────────────────
    const existingGames = await db.games.toArray();
    const gameNameLower = data.game_name.trim().toLowerCase();
    const existingGame = existingGames.find(g => g.name.trim().toLowerCase() === gameNameLower);
    let gameId: number;

    if (existingGame) {
      gameId = existingGame.id!;
      if (chosenMode && lowWins(chosenMode) !== lowWins(existingGame.scoringMode)) {
        await db.games.update(gameId, { scoringMode: chosenMode });
        correctedGameId = gameId;
      } else {
        scoringMode = existingGame.scoringMode;
      }
    } else {
      const gameData: Omit<Game, 'id'> = {
        name: data.game_name.trim(),
        scoringMode,
        createdAt: now,
      };
      if (roundLabels) gameData.roundLabels = roundLabels;
      gameId = (await db.games.add(gameData)) as number;
    }

    // ── Create GameNight ─────────────────────────────────────────────────────
    const gameNightId = (await db.gameNights.add({
      title: data.game_name.trim(),
      date: data.date_played,
      createdAt: now,
    })) as number;

    // ── Create Match ─────────────────────────────────────────────────────────
    const playerIds = data.players.map(p => playerIdMap.get(p.name.trim().toLowerCase())!);

    const matchId = (await db.matches.add({
      gameNightId,
      gameId,
      playerIds,
      status: data.is_complete ? 'completed' : 'active',
      createdAt: now,
    })) as number;

    // ── Create ScoreEntries ──────────────────────────────────────────────────
    const entries: Omit<ScoreEntry, 'id'>[] = [];
    for (const ep of data.players) {
      const playerId = playerIdMap.get(ep.name.trim().toLowerCase())!;
      for (const r of ep.round_scores) {
        const entry: Omit<ScoreEntry, 'id'> = {
          matchId,
          playerId,
          roundNumber: r.round_number,
          value: r.round_score,
          createdAt: now,
        };
        if (r.phase != null) {
          entry.note = JSON.stringify({ phase: r.phase, completed: !!r.phase_completed });
        }
        entries.push(entry);
      }
    }
    await db.scoreEntries.bulkAdd(entries);
    if (data.is_complete) {
      const byScore = computeWinnerIds({ scoringMode, roundLabels: existingGame?.roundLabels ?? roundLabels }, playerIds, entries);
      await db.matches.update(matchId, winnerFields(resolveWinners(data, playerIdMap, byScore)));
    }

    const maxRound = Math.max(0, ...data.players.flatMap(p => p.round_scores.map(r => r.round_number)));
    summary = {
      gameName: data.game_name.trim(),
      date: data.date_played,
      playerCount: data.players.length,
      newPlayers: newPlayerNames,
      roundCount: maxRound,
    };
  });

  if (correctedGameId !== null) await updateGameWinners(correctedGameId);
  notifyChange();
  return summary;
}
