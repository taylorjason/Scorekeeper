// Asks before a room replaces this device's data or receives it.
import { showChoice } from './dialog';
import { exportAll } from './db';
import { stripDemoData } from './demo';
import { generateRoomId, getRoomConfig, isLongRoomId, isRoomId, joinRoom, peekRoom, syncNow } from './firebase-sync';
import { sameRecords, type Conflict, type Records, type Side } from './merge';
import { showToast } from './toast';

const plural = (n: number, one: string): string => `${n} ${one}${n === 1 ? '' : 's'}`;

function summary({ players, gameNights, scoreEntries }: Records): string {
  return `${plural(gameNights.length, 'game night')}, ${plural(players.length, 'player')} and ${plural(scoreEntries.length, 'score')}`;
}

const isEmpty = (d: Records): boolean => d.players.length + d.games.length + d.gameNights.length === 0;

/** Ask which version to keep where two devices changed the same thing. */
export function askSide(conflicts: Conflict[]): Promise<Side | null> {
  const labels = [...new Set(conflicts.map(c => c.label))];
  const list = labels.slice(0, 5).map(l => `• ${l}`).join('\n') + (labels.length > 5 ? `\n• and ${labels.length - 5} more` : '');
  return showChoice<Side>(
    'Which scores are right?',
    `This device and the room both have changes to:\n${list}\n\nEverything else is combined. A backup of this device is kept in Settings → Data.`,
    [
      { id: 'local', label: 'Keep this device’s version', kind: 'primary' },
      { id: 'remote', label: 'Use the room’s version' },
    ],
  );
}

/** Ask about joining (or creating) a room and do it. Resolves to true once
 *  joined. Until then nothing changes here or in the room. */
export async function askToJoinRoom(roomId: string): Promise<boolean> {
  if (!isRoomId(roomId)) {
    showToast('That is not a room ID', 'error');
    return false;
  }
  if (getRoomConfig()?.roomId === roomId) {
    showToast('This device is already in that room', 'info');
    return false;
  }
  try {
    const room = await peekRoom(roomId);
    const own = stripDemoData(await exportAll());
    if (!room) return await askToCreate(roomId, own);

    if (isEmpty(own) || sameRecords(own, room)) {
      const ok = await showChoice(`Join room “${roomId}”?`, `The room has ${summary(room)}.`,
        [{ id: 'join', label: 'Join', kind: 'primary' }]);
      if (!ok) return false;
      await joinRoom(roomId, { mode: 'replace' });
    } else {
      const how = await showChoice(`Join room “${roomId}”?`,
        `The room has ${summary(room)}.\nThis device has ${summary(own)}.\n\nA backup of this device is kept in Settings → Data.`,
        [
          { id: 'merge', label: 'Combine both, for everyone in the room', kind: 'primary' },
          { id: 'replace', label: 'Use only the room’s data here', kind: 'danger' },
        ]);
      if (!how) return false;
      if (how === 'replace') {
        await joinRoom(roomId, { mode: 'replace' });
      } else {
        const { conflicts } = await joinRoom(roomId, { mode: 'merge', localData: own });
        if (conflicts.length > 0) {
          const prefer = await askSide(conflicts);
          if (!prefer) return false;
          await joinRoom(roomId, { mode: 'merge', localData: own, prefer });
        }
      }
    }
    showToast('Joined the room', 'success');
    return true;
  } catch (err) {
    console.warn('[room]', err);
    showToast(`Could not join the room. ${navigator.onLine ? (err instanceof Error ? err.message : err) : 'This device is offline.'}`, 'error');
    return false;
  }
}

async function askToCreate(wanted: string, own: Records): Promise<boolean> {
  const roomId = isLongRoomId(wanted) ? wanted : generateRoomId();
  const ok = await showChoice(roomId === wanted ? 'Create a new room?' : `There is no room “${wanted}”`,
    (roomId === wanted ? 'There is no room with this ID yet.' : 'Check the ID if someone shared it with you. A new room gets a long ID that nobody can guess.')
    + `\nIt would start with this device’s data: ${summary(own)}. Anyone with the ID can see and change it.`,
    [{ id: 'create', label: 'Create the room', kind: 'primary' }]);
  if (!ok) return false;
  await joinRoom(roomId, { mode: 'create', localData: own });
  showToast('Room created', 'success');
  return true;
}

/** Move from a room with a short ID to a new one with a long ID. */
export async function askToMoveRoom(): Promise<boolean> {
  const old = getRoomConfig();
  if (!old) return false;
  const ok = await showChoice('Move to a new room?',
    'The new room gets a long ID that nobody can guess, and starts with everything from this room. Share its link again: '
    + 'everyone has to open it once.\n\nThe old room stays as it is, and is no longer updated by this device.',
    [{ id: 'move', label: 'Move to a new room', kind: 'primary' }]);
  if (!ok) return false;
  try {
    const synced = await syncNow();
    if (!synced.ok) throw new Error(synced.message);
    await joinRoom(generateRoomId(), { mode: 'create', localData: stripDemoData(await exportAll()) });
    showToast('Moved. Now share the new link.', 'success');
    return true;
  } catch (err) {
    console.warn('[room]', err);
    showToast(`Could not move the room. ${err instanceof Error ? err.message : err}`, 'error');
    return false;
  }
}
