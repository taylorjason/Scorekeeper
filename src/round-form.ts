// Saving and finishing from a score form, shared by the match page and the
// full-screen score entry.
import { showChoice } from './dialog';
import { getMatch, getScoreEntriesForMatch } from './db';
import { finishMatch, MatchChangedError, saveRound, undoRound } from './match-actions';
import { roundLabel } from './ranking';
import { collectRoundEntries, getTotalPhases, isRoundFormBlank } from './round-entry';
import { postRoundComment, prepareRoundComment } from './round-comment';
import { showToast } from './toast';
import type { Game, Player, ScoreEntry } from './types';

export interface FormContext {
  matchId: number;
  game: Game;
  players: Player[];
  entries: ScoreEntry[];
  /** The round the form was opened for. */
  round: number;
}

/** `kept`: nothing was saved and the form should stay as it is. */
export type SaveOutcome = 'saved' | 'finished' | 'discarded' | 'kept';

/** Save what is in the form. Call directly from the tap: reading comments aloud needs that. */
export async function submitRound(form: FormContext): Promise<SaveOutcome> {
  const { matchId, game, players } = form;
  const { entries, error } = collectRoundEntries(game.scoringMode, players, form.entries, getTotalPhases(game.roundLabels));
  if (error) { showToast(error, 'error'); return 'kept'; }
  prepareRoundComment(); // must stay before the first await

  const label = roundLabel(game, form.round);
  if (isRoundFormBlank()) {
    const ok = await showChoice(`Save ${label} without scores?`, 'Nothing is filled in, so everyone gets 0.',
      [{ id: 'save', label: 'Save zeros for everyone', kind: 'primary' }]);
    if (!ok) return 'kept';
  }

  try {
    const { finished } = await saveRound(matchId, form.round, entries);
    showToast(`${label} saved`, 'success');
    void postRoundComment(matchId); // runs in the background
    if (finished) await announceWinners(matchId, players);
    return finished ? 'finished' : 'saved';
  } catch (err) {
    if (err instanceof MatchChangedError) return resaveRound(form, err);
    console.error('Failed to save scores:', err);
    showToast('Failed to save scores', 'error');
    return 'kept';
  }
}

async function resaveRound(form: FormContext, change: MatchChangedError): Promise<SaveOutcome> {
  if (change.status === 'completed') {
    showToast('This match was already finished on another screen', 'error');
    return 'discarded';
  }
  const next = roundLabel(form.game, change.latestRound + 1);
  const choice = await showChoice('This match has moved on',
    change.latestRound >= form.round
      ? `${roundLabel(form.game, form.round)} was already saved on another screen.`
      : 'A round was undone on another screen.',
    [
      { id: 'next', label: `Save mine as ${next}`, kind: 'primary' },
      { id: 'discard', label: 'Discard what I typed', kind: 'danger' },
    ]);
  if (!choice) return 'kept';
  if (choice === 'discard') return 'discarded';
  return submitRound({ ...form, entries: await getScoreEntriesForMatch(form.matchId), round: change.latestRound + 1 });
}

/** Finish the match, after offering to save scores that are still in the form. */
export async function finishFromForm(form: FormContext): Promise<SaveOutcome> {
  if (!isRoundFormBlank()) {
    const choice = await showChoice('Save the scores you typed?', `${roundLabel(form.game, form.round)} is not saved yet.`, [
      { id: 'save', label: 'Save them and finish', kind: 'primary' },
      { id: 'skip', label: 'Finish without them', kind: 'danger' },
    ]);
    if (!choice) return 'kept';
    if (choice === 'save') {
      const outcome = await submitRound(form);
      if (outcome !== 'saved') return outcome;
    }
  }
  try {
    const winners = await finishMatch(form.matchId);
    if (!winners) { showToast('Add at least one round before finishing', 'error'); return 'kept'; }
    await announceWinners(form.matchId, form.players);
    return 'finished';
  } catch (err) {
    console.error('Failed to finish match:', err);
    showToast('Failed to finish match', 'error');
    return 'kept';
  }
}

async function announceWinners(matchId: number, players: Player[]): Promise<void> {
  const ids = (await getMatch(matchId))?.winnerIds ?? [];
  showToast(`${winnerNames(players.filter(p => ids.includes(p.id!)))} 🏆`, 'success');
}

/** "Ann wins!" or "Ann and Ben share the win!" */
export function winnerNames(winners: Player[]): string {
  const names = winners.map(p => p.displayName);
  if (names.length === 0) return 'No winner';
  if (names.length === 1) return `${names[0]} wins!`;
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} share the win!`;
}

/** Undo the round before the one in the form. Returns false if nothing was removed. */
export async function undoFromForm({ matchId, game, round }: FormContext): Promise<boolean> {
  if (round <= 1) return false;
  try {
    await undoRound(matchId, round - 1);
    showToast(`Removed ${roundLabel(game, round - 1)}`, 'info');
    return true;
  } catch (err) {
    if (err instanceof MatchChangedError) {
      showToast('The scores changed on another screen. Nothing was removed.', 'error');
      return true; // redraw with the current scores
    }
    console.error('Failed to undo:', err);
    showToast('Failed to undo', 'error');
    return false;
  }
}
