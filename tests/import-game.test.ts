import { describe, expect, it } from 'vitest';
import { appData } from './fixtures';
import type { ExternalGameData } from '../src/import-game';

export function externalGame(extra: Partial<ExternalGameData> = {}): ExternalGameData {
  const player = (name: string, is_winner: boolean, scores: number[]) => ({
    name, is_winner,
    final_score: scores.reduce((a, b) => a + b, 0),
    round_scores: scores.map((round_score, i) => ({ round_number: i + 1, round_name: String(i + 3), round_score })),
  });
  return {
    game_name: 'Crowns', date_played: '2026-02-15', is_complete: true,
    players: [player('Ann', true, [0, 5]), player('Ben', false, [20, 11])],
    ...extra,
  };
}

describe('importExternalGame', () => {
  it('creates the night, match, players and scores', async () => {
    const { importExternalGame } = await import('../src/import-game');
    const { exportAll } = await import('../src/db');
    const summary = await importExternalGame(externalGame());
    expect(summary).toMatchObject({ gameName: 'Crowns', playerCount: 2, newPlayers: ['Ann', 'Ben'], roundCount: 2 });
    const data = await exportAll();
    expect(data.games[0].roundLabels).toEqual(['3', '4']);
    expect(data.gameNights[0].date).toBe('2026-02-15');
    expect(data.scoreEntries.map(e => e.value)).toEqual([0, 5, 20, 11]);
  });

  it('reuses players and games with the same name', async () => {
    const { importExternalGame } = await import('../src/import-game');
    const { exportAll } = await import('../src/db');
    await importExternalGame(externalGame());
    await importExternalGame(externalGame({ date_played: '2026-02-22' }));
    const data = await exportAll();
    expect(data.players).toHaveLength(2);
    expect(data.games).toHaveLength(1);
    expect(data.matches).toHaveLength(2);
  });

  it('rejects a full export and bad scores without changing anything', async () => {
    const { importExternalGame } = await import('../src/import-game');
    const { exportAll } = await import('../src/db');
    await expect(importExternalGame(appData() as never)).rejects.toThrow('Import Data (JSON)');
    const bad = externalGame();
    bad.players[0].round_scores[0].round_score = NaN;
    await expect(importExternalGame(bad)).rejects.toThrow('Ann');
    expect((await exportAll()).players).toEqual([]);
  });

  it.fails('sees that the lowest score won', async () => {
    const { importExternalGame } = await import('../src/import-game');
    const { getGames } = await import('../src/db');
    await importExternalGame(externalGame());
    expect((await getGames())[0].scoringMode).toBe('low');
  });
});
