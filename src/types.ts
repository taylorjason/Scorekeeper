// Player represents a person who plays games
export interface Player {
  id?: number;
  displayName: string;
  color: string; // hex color like "#ef4444"
  active: boolean;
  archived?: boolean; // deleted, but kept because old matches show them
  createdAt: number; // timestamp ms
}

// Scoring modes for games
export type ScoringMode = 'high' | 'low' | 'rounds' | 'finish-order' | 'custom' | 'phase10';

// Game represents a board game / card game
export interface Game {
  id?: number;
  name: string;
  scoringMode: ScoringMode;
  rules?: string; // optional notes about rules
  targetScore?: number; // for finish-order or target-based modes
  roundLabels?: string[]; // optional per-round names, e.g. ["Phase 1", "Phase 2", ...]
  archived?: boolean; // deleted, but kept because old matches show it
  createdAt: number;
}

// GameNight is a session containing one or more matches
export interface GameNight {
  id?: number;
  title: string;
  date: string; // ISO date string YYYY-MM-DD
  notes?: string;
  createdAt: number;
}

// RoundComment is Claude's snarky scoreboard line about one round
export interface RoundComment {
  key: string; // fingerprint of the round's scores; hidden once they change
  text: string;
  createdAt: number; // timestamp ms
}

// Match is one playthrough of a game within a game night
export interface Match {
  id?: number;
  gameNightId: number;
  gameId: number;
  playerIds: number[]; // array of Player.id, in play order
  status: 'active' | 'completed';
  winnerId?: number; // first of winnerIds; the only one older app versions know
  winnerIds?: number[]; // everyone who shares the win; use matchWinnerIds() to read it
  firstDealerIndex?: number; // index into playerIds for the first dealer
  roundComment?: RoundComment; // Claude's comment on the latest scored round
  startedAt?: number; // when it was first opened for scoring, timestamp ms
  createdAt: number;
}

// ScoreEntry is one score contribution (one round or one player score)
export interface ScoreEntry {
  id?: number;
  matchId: number;
  playerId: number;
  roundNumber: number;
  value: number;
  note?: string;
  createdAt: number;
}

// StatSnapshot is a cached stats record per player per game
export interface StatSnapshot {
  id?: number;
  playerId: number;
  gameId: number;
  wins: number;
  losses: number;
  avgScore: number;
  lastPlayed: number; // timestamp
}

// FirebaseRoomConfig for real-time Firestore sync
// apiKey/projectId/appId are optional — the app has them hardcoded
export interface FirebaseRoomConfig {
  apiKey?: string;
  projectId?: string;
  appId?: string;
  roomId: string;
  lastSync?: number;
}

// SyncConfig for GitHub / Gitea API integration
export interface SyncConfig {
  provider: 'github' | 'gitea'; // which forge to sync with
  baseUrl?: string;              // Gitea only: e.g. "https://gitea.example.com"
  username: string;
  repo: string;
  pat: string;                   // GitHub PAT or Gitea API key
  filePath: string;
  branch: string;
  lastSync?: number; // timestamp
}

// Export format for all app data
export interface AppData {
  players: Player[];
  games: Game[];
  gameNights: GameNight[];
  matches: Match[];
  scoreEntries: ScoreEntry[];
  exportedAt: number;
  version: string;
}
